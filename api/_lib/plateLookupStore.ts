/**
 * Consulta por placa (Placa & FIPE) com cache POR OFICINA.
 * - Placa consultada fica no cadastro da oficina: repetir não gasta cota.
 * - Cache nunca é compartilhado entre oficinas; placa fora de estatística.
 * - Registro de uso guarda só oficina/resultado/data — sem a placa.
 * Postgres se DATABASE_URL, senão memória (dev/fallback honesto).
 */
import crypto from 'crypto';
import { isPostgresEnabled, query } from './pg.js';
import { ensurePlatformSchema } from './platformStore.js';

export type PlateFipeVersion = {
  codigo?: string | null;
  modelo?: string | null;
  valor?: number | null;
  valorTexto?: string | null;
  referencia?: string | null;
};

export type PlateVehicleData = {
  plate: string;
  make: string | null;
  model: string | null;
  version: string | null;
  manufacturingYear: number | null;
  modelYear: number | null;
  color: string | null;
  fuel: string | null;
  city: string | null;
  uf: string | null;
  situation: string | null;
  fipe: PlateFipeVersion | null;
  fipeVersions: PlateFipeVersion[];
};

export type CachedPlate = {
  data: PlateVehicleData;
  source: string;
  consultedAt: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __henizaPlateCache: Map<string, CachedPlate> | undefined;
  // eslint-disable-next-line no-var
  var __henizaPlateLookups: { workshopId: string; outcome: string; cached: boolean; createdAt: string }[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaPlateSchemaReady: boolean | undefined;
}

function memCache(): Map<string, CachedPlate> {
  if (!global.__henizaPlateCache) global.__henizaPlateCache = new Map();
  return global.__henizaPlateCache;
}
function memLookups() {
  if (!global.__henizaPlateLookups) global.__henizaPlateLookups = [];
  return global.__henizaPlateLookups;
}

export function normalizePlate(raw: unknown): string {
  return String(raw || '').replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 7);
}

export function isValidPlate(plate: string): boolean {
  return /^[A-Z]{3}[0-9]{4}$/.test(plate) || /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(plate);
}

const str = (v: unknown): string | null => {
  const s = String(v ?? '').trim();
  return s ? s.slice(0, 160) : null;
};
const num = (v: unknown): number | null => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};

function mapFipe(raw: unknown): PlateFipeVersion | null {
  if (!raw || typeof raw !== 'object') return null;
  const f = raw as Record<string, unknown>;
  const out: PlateFipeVersion = {
    codigo: str(f.codigo ?? f.code),
    modelo: str(f.modelo ?? f.model),
    valor: num(f.valor ?? f.value),
    valorTexto: str(f.valor_texto ?? f.valorTexto),
    referencia: str(f.referencia ?? f.reference),
  };
  return out.codigo || out.modelo || out.valor ? out : null;
}

/** Mapeia a resposta da API Placa & FIPE (defensivo: aceita variações). */
export function mapPlacaFipeResponse(payload: unknown, plate: string): PlateVehicleData | null {
  if (!payload || typeof payload !== 'object') return null;
  const p = payload as Record<string, unknown>;
  const v = (p.veiculo && typeof p.veiculo === 'object' ? p.veiculo : p) as Record<string, unknown>;
  const fipeRaw = (v.fipe && typeof v.fipe === 'object' ? v.fipe : p.fipe) as Record<string, unknown> | undefined;
  const versionsRaw = Array.isArray(fipeRaw?.versoes) ? fipeRaw.versoes : Array.isArray(p.versoes) ? p.versoes : [];
  const fipeVersions = versionsRaw.map(mapFipe).filter(Boolean) as PlateFipeVersion[];
  const data: PlateVehicleData = {
    plate,
    make: str(v.marca ?? v.make),
    model: str(v.modelo ?? v.model),
    version: str(v.versao ?? v.version),
    manufacturingYear: num(v.ano_fabricacao ?? v.anoFabricacao),
    modelYear: num(v.ano_modelo ?? v.anoModelo),
    color: str(v.cor ?? v.color),
    fuel: str(v.combustivel ?? v.fuel),
    city: str(v.municipio ?? v.cidade ?? v.city),
    uf: str(v.uf),
    situation: str(v.situacao ?? v.situation),
    fipe: mapFipe(fipeRaw) || fipeVersions[0] || null,
    fipeVersions,
  };
  return data.make || data.model || data.modelYear ? data : null;
}

