/**
 * Modelo comercial do OficIA (decisão do Tael, 2026-12-19):
 * sem mensalidade; a HENIZA cobra 2% do que passar pelo OficIA —
 * OS aprovada pelo cliente, paga e entregue. Cada oficina recebe no
 * Pix dela (a HENIZA não custodia dinheiro do serviço); no fim do
 * mês sai um extrato transparente e a oficina paga a HENIZA no Pix
 * configurado pelo admin HENIZA. Teto mensal por porte protege a
 * oficina grande (padrão R$ 999/mês, configurável pelo admin).
 *
 * Ledger idempotente por OS+versão do orçamento. Dinheiro falha
 * fechado: com Postgres configurado e inacessível, nada é gravado
 * em memória nem sucesso fantasma é devolvido. A chave Pix da
 * HENIZA mora só na configuração do servidor (admin), nunca no
 * código nem no bundle.
 */
import crypto from 'crypto';
import { isPostgresEnabled, query } from './pg.js';
import { getWorkshop, requireWorkshopId, trialInfo } from './platformStore.js';
import { budgetTotal, type OsFlow } from './sectorStore.js';
import { recordGateEvent } from './gateEvents.js';

export class FeeError extends Error {
  status: number;
  constructor(message: string, status = 400) { super(message); this.status = status; }
}

export type FeeConfig = {
  rateBps: number;          // 200 = 2%
  capCents: number;         // teto mensal por oficina
  pixKey?: string;          // Pix da HENIZA (config do admin, fora do código)
  pixReceiver?: string;
  updatedBy?: string; updatedAt?: string;
};
export const DEFAULT_FEE_CONFIG: FeeConfig = { rateBps: 200, capCents: 99900 };

