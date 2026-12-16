/**
 * FIN — agente especialista do Financeiro (OficIA).
 * Um campo só (foto/vídeo/áudio/descrição): monta o orçamento a partir
 * do diagnóstico aprovado pelo mecânico (peças/mão de obra sugeridos
 * pelo OFI/Open Labor), aponta o que falta e deixa orçamento/cobrança
 * prontos. Nunca envia, cobra ou aprova sozinho: devolve rascunho para
 * o Financeiro Aprovar / Ajustar / Recusar. Só enxerga dados do
 * Financeiro da própria oficina. Sem IA, monta localmente rotulado
 * "sem IA" — nunca inventa preço.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GEMINI_MODELS, extractJson, getGenAIClient, withTimeout } from './gemini.js';
import {
  appendOsHistory, budgetTotal, listOsFlow, normalizeRole,
  type BudgetItem, type OsFlow,
} from './sectorStore.js';
import type { SessionContext } from './platformStore.js';

const clean = (v: unknown, max = 300) => String(v || '').trim().slice(0, max);
const cleanList = (v: unknown, maxItems = 6, maxLen = 240): string[] =>
  (Array.isArray(v) ? v : []).map((x) => clean(x, maxLen)).filter(Boolean).slice(0, maxItems);
const money = (v: unknown) => Math.round(Math.max(0, Math.min(1_000_000, Number(v) || 0)) * 100) / 100;
export const brl = (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`;

function mediaParts(body: Record<string, unknown>): any[] {
  const parts: any[] = [];
  for (const key of ['image', 'audio', 'video']) {
    const media = body[key];
    if (typeof media !== 'string' || media.indexOf('data:') !== 0) continue;
    const m = media.match(/^data:((?:image|audio|video)\/[\w.+-]+);base64,(.+)$/);
    if (m && m[2].length <= 4_100_000) parts.push({ inlineData: { mimeType: m[1], data: m[2] } });
  }
  return parts;
}

export type FinDraft = {
  items: BudgetItem[];
  missing: string[];
  message: string;
  summary: string;
};

function suggestedItems(os: OsFlow): BudgetItem[] {
  if (os.budget?.items?.length) return os.budget.items;
  const fromDiagnosis = (os.diagnosis?.budgetItems || []).map((x) => ({
    description: x.item,
    kind: (/m[aã]o de obra|servi[çc]o|diagn[óo]stico/i.test(x.category) ? 'mao_de_obra' : 'peca') as BudgetItem['kind'],
    qty: 1,
    unitPrice: money(x.estimatedCost),
  }));
  if (fromDiagnosis.length) return fromDiagnosis;
  return (os.diagnosis?.probableParts || []).map((part) => ({
    description: part, kind: 'peca' as const, qty: 1, unitPrice: 0,
  }));
}

function missingOf(items: BudgetItem[], os: OsFlow): string[] {
  const missing: string[] = [];
  for (const item of items) {
    if (item.unitPrice <= 0) missing.push(`preço de "${item.description}"`);
  }
  if (!items.length) missing.push('itens do orçamento (peças e mão de obra)');
  if (!items.some((i) => i.kind === 'mao_de_obra')) missing.push('mão de obra');
  if (!os.customerPhone) missing.push('telefone do cliente para enviar o orçamento');
  return missing.slice(0, 8);
}

function fallbackDraft(os: OsFlow, overdue: boolean): FinDraft {
  const items = suggestedItems(os);
  const total = items.reduce((sum, i) => sum + i.qty * i.unitPrice, 0);
  const nome = os.customer ? `Olá, ${os.customer.split(' ')[0]}! ` : 'Olá! ';
  const lines = items.map(
    (i) => `• ${i.description}${i.qty > 1 ? ` (${i.qty}x)` : ''}${i.unitPrice > 0 ? ` — ${brl(i.qty * i.unitPrice)}` : ''}`
  );
  const message = overdue
    ? `${nome}Passando para lembrar do valor em aberto do seu ${os.vehicle || 'carro'} (${os.plate}): ${brl(total)}${os.budget?.dueDate ? `, vencimento em ${os.budget.dueDate}` : ''}. Consegue acertar hoje? Se já pagou, desconsidere e nos avise. Obrigado!`
    : [
        `${nome}Segue o orçamento do seu ${os.vehicle || 'carro'} (${os.plate})${os.diagnosis?.problemName ? ` — ${os.diagnosis.problemName}` : ''}:`,
        ...lines,
        total > 0 ? `Total: ${brl(total)}.` : '',
        'Posso aprovar e começar o serviço? Qualquer dúvida, chama aqui.',
      ].filter(Boolean).join('\n');
  return {
    items,
    missing: missingOf(items, os),
    message,
    summary: overdue
      ? `Cobrança pronta para ${os.plate}: ${brl(total)} em aberto. Confira e aprove antes de enviar.`
      : `Orçamento de ${os.plate} montado do diagnóstico aprovado: ${items.length} item(ns), total ${brl(total)}. Confira os preços antes de enviar.`,
  };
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
      console.error('[fin] model', model, err?.message || err);
    }
  }
  return null;
}

export async function finHandler(req: VercelRequest, res: VercelResponse, session: SessionContext) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  const role = normalizeRole(session.sector || session.role, session.isAdmin);
  if (role !== 'orcamento' && role !== 'gestor') {
    return res.status(403).json({ ok: false, error: 'O FIN é o agente do Financeiro. Seu login é de outro setor.' });
  }
  const body = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}) as Record<string, unknown>;
  const actor = { name: session.name || session.email, sector: role };

  if (body.action === 'decision') {
    const decision = clean(body.decision, 20);
    const label = decision === 'approved' ? 'aprovou' : decision === 'adjusted' ? 'ajustou' : 'recusou';
    let recorded = false;
    if (body.osId) {
      recorded = await appendOsHistory(
        session.workshopId, clean(body.osId, 80), actor,
        `Financeiro ${label} rascunho do FIN`,
        clean(body.note, 300) || undefined
      ).catch(() => false);
    }
    return res.status(200).json({ ok: true, recorded });
  }

  const items = await listOsFlow(session.workshopId);
  const os = items.find((o) => o.id === clean(body.osId, 80));
  if (!os) return res.status(404).json({ ok: false, error: 'Escolhe o carro para o FIN montar o orçamento.' });

  const text = clean(body.text, 2000);
  const adjustment = clean(body.adjustment, 500);
  const parts = mediaParts(body);
  const overdue = Boolean(
    os.budget && os.budget.status !== 'pago' && os.budget.dueDate &&
    Date.parse(os.budget.dueDate) < Date.now() && budgetTotal(os.budget) > 0
  );
  const base = fallbackDraft(os, overdue);
  const prompt = [
    'Você é o FIN, agente especialista do Financeiro de uma oficina. Monte o rascunho do orçamento (ou da cobrança, se vencido) para o responsável Aprovar/Ajustar/Recusar.',
    'Use SOMENTE: diagnóstico aprovado, itens já sugeridos, orçamento atual e o que o responsável mandou (foto de cotação/nota, áudio, texto). NUNCA invente preço de peça: sem preço conhecido, unitPrice 0 e aponte em missing.',
    'Não dê desconto por conta própria, não prometa prazo, não emita nota nem movimente dinheiro. Mensagem ao cliente curta, educada e firme, em linguagem simples.',
    adjustment ? `Ajuste pedido pelo Financeiro sobre a versão anterior: "${adjustment}"` : '',
    text ? `O Financeiro mandou: "${text}"` : '',
    `Cliente: ${os.customer || '(sem nome)'} | Carro: ${os.vehicle || ''} ${os.plate} | Relato: ${os.symptom}`,
    `Diagnóstico aprovado: ${os.diagnosis?.problemName || '(sem diagnóstico registrado)'} | Peças prováveis: ${(os.diagnosis?.probableParts || []).join(', ') || '-'} | Tempo estimado: ${os.diagnosis?.estimatedTime || '-'}`,
    `Itens sugeridos/atual: ${JSON.stringify(base.items)} | Total atual: ${brl(budgetTotal(os.budget))} | Situação: ${os.budget?.status || 'sem orçamento'}${overdue ? ' | VENCIDO' : ''}${os.budget?.dueDate ? ` | Vencimento: ${os.budget.dueDate}` : ''}`,
    'Retorne SOMENTE JSON: {"items":[{"description","kind":"peca|mao_de_obra|outro","qty":1,"unitPrice":0}],"missing":[],"message":"mensagem pronta para o cliente","summary":"resumo curto para o Financeiro"}',
  ].filter(Boolean).join('\n');

  const parsed = await askGemini(prompt, parts);
  if (!parsed) {
    return res.status(200).json({
      ok: true, ai: false, overdue,
      source: 'FIN sem IA — montado localmente do diagnóstico, confira antes de aprovar',
      draft: base,
      car: { id: os.id, plate: os.plate, vehicle: os.vehicle, customer: os.customer, customerPhone: os.customerPhone || '' },
    });
  }
  const draftItems: BudgetItem[] = (Array.isArray(parsed.items) ? parsed.items : [])
    .slice(0, 40)
    .map((x: any) => ({
      description: clean(x?.description, 200),
      kind: (['peca', 'mao_de_obra'].includes(String(x?.kind)) ? x.kind : 'outro') as BudgetItem['kind'],
      qty: Math.max(0.01, Math.min(1000, Number(x?.qty) || 1)),
      unitPrice: money(x?.unitPrice),
    }))
    .filter((x) => x.description);
  const draft: FinDraft = {
    items: draftItems.length ? draftItems : base.items,
    missing: cleanList(parsed.missing, 8, 160).length ? cleanList(parsed.missing, 8, 160) : missingOf(draftItems.length ? draftItems : base.items, os),
    message: clean(parsed.message, 1200) || base.message,
    summary: clean(parsed.summary, 400) || base.summary,
  };
  return res.status(200).json({
    ok: true, ai: true, overdue,
    source: 'FIN — rascunho para aprovar',
    draft,
    car: { id: os.id, plate: os.plate, vehicle: os.vehicle, customer: os.customer, customerPhone: os.customerPhone || '' },
  });
}
