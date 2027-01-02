import type { VercelRequest, VercelResponse } from '@vercel/node';
import { isPostgresEnabled, query } from './pg.js';
import { radarConfirmationEmail, sendEducaEmail } from './educaEmail.js';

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
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS organization_name TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS organization_segment TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS contact_role TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS demand_kind TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS demand_details TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS headcount INT NOT NULL DEFAULT 0;
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS moderation_status TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS moderation_reason TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS moderated_by TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS moderated_at TIMESTAMPTZ;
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
    ALTER TABLE heniza_opportunity_audit ADD COLUMN IF NOT EXISTS record_email TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS title TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS evidence_url TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS connection_status TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS connection_reason TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS connection_by TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS connection_at TIMESTAMPTZ;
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
     WHERE record_type = 'learning_desire'
     GROUP BY course_id
     ORDER BY signals DESC, last_at DESC
     LIMIT 200`,
  );
  const demands = await query(
    `SELECT email, course_id, name, whatsapp, organization_name, organization_segment,
            contact_role, region, demand_kind, demand_details, headcount,
            competency_tags, moderation_status, moderation_reason, moderated_by,
            moderated_at, stage, connection_status, connection_reason, connection_by, connection_at, created_at, updated_at
     FROM heniza_educa_waitlist
     WHERE record_type = 'employer_demand'
     ORDER BY CASE moderation_status WHEN 'pending' THEN 0 WHEN 'needs_info' THEN 1 ELSE 2 END,
              created_at DESC
     LIMIT 200`,
  );
  const radar = await query(
    `SELECT email, course_id, name, title, description, record_type, country, region,
            language, source, evidence, evidence_url, confidence, competency_tags,
            stage, created_at, updated_at
     FROM heniza_educa_waitlist
     WHERE record_type IN ('research_signal','occupation','practical_trade','task','competency','business_problem','training_gap')
     ORDER BY created_at DESC LIMIT 200`,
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
  const radarSignals = (radar?.rows || []).map((r) => ({
    email: String(r.email), courseId: String(r.course_id), name: String(r.name || ''),
    title: String(r.title || r.course_id), description: String(r.description || ''),
    recordType: String(r.record_type || 'research_signal'),
    recordTypeLabel: RADAR_TYPES[String(r.record_type || 'research_signal')] || String(r.record_type || ''),
    country: String(r.country || 'BR'), region: String(r.region || ''),
    language: String(r.language || 'pt-BR'), source: String(r.source || ''),
    evidence: String(r.evidence || ''), evidenceUrl: String(r.evidence_url || ''),
    confidence: String(r.confidence || 'baixa'), competencyTags: String(r.competency_tags || ''),
    stage: String(r.stage || 'signal'),
    stageLabel: OPPORTUNITY_STAGE_LABELS[String(r.stage || 'signal') as OpportunityStage] || String(r.stage || 'signal'),
    createdAt: r.created_at ? new Date(r.created_at as string).toISOString() : '',
    updatedAt: r.updated_at ? new Date(r.updated_at as string).toISOString() : '',
  }));
  const labItems = opportunities.filter((o) => ['experiment','validation','training'].includes(o.stage));
  const verifiedDemands = (demands?.rows || []).filter((r) => String(r.moderation_status) === 'verified');
  const tagSet = (v: unknown) => new Set(cleanTags(v).split(',').map((x) => x.trim()).filter(Boolean));
  const connectionSuggestions = verifiedDemands.flatMap((d) => {
    const demandTags = tagSet(d.competency_tags);
    return opportunities.map((o) => {
      const overlap = [...tagSet(o.competencyTags)].filter((tag) => demandTags.has(tag));
      return overlap.length ? {
        employerEmail: String(d.email), employerCourseId: String(d.course_id),
        organizationName: String(d.organization_name || ''), region: String(d.region || ''),
        demandKindLabel: EMPLOYER_DEMAND_KINDS[String(d.demand_kind || '')] || String(d.demand_kind || ''),
        themeCourseId: o.courseId, people: o.people, signals: o.signals,
        stage: o.stage, stageLabel: o.stageLabel, overlapTags: overlap.join(', '),
        score: overlap.length, connectionStatus: String(d.connection_status || ''),
        connectionReason: String(d.connection_reason || ''),
      } : null;
    }).filter(Boolean);
  }).sort((a, b) => Number(b?.score || 0) - Number(a?.score || 0)).slice(0, 100);
  const international = [...radarSignals, ...opportunities.map((o) => ({ country: 'BR', language: 'pt-BR' }))]
    .reduce<Record<string, number>>((acc, r) => {
      const key = `${r.country || 'BR'} · ${r.language || 'pt-BR'}`;
      acc[key] = (acc[key] || 0) + 1; return acc;
    }, {});
  return res.status(200).json({
    ok: true,
    stages: OPPORTUNITY_STAGES.map((id) => ({ id, label: OPPORTUNITY_STAGE_LABELS[id] })),
    byStage,
    opportunities,
    employerDemands: (demands?.rows || []).map((r) => ({
      email: String(r.email),
      courseId: String(r.course_id),
      contactName: String(r.name || ''),
      whatsapp: String(r.whatsapp || ''),
      organizationName: String(r.organization_name || ''),
      organizationSegment: String(r.organization_segment || ''),
      contactRole: String(r.contact_role || ''),
      region: String(r.region || ''),
      demandKind: String(r.demand_kind || ''),
      demandKindLabel: EMPLOYER_DEMAND_KINDS[String(r.demand_kind || '')] || String(r.demand_kind || ''),
      demandDetails: String(r.demand_details || ''),
      headcount: Number(r.headcount || 0),
      competencyTags: String(r.competency_tags || ''),
      moderationStatus: String(r.moderation_status || 'pending'),
      moderationStatusLabel: MODERATION_LABELS[String(r.moderation_status || 'pending')] || String(r.moderation_status || ''),
      moderationReason: String(r.moderation_reason || ''),
      moderatedBy: String(r.moderated_by || ''),
      moderatedAt: r.moderated_at ? new Date(r.moderated_at as string).toISOString() : '',
      stage: String(r.stage || 'signal'),
      connectionStatus: String(r.connection_status || ''),
      connectionReason: String(r.connection_reason || ''),
      connectionBy: String(r.connection_by || ''),
      connectionAt: r.connection_at ? new Date(r.connection_at as string).toISOString() : '',
      createdAt: r.created_at ? new Date(r.created_at as string).toISOString() : '',
      updatedAt: r.updated_at ? new Date(r.updated_at as string).toISOString() : '',
    })),
    radarSignals,
    labItems,
    connectionSuggestions,
    international: Object.entries(international).map(([label, count]) => ({ label, count })),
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
    `SELECT MAX(stage) AS stage, COUNT(*)::int AS n FROM heniza_educa_waitlist WHERE course_id = $1 AND record_type = 'learning_desire'`,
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
     WHERE course_id = $1 AND record_type = 'learning_desire'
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

/**
 * Portal empresarial mínimo (autorizado pelo Tael em 2027-01-01):
 * a empresa cadastra a DEMANDA (formação, lacuna, problema ou
 * dificuldade de contratar) no mesmo banco único, como registro
 * employer_demand. Não é vaga pública: nada aparece para aluno ou
 * candidato, nenhum contato é compartilhado e nenhuma conexão
 * acontece antes da verificação/moderação da HENIZA administradora.
 * Sem promessa de emprego, de candidato ou de contratação.
 */
export const EMPLOYER_DEMAND_KINDS: Record<string, string> = {
  formacao_equipe: 'Formação para a equipe atual',
  lacuna_treinamento: 'Lacuna de treinamento percebida',
  dificuldade_contratar: 'Dificuldade para contratar (sem vaga pública)',
  problema_negocio: 'Problema do negócio que pede capacitação',
};

export const MODERATION_LABELS: Record<string, string> = {
  pending: 'Aguardando verificação da HENIZA',
  needs_info: 'HENIZA pediu mais informação',
  verified: 'Verificada — liberada para conexão pela HENIZA',
  rejected: 'Recusada na moderação (com motivo)',
};

const slugify = (value: string): string =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

/** Cadastro público da demanda: grava privado e pendente. Nunca lista. */
export async function employerDemandHandler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  const body = parseBody(req);
  // Campo-armadilha: robô preenche, pessoa não vê. Responde como sucesso
  // sem gravar nada, para não ensinar o robô a contornar.
  if (String(body.website || '').trim()) {
    return res.status(200).json({ ok: true, message: 'Demanda recebida. A HENIZA vai verificar antes de qualquer conexão.' });
  }
  const organizationName = String(body.organizationName || '').trim().slice(0, 160);
  const organizationSegment = String(body.organizationSegment || '').trim().slice(0, 120);
  const contactName = String(body.contactName || '').trim().slice(0, 120);
  const contactRole = String(body.contactRole || '').trim().slice(0, 80);
  const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
  const whatsapp = String(body.whatsapp || '').trim().slice(0, 30);
  const region = String(body.region || '').trim().slice(0, 120);
  const demandKind = String(body.demandKind || '');
  const competencyTags = cleanTags(body.competencyTags);
  const demandDetails = String(body.demandDetails || '').trim().slice(0, 1500);
  const headcount = Math.max(0, Math.min(10000, Math.floor(Number(body.headcount || 0)) || 0));
  const consent = body.consent === true;

  if (!organizationName || !contactName) {
    return res.status(400).json({ ok: false, error: 'Informe o nome da empresa e o nome de quem está cadastrando.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, error: 'Informe um e-mail válido para a HENIZA responder.' });
  }
  if (whatsapp.replace(/\D/g, '').length < 10) {
    return res.status(400).json({ ok: false, error: 'Informe WhatsApp com DDD para a verificação.' });
  }
  if (!EMPLOYER_DEMAND_KINDS[demandKind]) {
    return res.status(400).json({ ok: false, error: 'Escolha o tipo de demanda.' });
  }
  if (!competencyTags) {
    return res.status(400).json({ ok: false, error: 'Informe as competências procuradas, separadas por vírgula.' });
  }
  if (demandDetails.length < 20) {
    return res.status(400).json({ ok: false, error: 'Descreva a demanda com um pouco mais de detalhe (mínimo 20 caracteres).' });
  }
  if (!consent) {
    return res.status(400).json({
      ok: false,
      error: 'Marque a autorização para a HENIZA verificar a demanda e responder pelo contato informado.',
    });
  }
  if (!(await ensureOpportunitySchema())) {
    return res.status(503).json({ ok: false, error: 'Cadastro temporariamente indisponível. Nada foi gravado; tente novamente depois.' });
  }
  // Uma demanda por contato+tema: reenviar atualiza e volta para
  // verificação (empresa verificada que muda a demanda é reverificada).
  const courseId = `empresa:${slugify(competencyTags.split(',')[0] || organizationSegment) || 'demanda'}`;
  const saved = await query(
    `INSERT INTO heniza_educa_waitlist
       (email, course_id, consent_at, source, name, whatsapp, record_type,
        country, region, language, stage, competency_tags, privacy_level,
        organization_name, organization_segment, contact_role, demand_kind,
        demand_details, headcount, moderation_status, moderation_reason,
        moderated_by, moderated_at)
     VALUES ($1, $2, NOW(), 'portal-empresa', $3, $4, 'employer_demand',
        'BR', $5, 'pt-BR', 'signal', $6, 'privado',
        $7, $8, $9, $10, $11, $12, 'pending', '', '', NULL)
     ON CONFLICT (email, course_id) DO UPDATE
       SET consent_at = NOW(), source = 'portal-empresa', updated_at = NOW(),
           name = EXCLUDED.name, whatsapp = EXCLUDED.whatsapp,
           record_type = 'employer_demand', region = EXCLUDED.region,
           stage = 'signal', competency_tags = EXCLUDED.competency_tags,
           privacy_level = 'privado',
           organization_name = EXCLUDED.organization_name,
           organization_segment = EXCLUDED.organization_segment,
           contact_role = EXCLUDED.contact_role,
           demand_kind = EXCLUDED.demand_kind,
           demand_details = EXCLUDED.demand_details,
           headcount = EXCLUDED.headcount,
           moderation_status = 'pending', moderation_reason = '',
           moderated_by = '', moderated_at = NULL
     RETURNING email, course_id`,
    [email, courseId, contactName, whatsapp, region, competencyTags,
     organizationName, organizationSegment, contactRole, demandKind,
     demandDetails, headcount],
  );
  if (!saved?.rows[0]) {
    return res.status(503).json({ ok: false, error: 'Não deu para gravar agora. Nada foi confirmado; tente novamente depois.' });
  }
  return res.status(200).json({
    ok: true,
    status: 'pending',
    message: 'Demanda recebida e guardada em privado. Ela não vira vaga pública: a HENIZA verifica a empresa primeiro e só depois, se fizer sentido, faz a conexão. Sem promessa de candidato ou contratação.',
  });
}

/**
 * Moderação da administradora: verificar/libera conexão, pedir mais
 * informação ou recusar — sempre com motivo para pedir/recusar e
 * trilha de auditoria. Só sessão platformAdmin chega aqui (misc.ts).
 */
export async function employerModerationHandler(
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
  const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
  const courseId = String(body.courseId || '').trim().slice(0, 120);
  const decision = String(body.decision || '');
  const reason = String(body.reason || '').trim().slice(0, 600);
  if (!email || !courseId) {
    return res.status(400).json({ ok: false, error: 'Informe qual demanda moderar.' });
  }
  if (!['verified', 'needs_info', 'rejected'].includes(decision)) {
    return res.status(400).json({ ok: false, error: 'Decisão inválida.' });
  }
  if (decision !== 'verified' && !reason) {
    return res.status(400).json({ ok: false, error: 'Registre o motivo: pedir informação ou recusar exige justificativa.' });
  }
  if (!(await ensureOpportunitySchema())) {
    return res.status(503).json({ ok: false, error: 'Banco temporariamente indisponível. Nada mudou.' });
  }
  const stage = decision === 'verified' ? 'opportunity'
    : decision === 'rejected' ? 'rejected' : 'investigation';
  const updated = await query(
    `UPDATE heniza_educa_waitlist
     SET moderation_status = $3, moderation_reason = $4, moderated_by = $5,
         moderated_at = NOW(), stage = $6, updated_at = NOW()
     WHERE email = $1 AND course_id = $2 AND record_type = 'employer_demand'
     RETURNING organization_name`,
    [email, courseId, decision, reason, decidedBy.slice(0, 160), stage],
  );
  if (!updated?.rows[0]) {
    return res.status(404).json({ ok: false, error: 'Demanda não encontrada. Nada mudou.' });
  }
  await query(
    `INSERT INTO heniza_opportunity_audit
       (course_id, record_email, from_stage, to_stage, reason, decided_by)
     VALUES ($1, $2, 'moderacao-empresa', $3, $4, $5)`,
    [courseId, email, decision, reason, decidedBy.slice(0, 160)],
  );
  const org = String(updated.rows[0].organization_name || 'Empresa');
  return res.status(200).json({
    ok: true,
    message: decision === 'verified'
      ? `${org} verificada: a HENIZA já pode fazer a conexão manualmente. Nada foi publicado.`
      : decision === 'needs_info'
        ? `${org}: pedido de mais informação registrado. Nenhuma conexão até verificar.`
        : `${org} recusada na moderação, com motivo registrado. Nada foi publicado.`,
  });
}


/**
 * Radar HENIZA: sinal de mercado/oportunidade entra no MESMO banco
 * único, com país/região/idioma original preservados. Sinal não é
 * demanda comprovada, não vira curso sozinho e não promete emprego.
 * Lab lê as etapas experiment/validation/training da triagem humana;
 * Conexões cruza demanda de empresa VERIFICADA com temas do banco de
 * desejo por competência, só no administrador, sem contato automático.
 */
export const RADAR_TYPES: Record<string, string> = {
  research_signal: 'Sinal de pesquisa / tendência',
  occupation: 'Ocupação ou profissão pouco atendida',
  practical_trade: 'Ofício prático',
  task: 'Atividade difícil de preencher',
  competency: 'Competência nova exigida',
  business_problem: 'Problema de empresa sem formação adequada',
  training_gap: 'Lacuna de treinamento',
};

export const RADAR_LANGUAGES: Record<string, string> = {
  'pt-BR': 'Português (Brasil)', es: 'Español', en: 'English',
};

export async function radarSignalHandler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  const body = parseBody(req);
  if (String(body.website || '').trim()) {
    return res.status(200).json({ ok: true, message: 'Sinal recebido. A HENIZA vai investigar antes de qualquer decisão.' });
  }
  const name = String(body.name || '').trim().slice(0, 120);
  const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
  const title = String(body.title || '').trim().slice(0, 160);
  const description = String(body.description || '').trim().slice(0, 1500);
  const recordType = String(body.recordType || 'research_signal');
  const country = String(body.country || 'BR').trim().toUpperCase().slice(0, 2);
  const region = String(body.region || '').trim().slice(0, 120);
  const language = RADAR_LANGUAGES[String(body.language || 'pt-BR')] ? String(body.language || 'pt-BR') : 'pt-BR';
  const competencyTags = cleanTags(body.competencyTags);
  const evidence = String(body.evidence || '').trim().slice(0, 1000);
  const evidenceUrl = String(body.evidenceUrl || '').trim().slice(0, 500);
  const consent = body.consent === true;
  if (!name || !title) return res.status(400).json({ ok: false, error: 'Informe seu nome e o título do sinal.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false, error: 'Informe um e-mail válido.' });
  if (!RADAR_TYPES[recordType]) return res.status(400).json({ ok: false, error: 'Escolha o tipo de sinal.' });
  if (!/^[A-Z]{2}$/.test(country)) return res.status(400).json({ ok: false, error: 'Informe o país (sigla de 2 letras, ex.: BR).' });
  if (description.length < 20) return res.status(400).json({ ok: false, error: 'Descreva o sinal com um pouco mais de detalhe (mínimo 20 caracteres).' });
  if (!competencyTags) return res.status(400).json({ ok: false, error: 'Informe as competências relacionadas, separadas por vírgula.' });
  if (evidenceUrl && !/^https?:\/\//i.test(evidenceUrl)) return res.status(400).json({ ok: false, error: 'A fonte precisa ser um link http(s) válido ou ficar em branco.' });
  if (!consent) return res.status(400).json({ ok: false, error: 'Marque a autorização para guardar o sinal e responder pelo e-mail informado.' });
  if (!(await ensureOpportunitySchema())) {
    return res.status(503).json({ ok: false, error: 'Radar temporariamente indisponível. Nada foi gravado; tente novamente depois.' });
  }
  const courseId = `radar:${slugify(title) || 'sinal'}`;
  const saved = await query(
    `INSERT INTO heniza_educa_waitlist
       (email, course_id, consent_at, source, name, record_type, country, region,
        language, stage, evidence, evidence_url, confidence, privacy_level,
        competency_tags, title, description)
     VALUES ($1,$2,NOW(),'radar-oportunidades',$3,$4,$5,$6,$7,'signal',$8,$9,'baixa','privado',$10,$11,$12)
     ON CONFLICT (email, course_id) DO UPDATE
       SET consent_at=NOW(), source='radar-oportunidades', updated_at=NOW(),
           name=EXCLUDED.name, record_type=EXCLUDED.record_type,
           country=EXCLUDED.country, region=EXCLUDED.region, language=EXCLUDED.language,
           stage='signal', evidence=EXCLUDED.evidence, evidence_url=EXCLUDED.evidence_url,
           confidence='baixa', privacy_level='privado',
           competency_tags=EXCLUDED.competency_tags, title=EXCLUDED.title,
           description=EXCLUDED.description
     RETURNING email, course_id`,
    [email, courseId, name, recordType, country, region, language, evidence, evidenceUrl, competencyTags, title, description],
  );
  if (!saved?.rows[0]) return res.status(503).json({ ok: false, error: 'Não deu para gravar agora. Nada foi confirmado; tente novamente depois.' });
  // Confirmação automática por e-mail (pedido do Tael, 2027-01-02),
  // no idioma original e sem promessa. Se falhar, o sinal continua
  // gravado e a tela avisa — nunca fingir que o e-mail saiu.
  const mail = radarConfirmationEmail(name, title, language);
  const emailed = await sendEducaEmail({ email, subject: mail.subject, text: mail.text });
  const confirmNote = emailed
    ? language === 'es'
      ? ` Enviamos la confirmación a ${email}; revisa la bandeja de entrada y el spam.`
      : language === 'en'
        ? ` We sent the confirmation to ${email}; check your inbox and spam folder.`
        : ` Enviamos a confirmação para ${email}; confira a caixa de entrada e o spam.`
    : language === 'es'
      ? ' La confirmación por correo no salió ahora, pero la señal quedó guardada; no hace falta enviarla de nuevo.'
      : language === 'en'
        ? ' The email confirmation did not go out now, but your signal is saved; no need to send it again.'
        : ' A confirmação por e-mail não saiu agora, mas o sinal ficou gravado; não precisa enviar de novo.';
  return res.status(200).json({
    ok: true, status: 'signal', emailed,
    message: 'Sinal recebido no Banco Integrado de Oportunidades, em privado e no idioma original. Ele entra como sinal para investigação — não é demanda comprovada, não vira curso sozinho e não promete emprego.' + confirmNote,
  });
}

/**
 * Conexões: decisão humana da administradora sobre uma sugestão
 * (demanda verificada × tema do banco). Aprovar só registra que a
 * HENIZA pode conectar manualmente; nenhum contato é enviado sozinho
 * e nenhuma vaga/emprego é prometido. Ajustar/recusar exigem motivo.
 */
export async function connectionDecisionHandler(req: VercelRequest, res: VercelResponse, decidedBy: string) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  const body = parseBody(req);
  const email = String(body.employerEmail || '').trim().toLowerCase().slice(0, 160);
  const courseId = String(body.employerCourseId || '').trim().slice(0, 120);
  const themeCourseId = String(body.themeCourseId || '').trim().slice(0, 120);
  const decision = String(body.decision || '');
  const reason = String(body.reason || '').trim().slice(0, 600);
  if (!email || !courseId || !themeCourseId) return res.status(400).json({ ok: false, error: 'Informe qual conexão decidir.' });
  if (!['approved','adjust','rejected'].includes(decision)) return res.status(400).json({ ok: false, error: 'Decisão inválida: use Aprovar, Ajustar ou Recusar.' });
  if (decision !== 'approved' && !reason) return res.status(400).json({ ok: false, error: 'Registre o motivo: ajustar ou recusar exige justificativa.' });
  if (!(await ensureOpportunitySchema())) return res.status(503).json({ ok: false, error: 'Banco temporariamente indisponível. Nada mudou.' });
  const updated = await query(
    `UPDATE heniza_educa_waitlist
     SET connection_status=$3, connection_reason=$4, connection_by=$5,
         connection_at=NOW(), updated_at=NOW()
     WHERE email=$1 AND course_id=$2 AND record_type='employer_demand'
       AND moderation_status='verified'
     RETURNING organization_name`,
    [email, courseId, decision, reason || `Conexão manual aprovada com o tema ${themeCourseId}`, decidedBy.slice(0,160)],
  );
  if (!updated?.rows[0]) return res.status(404).json({ ok: false, error: 'Demanda verificada não encontrada. Nada mudou — conexão só depois da verificação.' });
  await query(
    `INSERT INTO heniza_opportunity_audit (course_id, record_email, from_stage, to_stage, reason, decided_by)
     VALUES ($1,$2,'conexao-sugerida',$3,$4,$5)`,
    [themeCourseId, email, `connection-${decision}`, reason || `Tema ${themeCourseId}`, decidedBy.slice(0,160)],
  );
  const org = String(updated.rows[0].organization_name || 'Empresa');
  return res.status(200).json({
    ok: true,
    message: decision === 'approved'
      ? `${org}: conexão manual aprovada e registrada. Nenhum contato foi enviado sozinho e nenhuma vaga foi publicada.`
      : decision === 'adjust'
        ? `${org}: ajuste registrado. Nenhuma conexão até você aprovar.`
        : `${org}: conexão recusada, com motivo registrado. Nada foi publicado.`,
  });
}
