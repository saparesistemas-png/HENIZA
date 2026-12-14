/**
 * Fontes técnicas públicas / opcionais para o OficIA.
 * - Banco OBD + sensores de temperatura
 * - NHTSA (recalls + software + complaints) + Open Labor (opcional)
 */

import { lookupObdCode, extractObdCodes } from './obdDatabase.js';
import { isPostgresEnabled, query } from './pg.js';
import {
  diagnoseTemperature,
  temperatureHitsFromDiagnosis,
  TEMP_DTC,
} from './temperatureSensors.js';

export type PublicHit = {
  title: string;
  url?: string;
  snippet: string;
  kind: 'recall' | 'complaint' | 'dtc' | 'vin' | 'oem' | 'web' | 'torque' | 'labor' | 'software';
};

export type TorqueSpecRow = {
  job?: string;
  component: string;
  nm?: number | null;
  lbFt?: number | null;
  angleDegrees?: number | null;
  isCritical?: boolean;
  notes?: string;
};

export type LaborTimeRow = {
  job: string;
  hours?: number;
  notes?: string;
};

export type PublicTechnicalBundle = {
  summaryLines: string[];
  hits: PublicHit[];
  sources: string[];
  vinDecoded?: { make?: string; model?: string; year?: string; plant?: string };
  dtc?: { code: string; title: string; meaning: string; checks: string[] };
  torqueSpecs?: TorqueSpecRow[];
  laborTimes?: LaborTimeRow[];
  temperature?: {
    sensors: string[];
    checks: string[];
    severity: string;
    problemName: string;
  };
  openLabor?: OpenLaborStatus & { cacheHits: number; reserveUsed: boolean };
};

export type OpenLaborStatus = {
  configured: boolean;
  dailyLimit: number;
  usedToday: number;
  remainingToday: number;
  quotaExhausted: boolean;
  cacheBackend: 'postgres' | 'memory';
};

function extractYear(text: string): string | undefined {
  const m = (text || '').match(/\b(19|20)\d{2}\b/);
  return m ? m[0] : undefined;
}

function inferJobSlug(description: string, code?: string | null): string | undefined {
  const q = (description || '').toLowerCase();
  if (code && /^P030/.test(code)) return 'spark-plugs';
  if (/vela|spark|bobina|misfire|falha de combust/.test(q)) return 'spark-plugs';
  if (/pastilha|freio|brake/.test(q)) return 'brake-pads-front';
  if (/óleo|oil change|troca de oleo|troca de óleo/.test(q)) return 'oil-change';
  if (/termostato|arrefec|radiador|superaquec/.test(q)) return 'thermostat';
  if (/bateria|battery/.test(q)) return 'battery-replacement';
  return undefined;
}

const SOFTWARE_RE =
  /software|reprogram|re-program|flash(?:ing)?|calibrat|firmware|over[\s-]?the[\s-]?air|\bOTA\b|control module.*update|update.*module|module.*update/i;

export function isSoftwareRelatedText(...parts: Array<string | undefined | null>): boolean {
  return SOFTWARE_RE.test(parts.filter(Boolean).join(' '));
}

async function fetchJson(url: string, timeoutMs = 8000): Promise<any | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { Accept: 'application/json', 'User-Agent': 'HENIZA-OficIA/1.0' },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

/* ------------------------------------------------------------------ */
/* Open Labor: cache + cota diária + tabela própria de reserva.        */
/* A cota gratuita é de 10 consultas/dia; sem cache ela acabava em     */
/* 3-4 diagnósticos e torque/tempo sumiam do laudo em silêncio.        */
/* ------------------------------------------------------------------ */

const OLP_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // torque/tempo quase não mudam
const OLP_EMPTY_TTL_MS = 24 * 60 * 60 * 1000; // resultado vazio: não repetir no mesmo dia
const olpMemoryCache = new Map<string, { at: number; ttl: number; data: any }>();
let olpMemoryUsage = { day: '', used: 0 };
let olpTablesReady: Promise<boolean> | null = null;

