/**
 * Base de conhecimento da PLATAFORMA (propriedade HENIZA) — fonte de
 * educação/aprendizado do OficIA ("Escola").
 *
 * Ao fechar um caso, se a oficina consentiu (contributeAnonymous), grava
 * uma cópia ANONIMIZADA aqui: sem placa, sem cliente, sem oficina_id e
 * sem texto livre de sintoma. Fica só: marca/modelo/ano/motor genérico,
 * sistema, etiquetas de sintoma de vocabulário controlado, códigos DTC,
 * causa confirmada e solução (sanitizadas; se contiverem identificador,
 * a contribuição é descartada), prova da peça e se resolveu/voltou.
 *
 * O contributor_hash interno serve só para contar oficinas contribuindo
 * (nunca é exposto em leitura). Desligar o consentimento para de
 * contribuir daí em diante; agregados já anonimizados não são apagados,
 * pois não identificam oficina nem cliente.
 *
 * Leitura só em agregado: diagnóstico e lições exigem N>=3 casos
 * parecidos; abaixo disso nada é exposto (nem o número).
 */
import crypto from 'crypto';
import { isPostgresEnabled, query } from './pg.js';
import { ensurePlatformSchema, getWorkshop, requireWorkshopId } from './platformStore.js';

export const MIN_AGGREGATE_CASES = 3;

export type PlatformSystem =
  | 'eletrica' | 'injecao' | 'freio' | 'suspensao'
  | 'arrefecimento' | 'transmissao' | 'motor' | 'outros';

export const SYSTEM_LABELS: Record<PlatformSystem, string> = {
  eletrica: 'Elétrica',
  injecao: 'Injeção',
  freio: 'Freio',
  suspensao: 'Suspensão',
  arrefecimento: 'Arrefecimento',
  transmissao: 'Transmissão',
  motor: 'Motor',
  outros: 'Outros sistemas',
};
export const PLATFORM_SYSTEMS = Object.keys(SYSTEM_LABELS) as PlatformSystem[];

export type PlatformCase = {
  id: string;
  make?: string;
  model?: string;
  year?: string;
  engine?: string;
  system: PlatformSystem;
  symptomTags: string[];
  dtcCodes: string[];
  realCause: string;
  solution?: string;
  partsTotal?: number;
  partsCondemned?: number;
  partsWithProof?: number;
  proofResolved?: boolean | null;
  oldPartRegistered?: boolean;
  returned: boolean;
  createdAt: string;
};

type StoredPlatformCase = PlatformCase & {
  contributorHash: string;
  fingerprint: string;
};

/** Caso fechado da oficina (forma estrutural, sem importar o learningStore). */
export type ClosedCaseInput = {
  make?: string;
  model?: string;
  year?: string;
  engine?: string;
  symptom?: string;
  dtcCodes?: string[];
  realCause: string;
  solution?: string;
  returned?: boolean;
  partsTotal?: number;
  partsCondemned?: number;
  partsWithProof?: number;
  proofResolved?: boolean | null;
  oldPartRegistered?: boolean;
};

