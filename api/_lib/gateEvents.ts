/**
 * Instrumentação mínima do gate de entrada forte do OficIA.
 * Eventos de operação sem dado pessoal desnecessário: sem placa, nome,
 * telefone, CPF ou texto livre do cliente. Só IDs internos, etapa,
 * valores agregáveis e tempos — para responder com número se a porta
 * pode abrir: aprovação, prova, Pix, entrega, retorno, suporte e IA.
 */
import { isPostgresEnabled, query } from './pg.js';
import { requireWorkshopId } from './platformStore.js';

export type GateEventType =
  | 'os_created' | 'os_stage' | 'proof_recorded' | 'budget_sent'
  | 'client_approved' | 'client_refused' | 'pix_confirmed'
  | 'payment_recorded' | 'delivered' | 'return_recorded'
  | 'assistant_answered' | 'assistant_fallback' | 'ai_failure' | 'ai_quota'
  | 'fee_accrued' | 'fee_reversed' | 'fee_paid';

export type GateEvent = {
  id: string; workshopId: string; type: GateEventType; osId?: string;
  stage?: string; amount?: number; durationMs?: number; meta?: Record<string, unknown>;
  createdAt: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __henizaGateEvents: GateEvent[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaGateSchema: boolean | undefined;
}
const mem = () => (global.__henizaGateEvents ??= []);

async function ensureSchema(): Promise<boolean> {
  if (!isPostgresEnabled()) return false;
  if (global.__henizaGateSchema) return true;
  const r = await query(`
    CREATE TABLE IF NOT EXISTS heniza_gate_events (
      id TEXT PRIMARY KEY, workshop_id TEXT NOT NULL, type TEXT NOT NULL,
      os_id TEXT, stage TEXT, amount DOUBLE PRECISION, duration_ms INT,
      meta JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_gate_events_workshop
      ON heniza_gate_events (workshop_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_gate_events_type
      ON heniza_gate_events (workshop_id, type, created_at DESC);
  `);
  if (r) global.__henizaGateSchema = true;
  return Boolean(r);
}

const cleanMeta = (meta?: Record<string, unknown>) => {
  if (!meta) return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta).slice(0, 12)) {
    if (['string', 'number', 'boolean'].includes(typeof v)) out[k.slice(0, 40)] = typeof v === 'string' ? v.slice(0, 80) : v;
  }
  return out;
};

/** Registra evento do gate. Nunca derruba a operação principal. */
export async function recordGateEvent(
  workshopId: string,
  type: GateEventType,
  opts: { osId?: string; stage?: string; amount?: number; durationMs?: number; meta?: Record<string, unknown> } = {}
): Promise<void> {
  try {
    const wid = requireWorkshopId(workshopId);
    const event: GateEvent = {
      id: `gate-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      workshopId: wid, type,
      osId: opts.osId?.slice(0, 80), stage: opts.stage?.slice(0, 40),
      amount: opts.amount != null && Number.isFinite(opts.amount) ? Math.round(opts.amount * 100) / 100 : undefined,
      durationMs: opts.durationMs != null && Number.isFinite(opts.durationMs) ? Math.round(opts.durationMs) : undefined,
      meta: cleanMeta(opts.meta), createdAt: new Date().toISOString(),
    };
    if (await ensureSchema()) {
      await query(
        `INSERT INTO heniza_gate_events (id,workshop_id,type,os_id,stage,amount,duration_ms,meta,created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9)`,
        [event.id, wid, type, event.osId || null, event.stage || null,
         event.amount ?? null, event.durationMs ?? null, JSON.stringify(event.meta), event.createdAt]
      );
      return;
    }
    mem().unshift(event);
    if (mem().length > 5000) mem().length = 5000;
  } catch { /* métrica não pode quebrar o balcão */ }
}

export type GateMetrics = {
  days: number; osCreated: number; budgetsSent: number;
  approved: number; refused: number; approvalRate: number | null;
  avgApprovalMinutes: number | null;
  proofRecorded: number; pixConfirmed: number; paymentsRecorded: number;
  delivered: number; returns: number; returnRate: number | null;
  assistantAnswered: number; assistantFallback: number;
  aiFailures: number; aiQuota: number;
  byStage: Record<string, number>;
};

export async function gateMetrics(workshopId: string, days = 30): Promise<GateMetrics> {
  const wid = requireWorkshopId(workshopId);
  const since = Date.now() - days * 24 * 3600 * 1000;
  let events: GateEvent[] = [];
  if (await ensureSchema()) {
    const r = await query(
      `SELECT * FROM heniza_gate_events WHERE workshop_id=$1 AND created_at >= $2
       ORDER BY created_at DESC LIMIT 10000`,
      [wid, new Date(since).toISOString()]
    );
    if (r) {
      events = r.rows.map((x: any) => ({
        id: String(x.id), workshopId: wid, type: x.type, osId: x.os_id || undefined,
        stage: x.stage || undefined, amount: x.amount != null ? Number(x.amount) : undefined,
        durationMs: x.duration_ms != null ? Number(x.duration_ms) : undefined,
        meta: typeof x.meta === 'string' ? JSON.parse(x.meta) : x.meta,
        createdAt: new Date(x.created_at).toISOString(),
      }));
    }
  } else {
    events = mem().filter((e) => e.workshopId === wid && Date.parse(e.createdAt) >= since);
  }
  const count = (t: GateEventType) => events.filter((e) => e.type === t).length;
  const approved = count('client_approved');
  const refused = count('client_refused');
  const delivered = count('delivered');
  const returns = count('return_recorded');
  const approvalDurations = events
    .filter((e) => e.type === 'client_approved' && e.durationMs != null)
    .map((e) => Number(e.durationMs));
  const byStage: Record<string, number> = {};
  for (const e of events) if (e.type === 'os_stage' && e.stage) byStage[e.stage] = (byStage[e.stage] || 0) + 1;
  return {
    days,
    osCreated: count('os_created'), budgetsSent: count('budget_sent'),
    approved, refused,
    approvalRate: approved + refused > 0 ? Math.round((approved / (approved + refused)) * 100) : null,
    avgApprovalMinutes: approvalDurations.length
      ? Math.round(approvalDurations.reduce((a, b) => a + b, 0) / approvalDurations.length / 60000)
      : null,
    proofRecorded: count('proof_recorded'),
    pixConfirmed: count('pix_confirmed'), paymentsRecorded: count('payment_recorded'),
    delivered, returns,
    returnRate: delivered > 0 ? Math.round((returns / delivered) * 100) : null,
    assistantAnswered: count('assistant_answered'), assistantFallback: count('assistant_fallback'),
    aiFailures: count('ai_failure'), aiQuota: count('ai_quota'),
    byStage,
  };
}