/** Mensagem de oficina para cada erro.codigo da API. */
export function placaFipeErrorMessage(code: string): { status: number; error: string } {
  switch (code) {
    case 'placa_invalida':
      return { status: 400, error: 'Placa inválida — confere os 7 caracteres e tenta de novo.' };
    case 'placa_nao_encontrada':
      return { status: 404, error: 'Placa não encontrada na base. Preenche marca, modelo e ano na mão — não gastou consulta.' };
    case 'saldo_insuficiente':
      return { status: 402, error: 'Saldo de consultas por placa acabou. A HENIZA precisa recarregar (Pix, sem mensalidade) ou preencher na mão.' };
    case 'limite_excedido':
      return { status: 429, error: 'Limite de consultas por placa atingido agora. Tenta de novo em alguns minutos.' };
    case 'chave_invalida':
      return { status: 502, error: 'Chave da consulta por placa inválida. A HENIZA precisa conferir a ativação.' };
    default:
      return { status: 502, error: 'Consulta por placa indisponível agora. Preenche na mão e tenta depois.' };
  }
}

async function ensureSchema(): Promise<boolean> {
  if (!isPostgresEnabled()) return false;
  if (global.__henizaPlateSchemaReady) return ensurePlatformSchema();
  const res = await query(`
    CREATE TABLE IF NOT EXISTS heniza_plate_cache (
      workshop_id TEXT NOT NULL,
      plate TEXT NOT NULL,
      data JSONB NOT NULL,
      source TEXT NOT NULL DEFAULT 'placaefipe',
      consulted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (workshop_id, plate)
    );
    CREATE TABLE IF NOT EXISTS heniza_plate_lookups (
      id TEXT PRIMARY KEY,
      workshop_id TEXT NOT NULL,
      user_email TEXT,
      outcome TEXT NOT NULL,
      cached BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS heniza_plate_lookups_ws_idx
      ON heniza_plate_lookups (workshop_id, created_at DESC);
  `);
  if (res) global.__henizaPlateSchemaReady = true;
  return Boolean(res) && ensurePlatformSchema();
}

export async function getCachedPlate(workshopId: string, plate: string): Promise<CachedPlate | null> {
  if (await ensureSchema()) {
    const r = await query(
      `SELECT data, source, consulted_at FROM heniza_plate_cache WHERE workshop_id = $1 AND plate = $2`,
      [workshopId, plate]
    );
    const row = r?.rows?.[0] as Record<string, unknown> | undefined;
    if (!row) return null;
    const data = (typeof row.data === 'string' ? JSON.parse(row.data) : row.data) as PlateVehicleData;
    return { data, source: String(row.source || 'placaefipe'), consultedAt: new Date(row.consulted_at as string).toISOString() };
  }
  return memCache().get(`${workshopId}|${plate}`) || null;
}

export async function saveCachedPlate(workshopId: string, data: PlateVehicleData, source = 'placaefipe'): Promise<CachedPlate> {
  const entry: CachedPlate = { data, source, consultedAt: new Date().toISOString() };
  if (await ensureSchema()) {
    await query(
      `INSERT INTO heniza_plate_cache (workshop_id, plate, data, source, consulted_at)
       VALUES ($1, $2, $3::jsonb, $4, NOW())
       ON CONFLICT (workshop_id, plate)
       DO UPDATE SET data = EXCLUDED.data, source = EXCLUDED.source, consulted_at = NOW()`,
      [workshopId, data.plate, JSON.stringify(data), source]
    );
    return entry;
  }
  memCache().set(`${workshopId}|${data.plate}`, entry);
  return entry;
}

/** Registro de uso SEM placa (só oficina, resultado e data). */
export async function logPlateLookup(workshopId: string, userEmail: string | undefined, outcome: string, cached: boolean): Promise<void> {
  const createdAt = new Date().toISOString();
  if (await ensureSchema()) {
    await query(
      `INSERT INTO heniza_plate_lookups (id, workshop_id, user_email, outcome, cached, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [crypto.randomUUID(), workshopId, userEmail || null, outcome.slice(0, 60), cached]
    );
    return;
  }
  memLookups().push({ workshopId, outcome, cached, createdAt });
}

/** Uso do mês: consultas externas (gastam cota) × cache (grátis). */
export async function plateUsageThisMonth(workshopId?: string): Promise<{ external: number; cached: number }> {
  if (await ensureSchema()) {
    const r = workshopId
      ? await query(
          `SELECT cached, COUNT(*)::int AS n FROM heniza_plate_lookups
           WHERE workshop_id = $1 AND created_at >= date_trunc('month', NOW()) GROUP BY cached`,
          [workshopId]
        )
      : await query(
          `SELECT cached, COUNT(*)::int AS n FROM heniza_plate_lookups
           WHERE created_at >= date_trunc('month', NOW()) GROUP BY cached`
        );
    let external = 0;
    let cached = 0;
    for (const row of (r?.rows || []) as Record<string, unknown>[]) {
      if (row.cached === true) cached = Number(row.n) || 0;
      else external += Number(row.n) || 0;
    }
    return { external, cached };
  }
  const month = new Date().toISOString().slice(0, 7);
  const rows = memLookups().filter(
    (l) => l.createdAt.startsWith(month) && (!workshopId || l.workshopId === workshopId)
  );
  return {
    external: rows.filter((l) => !l.cached).length,
    cached: rows.filter((l) => l.cached).length,
  };
}