declare global {
  // eslint-disable-next-line no-var
  var __henizaPlatformCases: StoredPlatformCase[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaPlatformKnowledgeSchema: boolean | undefined;
}

const mem = () => (global.__henizaPlatformCases ??= []);
const clean = (v: unknown, max = 200) => String(v ?? '').trim().slice(0, max);
const norm = (s?: string) =>
  String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// ---------------------------------------------------------------------------
// Classificação e anonimização
// ---------------------------------------------------------------------------

const SYSTEM_KEYWORDS: Array<[PlatformSystem, RegExp]> = [
  ['freio', /freio|abs|pastilha|servo|hidrovacuo|cilindro mestre|pinca/],
  ['suspensao', /suspensao|amortecedor|bandeja|pivo|terminal|batente|mola|direcao|alinhamento|rolamento de roda/],
  ['arrefecimento', /arrefec|radiador|ventoinha|termostat|superaquec|temperatura|bomba dagua|bomba d'agua|reservatorio|mangueira do radiador/],
  ['transmissao', /cambio|transmissao|embreagem|marcha|conversor|diferencial|homocinetica|tranco/],
  ['injecao', /injecao|bico|bomba de combustivel|sonda|mistura|falha de cilindro|misfire|vela|bobina|corpo de borboleta|tbi|filtro de combustivel|pressao de combustivel/],
  ['eletrica', /bateria|alternador|partida|arranque|modulo|central|ecu|sensor|chicote|rele|fusivel|aterramento|tensao|curto/],
  ['motor', /compressao|cabecote|correia|comando|pistao|biela|virabrequim|junta|valvula|motor/],
];

export function classifySystem(input: { dtcCodes?: string[]; text?: string }): PlatformSystem {
  const text = norm(input.text);
  for (const [system, re] of SYSTEM_KEYWORDS) {
    if (re.test(text)) return system;
  }
  const code = (input.dtcCodes || [])[0] || '';
  if (/^U/.test(code)) return 'eletrica';
  if (/^B/.test(code)) return 'eletrica';
  if (/^C/.test(code)) return 'freio';
  if (/^P0[78]/.test(code)) return 'transmissao';
  if (/^P06/.test(code)) return 'eletrica';
  if (/^P0/.test(code)) return 'injecao';
  return 'outros';
}

const SYMPTOM_TAGS: Array<[string, RegExp]> = [
  ['nao-pega', /nao pega|nao liga|nao da partida|sem partida/],
  ['morre', /\bmorre\b|apaga|desliga sozinho/],
  ['falha', /falhando|falha|engasga|tropeca/],
  ['perda-potencia', /perda de potencia|sem forca|fraco|nao desenvolve|limitado/],
  ['luz-injecao', /luz da injecao|check engine|luz acesa|avaria/],
  ['barulho', /barulho|ruido|rangido|estalo|batida/],
  ['vibracao', /vibra|treme|trepidacao/],
  ['superaquecimento', /superaquec|ferveu|temperatura alta|esquentando/],
  ['vazamento', /vazamento|vazando|pingando/],
  ['partida-pesada', /partida pesada|arranque pesado|vira pesado/],
  ['consumo-alto', /consumo|gastando muito|bebendo/],
  ['fumaca', /fumaca|fumaça/],
  ['tranco', /tranco|solavanco/],
  ['freio-mole', /pedal (mole|baixo|fundo)|freio (mole|baixo|longo)/],
  ['direcao-pesada', /direcao (pesada|dura)/],
  ['marcha-lenta', /marcha lenta|lenta irregular|oscilando/],
];

export function extractSymptomTags(text?: string): string[] {
  const t = norm(text);
  return SYMPTOM_TAGS.filter(([, re]) => re.test(t)).map(([tag]) => tag).slice(0, 6);
}

const IDENTIFIER_RE =
  /\b[A-Z]{3}-?\d[A-Z0-9]\d{2}\b|\b[A-Z]{3}-?\d{4}\b|[^\s@]+@[^\s@]+\.[^\s@]+|https?:\/\/|www\.|\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b|(?:\+?55\s?)?\(?\d{2}\)?\s?9?\d{4}[- ]?\d{4}\b/i;

/**
 * Texto técnico (causa/solução) só entra se não contiver identificador
 * (placa, CPF, telefone, e-mail, link). Contendo, descarta a contribuição
 * inteira — anonimização não pode depender de "apagar depois".
 */
function sanitizeTechnicalText(v: unknown, max: number): string | null {
  const text = clean(v, max);
  if (!text) return '';
  if (IDENTIFIER_RE.test(text)) return null;
  return text;
}

function genericField(v: unknown, max: number): string | undefined {
  const text = clean(v, max);
  if (!text || IDENTIFIER_RE.test(text)) return undefined;
  return text;
}

export function anonymizeClosedCase(
  input: ClosedCaseInput
): Omit<PlatformCase, 'id' | 'createdAt'> | null {
  const realCause = sanitizeTechnicalText(input.realCause, 200);
  if (!realCause) return null;
  const solution = sanitizeTechnicalText(input.solution, 300);
  if (solution === null) return null;
  const dtcCodes = Array.from(
    new Set((input.dtcCodes || []).map((c) => String(c).toUpperCase()))
  ).filter((c) => /^[PCBU]\d{4}$/.test(c)).slice(0, 6);
  const system = classifySystem({
    dtcCodes,
    text: `${input.symptom || ''} ${realCause} ${solution || ''}`,
  });
  return {
    make: genericField(input.make, 60),
    model: genericField(input.model, 60),
    year: /^\d{4}$/.test(clean(input.year, 10)) ? clean(input.year, 10) : undefined,
    engine: genericField(input.engine, 40),
    system,
    symptomTags: extractSymptomTags(input.symptom),
    dtcCodes,
    realCause,
    solution: solution || undefined,
    partsTotal: input.partsTotal,
    partsCondemned: input.partsCondemned,
    partsWithProof: input.partsWithProof,
    proofResolved: input.proofResolved ?? null,
    oldPartRegistered: input.oldPartRegistered,
    returned: Boolean(input.returned),
  };
}

// ---------------------------------------------------------------------------
// Persistência
// ---------------------------------------------------------------------------

async function ensureSchema(): Promise<boolean> {
  await ensurePlatformSchema();
  if (!isPostgresEnabled()) return false;
  if (global.__henizaPlatformKnowledgeSchema) return true;
  const r = await query(`
    CREATE TABLE IF NOT EXISTS heniza_platform_cases (
      id TEXT PRIMARY KEY,
      fingerprint TEXT NOT NULL UNIQUE,
      contributor_hash TEXT NOT NULL,
      make TEXT, model TEXT, year TEXT, engine TEXT,
      system TEXT NOT NULL DEFAULT 'outros',
      symptom_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
      dtc_codes TEXT[] NOT NULL DEFAULT '{}',
      real_cause TEXT NOT NULL,
      solution TEXT,
      parts_total INT, parts_condemned INT, parts_with_proof INT,
      proof_resolved BOOLEAN, old_part_registered BOOLEAN,
      returned BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_platform_cases_system
      ON heniza_platform_cases (system, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_platform_cases_model
      ON heniza_platform_cases (lower(model));
  `);
  if (r) global.__henizaPlatformKnowledgeSchema = true;
  return Boolean(r);
}

function fromDb(r: Record<string, unknown>): StoredPlatformCase {
  let tags = r.symptom_tags as string[];
  if (typeof tags === 'string') {
    try { tags = JSON.parse(tags); } catch { tags = []; }
  }
  return {
    id: String(r.id),
    contributorHash: String(r.contributor_hash || ''),
    fingerprint: String(r.fingerprint || ''),
    make: r.make ? String(r.make) : undefined,
    model: r.model ? String(r.model) : undefined,
    year: r.year ? String(r.year) : undefined,
    engine: r.engine ? String(r.engine) : undefined,
    system: PLATFORM_SYSTEMS.includes(String(r.system) as PlatformSystem)
      ? (String(r.system) as PlatformSystem)
      : 'outros',
    symptomTags: Array.isArray(tags) ? tags.map(String) : [],
    dtcCodes: Array.isArray(r.dtc_codes) ? r.dtc_codes.map(String) : [],
    realCause: String(r.real_cause || ''),
    solution: r.solution ? String(r.solution) : undefined,
    partsTotal: r.parts_total != null ? Number(r.parts_total) : undefined,
    partsCondemned: r.parts_condemned != null ? Number(r.parts_condemned) : undefined,
    partsWithProof: r.parts_with_proof != null ? Number(r.parts_with_proof) : undefined,
    proofResolved: r.proof_resolved == null ? null : Boolean(r.proof_resolved),
    oldPartRegistered: r.old_part_registered == null ? undefined : Boolean(r.old_part_registered),
    returned: Boolean(r.returned),
    createdAt: new Date(r.created_at as string).toISOString(),
  };
}

async function allPlatformCases(limit = 2000): Promise<StoredPlatformCase[]> {
  if (await ensureSchema()) {
    const r = await query(
      `SELECT * FROM heniza_platform_cases ORDER BY created_at DESC LIMIT $1`,
      [limit]
    );
    if (r) return r.rows.map((row) => fromDb(row as Record<string, unknown>));
  }
  return mem().slice(0, limit);
}

/**
 * Grava a cópia anonimizada se a oficina consentiu. Retorna true se
 * contribuiu (ou já existia idêntica). Nunca lança: fechar caso da
 * oficina não pode falhar por causa da base da plataforma.
 */
export async function recordPlatformCase(
  workshopId: string,
  input: ClosedCaseInput
): Promise<boolean> {
  try {
    const wid = requireWorkshopId(workshopId);
    const workshop = await getWorkshop(wid);
    if (!workshop || workshop.contributeAnonymous !== true) return false;
    const anon = anonymizeClosedCase(input);
    if (!anon) return false;
    const contributorHash = crypto
      .createHash('sha256')
      .update(`heniza-contrib-v1:${wid}`)
      .digest('hex');
    const fingerprint = crypto
      .createHash('sha256')
      .update(contributorHash + JSON.stringify(anon))
      .digest('hex');
    const item: StoredPlatformCase = {
      ...anon,
      id: `pcaso-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`,
      contributorHash,
      fingerprint,
      createdAt: new Date().toISOString(),
    };
    if (await ensureSchema()) {
      const r = await query(
        `INSERT INTO heniza_platform_cases
           (id,fingerprint,contributor_hash,make,model,year,engine,system,symptom_tags,
            dtc_codes,real_cause,solution,parts_total,parts_condemned,parts_with_proof,
            proof_resolved,old_part_registered,returned,created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
         ON CONFLICT (fingerprint) DO NOTHING
         RETURNING id`,
        [
          item.id, item.fingerprint, item.contributorHash, item.make || null,
          item.model || null, item.year || null, item.engine || null, item.system,
          JSON.stringify(item.symptomTags), item.dtcCodes, item.realCause,
          item.solution || null, item.partsTotal ?? null, item.partsCondemned ?? null,
          item.partsWithProof ?? null, item.proofResolved ?? null,
          item.oldPartRegistered ?? null, item.returned, item.createdAt,
        ]
      );
      if (r) return true;
    }
    if (!mem().some((c) => c.fingerprint === fingerprint)) mem().unshift(item);
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Memória da rede para o diagnóstico (agregado, N>=3)
// ---------------------------------------------------------------------------

export type PlatformMemory = {
  exposed: boolean;
  similarCount: number;
  headline: string;
  causes: { cause: string; count: number }[];
  returnedCount: number;
};

function similarCases(
  cases: StoredPlatformCase[],
  input: { make?: string; model?: string; description?: string }
): StoredPlatformCase[] {
  const codes = Array.from(
    new Set((String(input.description || '').toUpperCase().match(/\b[PCBU]\d{4}\b/g) || []))
  );
  const modelKey = norm(input.model).split(/\s+/)[0];
  const tags = extractSymptomTags(input.description);
  const system = classifySystem({ dtcCodes: codes, text: input.description });
  return cases.filter((c) => {
    const sameCode = codes.length > 0 && c.dtcCodes.some((code) => codes.includes(code));
    if (sameCode) return true;
    const sameModel = Boolean(modelKey) && norm(c.model).includes(modelKey);
    if (!sameModel) return false;
    const sameTag = tags.length > 0 && c.symptomTags.some((t) => tags.includes(t));
    return sameTag || (tags.length === 0 && c.system === system);
  });
}

export async function platformMemoryFor(input: {
  make?: string; model?: string; description?: string;
}): Promise<PlatformMemory> {
  const cases = await allPlatformCases();
  const similar = similarCases(cases, input);
  if (similar.length < MIN_AGGREGATE_CASES) {
    // Privacidade: abaixo do mínimo não expõe nem o número de casos.
    return {
      exposed: false,
      similarCount: 0,
      headline: 'A base da rede OficIA ainda está pequena para este caso.',
      causes: [],
      returnedCount: 0,
    };
  }
  const byCause = new Map<string, number>();
  for (const c of similar) byCause.set(c.realCause, (byCause.get(c.realCause) || 0) + 1);
  const causes = Array.from(byCause.entries())
    .map(([cause, count]) => ({ cause, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);
  return {
    exposed: true,
    similarCount: similar.length,
    headline:
      `Na rede OficIA: ${similar.length} casos parecidos (anonimizados) — ` +
      causes.map((c) => `${c.count} ${c.count === 1 ? 'era' : 'eram'} ${c.cause.toLowerCase()}`).join(', ') + '.',
    causes,
    returnedCount: similar.filter((c) => c.returned).length,
  };
}

export function formatPlatformMemoryForPrompt(memory: PlatformMemory): string {
  if (!memory.exposed) return '';
  return [
    'BASE DA PLATAFORMA OficIA (casos anonimizados de várias oficinas, causa confirmada):',
    `- ${memory.headline}`,
    memory.returnedCount > 0
      ? `- Atenção: ${memory.returnedCount} desses casos voltaram depois (retorno/garantia).`
      : '- Nenhum desses casos voltou depois.',
    'Use como segunda referência, depois da memória desta oficina. Nunca cite oficina, cliente ou placa — a base é anonimizada.',
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Escola: lições de casos reais anonimizados (agrupadas, N>=3)
// ---------------------------------------------------------------------------

export type Lesson = {
  id: string;
  system: PlatformSystem;
  systemLabel: string;
  title: string;
  dtcCodes: string[];
  symptomTags: string[];
  models: string[];
  cases: number;
  cause: string;
  causes: { cause: string; count: number }[];
  solution?: string;
  test: string;
  proof: {
    partsTotal: number;
    partsWithProof: number;
    proofRate: number | null;
    proofResolvedRate: number | null;
  };
  returnedCount: number;
  commonMistakes: string[];
};

function topCounts(values: string[], limit: number): { name: string; count: number }[] {
  const map = new Map<string, number>();
  for (const v of values) if (v) map.set(v, (map.get(v) || 0) + 1);
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

function lessonFromGroup(key: string, group: StoredPlatformCase[]): Lesson {
  const system = group[0].system;
  const dtcCodes = topCounts(group.flatMap((c) => c.dtcCodes), 4).map((c) => c.name);
  const symptomTags = topCounts(group.flatMap((c) => c.symptomTags), 4).map((c) => c.name);
  const models = topCounts(
    group.map((c) => [c.make, c.model].filter(Boolean).join(' ')),
    3
  ).map((c) => c.name);
  const causes = topCounts(group.map((c) => c.realCause), 4)
    .map((c) => ({ cause: c.name, count: c.count }));
  const solutions = topCounts(group.map((c) => c.solution || ''), 1);
  const partsTotal = group.reduce((sum, c) => sum + (c.partsTotal || 0), 0);
  const partsWithProof = group.reduce((sum, c) => sum + (c.partsWithProof || 0), 0);
  const proofKnown = group.filter((c) => c.proofResolved != null && (c.partsWithProof || 0) > 0);
  const returnedCount = group.filter((c) => c.returned).length;
  const unresolved = group.filter(
    (c) => (c.partsCondemned || 0) > 0 && c.proofResolved === false
  ).length;

  const commonMistakes: string[] = [];
  if (unresolved > 0) {
    commonMistakes.push(
      `Em ${unresolved} de ${group.length} casos a peça trocada não resolveu de primeira — condenar só com medição, foto ou teste registrado.`
    );
  }
  if (returnedCount > 0) {
    commonMistakes.push(
      `${returnedCount} caso(s) voltaram depois (retorno/garantia): procure a causa raiz, não só o sintoma.`
    );
  }
  if (causes.length > 1) {
    commonMistakes.push(
      `Não é sempre a mesma causa: além de "${causes[0].cause}", já apareceu "${causes[1].cause}" (${causes[1].count}x). Teste antes de trocar.`
    );
  }

  const title = dtcCodes.length
    ? `${dtcCodes[0]} · ${SYSTEM_LABELS[system]}`
    : symptomTags.length
      ? `${symptomTags[0].replace(/-/g, ' ')} · ${SYSTEM_LABELS[system]}`
      : `Casos de ${SYSTEM_LABELS[system].toLowerCase()}`;

  return {
    id: key,
    system,
    systemLabel: SYSTEM_LABELS[system],
    title,
    dtcCodes,
    symptomTags,
    models,
    cases: group.length,
    cause: causes[0]?.cause || '',
    causes,
    solution: solutions[0]?.name || undefined,
    test: partsWithProof > 0
      ? `Nos casos reais, ${partsWithProof} de ${partsTotal || partsWithProof} peças condenadas tinham prova registrada (medição, foto ou teste) antes da troca. Faça o mesmo: prove, depois troque.`
      : 'Nestes casos não houve prova registrada antes da troca. Registre medição, foto ou teste para condenar a peça com segurança.',
    proof: {
      partsTotal,
      partsWithProof,
      proofRate: partsTotal ? Math.round((partsWithProof / partsTotal) * 100) : null,
      proofResolvedRate: proofKnown.length
        ? Math.round((proofKnown.filter((c) => c.proofResolved).length / proofKnown.length) * 100)
        : null,
    },
    returnedCount,
    commonMistakes,
  };
}

export async function listLessons(input: { q?: string; system?: string } = {}): Promise<{
  lessons: Lesson[];
  tracks: Array<{ system: PlatformSystem; label: string; lessons: number; cases: number }>;
}> {
  const cases = await allPlatformCases();
  const groups = new Map<string, StoredPlatformCase[]>();
  for (const c of cases) {
    const key = `${c.system}:${c.dtcCodes[0] || c.symptomTags[0] || 'geral'}`;
    const group = groups.get(key) || [];
    group.push(c);
    groups.set(key, group);
  }
  let lessons = Array.from(groups.entries())
    .filter(([, group]) => group.length >= MIN_AGGREGATE_CASES)
    .map(([key, group]) => lessonFromGroup(key, group))
    .sort((a, b) => b.cases - a.cases);
  // Título repetido (dois grupos gerando a mesma lição) aparece uma
  // vez só, a de mais casos — nada de lição duplicada na lista.
  const seenLessonTitles = new Set<string>();
  lessons = lessons.filter((l) => {
    const key = norm(l.title);
    if (seenLessonTitles.has(key)) return false;
    seenLessonTitles.add(key);
    return true;
  });

  const systemFilter = clean(input.system, 40).toLowerCase();
  if (systemFilter && PLATFORM_SYSTEMS.includes(systemFilter as PlatformSystem)) {
    lessons = lessons.filter((l) => l.system === systemFilter);
  }
  const q = norm(clean(input.q, 80));
  if (q) {
    lessons = lessons.filter((l) =>
      norm(
        [l.title, l.systemLabel, l.cause, ...l.dtcCodes, ...l.symptomTags, ...l.models].join(' ')
      ).includes(q)
    );
  }

  const tracks = PLATFORM_SYSTEMS.map((system) => {
    const inTrack = lessons.filter((l) => l.system === system);
    return {
      system,
      label: SYSTEM_LABELS[system],
      lessons: inTrack.length,
      cases: inTrack.reduce((sum, l) => sum + l.cases, 0),
    };
  });
  return { lessons, tracks };
}

export async function platformKnowledgeStats(): Promise<{
  totalCases: number;
  codesCount: number;
  proofAccuracy: number | null;
  contributingWorkshops: number;
}> {
  const cases = await allPlatformCases(5000);
  const proofKnown = cases.filter((c) => c.proofResolved != null && (c.partsWithProof || 0) > 0);
  return {
    totalCases: cases.length,
    codesCount: new Set(cases.flatMap((c) => c.dtcCodes)).size,
    proofAccuracy: proofKnown.length
      ? Math.round((proofKnown.filter((c) => c.proofResolved).length / proofKnown.length) * 100)
      : null,
    contributingWorkshops: new Set(cases.map((c) => c.contributorHash).filter(Boolean)).size,
  };
}