function olpDailyLimit(): number {
  const n = Number(process.env.OPEN_LABOR_DAILY_LIMIT || 10);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 10;
}

function olpToday(): string {
  // Dia no fuso de São Paulo, alinhado à renovação diária percebida.
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

function olpCacheKey(parts: Array<string | undefined>): string {
  return parts
    .map((x) => (x || '').toLowerCase().trim().replace(/\s+/g, '-'))
    .join('|');
}

async function olpEnsureTables(): Promise<boolean> {
  if (!isPostgresEnabled()) return false;
  if (!olpTablesReady) {
    olpTablesReady = (async () => {
      const a = await query(
        `CREATE TABLE IF NOT EXISTS olp_cache (
           cache_key TEXT PRIMARY KEY,
           payload JSONB NOT NULL,
           fetched_at TIMESTAMPTZ NOT NULL DEFAULT now()
         )`
      );
      const b = await query(
        `CREATE TABLE IF NOT EXISTS olp_usage (
           day DATE PRIMARY KEY,
           used INT NOT NULL DEFAULT 0
         )`
      );
      return Boolean(a && b);
    })();
  }
  return olpTablesReady;
}

async function olpCacheGet(key: string): Promise<any | undefined> {
  const mem = olpMemoryCache.get(key);
  if (mem && Date.now() - mem.at < mem.ttl) return mem.data;
  if (await olpEnsureTables()) {
    const r = await query<{ payload: any; age_ms: string }>(
      `SELECT payload, EXTRACT(EPOCH FROM (now() - fetched_at)) * 1000 AS age_ms
         FROM olp_cache WHERE cache_key = $1`,
      [key]
    );
    const row = r?.rows?.[0];
    if (row) {
      const ttl = row.payload == null ? OLP_EMPTY_TTL_MS : OLP_CACHE_TTL_MS;
      if (Number(row.age_ms) < ttl) {
        olpMemoryCache.set(key, { at: Date.now(), ttl, data: row.payload });
        return row.payload;
      }
    }
  }
  return undefined;
}

async function olpCacheSet(key: string, data: any): Promise<void> {
  const ttl = data == null ? OLP_EMPTY_TTL_MS : OLP_CACHE_TTL_MS;
  olpMemoryCache.set(key, { at: Date.now(), ttl, data });
  if (await olpEnsureTables()) {
    await query(
      `INSERT INTO olp_cache (cache_key, payload, fetched_at) VALUES ($1, $2::jsonb, now())
       ON CONFLICT (cache_key) DO UPDATE SET payload = EXCLUDED.payload, fetched_at = now()`,
      [key, JSON.stringify(data ?? null)]
    );
  }
}

async function olpUsedToday(): Promise<number> {
  if (await olpEnsureTables()) {
    const r = await query<{ used: number }>(
      `SELECT used FROM olp_usage WHERE day = $1::date`,
      [olpToday()]
    );
    return Number(r?.rows?.[0]?.used || 0);
  }
  return olpMemoryUsage.day === olpToday() ? olpMemoryUsage.used : 0;
}

async function olpCountUse(): Promise<void> {
  const today = olpToday();
  if (olpMemoryUsage.day !== today) olpMemoryUsage = { day: today, used: 0 };
  olpMemoryUsage.used += 1;
  if (await olpEnsureTables()) {
    await query(
      `INSERT INTO olp_usage (day, used) VALUES ($1::date, 1)
       ON CONFLICT (day) DO UPDATE SET used = olp_usage.used + 1`,
      [today]
    );
  }
}

export async function getOpenLaborStatus(): Promise<OpenLaborStatus> {
  const dailyLimit = olpDailyLimit();
  const usedToday = process.env.OPEN_LABOR_API_KEY ? await olpUsedToday() : 0;
  return {
    configured: Boolean(process.env.OPEN_LABOR_API_KEY),
    dailyLimit,
    usedToday,
    remainingToday: Math.max(0, dailyLimit - usedToday),
    quotaExhausted: usedToday >= dailyLimit,
    cacheBackend: isPostgresEnabled() ? 'postgres' : 'memory',
  };
}

/**
 * Busca no Open Labor com cache e trava de cota.
 * Retorna { data, fromCache, quotaExhausted } — nunca consome cota em cache hit
 * nem chama a API depois que a cota do dia acabou.
 */
async function olpFetchCached(
  cacheKey: string,
  pathAndQuery: string
): Promise<{ data: any | null; fromCache: boolean; quotaExhausted: boolean }> {
  const cached = await olpCacheGet(cacheKey);
  if (cached !== undefined) return { data: cached, fromCache: true, quotaExhausted: false };
  const key = process.env.OPEN_LABOR_API_KEY;
  if (!key) return { data: null, fromCache: false, quotaExhausted: false };
  if ((await olpUsedToday()) >= olpDailyLimit()) {
    return { data: null, fromCache: false, quotaExhausted: true };
  }
  await olpCountUse();
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 10000);
  let data: any = null;
  try {
    const res = await fetch(`https://openlaborproject.com${pathAndQuery}`, {
      signal: ctrl.signal,
      headers: {
        Accept: 'application/json',
        'x-api-key': key,
        Authorization: `Bearer ${key}`,
        'User-Agent': 'HENIZA-OficIA/1.0',
      },
    });
    if (res.ok) data = await res.json();
    else if (res.status === 429) {
      // Cota estourada do lado deles: marca o dia como esgotado para não insistir.
      const today = olpToday();
      if (olpMemoryUsage.day !== today) olpMemoryUsage = { day: today, used: 0 };
      olpMemoryUsage.used = Math.max(olpMemoryUsage.used, olpDailyLimit());
      if (await olpEnsureTables()) {
        await query(
          `INSERT INTO olp_usage (day, used) VALUES ($1::date, $2)
           ON CONFLICT (day) DO UPDATE SET used = GREATEST(olp_usage.used, $2)`,
          [today, olpDailyLimit()]
        );
      }
      return { data: null, fromCache: false, quotaExhausted: true };
    }
  } catch {
    data = null;
  } finally {
    clearTimeout(t);
  }
  await olpCacheSet(cacheKey, data);
  return { data, fromCache: false, quotaExhausted: false };
}

