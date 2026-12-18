/**
 * GES — agente especialista da Gestão (OficIA, Fase 3).
 * Um campo só (foto/vídeo/áudio/descrição): lê os dados agregados de
 * todos os setores da própria oficina e devolve resumo, gargalo com
 * evidência e sugestões para o gestor Aprovar / Ajustar / Recusar.
 * Nunca muda prioridade, destrava ou cobra ninguém sozinho: a sugestão
 * só vira ação quando o gestor aprova, e fica registrada no histórico
 * do carro. Números são calculados aqui, do sistema — a IA só redige
 * sobre eles; sem IA, o resumo local sai rotulado "sem IA".
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GEMINI_MODELS, extractJson, getGenAIClient, withTimeout } from './gemini.js';
import {
  STAGE_LABELS, STAGES, appendOsHistory, budgetTotal, listOsFlow, moveOs,
  normalizeRole, type OsFlow, type Stage,
} from './sectorStore.js';
import type { SessionContext } from './platformStore.js';

const clean = (v: unknown, max = 300) => String(v || '').trim().slice(0, max);
export const brl = (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`;
const HOUR = 3600_000;
const DAY = 24 * HOUR;

export type GesSuggestion = {
  id: string;
  title: string;
  detail: string;
  /** Ação executável só após aprovação do gestor. */
  action?: { type: 'priority' | 'note'; osId: string; plate: string; priority?: 'alta' | 'urgente'; note: string };
};

export type GesIndicators = {
  totalAtivos: number;
  travados: number;
  entregues7d: number;
  entregues30d: number;
  porEtapa: { stage: Stage; label: string; carros: number; tempoMedioHoras: number | null }[];
  aprovados: number;
  recusados: number;
  taxaAprovacao: number | null;
  aReceber: number;
  vencido: number;
  vencidosQtd: number;
  ticketMedio: number | null;
  pagosQtd: number;
  gargalo: string;
  travadosLista: { plate: string; vehicle: string; stage: string; motivo: string; horas: number }[];
};

const stageSince = (os: OsFlow): number => {
  const last = os.history[os.history.length - 1];
  const t = Date.parse(last?.at || os.updatedAt || os.createdAt);
  return Number.isFinite(t) ? t : Date.now();
};
const isOverdue = (os: OsFlow, now: number) =>
  Boolean(os.budget && os.budget.status !== 'pago' && os.budget.dueDate &&
    Date.parse(os.budget.dueDate) < now && budgetTotal(os.budget) > 0);

export function computeGesIndicators(items: OsFlow[], now = Date.now()): GesIndicators {
  const ativos = items.filter((o) => o.stage !== 'entregue' && o.status !== 'entregue');
  const entregues = items.filter((o) => o.stage === 'entregue' || o.status === 'entregue');
  const deliveredAt = (o: OsFlow) => stageSince(o);
  const porEtapa = STAGES.filter((s) => s !== 'entregue').map((stage) => {
    const cars = ativos.filter((o) => o.stage === stage);
    const tempos = cars.map((o) => Math.max(0, (now - stageSince(o)) / HOUR));
    return {
      stage, label: STAGE_LABELS[stage], carros: cars.length,
      tempoMedioHoras: tempos.length
        ? Math.round((tempos.reduce((a, b) => a + b, 0) / tempos.length) * 10) / 10
        : null,
    };
  });
  const decisoes = items.filter((o) => o.budget?.clientDecision);
  const aprovados = decisoes.filter((o) => o.budget!.clientDecision!.decision === 'aprovado').length;
  const recusados = decisoes.length - aprovados;
  const pagos = items.filter((o) => o.budget?.payment && o.budget.payment.amount > 0);
  const vencidos = ativos.filter((o) => isOverdue(o, now));
  const travados = ativos.filter((o) => o.status === 'travado');
  const etapaCheia = [...porEtapa].sort((a, b) =>
    b.carros - a.carros || (b.tempoMedioHoras || 0) - (a.tempoMedioHoras || 0))[0];
  const gargalo = !ativos.length
    ? 'Nenhum carro no pátio agora — sem gargalo para apontar.'
    : travados.length
      ? `${travados.length} carro(s) travado(s): ${travados.map((o) => `${o.plate} (${o.blockedReason || 'sem motivo registrado'})`).join(', ')}.`
      : etapaCheia && etapaCheia.carros > 0
        ? `Etapa mais cheia: ${etapaCheia.label}, com ${etapaCheia.carros} carro(s)` +
          (etapaCheia.tempoMedioHoras != null ? ` e tempo médio de ${etapaCheia.tempoMedioHoras}h nela.` : '.')
        : 'Sem gargalo evidente nos dados de agora.';
  return {
    totalAtivos: ativos.length,
    travados: travados.length,
    entregues7d: entregues.filter((o) => now - deliveredAt(o) <= 7 * DAY).length,
    entregues30d: entregues.filter((o) => now - deliveredAt(o) <= 30 * DAY).length,
    porEtapa,
    aprovados, recusados,
    taxaAprovacao: decisoes.length ? Math.round((aprovados / decisoes.length) * 100) : null,
    aReceber: Math.round(ativos
      .filter((o) => o.budget && !['pago', 'recusado'].includes(o.budget.status))
      .reduce((s, o) => s + budgetTotal(o.budget), 0) * 100) / 100,
    vencido: Math.round(vencidos.reduce((s, o) => s + budgetTotal(o.budget), 0) * 100) / 100,
    vencidosQtd: vencidos.length,
    ticketMedio: pagos.length
      ? Math.round((pagos.reduce((s, o) => s + o.budget!.payment!.amount, 0) / pagos.length) * 100) / 100
      : null,
    pagosQtd: pagos.length,
    gargalo,
    travadosLista: travados.map((o) => ({
      plate: o.plate, vehicle: o.vehicle, stage: STAGE_LABELS[o.stage],
      motivo: o.blockedReason || 'sem motivo registrado',
      horas: Math.round(((now - stageSince(o)) / HOUR) * 10) / 10,
    })),
  };
}

