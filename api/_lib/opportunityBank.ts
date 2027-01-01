import type { VercelRequest, VercelResponse } from '@vercel/node';
import { isPostgresEnabled, query } from './pg.js';

/**
 * HENIZA EDUCA — Banco Integrado de Oportunidades (Fase 1 da expansão,
 * autorizada pelo Tael em 2027-01-01).
 *
 * Não é um banco novo: é a evolução do banco de desejo que já existia
 * (heniza_educa_waitlist, no mesmo Postgres/Neon gratuito). Cada desejo
 * vira um registro de oportunidade com tipo, país/região, idioma, origem,
 * etapa (sinal → oportunidade), evidência, confiança, privacidade e
 * competências (tags reutilizáveis). A triagem é humana, no Portal
 * administrador, com motivo registrado e trilha de auditoria.
 * Nada aqui cria curso sozinho, promete emprego ou vende o que não
 * está pronto: sugestão é sinal, não demanda comprovada.
 */

export const OPPORTUNITY_STAGES = [
  'signal', 'investigation', 'hypothesis', 'experiment',
  'validation', 'training', 'opportunity', 'rejected',
] as const;
export type OpportunityStage = (typeof OPPORTUNITY_STAGES)[number];

export const OPPORTUNITY_STAGE_LABELS: Record<OpportunityStage, string> = {
  signal: 'Sinal recebido',
  investigation: 'Em investigação',
  hypothesis: 'Hipótese',
  experiment: 'Experimento / piloto',
  validation: 'Em validação',
  training: 'Formação aprovada',
  opportunity: 'Oportunidade ativa',
  rejected: 'Recusado (com motivo)',
};

export const OPPORTUNITY_TYPES = [
  'learning_desire', 'occupation', 'practical_trade', 'task', 'competency',
  'employer_demand', 'job_opportunity', 'business_problem', 'training_gap',
  'research_signal',
] as const;