/** Tabela própria HENIZA de tempos padrão (reserva quando a cota acaba). */
const RESERVE_LABOR: Record<string, { job: string; hours: number }> = {
  'spark-plugs': { job: 'Troca de velas de ignição (jogo)', hours: 0.8 },
  'brake-pads-front': { job: 'Troca de pastilhas de freio dianteiras', hours: 1.0 },
  'oil-change': { job: 'Troca de óleo e filtro', hours: 0.5 },
  thermostat: { job: 'Troca da válvula termostática', hours: 1.5 },
  'battery-replacement': { job: 'Troca de bateria 12V e teste de carga', hours: 0.4 },
};

function reserveLaborTimes(job?: string): { rows: LaborTimeRow[]; hits: PublicHit[] } {
  const rows: LaborTimeRow[] = [];
  const add = (slug: string) => {
    const r = RESERVE_LABOR[slug];
    if (r) rows.push({ job: r.job, hours: r.hours, notes: 'Tabela própria HENIZA (reserva)' });
  };
  if (job) add(job);
  else Object.keys(RESERVE_LABOR).forEach(add);
  const hits: PublicHit[] = rows.slice(0, 5).map((j) => ({
    title: `Mão de obra (tabela HENIZA): ${j.job}${j.hours != null ? ` — ${j.hours} h` : ''}`,
    snippet: 'Tempo padrão da tabela própria HENIZA, usado porque a cota do Open Labor acabou ou a fonte falhou.',
    kind: 'labor' as const,
  }));
  return { rows, hits, fromCache, quotaExhausted, reserveUsed: false };
}