export function gesSuggestions(items: OsFlow[], ind: GesIndicators, now = Date.now()): GesSuggestion[] {
  const out: GesSuggestion[] = [];
  const ativos = items.filter((o) => o.stage !== 'entregue' && o.status !== 'entregue');
  const maisAntigo = [...ativos].sort((a, b) => stageSince(a) - stageSince(b))[0];
  if (maisAntigo && now - stageSince(maisAntigo) > DAY && maisAntigo.priority === 'normal') {
    const horas = Math.round((now - stageSince(maisAntigo)) / HOUR);
    out.push({
      id: `prioridade-${maisAntigo.id}`,
      title: `Subir a prioridade do ${maisAntigo.plate} para alta`,
      detail: `Está há ${horas}h na etapa ${STAGE_LABELS[maisAntigo.stage]}, o mais antigo do pátio.`,
      action: { type: 'priority', osId: maisAntigo.id, plate: maisAntigo.plate, priority: 'alta',
        note: `Gestor aprovou sugestão do GES: prioridade alta (${horas}h em ${STAGE_LABELS[maisAntigo.stage]})` },
    });
  }
  const travado = ativos.find((o) => o.status === 'travado');
  if (travado) {
    out.push({
      id: `cobrar-${travado.id}`,
      title: `Cobrar o destrave do ${travado.plate}`,
      detail: `Travado em ${STAGE_LABELS[travado.stage]}: ${travado.blockedReason || 'sem motivo registrado'}. ` +
        'Aprovar registra a cobrança do gestor no histórico do carro; quem destrava é o setor dono.',
      action: { type: 'note', osId: travado.id, plate: travado.plate,
        note: `Gestor cobrou o destrave (sugestão do GES aprovada): ${travado.blockedReason || 'sem motivo registrado'}` },
    });
  }
  if (ind.vencidosQtd > 0) {
    out.push({
      id: 'vencidos',
      title: 'Cobrar os vencidos pelo Financeiro',
      detail: `${ind.vencidosQtd} orçamento(s) vencido(s), ${brl(ind.vencido)} em aberto. ` +
        'O FIN deixa a cobrança pronta na tela do Financeiro; nada é enviado sem aprovação humana.',
    });
  }
  if (!ativos.length) {
    out.push({
      id: 'onboarding',
      title: 'Abrir o primeiro carro com a Recepção',
      detail: 'Sem carro no pátio, os indicadores ficam vazios. O fluxo completo — Recepção até Entrega — é o que alimenta a Gestão.',
    });
  }
  return out.slice(0, 4);
}

