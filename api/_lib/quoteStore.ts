/**
 * Cotações de peças com fornecedores (Fase 1: link público por token).
 * Isoladas por oficina (workshopId). O fornecedor recebe um link com
 * token próprio; no banco fica SÓ o hash sha256 do token — o token em
 * claro existe apenas na resposta da criação, para a pessoa enviar.
 * Privacidade: a cotação guarda peça + veículo, NUNCA placa nem cliente.
 * Persistência no padrão da casa: Postgres se houver, memória de reserva.
 * Desenho completo em docs/oficia-cotacao-fornecedores.md.
 */
import crypto from 'crypto';
import { isPostgresEnabled, query } from './pg.js';
import {
  DEFAULT_WORKSHOP_ID,
  ensurePlatformSchema,
  requireWorkshopId,
} from './platformStore.js';
import type { SupplierType } from './supplierStore.js';

export type QuoteStatus = 'aberta' | 'escolhida' | 'encerrada';
/** Status que a tela vê: 'vencida' é derivado (aberta + prazo passou). */
export type QuoteViewStatus = QuoteStatus | 'vencida';
export type QuoteAvailability = 'pronta' | 'prazo' | 'sem';

export type QuoteItem = { description: string; qty: number };

export type QuoteResponseItem = {
  /** Preço unitário em R$ (0 quando disponibilidade é 'sem'). */
  price: number;
  availability: QuoteAvailability;
  /** Prazo em horas (0 = pronta entrega ou sem a peça). */
  leadHours: number;
  brand?: string;
  code?: string;
};

export type QuoteResponse = {
  items: QuoteResponseItem[];
  deliveryFee: number;
  /** Validade da proposta do fornecedor, em horas. */
  validHours: number;
  notes?: string;
  responderName?: string;
  /** Calculado no servidor: soma price*qty dos disponíveis + entrega. */
  total: number;
  /** Maior prazo entre os itens disponíveis (pronta = 0). */
  leadHoursMax: number;
};

export type QuoteInvite = {
  supplierId: string;
  supplierName: string;
  supplierType?: SupplierType;
  /** Hash sha256 do token do link. Nunca sai no QuoteView. */
  tokenHash: string;
  respondedAt?: string;
  response?: QuoteResponse;
};

export type QuoteChoice = { itemIndex: number; supplierId: string };

export type SupplierQuote = {
  id: string;
  workshopId: string;
  osId: string;
  /** Só o veículo (marca/modelo/ano). Placa e cliente nunca entram. */
  vehicle: string;
  status: QuoteStatus;
  items: QuoteItem[];
  note?: string;
  invites: QuoteInvite[];
  choices: QuoteChoice[];
  createdAt: string;
  expiresAt: string;
  createdBy: string;
  updatedAt: string;
};