/** Competências reutilizáveis por tema do banco de desejo (tags). */
export const COMPETENCY_TAGS: Record<string, string[]> = {
  'joalheria-ourives': ['joalheria', 'ourivesaria', 'reparo', 'ateliê próprio'],
  'relojoaria': ['relojoaria', 'mecânica fina', 'reparo'],
  'chaveiro': ['chaveiro', 'fechaduras', 'serviço local'],
  'vidraceiro': ['vidraceiro', 'instalação', 'serviço local'],
  'serralheiro': ['serralheria', 'solda', 'orçamento'],
  'tecnico-celular': ['manutenção de celular', 'diagnóstico', 'reparo'],
  'eletroeletronicos': ['eletrônica', 'diagnóstico', 'reparo'],
  'culinaria-empresarial': ['culinária', 'gestão de cozinha', 'custos'],
  'cuidador-animais': ['cuidados com animais', 'atendimento'],
  'cuidador-criancas': ['cuidados com crianças', 'segurança'],
  'cuidador-idosos': ['cuidados com idosos', 'segurança', 'atendimento'],
  'funilaria-pintura-autos-caminhoes': ['funilaria', 'pintura automotiva', 'reparação automotiva'],
  'pedreiro': ['construção', 'orçamento', 'obra'],
  'marceneiro': ['marcenaria', 'móvel sob medida', 'orçamento'],
  'churrasqueiro': ['culinária', 'eventos'],
  'eletricista': ['elétrica predial', 'segurança', 'manutenção'],
  'encanador': ['hidráulica', 'manutenção', 'serviço local'],
  'ar-condicionado': ['climatização', 'instalação', 'manutenção'],
  'energia-solar': ['energia solar', 'instalação', 'elétrica'],
  'estetica-automotiva': ['estética automotiva', 'polimento', 'atendimento'],
  'barbeiro': ['barbearia', 'atendimento', 'negócio próprio'],
  'instagram-para-oficina': ['instagram', 'marketing local', 'oficina', 'whatsapp'],
  'instagram-para-clinica-beleza': ['instagram', 'marketing local', 'clínica', 'whatsapp'],
  'instagram-para-loja-comercio': ['instagram', 'marketing local', 'comércio', 'whatsapp'],
  'tiktok-para-negocios-locais': ['tiktok', 'vídeo curto', 'marketing local'],
  'tiktok-para-oficina-estetica-automotiva': ['tiktok', 'vídeo curto', 'oficina'],
  'facebook-para-negocios-locais': ['facebook', 'marketing local', 'anúncio local'],
  'videogame-minecraft': ['minecraft', 'jogos', 'construção'],
  'videogame-efootball': ['efootball', 'jogos', 'tática'],
  'videogame-gran-turismo': ['gran turismo', 'jogos', 'pilotagem'],
  'youtube-para-negocios': ['youtube', 'vídeo', 'marketing'],
  'edicao-de-video-celular': ['edição de vídeo', 'celular', 'conteúdo'],
  'excel-para-trabalho-e-negocios': ['excel', 'planilhas', 'gestão'],
  'ingles-para-trabalho-e-viagem': ['inglês', 'comunicação'],
  'vendas-e-atendimento-no-whatsapp': ['vendas', 'whatsapp', 'atendimento'],
  'fotografia-com-celular-para-negocios': ['fotografia', 'celular', 'marketing'],
  'drone-pilotagem-e-filmagem': ['drone', 'filmagem', 'segurança'],
  'ia-para-oficios': ['inteligência artificial aplicada', 'automação', 'atendimento'],
  'robotica-aplicada': ['robótica', 'automação', 'sensores'],
  'impressao-3d': ['impressão 3d', 'modelagem', 'produção'],
  'manutencao-veiculos-eletricos': ['veículos elétricos', 'baterias', 'alta tensão', 'diagnóstico'],
  'cuidador-digital': ['cuidados digitais', 'inclusão digital', 'segurança'],
  'agro-urbano': ['agro urbano', 'horta', 'produção de alimento'],
  'casa-inteligente': ['casa inteligente', 'automação', 'instalação'],
  'baterias-e-armazenamento-de-energia': ['baterias', 'energia', 'segurança'],
  'reciclagem-eletronica': ['reciclagem eletrônica', 'logística reversa', 'reparo'],
  'acessibilidade-digital': ['acessibilidade digital', 'inclusão'],
  'gestao-financeira-pessoal-familiar': ['gestão financeira', 'orçamento familiar'],
  'gestao-financeira-empresarial': ['gestão financeira', 'fluxo de caixa', 'empresa'],
  'infantil-4-6': ['educação infantil', 'psicomotricidade'],
  'fiscal-tributario-reforma': ['tributação', 'reforma tributária'],
};

export const competencyTagsFor = (courseId: string): string[] =>
  COMPETENCY_TAGS[courseId] || [];

declare global {
  // eslint-disable-next-line no-var
  var __henizaOpportunitySchema: boolean | undefined;
}

/**
 * Migração aditiva e idempotente sobre a tabela existente: só adiciona
 * colunas e a trilha de auditoria. Não apaga nem substitui registro.
 */
