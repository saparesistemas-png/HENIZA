/**
 * REC — agente especialista da Recepção (OficIA).
 * Um campo só (foto/vídeo/áudio/descrição): organiza o relato do
 * cliente, sugere as perguntas que faltam, confere a foto de entrada
 * e deixa a mensagem de status pronta. Nunca envia nada ao cliente:
 * devolve rascunho para a recepção Aprovar / Ajustar / Recusar.
 * Só enxerga dados da Recepção da própria oficina. Sem IA, cai num
 * organizador local rotulado "sem IA" — nunca finge que respondeu.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GEMINI_MODELS, extractJson, getGenAIClient, withTimeout } from './gemini.js';
import { appendOsHistory, listOsFlow, normalizeRole, type OsFlow } from './sectorStore.js';
import type { SessionContext } from './platformStore.js';

const clean = (v: unknown, max = 300) => String(v || '').trim().slice(0, max);
const cleanList = (v: unknown, maxItems = 5, maxLen = 240): string[] =>
  (Array.isArray(v) ? v : [])
    .map((x) => clean(x, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);

const SCREEN: Record<string, string> = {
  recepcao: 'na Recepção',
  triagem: 'na Oficina',
  diagnostico: 'na Oficina, em diagnóstico',
  orcamento: 'aguardando orçamento',
  execucao: 'na Oficina, em execução',
  entrega: 'pronto para entrega',
};

export type RecOrganized = {
  plate: string;
  vehicle: string;
  customer: string;
  customerPhone: string;
  relato: string;
  priority: 'normal' | 'alta' | 'urgente';
  promisedAt: string;
  questions: string[];
  photoCheck: string;
  missing: string[];
};

function mediaParts(body: Record<string, unknown>): any[] {
  const parts: any[] = [];
  for (const key of ['image', 'audio', 'video']) {
    const media = body[key];
    if (typeof media !== 'string' || media.indexOf('data:') !== 0) continue;
    const m = media.match(/^data:((?:image|audio|video)\/[\w.+-]+);base64,(.+)$/);
    if (m && m[2].length <= 4_100_000) {
      parts.push({ inlineData: { mimeType: m[1], data: m[2] } });
    }
  }
  return parts;
}

function fallbackOrganized(text: string, hasPhoto: boolean): RecOrganized {
  const plate = text.match(/\b[A-Z]{3}[0-9][A-Z0-9][0-9]{2}\b/i)?.[0]?.toUpperCase() || '';
  const missing: string[] = [];
  if (!plate) missing.push('placa do carro');
  if (!hasPhoto) missing.push('foto de entrada do carro');
  return {
    plate,
    vehicle: '',
    customer: '',
    customerPhone: '',
    relato: text.slice(0, 500),
    priority: /urgente|parado|não liga|nao liga|guincho/i.test(text) ? 'urgente' : 'normal',
    promisedAt: '',
    questions: [
      'Quando o problema começou e em que situação ele aparece?',
      'O carro está rodando ou veio de guincho?',
      'Qual telefone a gente usa para avisar quando ficar pronto?',
    ],
    photoCheck: hasPhoto
      ? 'Foto recebida — confira se mostra o carro todo e está nítida.'
      : 'Sem foto de entrada ainda. Tire foto do carro todo antes de liberar o cliente.',
    missing,
  };
}

function fallbackStatus(os: OsFlow): string {
  const nome = os.customer ? `Olá, ${os.customer.split(' ')[0]}! ` : 'Olá! ';
  const onde = SCREEN[os.sector] || 'na oficina';
  const travado = os.status === 'travado' && os.blockedReason ? ` No momento está aguardando: ${os.blockedReason}.` : '';
  const previsao = os.promisedAt ? ` Previsão combinada: ${os.promisedAt}.` : '';
  return `${nome}Seu ${os.vehicle || 'carro'} (${os.plate}) está ${onde}.${travado}${previsao} Assim que tiver novidade, avisamos por aqui. Obrigado!`;
}

async function askGemini(prompt: string, parts: any[]): Promise<Record<string, unknown> | null> {
  const ai = getGenAIClient();
  if (!ai) return null;
  for (const model of GEMINI_MODELS) {
    try {
      const response: any = await withTimeout(
        ai.models.generateContent({
          model,
          contents: [{ role: 'user', parts: [{ text: prompt }, ...parts] }],
          config: { responseMimeType: 'application/json', temperature: 0.2 },
        }),
        25_000
      );
      const text =
        response.text ||
        response.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') ||
        '';
      const parsed = text ? extractJson(text) : null;
      if (parsed) return { ...parsed, _model: model };
    } catch (err: any) {
      console.error('[rec] model', model, err?.message || err);
    }
  }
  return null;
}

export async function recHandler(req: VercelRequest, res: VercelResponse, session: SessionContext) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  const role = normalizeRole(session.sector || session.role, session.isAdmin);
  if (role !== 'recepcao' && role !== 'gestor') {
    return res.status(403).json({ ok: false, error: 'O REC é o agente da Recepção. Seu login é de outro setor.' });
  }
  const body = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}) as Record<string, unknown>;
  const actor = { name: session.name || session.email, sector: role };

  // Decisão da recepção sobre o rascunho do REC: fica no histórico do
  // carro quando há carro; nada é enviado ao cliente pelo sistema.
  if (body.action === 'decision') {
    const decision = clean(body.decision, 20);
    const kind = body.kind === 'status' ? 'mensagem de status' : 'relato organizado';
    const label =
      decision === 'approved' ? 'aprovou' : decision === 'adjusted' ? 'ajustou' : 'recusou';
    let recorded = false;
    if (body.osId) {
      recorded = await appendOsHistory(
        session.workshopId,
        clean(body.osId, 80),
        actor,
        `Recepção ${label} ${kind} do REC`,
        clean(body.note, 300) || undefined
      ).catch(() => false);
    }
    return res.status(200).json({ ok: true, recorded });
  }

  const text = clean(body.text, 2000);
  const adjustment = clean(body.adjustment, 500);
  const parts = mediaParts(body);
  const hasPhoto = Boolean(body.image);

  if (body.mode === 'status') {
    const items = await listOsFlow(session.workshopId);
    const os = items.find((o) => o.id === clean(body.osId, 80));
    if (!os) return res.status(404).json({ ok: false, error: 'Carro não encontrado no pátio.' });
    const prompt = [
      'Você é o REC, agente da Recepção de uma oficina. Escreva a mensagem de status para o cliente, curta e em linguagem simples, pronta para a recepção aprovar e enviar.',
      'Use SOMENTE os dados abaixo. Não invente prazo, preço nem diagnóstico. Se houver previsão combinada, cite como previsão, não como promessa.',
      adjustment ? `Ajuste pedido pela recepção: "${adjustment}"` : '',
      text ? `Observação da recepção: "${text}"` : '',
      `Cliente: ${os.customer || '(sem nome)'} | Carro: ${os.vehicle || ''} ${os.plate} | Onde está: ${SCREEN[os.sector] || os.sector} | Situação: ${os.status}${os.blockedReason ? ` (${os.blockedReason})` : ''} | Previsão combinada: ${os.promisedAt || '(nenhuma)'} | Relato: ${os.symptom}`,
      'Retorne SOMENTE JSON: {"message": "..."}',
    ]
      .filter(Boolean)
      .join('\n');
    const parsed = await askGemini(prompt, []);
    const message = parsed ? clean(parsed.message, 600) : '';
    return res.status(200).json({
      ok: true,
      mode: 'status',
      ai: Boolean(message),
      source: message ? 'REC — rascunho para aprovar' : 'REC sem IA — modelo local, confira antes de enviar',
      message: message || fallbackStatus(os),
      car: { id: os.id, plate: os.plate, vehicle: os.vehicle, customer: os.customer, customerPhone: os.customerPhone || '' },
    });
  }

  // Organizar relato de carro que chegou.
  if (!text && parts.length === 0) {
    return res.status(400).json({ ok: false, error: 'Manda o relato do cliente: escreve, grava áudio ou tira foto.' });
  }
  const prompt = [
    'Você é o REC, agente especialista da Recepção de uma oficina. A recepção mandou o relato do cliente do jeito dela — foto, vídeo, áudio ou texto.',
    'Organize para abrir o carro: transcreva o essencial do áudio/vídeo, leia placa/painel na foto, resuma o relato nas palavras do cliente sem perder o sentido.',
    'Sugira no máximo 3 perguntas que faltam fazer enquanto o cliente ainda está na frente da recepção — só as que mudam o atendimento.',
    'Confira a foto de entrada: está nítida? Mostra o carro todo? Se não houver foto, diga para tirar antes de liberar o cliente.',
    'Não invente placa, nome, telefone, prazo nem preço. O que não estiver evidente fica vazio e entra em missing. Não dê diagnóstico técnico nem prometa prazo/preço.',
    adjustment ? `Ajuste pedido pela recepção sobre a versão anterior: "${adjustment}"` : '',
    `Texto da recepção: "${text}"`,
    'Retorne SOMENTE JSON: {"plate","vehicle","customer","customerPhone","relato","priority":"normal|alta|urgente","promisedAt","questions":[],"photoCheck","missing":[]}',
  ]
    .filter(Boolean)
    .join('\n');
  const parsed = await askGemini(prompt, parts);
  if (!parsed) {
    return res.status(200).json({
      ok: true,
      mode: 'organize',
      ai: false,
      source: 'REC sem IA — organizado localmente, confira antes de aprovar',
      organized: fallbackOrganized(text, hasPhoto),
    });
  }
  const organized: RecOrganized = {
    plate: clean(parsed.plate, 10).toUpperCase().replace(/[^A-Z0-9]/g, ''),
    vehicle: clean(parsed.vehicle, 120),
    customer: clean(parsed.customer, 120),
    customerPhone: clean(parsed.customerPhone, 30),
    relato: clean(parsed.relato, 500) || text.slice(0, 500),
    priority: (['alta', 'urgente'].includes(String(parsed.priority)) ? parsed.priority : 'normal') as RecOrganized['priority'],
    promisedAt: clean(parsed.promisedAt, 40),
    questions: cleanList(parsed.questions, 3),
    photoCheck: clean(parsed.photoCheck, 300),
    missing: cleanList(parsed.missing, 6, 120),
  };
  return res.status(200).json({
    ok: true,
    mode: 'organize',
    ai: true,
    source: 'REC — organizado para aprovar',
    organized,
  });
}