export async function decodeVinNhtsa(vin: string) {
  const clean = vin.replace(/\s/g, '').toUpperCase();
  if (clean.length < 11) return null;
  const data = await fetchJson(
    `https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${encodeURIComponent(clean)}?format=json`
  );
  const r = data?.Results?.[0];
  if (!r) return null;
  return {
    make: r.Make || undefined,
    model: r.Model || undefined,
    year: r.ModelYear || undefined,
    plant: r.PlantCity || undefined,
  };
}

export async function fetchNhtsaRecalls(make: string, model: string, year?: string): Promise<PublicHit[]> {
  if (!make || !model) return [];
  const y = year || '2020';
  const url =
    `https://api.nhtsa.gov/recalls/recallsByVehicle?make=${encodeURIComponent(make)}` +
    `&model=${encodeURIComponent(model)}&modelYear=${encodeURIComponent(y)}`;
  const data = await fetchJson(url);
  return (data?.results || []).slice(0, 8).map((r: any) => {
    const soft =
      isSoftwareRelatedText(r.Summary, r.Remedy, r.Component) || Boolean(r.overTheAirUpdate);
    return {
      title:
        (soft ? 'Software/Update · ' : 'Recall NHTSA ') +
        `${r.NHTSACampaignNumber || ''} — ${r.Component || 'componente'}`.trim(),
      url: r.NHTSACampaignNumber
        ? `https://www.nhtsa.gov/recalls?nhtsaId=${r.NHTSACampaignNumber}`
        : 'https://www.nhtsa.gov/recalls',
      snippet: [r.Summary, r.Remedy].filter(Boolean).join(' ').slice(0, 320),
      kind: (soft ? 'software' : 'recall') as PublicHit['kind'],
    };
  });
}

export async function fetchNhtsaComplaints(
  make: string,
  model: string,
  year?: string
): Promise<PublicHit[]> {
  if (!make || !model) return [];
  const y = year || '2020';
  const url =
    `https://api.nhtsa.gov/complaints/complaintsByVehicle?make=${encodeURIComponent(make)}` +
    `&model=${encodeURIComponent(model)}&modelYear=${encodeURIComponent(y)}`;
  const data = await fetchJson(url);
  const results = data?.results || data?.complaints || [];
  return (Array.isArray(results) ? results : []).slice(0, 4).map((r: any) => ({
    title: `Reclamação NHTSA ${r.odiNumber || ''} — ${r.components || 'sistema'}`,
    url: 'https://www.nhtsa.gov/recalls',
    snippet: String(r.summary || r.complaintSummary || r.components || '').slice(0, 280),
    kind: 'complaint' as const,
  }));
}

/** Recalls multi-ano + flag de campanha de software/reprogramação. */
export async function fetchNhtsaRecallsEnhanced(
  make: string,
  model: string,
  years: string[]
): Promise<{ hits: PublicHit[]; softwareHits: PublicHit[]; total: number }> {
  if (!make || !model) return { hits: [], softwareHits: [], total: 0 };
  const hits: PublicHit[] = [];
  const softwareHits: PublicHit[] = [];
  const seen = new Set<string>();

  for (const y of years.slice(0, 4)) {
    const url =
      `https://api.nhtsa.gov/recalls/recallsByVehicle?make=${encodeURIComponent(make)}` +
      `&model=${encodeURIComponent(model)}&modelYear=${encodeURIComponent(y)}`;
    const data = await fetchJson(url);
    const results = data?.results || [];
    for (const r of results) {
      const id = String(r.NHTSACampaignNumber || r.NHTSAActionNumber || `${y}-${r.Component}`);
      if (seen.has(id)) continue;
      seen.add(id);
      const summary = String(r.Summary || '');
      const remedy = String(r.Remedy || '');
      const component = String(r.Component || '');
      const soft =
        isSoftwareRelatedText(summary, remedy, component) || Boolean(r.overTheAirUpdate);
      const hit: PublicHit = {
        title:
          (soft ? 'Software/Update · ' : 'Recall NHTSA ') +
          `${r.NHTSACampaignNumber || ''} — ${component || 'componente'}`.trim(),
        url: r.NHTSACampaignNumber
          ? `https://www.nhtsa.gov/recalls?nhtsaId=${r.NHTSACampaignNumber}`
          : 'https://www.nhtsa.gov/recalls',
        snippet: [summary, remedy].filter(Boolean).join(' ').slice(0, 360),
        kind: soft ? 'software' : 'recall',
      };
      hits.push(hit);
      if (soft) softwareHits.push(hit);
    }
    if (hits.length >= 12) break;
  }

  return { hits: hits.slice(0, 12), softwareHits: softwareHits.slice(0, 6), total: hits.length };
}