export async function ensureOpportunitySchema(): Promise<boolean> {
  if (!isPostgresEnabled()) return false;
  if (global.__henizaOpportunitySchema) return true;
  const result = await query(`
    CREATE TABLE IF NOT EXISTS heniza_educa_waitlist (
      email TEXT NOT NULL,
      course_id TEXT NOT NULL,
      consent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      source TEXT NOT NULL DEFAULT 'introducao-gratuita',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (email, course_id)
    );
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS whatsapp TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS record_type TEXT NOT NULL DEFAULT 'learning_desire';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS country TEXT NOT NULL DEFAULT 'BR';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS region TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS language TEXT NOT NULL DEFAULT 'pt-BR';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS stage TEXT NOT NULL DEFAULT 'signal';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS evidence TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS confidence TEXT NOT NULL DEFAULT 'baixa';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS privacy_level TEXT NOT NULL DEFAULT 'privado';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS competency_tags TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS triage_reason TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS triaged_by TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS triaged_at TIMESTAMPTZ;
    CREATE INDEX IF NOT EXISTS heniza_educa_waitlist_stage_idx
      ON heniza_educa_waitlist (stage, course_id);
    CREATE TABLE IF NOT EXISTS heniza_opportunity_audit (
      id BIGSERIAL PRIMARY KEY,
      course_id TEXT NOT NULL,
      from_stage TEXT NOT NULL DEFAULT '',
      to_stage TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT '',
      evidence TEXT NOT NULL DEFAULT '',
      confidence TEXT NOT NULL DEFAULT '',
      competency_tags TEXT NOT NULL DEFAULT '',
      decided_by TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS heniza_opportunity_audit_course_idx
      ON heniza_opportunity_audit (course_id, created_at DESC);
  `);
  if (result) global.__henizaOpportunitySchema = true;
  return Boolean(result);
}

function parseBody(req: VercelRequest): Record<string, unknown> {
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body) as Record<string, unknown>; } catch { return {}; }
  }
  return (req.body || {}) as Record<string, unknown>;
}

const cleanTags = (value: unknown): string =>
  String(value || '')
    .split(',')
    .map((t) => t.trim().toLowerCase().slice(0, 60))
    .filter(Boolean)
    .slice(0, 12)
    .join(', ');

/**
 * Triagem no administrador: agrupa os sinais por tema (course_id),
 * mostra contagem, etapa, evidência, confiança e competências.
 * Só a sessão administradora chega aqui (conferido em api/misc.ts).
 */
export async function opportunitiesHandler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  if (!(await ensureOpportunitySchema())) {
    return res.status(503).json({ ok: false, error: 'Banco de oportunidades temporariamente indisponível.' });
  }
  const grouped = await query(
    `SELECT course_id,
            COUNT(*)::int AS signals,
            COUNT(DISTINCT email)::int AS people,
            MAX(stage) AS stage,
            MAX(evidence) AS evidence,
            MAX(confidence) AS confidence,
            MAX(competency_tags) AS competency_tags,
            MAX(triage_reason) AS triage_reason,
            MAX(triaged_by) AS triaged_by,
            MAX(triaged_at) AS triaged_at,
            MIN(created_at) AS first_at,
            MAX(created_at) AS last_at,
            STRING_AGG(DISTINCT source, ', ') AS sources
     FROM heniza_educa_waitlist
     GROUP BY course_id
     ORDER BY signals DESC, last_at DESC
     LIMIT 200`,
  );
  const audit = await query(
    `SELECT course_id, from_stage, to_stage, reason, decided_by, created_at
     FROM heniza_opportunity_audit ORDER BY created_at DESC LIMIT 50`,
  );
  const opportunities = (grouped?.rows || []).map((r) => {
    const courseId = String(r.course_id);
    const storedTags = cleanTags(r.competency_tags);
    return {
      courseId,
      signals: Number(r.signals || 0),
      people: Number(r.people || 0),
      stage: String(r.stage || 'signal'),
      stageLabel: OPPORTUNITY_STAGE_LABELS[String(r.stage || 'signal') as OpportunityStage] || String(r.stage || 'signal'),
      evidence: String(r.evidence || ''),
      confidence: String(r.confidence || 'baixa'),
      competencyTags: storedTags || competencyTagsFor(courseId).join(', '),
      triageReason: String(r.triage_reason || ''),
      triagedBy: String(r.triaged_by || ''),
      triagedAt: r.triaged_at ? new Date(r.triaged_at as string).toISOString() : '',
      firstAt: r.first_at ? new Date(r.first_at as string).toISOString() : '',
      lastAt: r.last_at ? new Date(r.last_at as string).toISOString() : '',
      sources: String(r.sources || ''),
    };
  });
  const byStage: Record<string, number> = {};
  for (const o of opportunities) byStage[o.stage] = (byStage[o.stage] || 0) + 1;
  return res.status(200).json({
    ok: true,
    stages: OPPORTUNITY_STAGES.map((id) => ({ id, label: OPPORTUNITY_STAGE_LABELS[id] })),
    byStage,
    opportunities,
    audit: (audit?.rows || []).map((r) => ({
      courseId: String(r.course_id),
      fromStage: String(r.from_stage || ''),
      toStage: String(r.to_stage || ''),
      reason: String(r.reason || ''),
      decidedBy: String(r.decided_by || ''),
      createdAt: r.created_at ? new Date(r.created_at as string).toISOString() : '',
    })),
  });
}

