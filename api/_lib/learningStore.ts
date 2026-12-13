/**
 * Memória da oficina — casos fechados que ensinam o próximo diagnóstico.
 * Sem dados pessoais: só carro, sintoma, código, causa real e solução.
 */
import { isPostgresEnabled, query } from './pg.js';
import { DEFAULT_WORKSHOP_ID, ensurePlatformSchema, requireWorkshopId } from './platformStore.js';
import { recordPlatformCase } from './platformKnowledgeStore.js';
import { reverseStats } from './reverseLogisticsStore.js';
import { videoStats } from './videoStore.js';

export type LearningCase = {
  id: string;
  workshopId: string;
  make?: string;
  model?: string;
  year?: string;
  engine?: string;
  symptom?: string;
  dtcCodes: string[];
  realCause: string;
  solution?: string;
  costBrl?: number;
  timeText?: string;
  returned: boolean;
  partsTotal?: number;
  partsCondemned?: number;
  partsWithProof?: number;
  proofResolved?: boolean | null;
  oldPartRegistered?: boolean;
  createdAt: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __henizaLearning: LearningCase[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaLearningSchema: boolean | undefined;
}

function mem(): LearningCase[] {
  if (!global.__henizaLearning) global.__henizaLearning = [];
  return global.__henizaLearning;
}

async function ensureSchema(): Promise<boolean> {
  if (!isPostgresEnabled()) {
    await ensurePlatformSchema();
    return false;
  }
  if (global.__henizaLearningSchema) return ensurePlatformSchema();
  await query(`
    CREATE TABLE IF NOT EXISTS heniza_learning_cases (
      id TEXT NOT NULL,
      make TEXT, model TEXT, year TEXT, engine TEXT,
      symptom TEXT, dtc_codes TEXT[] NOT NULL DEFAULT '{}',
      real_cause TEXT NOT NULL, solution TEXT,
      cost_brl NUMERIC, time_text TEXT,
      returned BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      workshop_id TEXT NOT NULL DEFAULT '${DEFAULT_WORKSHOP_ID}',
      PRIMARY KEY (workshop_id, id)
    );
    ALTER TABLE heniza_learning_cases ADD COLUMN IF NOT EXISTS parts_total INT;
    ALTER TABLE heniza_learning_cases ADD COLUMN IF NOT EXISTS parts_condemned INT;
    ALTER TABLE heniza_learning_cases ADD COLUMN IF NOT EXISTS parts_with_proof INT;
    ALTER TABLE heniza_learning_cases ADD COLUMN IF NOT EXISTS proof_resolved BOOLEAN;
    ALTER TABLE heniza_learning_cases ADD COLUMN IF NOT EXISTS old_part_registered BOOLEAN;
    CREATE INDEX IF NOT EXISTS idx_learning_created ON heniza_learning_cases (created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_learning_model ON heniza_learning_cases (lower(model));
  `);
  global.__henizaLearningSchema = true;
  return ensurePlatformSchema();
}

function fromDb(r: Record<string, unknown>): LearningCase {
  return {
    id: String(r.id),
    workshopId: r.workshop_id ? String(r.workshop_id) : DEFAULT_WORKSHOP_ID,
    make: r.make ? String(r.make) : undefined,
    model: r.model ? String(r.model) : undefined,
    year: r.year ? String(r.year) : undefined,
    engine: r.engine ? String(r.engine) : undefined,
    symptom: r.symptom ? String(r.symptom) : undefined,
    dtcCodes: Array.isArray(r.dtc_codes) ? r.dtc_codes.map(String) : [],
    realCause: String(r.real_cause || ''),
    solution: r.solution ? String(r.solution) : undefined,
    costBrl: r.cost_brl != null ? Number(r.cost_brl) : undefined,
    timeText: r.time_text ? String(r.time_text) : undefined,
    returned: Boolean(r.returned),
    partsTotal: r.parts_total != null ? Number(r.parts_total) : undefined,
    partsCondemned: r.parts_condemned != null ? Number(r.parts_condemned) : undefined,
    partsWithProof: r.parts_with_proof != null ? Number(r.parts_with_proof) : undefined,
    proofResolved: r.proof_resolved == null ? null : Boolean(r.proof_resolved),
    oldPartRegistered: r.old_part_registered == null ? undefined : Boolean(r.old_part_registered),
    createdAt: new Date(r.created_at as string).toISOString(),
  };
}

export function extractDtc(text?: string): string[] {
  const found = String(text || '').toUpperCase().match(/\b[PCBU]\d{4}\b/g) || [];
  return Array.from(new Set(found)).slice(0, 6);
}

const clean = (v: unknown, max = 300) => String(v || '').trim().slice(0, max) || undefined;

export async function closeLearningCase(
  workshopId: string,
  input: Record<string, unknown>
): Promise<LearningCase | null> {
  const wid = requireWorkshopId(workshopId);
  const realCause = clean(input.realCause, 200);
  if (!realCause) return null;
  const item: LearningCase = {
    id: `caso-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    workshopId: wid,
    make: clean(input.make, 60),
    model: clean(input.model, 80),
    year: clean(input.year, 10),
    engine: clean(input.engine, 60),
    symptom: clean(input.symptom, 500),
    dtcCodes: Array.from(new Set([
      ...(Array.isArray(input.dtcCodes) ? input.dtcCodes.map((c) => String(c).toUpperCase()) : []),
      ...extractDtc(String(input.symptom || '')),
    ])).filter((c) => /^[PCBU]\d{4}$/.test(c)).slice(0, 6),
    realCause,
    solution: clean(input.solution, 300),
    costBrl: input.costBrl != null && input.costBrl !== '' ? Number(input.costBrl) : undefined,
    timeText: clean(input.timeText, 60),
    returned: Boolean(input.returned),
    ...(() => {
      const pp = (input.partProof || {}) as Record<string, unknown>;
      const num = (v: unknown) => (v != null && v !== '' && Number.isFinite(Number(v)) ? Math.max(0, Math.round(Number(v))) : undefined);
      return {
        partsTotal: num(pp.total),
        partsCondemned: num(pp.condemned),
        partsWithProof: num(pp.withProof ?? pp.condemned),
        proofResolved: pp.resolved == null ? null : Boolean(pp.resolved),
        oldPartRegistered: pp.oldRegistered == null ? undefined : Boolean(pp.oldRegistered),
      };
    })(),
    createdAt: new Date().toISOString(),
  };
  if (isPostgresEnabled()) {
    await ensureSchema();
    const r = await query(
      `INSERT INTO heniza_learning_cases (id,make,model,year,engine,symptom,dtc_codes,real_cause,solution,cost_brl,time_text,returned,parts_total,parts_condemned,parts_with_proof,proof_resolved,old_part_registered,workshop_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) RETURNING *`,
      [item.id, item.make || null, item.model || null, item.year || null, item.engine || null,
       item.symptom || null, item.dtcCodes, item.realCause, item.solution || null,
       item.costBrl ?? null, item.timeText || null, item.returned,
       item.partsTotal ?? null, item.partsCondemned ?? null, item.partsWithProof ?? null,
       item.proofResolved ?? null, item.oldPartRegistered ?? null, item.workshopId]
    );
    if (r?.rows?.[0]) {
      const saved = fromDb(r.rows[0] as Record<string, unknown>);
      // Base da plataforma: cópia anonimizada se a oficina consentiu.
      await recordPlatformCase(wid, saved);
      return saved;
    }
  }
  mem().unshift(item);
  await recordPlatformCase(wid, item);
  return item;
}

export async function markReturned(
  workshopId: string,
  id: string,
  returned: boolean
): Promise<boolean> {
  const wid = requireWorkshopId(workshopId);
  if (isPostgresEnabled()) {
    await ensureSchema();
    const r = await query(
      `UPDATE heniza_learning_cases SET returned=$3 WHERE workshop_id=$1 AND id=$2`,
      [wid, id, returned]
    );
    if (r) return (r.rowCount || 0) > 0;
  }
  const found = mem().find(
    (c) => c.id === id && (c.workshopId || DEFAULT_WORKSHOP_ID) === wid
  );
  if (found) found.returned = returned;
  return Boolean(found);
}

async function allCases(workshopId: string, limit = 500): Promise<LearningCase[]> {
  const wid = requireWorkshopId(workshopId);
  if (isPostgresEnabled()) {
    await ensureSchema();
    const r = await query(
      `SELECT * FROM heniza_learning_cases WHERE workshop_id=$1 ORDER BY created_at DESC LIMIT $2`,
      [wid, limit]
    );
    if (r) return r.rows.map((row) => fromDb(row as Record<string, unknown>));
  }
  return mem()
    .filter((c) => (c.workshopId || DEFAULT_WORKSHOP_ID) === wid)
    .slice(0, limit);
}

const norm = (s?: string) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export type ShopMemory = {
  totalCases: number;
  similarCount: number;
  headline: string;
  causes: { cause: string; count: number }[];
  returnedCount: number;
};

export async function shopMemoryFor(
  workshopId: string,
  input: { make?: string; model?: string; description?: string }
): Promise<ShopMemory> {
  const cases = await allCases(workshopId);
  const codes = extractDtc(input.description);
  const modelKey = norm(input.model).split(/\s+/)[0];
  const words = norm(input.description).split(/[^a-z0-9]+/).filter((w) => w.length >= 5);
  const similar = cases.filter((c) => {
    const sameCode = codes.length > 0 && c.dtcCodes.some((code) => codes.includes(code));
    const sameModel = Boolean(modelKey) && norm(c.model).includes(modelKey);
    const sameSymptom = words.some((w) => norm(c.symptom).includes(w));
    return sameCode || (sameModel && sameSymptom) || (codes.length === 0 && sameModel);
  });
  const byCause = new Map<string, number>();
  for (const c of similar) byCause.set(c.realCause, (byCause.get(c.realCause) || 0) + 1);
  const causes = Array.from(byCause.entries())
    .map(([cause, count]) => ({ cause, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);
  const headline = similar.length === 0
    ? cases.length === 0
      ? 'A oficina ainda não fechou nenhum caso aqui. Feche o primeiro em "O que era de verdade?" e o próximo diagnóstico já aprende com ele.'
      : `Ainda aprendendo: ${cases.length} ${cases.length === 1 ? 'caso fechado' : 'casos fechados'}, nenhum parecido com este ainda.`
    : `Na sua oficina: ${similar.length} ${similar.length === 1 ? 'caso parecido' : 'casos parecidos'} — ` +
      causes.map((c) => `${c.count} ${c.count === 1 ? 'era' : 'eram'} ${c.cause.toLowerCase()}`).join(', ') + '.';
  return {
    totalCases: cases.length,
    similarCount: similar.length,
    headline,
    causes,
    returnedCount: similar.filter((c) => c.returned).length,
  };
}

export function formatMemoryForPrompt(memory: ShopMemory): string {
  if (memory.similarCount === 0) return '';
  return [
    'MEMÓRIA DESTA OFICINA (casos reais fechados aqui, causa confirmada no carro):',
    `- ${memory.headline}`,
    memory.returnedCount > 0
      ? `- Atenção: ${memory.returnedCount} desses casos voltaram depois (retorno/garantia). Priorize causa raiz e teste que evita retorno.`
      : '- Nenhum desses casos voltou depois.',
    'Use isso para ORDENAR causas e testes: o que mais se confirmou aqui vem primeiro, mas confirme no carro antes de condenar peça. Não cite cliente nem placa.',
  ].join('\n');
}

export async function learningStats(workshopId: string) {
  const wid = requireWorkshopId(workshopId);
  const cases = await allCases(wid);
  const countBy = (key: (c: LearningCase) => string[]) => {
    const map = new Map<string, number>();
    for (const c of cases) for (const k of key(c)) if (k) map.set(k, (map.get(k) || 0) + 1);
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count).slice(0, 6);
  };
  const returned = cases.filter((c) => c.returned).length;
  const proofCases = cases.filter((c) => (c.partsTotal || 0) > 0);
  const partsTotal = proofCases.reduce((sum, c) => sum + (c.partsTotal || 0), 0);
  const partsWithProof = proofCases.reduce((sum, c) => sum + (c.partsWithProof || 0), 0);
  const proofKnown = cases.filter((c) => c.proofResolved != null && (c.partsWithProof || 0) > 0);
  const proofHits = proofKnown.filter((c) => c.proofResolved).length;
  return {
    totalCases: cases.length,
    returnedCount: returned,
    returnRate: cases.length ? Math.round((returned / cases.length) * 100) : 0,
    partsTotal,
    partsWithProof,
    proofRate: partsTotal ? Math.round((partsWithProof / partsTotal) * 100) : null,
    proofAccuracy: proofKnown.length ? Math.round((proofHits / proofKnown.length) * 100) : null,
    proofKnownCount: proofKnown.length,
    topCodes: countBy((c) => c.dtcCodes),
    topCauses: countBy((c) => [c.realCause]),
    reverse: await reverseStats(wid).catch(() => null),
    videos: await videoStats(wid).catch(() => null),
    recent: cases.slice(0, 8),
    postgres: isPostgresEnabled(),
  };
}