export type FeeEntryStatus = 'aberto' | 'fechado' | 'pago' | 'estornado';
export type FeeEntry = {
  id: string; workshopId: string; osId: string; budgetVersion: number;
  plate?: string;
  baseCents: number; partsCents: number; laborCents: number; otherCents: number;
  rateBps: number; feeCents: number;
  competence: string; // YYYY-MM (mês da entrega, America/Sao_Paulo)
  status: FeeEntryStatus;
  deliveredAt?: string; createdAt: string; updatedAt: string;
  reversedReason?: string;
};
export type FeeCompetence = {
  workshopId: string; competence: string;
  status: 'aberto' | 'fechado' | 'pago';
  baseCents: number; feeCents: number; capCents: number; dueCents: number;
  paidCents: number; dueDate: string;
  closedBy?: string; closedAt?: string; paidBy?: string; paidAt?: string;
};
export type FeeAuditEntry = {
  id: string; workshopId: string; competence: string; action: string;
  actor: string; amountCents?: number; detail?: string; at: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __henizaFeeConfig: FeeConfig | undefined;
  // eslint-disable-next-line no-var
  var __henizaFeeEntries: FeeEntry[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaFeeCompetences: FeeCompetence[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaFeeAudit: FeeAuditEntry[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaFeeSchema: boolean | undefined;
}
const memEntries = () => (global.__henizaFeeEntries ??= []);
const memCompetences = () => (global.__henizaFeeCompetences ??= []);
const memAudit = () => (global.__henizaFeeAudit ??= []);
const now = () => new Date().toISOString();
const cents = (v: number) => Math.round(v * 100);

/** Competência (YYYY-MM) no fuso da oficina. */
export function competenceOf(iso: string): string {
  const d = new Date(iso);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit',
  }).formatToParts(d);
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  return `${y}-${m}`;
}
export function nextCompetence(c: string): string {
  const [y, m] = c.split('-').map(Number);
  const d = new Date(Date.UTC(y, m, 1)); // m já é o mês seguinte em base 0
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}
/** Vencimento: dia 10 do mês seguinte à competência. */
export function dueDateOf(c: string): string {
  return `${nextCompetence(c)}-10`;
}

type Store = 'pg' | 'memory';
async function store(): Promise<Store> {
  if (!isPostgresEnabled()) return 'memory';
  if (!global.__henizaFeeSchema) {
    const r = await query(`
      CREATE TABLE IF NOT EXISTS heniza_platform_fee_config (
        id TEXT PRIMARY KEY, rate_bps INT NOT NULL DEFAULT 200,
        cap_cents INT NOT NULL DEFAULT 99900,
        pix_key TEXT, pix_receiver TEXT, updated_by TEXT,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS heniza_platform_fee_entries (
        id TEXT PRIMARY KEY, workshop_id TEXT NOT NULL, os_id TEXT NOT NULL,
        budget_version INT NOT NULL DEFAULT 1, plate TEXT,
        base_cents INT NOT NULL, parts_cents INT NOT NULL DEFAULT 0,
        labor_cents INT NOT NULL DEFAULT 0, other_cents INT NOT NULL DEFAULT 0,
        rate_bps INT NOT NULL, fee_cents INT NOT NULL,
        competence TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'aberto',
        delivered_at TIMESTAMPTZ, reversed_reason TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (workshop_id, os_id, budget_version)
      );
      CREATE INDEX IF NOT EXISTS idx_fee_entries_ws
        ON heniza_platform_fee_entries (workshop_id, competence);
      CREATE TABLE IF NOT EXISTS heniza_platform_fee_competences (
        workshop_id TEXT NOT NULL, competence TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'aberto',
        base_cents INT NOT NULL DEFAULT 0, fee_cents INT NOT NULL DEFAULT 0,
        cap_cents INT NOT NULL DEFAULT 99900, due_cents INT NOT NULL DEFAULT 0,
        paid_cents INT NOT NULL DEFAULT 0,
        closed_by TEXT, closed_at TIMESTAMPTZ, paid_by TEXT, paid_at TIMESTAMPTZ,
        PRIMARY KEY (workshop_id, competence)
      );
      CREATE TABLE IF NOT EXISTS heniza_platform_fee_audit (
        id TEXT PRIMARY KEY, workshop_id TEXT NOT NULL, competence TEXT NOT NULL,
        action TEXT NOT NULL, actor TEXT NOT NULL, amount_cents INT,
        detail TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    if (!r) throw new FeeError('Banco indisponível agora. Nada foi registrado — tenta de novo em instantes.', 503);
    global.__henizaFeeSchema = true;
  }
  return 'pg';
}

async function pgQuery(text: string, params?: unknown[]) {
  const r = await query(text, params);
  if (!r) throw new FeeError('Banco indisponível agora. Nada foi registrado — tenta de novo em instantes.', 503);
  return r;
}

export async function getFeeConfig(): Promise<FeeConfig> {
  if ((await store()) === 'memory') return { ...DEFAULT_FEE_CONFIG, ...(global.__henizaFeeConfig || {}) };
  const r = await pgQuery('SELECT * FROM heniza_platform_fee_config WHERE id=$1', ['heniza']);
  const row = r.rows[0] as Record<string, unknown> | undefined;
  if (!row) return { ...DEFAULT_FEE_CONFIG };
  return {
    rateBps: Number(row.rate_bps), capCents: Number(row.cap_cents),
    pixKey: (row.pix_key as string) || undefined,
    pixReceiver: (row.pix_receiver as string) || undefined,
    updatedBy: (row.updated_by as string) || undefined,
    updatedAt: row.updated_at ? new Date(row.updated_at as string).toISOString() : undefined,
  };
}

export async function updateFeeConfig(
  patch: { rateBps?: number; capCents?: number; pixKey?: string; pixReceiver?: string },
  actor: string
): Promise<FeeConfig> {
  const current = await getFeeConfig();
  const next: FeeConfig = {
    rateBps: patch.rateBps != null
      ? Math.max(0, Math.min(2000, Math.round(patch.rateBps))) : current.rateBps,
    capCents: patch.capCents != null
      ? Math.max(0, Math.min(100_000_00, Math.round(patch.capCents))) : current.capCents,
    pixKey: patch.pixKey != null ? patch.pixKey.trim().slice(0, 120) || undefined : current.pixKey,
    pixReceiver: patch.pixReceiver != null
      ? patch.pixReceiver.trim().slice(0, 120) || undefined : current.pixReceiver,
    updatedBy: actor, updatedAt: now(),
  };
  if ((await store()) === 'memory') { global.__henizaFeeConfig = next; return next; }
  await pgQuery(
    `INSERT INTO heniza_platform_fee_config (id,rate_bps,cap_cents,pix_key,pix_receiver,updated_by,updated_at)
     VALUES ('heniza',$1,$2,$3,$4,$5,NOW())
     ON CONFLICT (id) DO UPDATE SET rate_bps=$1,cap_cents=$2,pix_key=$3,pix_receiver=$4,updated_by=$5,updated_at=NOW()`,
    [next.rateBps, next.capCents, next.pixKey || null, next.pixReceiver || null, actor]
  );
  return next;
}

function entryFromDb(x: Record<string, unknown>): FeeEntry {
  return {
    id: String(x.id), workshopId: String(x.workshop_id), osId: String(x.os_id),
    budgetVersion: Number(x.budget_version), plate: (x.plate as string) || undefined,
    baseCents: Number(x.base_cents), partsCents: Number(x.parts_cents),
    laborCents: Number(x.labor_cents), otherCents: Number(x.other_cents),
    rateBps: Number(x.rate_bps), feeCents: Number(x.fee_cents),
    competence: String(x.competence), status: x.status as FeeEntryStatus,
    deliveredAt: x.delivered_at ? new Date(x.delivered_at as string).toISOString() : undefined,
    createdAt: new Date(x.created_at as string).toISOString(),
    updatedAt: new Date(x.updated_at as string).toISOString(),
    reversedReason: (x.reversed_reason as string) || undefined,
  };
}

async function listEntries(workshopId?: string, competence?: string): Promise<FeeEntry[]> {
  if ((await store()) === 'memory') {
    return memEntries().filter((e) =>
      (!workshopId || e.workshopId === workshopId) && (!competence || e.competence === competence));
  }
  const where: string[] = []; const params: unknown[] = [];
  if (workshopId) { params.push(workshopId); where.push(`workshop_id=$${params.length}`); }
  if (competence) { params.push(competence); where.push(`competence=$${params.length}`); }
  const r = await pgQuery(
    `SELECT * FROM heniza_platform_fee_entries ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
     ORDER BY created_at ASC LIMIT 5000`, params);
  return r.rows.map((x) => entryFromDb(x as Record<string, unknown>));
}

async function saveEntry(e: FeeEntry): Promise<FeeEntry> {
  e.updatedAt = now();
  if ((await store()) === 'memory') {
    const list = memEntries();
    const i = list.findIndex((x) => x.id === e.id);
    if (i >= 0) list[i] = e; else list.push(e);
    return e;
  }
  const r = await pgQuery(
    `INSERT INTO heniza_platform_fee_entries
       (id,workshop_id,os_id,budget_version,plate,base_cents,parts_cents,labor_cents,other_cents,
        rate_bps,fee_cents,competence,status,delivered_at,reversed_reason,created_at,updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,NOW())
     ON CONFLICT (workshop_id, os_id, budget_version) DO UPDATE SET
       base_cents=$6,parts_cents=$7,labor_cents=$8,other_cents=$9,rate_bps=$10,
       fee_cents=$11,competence=$12,status=$13,reversed_reason=$15,updated_at=NOW()
     RETURNING *`,
    [e.id, e.workshopId, e.osId, e.budgetVersion, e.plate || null, e.baseCents, e.partsCents,
     e.laborCents, e.otherCents, e.rateBps, e.feeCents, e.competence, e.status,
     e.deliveredAt || null, e.reversedReason || null, e.createdAt]
  );
  return entryFromDb(r.rows[0] as Record<string, unknown>);
}

async function getCompetence(workshopId: string, competence: string): Promise<FeeCompetence | null> {
  if ((await store()) === 'memory') {
    return memCompetences().find((c) => c.workshopId === workshopId && c.competence === competence) || null;
  }
  const r = await pgQuery(
    'SELECT * FROM heniza_platform_fee_competences WHERE workshop_id=$1 AND competence=$2',
    [workshopId, competence]);
  const x = r.rows[0] as Record<string, unknown> | undefined;
  if (!x) return null;
  return {
    workshopId, competence, status: x.status as FeeCompetence['status'],
    baseCents: Number(x.base_cents), feeCents: Number(x.fee_cents),
    capCents: Number(x.cap_cents), dueCents: Number(x.due_cents),
    paidCents: Number(x.paid_cents), dueDate: dueDateOf(competence),
    closedBy: (x.closed_by as string) || undefined,
    closedAt: x.closed_at ? new Date(x.closed_at as string).toISOString() : undefined,
    paidBy: (x.paid_by as string) || undefined,
    paidAt: x.paid_at ? new Date(x.paid_at as string).toISOString() : undefined,
  };
}

async function saveCompetence(c: FeeCompetence): Promise<FeeCompetence> {
  if ((await store()) === 'memory') {
    const list = memCompetences();
    const i = list.findIndex((x) => x.workshopId === c.workshopId && x.competence === c.competence);
    if (i >= 0) list[i] = c; else list.push(c);
    return c;
  }
  await pgQuery(
    `INSERT INTO heniza_platform_fee_competences
       (workshop_id,competence,status,base_cents,fee_cents,cap_cents,due_cents,paid_cents,closed_by,closed_at,paid_by,paid_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
     ON CONFLICT (workshop_id, competence) DO UPDATE SET
       status=$3,base_cents=$4,fee_cents=$5,cap_cents=$6,due_cents=$7,paid_cents=$8,
       closed_by=$9,closed_at=$10,paid_by=$11,paid_at=$12`,
    [c.workshopId, c.competence, c.status, c.baseCents, c.feeCents, c.capCents, c.dueCents,
     c.paidCents, c.closedBy || null, c.closedAt || null, c.paidBy || null, c.paidAt || null]
  );
  return c;
}

async function audit(workshopId: string, competence: string, action: string,
  actor: string, amountCents?: number, detail?: string): Promise<void> {
  const entry: FeeAuditEntry = {
    id: `fee-audit-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
    workshopId, competence, action, actor, amountCents, detail, at: now(),
  };
  if ((await store()) === 'memory') { memAudit().push(entry); return; }
  await pgQuery(
    `INSERT INTO heniza_platform_fee_audit (id,workshop_id,competence,action,actor,amount_cents,detail)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [entry.id, workshopId, competence, action, actor, amountCents ?? null, detail || null]);
}

export async function listFeeAudit(workshopId: string, competence: string): Promise<FeeAuditEntry[]> {
  if ((await store()) === 'memory') {
    return memAudit().filter((a) => a.workshopId === workshopId && a.competence === competence);
  }
  const r = await pgQuery(
    `SELECT * FROM heniza_platform_fee_audit WHERE workshop_id=$1 AND competence=$2
     ORDER BY created_at ASC LIMIT 200`, [workshopId, competence]);
  return r.rows.map((x: any) => ({
    id: String(x.id), workshopId, competence, action: String(x.action),
    actor: String(x.actor), amountCents: x.amount_cents != null ? Number(x.amount_cents) : undefined,
    detail: x.detail || undefined, at: new Date(x.created_at).toISOString(),
  }));
}

/**
 * Sincroniza o ledger com a OS: só nasce cobrança de OS aprovada,
 * paga e entregue. Idempotente por OS+versão — chamar de novo não
 * duplica; valor corrigido antes do fechamento atualiza a linha.
 * Retorno/garantia registrado estorna (ou gera ajuste se já pago).
 */
export async function syncFeeForOs(os: OsFlow): Promise<FeeEntry | null> {
  const wid = requireWorkshopId(os.workshopId);
  const version = os.budget?.version || 1;
  const existing = (await listEntries(wid)).find(
    (e) => e.osId === os.id && e.budgetVersion === version && !e.id.startsWith('fee-adj-'));

  if (os.returnInfo && existing && existing.status !== 'estornado') {
    return reverseFeeEntry(existing, `Retorno/garantia: ${os.returnInfo.reason}`);
  }

  const approved = os.budget?.clientDecision?.decision === 'aprovado';
  const paidAmount = os.budget?.payment?.amount || 0;
  const delivered = os.stage === 'entregue' || os.status === 'entregue';
  if (!approved || !delivered || paidAmount <= 0) return existing || null;

  const total = budgetTotal(os.budget);
  const base = Math.min(paidAmount, total); // só o efetivamente confirmado
  if (base <= 0) return existing || null;
  const sumKind = (kind: string) => cents((os.budget?.items || [])
    .filter((i) => i.kind === kind)
    .reduce((s, i) => s + i.qty * i.unitPrice, 0));
  const partsCents = sumKind('peca');
  const laborCents = sumKind('mao_de_obra');
  const baseCents = cents(base);
  const otherCents = Math.max(0, baseCents - partsCents - laborCents);
  const config = await getFeeConfig();
  const deliveredAt = os.deliveredAt || now();
  // Teste grátis de 7 dias: OS entregue dentro do período entra no
  // extrato com taxa zero (transparente), sem cobrança dos 2%.
  const workshop = await getWorkshop(wid).catch(() => null);
  const inTrial = Boolean(workshop && trialInfo(workshop, Date.parse(deliveredAt) || Date.now()).active);
  let competence = existing?.competence || competenceOf(deliveredAt);
  // Competência já fechada/paga não recebe linha nova: cai na próxima aberta.
  if (!existing) {
    let guard = 0;
    while (guard++ < 24) {
      const comp = await getCompetence(wid, competence);
      if (!comp || comp.status === 'aberto') break;
      competence = nextCompetence(competence);
    }
  }
  if (existing && (existing.status === 'fechado' || existing.status === 'pago')) {
    return existing; // fechado não muda por sincronização
  }
  const entry: FeeEntry = {
    id: existing?.id || `fee-${wid}-${os.id}-v${version}`,
    workshopId: wid, osId: os.id, budgetVersion: version, plate: os.plate,
    baseCents, partsCents, laborCents, otherCents,
    rateBps: inTrial ? 0 : config.rateBps,
    feeCents: inTrial ? 0 : Math.round((baseCents * config.rateBps) / 10000),
    competence, status: 'aberto', deliveredAt,
    createdAt: existing?.createdAt || now(), updatedAt: now(),
  };
  const saved = await saveEntry(entry);
  if (!existing) {
    void recordGateEvent(wid, 'fee_accrued', {
      osId: os.id, amount: saved.feeCents / 100,
      meta: { baseCents: saved.baseCents, competence },
    });
  }
  return saved;
}

async function reverseFeeEntry(entry: FeeEntry, reason: string): Promise<FeeEntry> {
  if (entry.status === 'pago') {
    // Já pago: ajuste negativo na competência atual, idempotente.
    const adjId = `fee-adj-${entry.workshopId}-${entry.osId}-v${entry.budgetVersion}`;
    const existingAdj = (await listEntries(entry.workshopId)).find((e) => e.id === adjId);
    if (!existingAdj) {
      let adjCompetence = competenceOf(now());
      let guard = 0;
      while (guard++ < 24) {
        const comp = await getCompetence(entry.workshopId, adjCompetence);
        if (!comp || comp.status === 'aberto') break;
        adjCompetence = nextCompetence(adjCompetence);
      }
      await saveEntry({
        id: adjId, workshopId: entry.workshopId, osId: entry.osId,
        budgetVersion: entry.budgetVersion, plate: entry.plate,
        baseCents: -entry.baseCents, partsCents: -entry.partsCents,
        laborCents: -entry.laborCents, otherCents: -entry.otherCents,
        rateBps: entry.rateBps, feeCents: -entry.feeCents,
        competence: adjCompetence, status: 'aberto',
        deliveredAt: entry.deliveredAt, createdAt: now(), updatedAt: now(),
        reversedReason: reason,
      });
      await audit(entry.workshopId, adjCompetence, 'ajuste-estorno', 'sistema',
        -entry.feeCents, reason);
    }
    return entry;
  }
  const saved = await saveEntry({ ...entry, status: 'estornado', reversedReason: reason });
  await audit(entry.workshopId, entry.competence, 'estorno', 'sistema', -entry.feeCents, reason);
  void recordGateEvent(entry.workshopId, 'fee_reversed', {
    osId: entry.osId, amount: -entry.feeCents / 100, meta: { competence: entry.competence },
  });
  return saved;
}

/** Estorno manual (ex.: OS apagada depois da entrega). */
export async function reverseFeeForOs(workshopId: string, osId: string, reason: string): Promise<void> {
  const wid = requireWorkshopId(workshopId);
  const entries = (await listEntries(wid)).filter(
    (e) => e.osId === osId && !e.id.startsWith('fee-adj-') && e.status !== 'estornado');
  for (const e of entries) await reverseFeeEntry(e, reason);
}

export type FeeStatement = {
  workshopId: string; competence: string; status: FeeCompetence['status'];
  entries: FeeEntry[];
  baseCents: number; partsCents: number; laborCents: number;
  feeCents: number; capCents: number; capApplied: boolean;
  dueCents: number; paidCents: number; balanceCents: number;
  dueDate: string; rateBps: number;
  pix: { key: string; receiver?: string } | null;
  closedBy?: string; closedAt?: string; paidBy?: string; paidAt?: string;
};

export async function feeStatement(workshopId: string, competence: string): Promise<FeeStatement> {
  const wid = requireWorkshopId(workshopId);
  if (!/^\d{4}-\d{2}$/.test(competence)) throw new FeeError('Competência inválida (AAAA-MM).');
  const config = await getFeeConfig();
  const entries = (await listEntries(wid, competence))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const comp = await getCompetence(wid, competence);
  const active = entries.filter((e) => e.status !== 'estornado');
  const baseCents = active.reduce((s, e) => s + e.baseCents, 0);
  const feeCents = active.reduce((s, e) => s + e.feeCents, 0);
  const frozen = comp && comp.status !== 'aberto';
  const capCents = frozen ? comp.capCents : config.capCents;
  const dueCents = frozen ? comp.dueCents : Math.max(0, Math.min(feeCents, capCents));
  const paidCents = comp?.paidCents || 0;
  return {
    workshopId: wid, competence, status: comp?.status || 'aberto',
    entries,
    baseCents: frozen ? comp.baseCents : baseCents,
    partsCents: active.reduce((s, e) => s + e.partsCents, 0),
    laborCents: active.reduce((s, e) => s + e.laborCents, 0),
    feeCents: frozen ? comp.feeCents : feeCents,
    capCents, capApplied: feeCents > capCents,
    dueCents, paidCents, balanceCents: Math.max(0, dueCents - paidCents),
    dueDate: dueDateOf(competence), rateBps: config.rateBps,
    pix: config.pixKey ? { key: config.pixKey, receiver: config.pixReceiver } : null,
    closedBy: comp?.closedBy, closedAt: comp?.closedAt,
    paidBy: comp?.paidBy, paidAt: comp?.paidAt,
  };
}

/** Admin HENIZA fecha a competência: congela base, teto e devido. */
export async function closeFeeCompetence(
  workshopId: string, competence: string, actor: string
): Promise<FeeStatement> {
  const wid = requireWorkshopId(workshopId);
  const st = await feeStatement(wid, competence);
  if (st.status !== 'aberto') throw new FeeError('Competência já fechada ou paga.', 409);
  await saveCompetence({
    workshopId: wid, competence, status: 'fechado',
    baseCents: st.baseCents, feeCents: st.feeCents, capCents: st.capCents,
    dueCents: st.dueCents, paidCents: st.paidCents, dueDate: st.dueDate,
    closedBy: actor, closedAt: now(),
  });
  for (const e of st.entries) {
    if (e.status === 'aberto') await saveEntry({ ...e, status: 'fechado' });
  }
  await audit(wid, competence, 'fechamento', actor, st.dueCents,
    `Base R$ ${(st.baseCents / 100).toFixed(2)} · teto ${st.capApplied ? 'aplicado' : 'não atingido'}`);
  return feeStatement(wid, competence);
}

/**
 * Baixa manual do Pix recebido pela HENIZA. Menor que o devido =
 * parcial registrada (saldo continua). Maior que o saldo = recusa,
 * para não esconder erro de digitação.
 */
export async function registerFeePayment(
  workshopId: string, competence: string, amountCents: number, actor: string
): Promise<FeeStatement> {
  const wid = requireWorkshopId(workshopId);
  const amount = Math.round(amountCents);
  if (!amount || amount <= 0) throw new FeeError('Informe o valor recebido.');
  const st = await feeStatement(wid, competence);
  if (st.status === 'aberto') throw new FeeError('Feche a competência antes de registrar a baixa.', 409);
  if (st.status === 'pago') throw new FeeError('Competência já paga.', 409);
  if (amount > st.balanceCents) {
    throw new FeeError(
      `Valor maior que o saldo devido (R$ ${(st.balanceCents / 100).toFixed(2)}). Confira o Pix recebido.`);
  }
  const comp = await getCompetence(wid, competence);
  if (!comp) throw new FeeError('Competência não encontrada.', 404);
  const paidCents = comp.paidCents + amount;
  const settled = paidCents >= comp.dueCents;
  await saveCompetence({
    ...comp, paidCents, status: settled ? 'pago' : 'fechado',
    paidBy: settled ? actor : comp.paidBy, paidAt: settled ? now() : comp.paidAt,
  });
  if (settled) {
    for (const e of st.entries) {
      if (e.status === 'fechado') await saveEntry({ ...e, status: 'pago' });
    }
  }
  await audit(wid, competence, settled ? 'baixa-total' : 'baixa-parcial', actor, amount,
    settled ? 'Competência quitada' : `Saldo restante R$ ${((comp.dueCents - paidCents) / 100).toFixed(2)}`);
  void recordGateEvent(wid, 'fee_paid', {
    amount: amount / 100, meta: { competence, settled },
  });
  return feeStatement(wid, competence);
}

/** Visão HENIZA admin: por oficina e competência. */
export async function feeAdminOverview(): Promise<{
  config: FeeConfig;
  rows: { workshopId: string; competence: string; status: string;
    baseCents: number; feeCents: number; dueCents: number;
    paidCents: number; balanceCents: number; entries: number }[];
}> {
  const config = await getFeeConfig();
  const entries = await listEntries();
  const keys = new Map<string, { workshopId: string; competence: string }>();
  for (const e of entries) keys.set(`${e.workshopId}|${e.competence}`,
    { workshopId: e.workshopId, competence: e.competence });
  const rows = [];
  for (const { workshopId, competence } of keys.values()) {
    const st = await feeStatement(workshopId, competence);
    rows.push({
      workshopId, competence, status: st.status, baseCents: st.baseCents,
      feeCents: st.feeCents, dueCents: st.dueCents, paidCents: st.paidCents,
      balanceCents: st.balanceCents,
      entries: st.entries.filter((e) => e.status !== 'estornado').length,
    });
  }
  rows.sort((a, b) => b.competence.localeCompare(a.competence)
    || a.workshopId.localeCompare(b.workshopId));
  return { config, rows };
}

/** Números do modelo para o painel do gate (30 dias por competência atual). */
export async function feeGateSummary(workshopId: string) {
  const wid = requireWorkshopId(workshopId);
  const entries = await listEntries(wid);
  const active = entries.filter((e) => e.status !== 'estornado');
  const volumeCents = active.reduce((s, e) => s + e.baseCents, 0);
  const dueCents = active
    .filter((e) => e.status !== 'pago')
    .reduce((s, e) => s + e.feeCents, 0);
  const receivedCents = entries.filter((e) => e.status === 'pago')
    .reduce((s, e) => s + e.feeCents, 0);
  return {
    chargeableOs: active.filter((e) => !e.id.startsWith('fee-adj-')).length,
    volumeCents,
    avgTicketCents: active.length ? Math.round(volumeCents / active.length) : null,
    henizaDueCents: Math.max(0, dueCents),
    henizaReceivedCents: receivedCents,
    reversals: entries.filter((e) => e.status === 'estornado').length
      + entries.filter((e) => e.id.startsWith('fee-adj-')).length,
  };
}