function fallbackSummary(ind: GesIndicators): string {
  if (!ind.totalAtivos && !ind.entregues30d) {
    return 'Ainda sem dados: nenhum carro passou pela oficina neste sistema. ' +
      'Quando a Recepção abrir o primeiro carro, eu resumo o pátio, o gargalo e o dinheiro a receber.';
  }
  const partes = [
    `${ind.totalAtivos} carro(s) no pátio`,
    ind.travados ? `${ind.travados} travado(s)` : 'nenhum travado',
    `a receber ${brl(ind.aReceber)}`,
    ind.vencido > 0 ? `vencido ${brl(ind.vencido)}` : 'nada vencido',
    ind.taxaAprovacao != null
      ? `aprovação de orçamento ${ind.taxaAprovacao}% (${ind.aprovados} aprovado(s), ${ind.recusados} recusado(s))`
      : 'sem decisão de cliente registrada ainda',
    ind.ticketMedio != null ? `ticket médio ${brl(ind.ticketMedio)}` : 'sem pagamento registrado ainda',
    `${ind.entregues7d} entrega(s) nos últimos 7 dias`,
  ];
  return `Oficina agora: ${partes.join('; ')}.`;
}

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
      const text = response.text ||
        response.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') || '';
      const parsed = text ? extractJson(text) : null;
      if (parsed) return parsed;
    } catch (err: any) {
      console.error('[ges] model', model, err?.message || err);
    }
  }
  return null;
}

export async function gesHandler(req: VercelRequest, res: VercelResponse, session: SessionContext) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  const role = normalizeRole(session.sector || session.role, session.isAdmin);
  if (role !== 'gestor') {
    return res.status(403).json({ ok: false, error: 'O GES é o agente da Gestão. Seu login é de outro setor.' });
  }
  const body = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}) as Record<string, unknown>;
  const actor = { name: session.name || session.email, sector: role };

  if (body.action === 'decision' || body.action === 'apply-suggestion') {
    const suggestion = (body.suggestion || {}) as GesSuggestion;
    const act = suggestion.action;
    if (body.action === 'apply-suggestion') {
      if (!act?.osId || !['priority', 'note'].includes(act.type)) {
        return res.status(400).json({ ok: false, error: 'Essa sugestão não tem ação executável; ela é só orientação.' });
      }
      const result = await moveOs(session.workshopId, {
        id: act.osId, action: 'note', reason: clean(act.note, 300),
        priority: act.type === 'priority' ? act.priority : undefined,
      }, actor);
      if (!result.os) return res.status(result.status).json({ ok: false, error: result.error });
      return res.status(200).json({ ok: true, applied: true, plate: result.os.plate, priority: result.os.priority });
    }
    const decision = clean(body.decision, 20);
    const label = decision === 'approved' ? 'aprovou' : decision === 'adjusted' ? 'ajustou' : 'recusou';
    let recorded = false;
    if (act?.osId) {
      recorded = await appendOsHistory(session.workshopId, act.osId, actor,
        `Gestor ${label} sugestão do GES: ${clean(suggestion.title, 160)}`,
        clean(body.note, 300) || undefined).catch(() => false);
    }
    return res.status(200).json({ ok: true, recorded });
  }

  const items = await listOsFlow(session.workshopId);
  const indicators = computeGesIndicators(items);
  const suggestions = gesSuggestions(items, indicators);
  const base = { summary: fallbackSummary(indicators), bottleneck: indicators.gargalo };
  const text = clean(body.text, 2000);
  const adjustment = clean(body.adjustment, 500);
  const prompt = [
    'Você é o GES, agente especialista da Gestão de uma oficina. Responda ao gestor em linguagem de dono, curto e direto.',
    'Use SOMENTE os indicadores calculados abaixo — NUNCA invente número, carro, valor ou prazo. Sem dado, diga "ainda sem dados".',
    'Você não executa nada: devolve resumo e gargalo para o gestor Aprovar/Ajustar/Recusar as sugestões.',
    adjustment ? `Ajuste pedido pelo gestor sobre a versão anterior: "${adjustment}"` : '',
    text ? `O gestor perguntou/mandou: "${text}"` : 'O gestor pediu o resumo da oficina.',
    `Indicadores reais do sistema: ${JSON.stringify(indicators)}`,
    `Sugestões já calculadas (não invente outras ações): ${JSON.stringify(suggestions.map((s) => s.title))}`,
    'Retorne SOMENTE JSON: {"summary":"resumo curto respondendo ao gestor","bottleneck":"gargalo principal com a evidência dos números"}',
  ].filter(Boolean).join('\n');

  const parsed = await askGemini(prompt, mediaParts(body));
  if (!parsed) {
    return res.status(200).json({
      ok: true, ai: false,
      source: 'GES sem IA — resumo calculado dos dados do sistema',
      draft: { ...base, suggestions }, indicators,
    });
  }
  return res.status(200).json({
    ok: true, ai: true, source: 'GES — rascunho para aprovar',
    draft: {
      summary: clean(parsed.summary, 900) || base.summary,
      bottleneck: clean(parsed.bottleneck, 600) || base.bottleneck,
      suggestions,
    },
    indicators,
  });
}