/**
 * Decisão humana de triagem: muda a etapa de todos os sinais do tema,
 * exige motivo para recusar ou aprovar formação/oportunidade e grava
 * a decisão na trilha de auditoria. Nada libera venda sozinho.
 */
export async function opportunityTriageHandler(
  req: VercelRequest,
  res: VercelResponse,
  decidedBy: string,
) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  const body = parseBody(req);
  const courseId = String(body.courseId || '').trim().slice(0, 120);
  const stage = String(body.stage || '') as OpportunityStage;
  const reason = String(body.reason || '').trim().slice(0, 600);
  const evidence = String(body.evidence || '').trim().slice(0, 1000);
  const confidence = ['baixa', 'media', 'alta'].includes(String(body.confidence || ''))
    ? String(body.confidence) : 'baixa';
  const tags = cleanTags(body.competencyTags) || competencyTagsFor(courseId).join(', ');
  if (!courseId) return res.status(400).json({ ok: false, error: 'Informe o tema da triagem.' });
  if (!(OPPORTUNITY_STAGES as readonly string[]).includes(stage)) {
    return res.status(400).json({ ok: false, error: 'Etapa inválida.' });
  }
  if (['rejected', 'training', 'opportunity'].includes(stage) && !reason) {
    return res.status(400).json({
      ok: false,
      error: 'Registre o motivo: recusar ou aprovar formação/oportunidade exige justificativa.',
    });
  }
  if (!(await ensureOpportunitySchema())) {
    return res.status(503).json({ ok: false, error: 'Banco de oportunidades temporariamente indisponível. Nada mudou.' });
  }
  const current = await query(
    `SELECT MAX(stage) AS stage, COUNT(*)::int AS n FROM heniza_educa_waitlist WHERE course_id = $1`,
    [courseId],
  );
  if (!current?.rows[0] || Number(current.rows[0].n || 0) === 0) {
    return res.status(404).json({ ok: false, error: 'Nenhum sinal registrado para este tema ainda.' });
  }
  const fromStage = String(current.rows[0].stage || 'signal');
  const updated = await query(
    `UPDATE heniza_educa_waitlist
     SET stage = $2, evidence = $3, confidence = $4, competency_tags = $5,
         triage_reason = $6, triaged_by = $7, triaged_at = NOW(), updated_at = NOW()
     WHERE course_id = $1
     RETURNING course_id`,
    [courseId, stage, evidence, confidence, tags, reason, decidedBy.slice(0, 160)],
  );
  if (!updated?.rows[0]) {
    return res.status(503).json({ ok: false, error: 'Não deu para registrar agora. Nada mudou.' });
  }
  await query(
    `INSERT INTO heniza_opportunity_audit
       (course_id, from_stage, to_stage, reason, evidence, confidence, competency_tags, decided_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [courseId, fromStage, stage, reason, evidence, confidence, tags, decidedBy.slice(0, 160)],
  );
  return res.status(200).json({
    ok: true,
    message: `Triagem registrada: ${courseId} → ${OPPORTUNITY_STAGE_LABELS[stage]}. Nada foi liberado para venda por esta decisão.`,
  });
}