/** Busca automática NHTSA: vários anos + reclamações + prioridade software. */
export async function autoSearchNhtsa(input: {
  make: string;
  model: string;
  year?: string;
  description?: string;
}): Promise<{
  hits: PublicHit[];
  softwareHits: PublicHit[];
  complaintHits: PublicHit[];
  summaryLines: string[];
  sources: string[];
}> {
  const make = (input.make || '').trim();
  const model = (input.model || '').split(/[\s(]/)[0]?.trim() || '';
  if (!make || !model) {
    return { hits: [], softwareHits: [], complaintHits: [], summaryLines: [], sources: [] };
  }

  const year =
    input.year || extractYear(input.description || '') || extractYear(input.model || '') || '';
  const years = year
    ? [year, String(Number(year) - 1), String(Number(year) + 1)].filter(
        (y) => /^\d{4}$/.test(y) && Number(y) >= 1995 && Number(y) <= 2030
      )
    : ['2023', '2021', '2019', '2017'];

  const [rec, complaints] = await Promise.all([
    fetchNhtsaRecallsEnhanced(make, model, years),
    fetchNhtsaComplaints(make, model, years[0]),
  ]);

  const summaryLines: string[] = [];
  const sources: string[] = [];

  if (rec.total) {
    summaryLines.push(
      `NHTSA ${make} ${model}${year ? ' ' + year : ''}: ${rec.total} recall(s) público(s).`
    );
    sources.push('NHTSA Recalls API');
  }
  if (rec.softwareHits.length) {
    summaryLines.push(
      `Campanhas com software/reprogramação: ${rec.softwareHits.length} — priorizar portal OEM / J2534.`
    );
    sources.push('NHTSA software campaigns');
  }
  if (complaints.length) {
    summaryLines.push(`Reclamações NHTSA (amostra): ${complaints.length}.`);
    sources.push('NHTSA Complaints API');
  }

  const hits = [
    ...rec.softwareHits,
    ...rec.hits.filter((h) => h.kind !== 'software'),
    ...complaints,
  ];
  return {
    hits: hits.slice(0, 14),
    softwareHits: rec.softwareHits,
    complaintHits: complaints,
    summaryLines,
    sources: Array.from(new Set(sources)),
  };
}

export async function fetchOpenLaborDtc(
  code: string
): Promise<{ hit: PublicHit | null; fromCache: boolean; quotaExhausted: boolean }> {
  const { data, fromCache, quotaExhausted } = await olpFetchCached(
    olpCacheKey(['dtc', code]),
    `/api/v1/dtc-codes?code=${encodeURIComponent(code)}`
  );
  if (!data) return null;
  const row = Array.isArray(data) ? data[0] : data?.data?.[0] || data?.data || data;
  if (!row || typeof row !== 'object') return { hit: null, fromCache, quotaExhausted };
  return {
    hit: {
      title: `OLP ${code}: ${(row as any).title || (row as any).description || 'DTC'}`,
      url: 'https://openlaborproject.com/eu/dtc-codes/',
      snippet: String((row as any).description || (row as any).summary || '').slice(0, 300),
      kind: 'dtc',
    },
    fromCache,
    quotaExhausted,
  };
}

export async function fetchOpenLaborTorqueSpecs(input: {
  make: string;
  model: string;
  year: string;
  job?: string;
}): Promise<{ rows: TorqueSpecRow[]; hits: PublicHit[]; fromCache: boolean; quotaExhausted: boolean }> {
  if (!input.make || !input.model || !input.year)
    return { rows: [], hits: [], fromCache: false, quotaExhausted: false };
  const qs = new URLSearchParams({
    make: input.make.toLowerCase(),
    model: input.model.toLowerCase().replace(/\s+/g, '-'),
    year: input.year,
  });
  if (input.job) qs.set('job', input.job);
  const { data, fromCache, quotaExhausted } = await olpFetchCached(
    olpCacheKey(['torque', input.make, input.model, input.year, input.job || 'geral']),
    `/api/v1/torque-specs?${qs.toString()}`
  );
  if (!data) return { rows: [], hits: [], fromCache, quotaExhausted };
  const list: any[] =
    data?.data?.torqueSpecs || data?.torqueSpecs || data?.data || (Array.isArray(data) ? data : []);
  if (!Array.isArray(list) || !list.length) return { rows: [], hits: [], fromCache, quotaExhausted };
  const rows: TorqueSpecRow[] = list.slice(0, 12).map((t: any) => ({
    job: t.job,
    component: t.component || t.name || 'Fixador',
    nm: t.nm ?? t.torqueNm ?? null,
    lbFt: t.lbFt ?? t.torqueLbFt ?? null,
    angleDegrees: t.angleDegrees ?? t.angle ?? null,
    isCritical: Boolean(t.isCritical),
    notes: t.notes,
  }));
  const hits: PublicHit[] = rows.slice(0, 6).map((t) => ({
    title: `Torque OLP: ${t.component}${t.nm != null ? ` — ${t.nm} N·m` : ''}`,
    url: 'https://openlaborproject.com/docs/api',
    snippet: [t.job, t.isCritical ? 'CRÍTICO' : '', t.notes].filter(Boolean).join(' · '),
    kind: 'torque' as const,
  }));
  return { rows, hits, fromCache, quotaExhausted };
}

export async function fetchOpenLaborLaborTimes(input: {
  make: string;
  model: string;
  year: string;
  job?: string;
}): Promise<{
  rows: LaborTimeRow[];
  hits: PublicHit[];
  fromCache: boolean;
  quotaExhausted: boolean;
  reserveUsed: boolean;
}> {
  if (!input.make || !input.model || !input.year)
    return { rows: [], hits: [], fromCache: false, quotaExhausted: false, reserveUsed: false };
  const qs = new URLSearchParams({
    make: input.make.toLowerCase(),
    model: input.model.toLowerCase().replace(/\s+/g, '-'),
    year: input.year,
  });
  if (input.job) qs.set('job', input.job);
  const { data, fromCache, quotaExhausted } = await olpFetchCached(
    olpCacheKey(['labor', input.make, input.model, input.year, input.job || 'geral']),
    `/api/v1/labor-times?${qs.toString()}`
  );
  if (!data) {
    // Cota acabou ou fonte falhou: tabela própria, rotulada — nunca silêncio.
    const reserve = reserveLaborTimes(input.job);
    return { ...reserve, fromCache, quotaExhausted, reserveUsed: reserve.rows.length > 0 };
  }
  const list: any[] =
    data?.data?.laborTimes ||
    data?.data?.jobs ||
    data?.laborTimes ||
    data?.data ||
    (Array.isArray(data) ? data : []);
  if (!Array.isArray(list) || !list.length) {
    const reserve = reserveLaborTimes(input.job);
    return { ...reserve, fromCache, quotaExhausted, reserveUsed: reserve.rows.length > 0 };
  }
  const rows: LaborTimeRow[] = list.slice(0, 10).map((j: any) => ({
    job: j.job || j.name || j.description || 'Serviço',
    hours: typeof j.hours === 'number' ? j.hours : typeof j.time === 'number' ? j.time : undefined,
    notes: j.notes,
  }));
  const hits: PublicHit[] = rows.slice(0, 5).map((j) => ({
    title: `Mão de obra OLP: ${j.job}${j.hours != null ? ` — ${j.hours} h` : ''}`,
    url: 'https://openlaborproject.com/docs/api',
    snippet: j.notes || 'Tempo OLP',
    kind: 'labor' as const,
  }));
  return { rows, hits, fromCache, quotaExhausted, reserveUsed: false };
}

export async function gatherPublicTechnicalData(input: {
  description?: string;
  make?: string;
  model?: string;
  chassis?: string;
}): Promise<PublicTechnicalBundle> {
  const desc = input.description || '';
  const codes = extractObdCodes(desc);
  const code = codes[0] || null;
  let make = (input.make || '').trim();
  let model = (input.model || '').split(/[\s(]/)[0]?.trim() || '';
  let year = extractYear(desc) || extractYear(input.model || '');

  const hits: PublicHit[] = [];
  const summaryLines: string[] = [];
  const sources: string[] = [];
  let vinDecoded: PublicTechnicalBundle['vinDecoded'];
  let dtc: PublicTechnicalBundle['dtc'];
  let torqueSpecs: TorqueSpecRow[] | undefined;
  let laborTimes: LaborTimeRow[] | undefined;
  let temperature: PublicTechnicalBundle['temperature'];

  if (input.chassis && input.chassis.replace(/\s/g, '').length >= 11) {
    vinDecoded = (await decodeVinNhtsa(input.chassis)) || undefined;
    if (vinDecoded?.make) {
      make = make || vinDecoded.make;
      model = model || vinDecoded.model || model;
      year = year || vinDecoded.year;
      summaryLines.push(
        `VIN: ${vinDecoded.make || ''} ${vinDecoded.model || ''} ${vinDecoded.year || ''}`.trim()
      );
      hits.push({
        title: 'Decode VIN — NHTSA',
        url: 'https://vpic.nhtsa.dot.gov/',
        snippet: `${vinDecoded.make} ${vinDecoded.model} ${vinDecoded.year}`,
        kind: 'vin',
      });
      sources.push('NHTSA vPIC');
    }
  }

  const tempDiag = diagnoseTemperature(desc);
  if (tempDiag) {
    temperature = {
      sensors: tempDiag.matchedSensors.map((s) => s.id),
      checks: tempDiag.checks,
      severity: tempDiag.severity,
      problemName: tempDiag.problemName,
    };
    summaryLines.push(...tempDiag.summaryLines.slice(0, 6));
    hits.push(
      ...temperatureHitsFromDiagnosis(tempDiag).map((h) => ({
        title: h.title,
        snippet: h.snippet,
        kind: 'dtc' as const,
      }))
    );
    sources.push('OficIA — sensores de temperatura');
    if (!dtc && tempDiag.codes[0] && TEMP_DTC[tempDiag.codes[0]]) {
      const t = TEMP_DTC[tempDiag.codes[0]];
      dtc = {
        code: tempDiag.codes[0],
        title: t.title,
        meaning: t.meaning,
        checks: tempDiag.checks.slice(0, 6),
      };
    }
  }

  for (const c of codes.slice(0, 5)) {
    const entry = await lookupObdCode(c);
    if (!entry) continue;
    if (!dtc) {
      dtc = {
        code: entry.code,
        title: entry.title,
        meaning: entry.meaning,
        checks: entry.checks,
      };
    }
    summaryLines.push(`DTC ${entry.code} [${entry.source}]: ${entry.title}`);
    hits.push({
      title: `DTC ${entry.code} — ${entry.title}`,
      snippet: `${entry.meaning} | ${entry.checks.join('; ')}`,
      kind: 'dtc',
      url: 'https://heniza.vercel.app/api/obd?code=' + entry.code,
    });
    sources.push(
      entry.source === 'local'
        ? 'Banco OBD OficIA'
        : entry.source === 'obd-pt'
          ? 'OBDIICodes PT-BR'
          : 'OBDIICodes EN'
    );
  }

  let olpCacheHits = 0;
  let olpReserveUsed = false;
  // DTC no Open Labor só se o banco local não resolveu (economiza cota).
  if (code && !dtc) {
    const olp = await fetchOpenLaborDtc(code);
    if (olp.fromCache) olpCacheHits += 1;
    if (olp.hit) {
      hits.push(olp.hit);
      sources.push('Open Labor Project');
    }
  }

  const job = inferJobSlug(desc, code);
  const yearForOlp = year || '2018';
  // Torque só quando o serviço envolve aperto crítico; mão de obra só com
  // serviço identificado. Sem serviço, nenhuma consulta é consumida.
  const TORQUE_JOBS = new Set(['spark-plugs', 'brake-pads-front', 'thermostat']);
  if (make && model && job) {
    const [torque, labor] = await Promise.all([
      TORQUE_JOBS.has(job)
        ? fetchOpenLaborTorqueSpecs({ make, model, year: yearForOlp, job })
        : Promise.resolve(null),
      fetchOpenLaborLaborTimes({ make, model, year: yearForOlp, job }),
    ]);
    if (torque) {
      if (torque.fromCache) olpCacheHits += 1;
      if (torque.rows.length) {
        torqueSpecs = torque.rows;
        hits.push(...torque.hits);
        sources.push(torque.fromCache ? 'OLP torque (cache)' : 'OLP torque');
      } else if (torque.quotaExhausted) {
        summaryLines.push(
          'Torque Open Labor indisponível: cota gratuita do dia esgotada — confirmar aperto no manual do veículo.'
        );
        sources.push('Open Labor (cota esgotada)');
      }
    }
    if (labor.fromCache) olpCacheHits += 1;
    if (labor.rows.length) {
      laborTimes = labor.rows;
      hits.push(...labor.hits);
      sources.push(
        labor.reserveUsed
          ? 'Tabela própria HENIZA (reserva)'
          : labor.fromCache
            ? 'OLP labor (cache)'
            : 'OLP labor'
      );
    }
    if (labor.reserveUsed) {
      olpReserveUsed = true;
      summaryLines.push(
        'Tempos de mão de obra da tabela própria HENIZA (reserva): cota do Open Labor esgotada ou fonte indisponível.'
      );
    }
  }
  const openLabor = {
    ...(await getOpenLaborStatus()),
    cacheHits: olpCacheHits,
    reserveUsed: olpReserveUsed,
  };

  // Busca automática NHTSA (recalls multi-ano + software + complaints)
  if (make && model) {
    const nhtsa = await autoSearchNhtsa({
      make,
      model,
      year: year || undefined,
      description: desc,
    });
    if (nhtsa.hits.length) {
      hits.push(...nhtsa.hits);
      summaryLines.push(...nhtsa.summaryLines);
      sources.push(...nhtsa.sources);
    } else {
      summaryLines.push(
        `NHTSA: sem recalls/reclamações para ${make} ${model}${year ? ' ' + year : ''}.`
      );
      sources.push('NHTSA Recalls API');
    }
  }

  if (!summaryLines.length) summaryLines.push('Sem dados específicos nesta consulta.');
  sources.push('https://www.nhtsa.gov/recalls');
  sources.push('https://www.nhtsa.gov/nhtsa-datasets-and-apis');

  return {
    summaryLines,
    hits: hits.slice(0, 16),
    sources: Array.from(new Set(sources)),
    vinDecoded,
    dtc,
    torqueSpecs,
    laborTimes,
    temperature,
    openLabor,
  };
}