/** O que a API autenticada devolve: sem token, sem hash, sem workshopId. */
export type QuoteView = {
  id: string;
  osId: string;
  vehicle: string;
  status: QuoteViewStatus;
  items: QuoteItem[];
  note?: string;
  invites: Array<{
    supplierId: string;
    supplierName: string;
    supplierType: SupplierType;
    respondedAt?: string;
    response?: QuoteResponse;
  }>;
  choices: QuoteChoice[];
  createdAt: string;
  expiresAt: string;
  createdBy: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __henizaSupplierQuotes: SupplierQuote[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaSupplierQuotesSchema: boolean | undefined;
}

function mem(): SupplierQuote[] {
  if (!global.__henizaSupplierQuotes) global.__henizaSupplierQuotes = [];
  return global.__henizaSupplierQuotes;
}

const mine = (quote: SupplierQuote, workshopId: string) =>
  (quote.workshopId || DEFAULT_WORKSHOP_ID) === workshopId;

export const hashQuoteToken = (token: string) =>
  crypto.createHash('sha256').update(String(token)).digest('hex');

export function newQuoteToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

async function ensureSchema(): Promise<boolean> {
  if (!isPostgresEnabled()) {
    await ensurePlatformSchema();
    return false;
  }
  if (global.__henizaSupplierQuotesSchema) return ensurePlatformSchema();
  await query(`
    CREATE TABLE IF NOT EXISTS heniza_supplier_quotes (
      id TEXT NOT NULL,
      workshop_id TEXT NOT NULL DEFAULT '${DEFAULT_WORKSHOP_ID}',
      os_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'aberta',
      payload JSONB NOT NULL,
      token_hashes JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at TIMESTAMPTZ NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (workshop_id, id)
    );
    CREATE INDEX IF NOT EXISTS idx_supplier_quotes_os
      ON heniza_supplier_quotes (workshop_id, os_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_supplier_quotes_token
      ON heniza_supplier_quotes USING GIN (token_hashes);
  `);
  global.__henizaSupplierQuotesSchema = true;
  return ensurePlatformSchema();
}

function fromDb(r: Record<string, unknown>): SupplierQuote | null {
  let payload = r.payload as SupplierQuote;
  if (typeof payload === 'string') {
    try { payload = JSON.parse(payload); } catch { return null; }
  }
  if (!payload || typeof payload !== 'object' || !payload.id) return null;
  return {
    ...payload,
    workshopId: r.workshop_id ? String(r.workshop_id) : payload.workshopId || DEFAULT_WORKSHOP_ID,
    invites: Array.isArray(payload.invites) ? payload.invites : [],
    choices: Array.isArray(payload.choices) ? payload.choices : [],
    items: Array.isArray(payload.items) ? payload.items : [],
  };
}

async function persist(quote: SupplierQuote): Promise<SupplierQuote> {
  quote.updatedAt = new Date().toISOString();
  if (await ensureSchema()) {
    const r = await query(
      `INSERT INTO heniza_supplier_quotes
         (id, workshop_id, os_id, status, payload, token_hashes, created_at, expires_at, updated_at)
       VALUES ($1,$2,$3,$4,$5::jsonb,$6::jsonb,$7,$8,$9)
       ON CONFLICT (workshop_id, id) DO UPDATE SET
         status=EXCLUDED.status, payload=EXCLUDED.payload,
         token_hashes=EXCLUDED.token_hashes, expires_at=EXCLUDED.expires_at,
         updated_at=EXCLUDED.updated_at
       RETURNING *`,
      [
        quote.id, quote.workshopId, quote.osId, quote.status,
        JSON.stringify(quote),
        JSON.stringify(quote.invites.map((i) => i.tokenHash)),
        quote.createdAt, quote.expiresAt, quote.updatedAt,
      ]
    );
    const saved = r?.rows?.[0] ? fromDb(r.rows[0] as Record<string, unknown>) : null;
    if (saved) return saved;
  }
  const list = mem();
  const idx = list.findIndex((q) => mine(q, quote.workshopId) && q.id === quote.id);
  if (idx >= 0) list[idx] = quote; else list.push(quote);
  return quote;
}

export type CreateQuoteInput = {
  osId: string;
  vehicle: string;
  items: QuoteItem[];
  note?: string;
  suppliers: Array<{ id: string; name: string; supplierType?: SupplierType }>;
  createdBy: string;
  expiresAt: string;
};

/**
 * Cria a cotação e um token por fornecedor. O token em claro volta só
 * aqui (para montar os links); no store fica apenas o hash.
 */
export async function createQuote(
  workshopId: string,
  input: CreateQuoteInput
): Promise<{ quote: SupplierQuote; tokens: Array<{ supplierId: string; token: string }> }> {
  const wid = requireWorkshopId(workshopId);
  const now = new Date().toISOString();
  const tokens = input.suppliers.map((s) => ({ supplierId: s.id, token: newQuoteToken() }));
  const quote: SupplierQuote = {
    id: `cot-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`,
    workshopId: wid,
    osId: input.osId,
    vehicle: input.vehicle,
    status: 'aberta',
    items: input.items,
    note: input.note,
    invites: input.suppliers.map((s, i) => ({
      supplierId: s.id,
      supplierName: s.name,
      supplierType: s.supplierType,
      tokenHash: hashQuoteToken(tokens[i].token),
    })),
    choices: [],
    createdAt: now,
    expiresAt: input.expiresAt,
    createdBy: input.createdBy,
    updatedAt: now,
  };
  return { quote: await persist(quote), tokens };
}

export async function listQuotes(
  workshopId: string,
  osId?: string,
  limit = 50
): Promise<SupplierQuote[]> {
  const wid = requireWorkshopId(workshopId);
  const capped = Math.max(1, Math.min(200, Math.floor(limit) || 50));
  if (await ensureSchema()) {
    const r = osId
      ? await query(
          `SELECT * FROM heniza_supplier_quotes
            WHERE workshop_id=$1 AND os_id=$2
            ORDER BY created_at DESC LIMIT $3`,
          [wid, osId, capped]
        )
      : await query(
          `SELECT * FROM heniza_supplier_quotes
            WHERE workshop_id=$1
            ORDER BY created_at DESC LIMIT $2`,
          [wid, capped]
        );
    if (r) {
      return r.rows
        .map((row) => fromDb(row as Record<string, unknown>))
        .filter((q): q is SupplierQuote => Boolean(q));
    }
  }
  return mem()
    .filter((q) => mine(q, wid) && (!osId || q.osId === osId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, capped);
}

export async function getQuote(
  workshopId: string,
  id: string
): Promise<SupplierQuote | null> {
  const wid = requireWorkshopId(workshopId);
  if (!id) return null;
  if (await ensureSchema()) {
    const r = await query(
      `SELECT * FROM heniza_supplier_quotes WHERE workshop_id=$1 AND id=$2`,
      [wid, id]
    );
    if (r) return r.rows[0] ? fromDb(r.rows[0] as Record<string, unknown>) : null;
  }
  return mem().find((q) => mine(q, wid) && q.id === id) || null;
}

/** Salva alterações (resposta do fornecedor, escolha, encerramento). */
export async function saveQuote(quote: SupplierQuote): Promise<SupplierQuote> {
  requireWorkshopId(quote.workshopId);
  return persist(quote);
}

/**
 * Acha a cotação pelo token do link público (comparando o hash).
 * Devolve também o convite daquele fornecedor. Token errado = null,
 * sem dizer se a cotação existe.
 */
export async function findQuoteByToken(
  token: string
): Promise<{ quote: SupplierQuote; invite: QuoteInvite } | null> {
  const clean = String(token || '').trim();
  if (clean.length < 20 || clean.length > 200) return null;
  const hash = hashQuoteToken(clean);
  let candidates: SupplierQuote[] = [];
  if (await ensureSchema()) {
    const r = await query(
      `SELECT * FROM heniza_supplier_quotes WHERE token_hashes @> $1::jsonb LIMIT 5`,
      [JSON.stringify([hash])]
    );
    if (r) {
      candidates = r.rows
        .map((row) => fromDb(row as Record<string, unknown>))
        .filter((q): q is SupplierQuote => Boolean(q));
    }
  }
  if (!candidates.length) {
    candidates = mem().filter((q) => q.invites.some((i) => i.tokenHash === hash));
  }
  for (const quote of candidates) {
    const invite = quote.invites.find((i) => i.tokenHash === hash);
    if (invite) return { quote, invite };
  }
  return null;
}

/** Status derivado: aberta com prazo vencido vira 'vencida' na leitura. */
export function quoteViewStatus(quote: SupplierQuote, now = Date.now()): QuoteViewStatus {
  if (quote.status === 'aberta' && new Date(quote.expiresAt).getTime() <= now) {
    return 'vencida';
  }
  return quote.status;
}

export function toQuoteView(quote: SupplierQuote): QuoteView {
  return {
    id: quote.id,
    osId: quote.osId,
    vehicle: quote.vehicle,
    status: quoteViewStatus(quote),
    items: quote.items,
    note: quote.note,
    invites: quote.invites.map((invite) => ({
      supplierId: invite.supplierId,
      supplierName: invite.supplierName,
      supplierType: invite.supplierType || 'outro',
      respondedAt: invite.respondedAt,
      response: invite.response,
    })),
    choices: quote.choices,
    createdAt: quote.createdAt,
    expiresAt: quote.expiresAt,
    createdBy: quote.createdBy,
  };
}
