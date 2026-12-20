import crypto from 'crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { isPostgresEnabled, query } from './pg.js';
import { AI_TIMEOUT_MS, GEMINI_MODELS, extractJson, getGenAIClient, isQuotaError, withTimeout } from './gemini.js';
import { signToken } from './authTokens.js';

/**
 * Agente financeiro da Turma Fundadora EDUCA OficIA (pedido do Tael,
 * 2026-12-20): comprovante Pix chegou, curso liberou — sem empacar
 * na conferência manual. O agente lê o comprovante (Gemini grátis),
 * confere valor/recebedor/data/ID e libera na hora com código de
 * acesso vinculado ao e-mail do comprador (12 meses). Ambíguo,
 * divergente ou repetido NÃO libera sozinho: cai na fila de
 * conferência do Tael com o motivo. Sem Postgres, falha fechado.
 * Comprovante é imagem e pode ser falsificado: a fila é a rede de
 * segurança, e a tela diz isso sem assustar.
 */

export const TURMA_COURSE_ID = 'diagnostico-automotivo-essencial';
export const TURMA_PRICE_CENTS = 9700;
export const TURMA_PIX_KEY = 'pix@heniza.com';
export const TURMA_RECEIVER = 'Natanael Souza';
const MAX_RECEIPT_AGE_MS = 7 * 24 * 3600 * 1000;
const ACCESS_MS = 365 * 24 * 3600 * 1000;

export type ReceiptExtract = {
  readable: boolean;
  amountCents: number | null;
  receiverName: string;
  payerName: string;
  pixKey: string;
  paidAt: string;
  txId: string;
};

export type ReceiptVerdict = { ok: boolean; reasons: string[] };

const norm = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** Regra pura de conferência (testável sem IA nem banco). */
export function evaluateReceipt(x: ReceiptExtract, now = Date.now()): ReceiptVerdict {
  const reasons: string[] = [];
  if (!x.readable) reasons.push('Comprovante ilegível para leitura automática.');
  if (x.amountCents !== TURMA_PRICE_CENTS) {
    reasons.push(x.amountCents == null
      ? 'Valor não identificado no comprovante.'
      : `Valor divergente: R$ ${(x.amountCents / 100).toFixed(2).replace('.', ',')} (esperado R$ 97,00).`);
  }
  const receiverOk = norm(x.receiverName).includes('natanael') && norm(x.receiverName).includes('souza');
  const keyOk = norm(x.pixKey).replace(/\s/g, '') === TURMA_PIX_KEY;
  if (!receiverOk && !keyOk) reasons.push('Recebedor/chave Pix não conferem com Natanael Souza / pix@heniza.com.');
  const paid = Date.parse(x.paidAt || '');
  if (!Number.isFinite(paid)) reasons.push('Data do pagamento não identificada.');
  else if (paid > now + 3600 * 1000) reasons.push('Data do pagamento está no futuro.');
  else if (now - paid > MAX_RECEIPT_AGE_MS) reasons.push('Comprovante antigo (mais de 7 dias).');
  if (!x.txId || x.txId.replace(/[^A-Za-z0-9]/g, '').length < 8) {
    reasons.push('ID da transação não identificado.');
  }
  return { ok: reasons.length === 0, reasons };
}

const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
const newId = () => crypto.randomUUID();

function newAccessCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const part = () => Array.from(crypto.randomBytes(4), (b) => alphabet[b % alphabet.length]).join('');
  return `${part()}-${part()}-${part()}`;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

function checkPasswordHash(stored: string, password: string): boolean {
  const [kind, salt, hash] = String(stored || '').split(':');
  if (kind !== 'scrypt' || !salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

let tableReady = false;
async function ensureTable(): Promise<boolean> {
  if (!isPostgresEnabled()) return false;
  if (tableReady) return true;
  const r = await query(
    `CREATE TABLE IF NOT EXISTS heniza_educa_enrollments (
       id TEXT PRIMARY KEY,
       email TEXT NOT NULL,
       name TEXT NOT NULL,
       course_id TEXT NOT NULL,
       status TEXT NOT NULL,
       amount_cents INTEGER,
       tx_id TEXT UNIQUE,
       receipt_hash TEXT,
       extracted JSONB,
       reason TEXT,
       access_code_hash TEXT,
       code_redeemed_at TIMESTAMPTZ,
       password_hash TEXT,
       expires_at TIMESTAMPTZ,
       created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
       decided_at TIMESTAMPTZ,
       decided_by TEXT
     )`
  );
  if (!r) return false;
  await query(`CREATE INDEX IF NOT EXISTS heniza_educa_enrollments_email_idx
                 ON heniza_educa_enrollments (email, status)`);
  // Ponte da notificação bancária (pedido do Tael, 2026-12-20): o
  // Heninho vê "Pix recebido" no celular pareado e registra a
  // confirmação assinada com chave privada que nunca sai da máquina
  // dele; o servidor guarda só a chave pública, ativada pelo Tael
  // na área admin conferindo a impressão digital. Sem pareamento
  // ativo e assinatura válida, ninguém registra confirmação.
  await query(
    `CREATE TABLE IF NOT EXISTS heniza_educa_bank_pairings (
       id TEXT PRIMARY KEY,
       label TEXT NOT NULL,
       public_key TEXT NOT NULL,
       fingerprint TEXT NOT NULL,
       status TEXT NOT NULL,
       created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
       expires_at TIMESTAMPTZ,
       decided_at TIMESTAMPTZ,
       decided_by TEXT
     )`
  );
  await query(
    `CREATE TABLE IF NOT EXISTS heniza_educa_bank_confirmations (
       id TEXT PRIMARY KEY,
       pairing_id TEXT NOT NULL,
       amount_cents INTEGER NOT NULL,
       payer_name TEXT NOT NULL,
       bank_app TEXT NOT NULL,
       notified_at TIMESTAMPTZ NOT NULL,
       summary TEXT,
       dedup_key TEXT UNIQUE NOT NULL,
       decision TEXT NOT NULL,
       reason TEXT,
       matched_enrollment_id TEXT,
       created_at TIMESTAMPTZ NOT NULL DEFAULT now()
     )`
  );
  tableReady = true;
  return true;
}

export type EducaEnrollment = {
  id: string; email: string; name: string; courseId: string;
  status: string; expiresAt: string | null;
};

/** Matrícula ativa do aluno EDUCA (guarda de sessão do AVA). */
export async function activeEducaEnrollment(email: string): Promise<EducaEnrollment | null> {
  if (!(await ensureTable())) return null;
  const r = await query(
    `SELECT id, email, name, course_id, status, expires_at
       FROM heniza_educa_enrollments
      WHERE email = $1 AND status = 'approved' AND expires_at > now()
      ORDER BY created_at DESC LIMIT 1`,
    [email.trim().toLowerCase()]
  );
  const row = r?.rows[0] as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    id: String(row.id), email: String(row.email), name: String(row.name),
    courseId: String(row.course_id), status: String(row.status),
    expiresAt: row.expires_at ? new Date(String(row.expires_at)).toISOString() : null,
  };
}

async function extractReceipt(imageBase64: string, mimeType: string): Promise<ReceiptExtract | null> {
  const ai = getGenAIClient();
  if (!ai) return null;
  const prompt =
    'Leia este comprovante de Pix brasileiro e responda SOMENTE um JSON válido, sem markdown, com os campos: ' +
    '{"readable":boolean,"amountCents":number|null,"receiverName":string,"payerName":string,"pixKey":string,"paidAt":string,"txId":string}. ' +
    'amountCents é o valor pago em centavos (R$ 97,00 = 9700). receiverName é o nome de quem RECEBEU. payerName é o nome de quem PAGOU. ' +
    'pixKey é a chave Pix do recebedor se aparecer. paidAt é data e hora do pagamento em ISO 8601 com fuso -03:00 se der para ler. ' +
    'txId é o ID/código da transação (E2E). Se algo não der para ler, use null ou "" e readable=false se a imagem não for um comprovante legível. ' +
    'Não invente nenhum campo.';
  for (const model of GEMINI_MODELS) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: [{ role: 'user', parts: [
            { text: prompt },
            { inlineData: { mimeType, data: imageBase64 } },
          ] }],
        }),
        AI_TIMEOUT_MS
      );
      const parsed = extractJson(response.text || '');
      if (!parsed) continue;
      return {
        readable: parsed.readable === true,
        amountCents: typeof parsed.amountCents === 'number' ? Math.round(parsed.amountCents) : null,
        receiverName: String(parsed.receiverName || '').slice(0, 160),
        payerName: String(parsed.payerName || '').slice(0, 160),
        pixKey: String(parsed.pixKey || '').slice(0, 160),
        paidAt: String(parsed.paidAt || '').slice(0, 40),
        txId: String(parsed.txId || '').replace(/\s/g, '').slice(0, 80),
      };
    } catch (err) {
      console.error('[educa-finance] extract', model, err instanceof Error ? err.message : err);
      if (isQuotaError(err)) break;
    }
  }
  return null;
}

async function sendAccessEmail(email: string, name: string, code: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EDUCA_FROM_EMAIL || 'HENIZA EDUCA <educa@heniza.com>',
        to: [email],
        subject: 'Turma Fundadora OficIA — seu acesso foi liberado',
        text:
          `Olá, ${name}!\n\nSeu pagamento da Turma Fundadora OficIA foi conferido e o curso está liberado por 12 meses.\n\n` +
          `Seu código de acesso: ${code}\n\nEntre em https://educa.heniza.com, toque em "Turma Fundadora: entrar com código", ` +
          `informe este e-mail, o código e crie sua senha. Depois é só entrar com e-mail e senha.\n\n` +
          `Guarde o código: ele é de uso único para criar sua senha. Dúvidas: pix@heniza.com\n\nHENIZA EDUCA`,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

const attempts = new Map<string, number[]>();
function rateLimited(req: VercelRequest, bucket: string, max: number): boolean {
  const fwd = req.headers['x-forwarded-for'];
  const ip = (Array.isArray(fwd) ? fwd[0] : fwd || '').split(',')[0].trim() || 'unknown';
  const key = `${bucket}|${ip}`;
  const now = Date.now();
  const list = (attempts.get(key) || []).filter((ts) => now - ts < 15 * 60 * 1000);
  list.push(now);
  attempts.set(key, list);
  return list.length > max;
}

function parseBody(req: VercelRequest): Record<string, unknown> {
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return (req.body || {}) as Record<string, unknown>;
}

function studentToken(enrollment: EducaEnrollment) {
  return signToken({
    id: enrollment.id,
    email: enrollment.email,
    name: enrollment.name,
    role: 'Aluno EDUCA',
    sector: 'aluno-educa',
    isAdmin: false,
    workshopId: 'educa-alunos',
    workshopName: 'HENIZA EDUCA',
    platformAdmin: false,
    educaStudent: true,
  });
}

async function approveEnrollment(id: string, decidedBy: string, onlyPending = false) {
  const code = newAccessCode();
  const expires = new Date(Date.now() + ACCESS_MS).toISOString();
  const r = await query(
    `UPDATE heniza_educa_enrollments
        SET status = 'approved', access_code_hash = $2, expires_at = $3,
            decided_at = now(), decided_by = $4, reason = NULL
      WHERE id = $1 AND status IN ('pending_review', 'approved')
        AND ($5::boolean = false OR status = 'pending_review')
      RETURNING email, name`,
    [id, sha256(code.replace(/-/g, '').toUpperCase()), expires, decidedBy, onlyPending]
  );
  const row = r?.rows[0] as Record<string, unknown> | undefined;
  if (!row) return null;
  const emailed = await sendAccessEmail(String(row.email), String(row.name), code);
  return { code, expiresAt: expires, emailed, email: String(row.email), name: String(row.name) };
}


/* ---------------- Ponte da notificação bancária ----------------
 * A notificação "Pix recebido" no celular do Tael é a prova forte:
 * vem do banco, não é imagem do comprador. O Heninho registra a
 * confirmação assinada (Ed25519, chave privada só na máquina dele);
 * o servidor confere assinatura, valor, pagador e horário contra a
 * fila e libera pelo mesmo caminho oficial. Ambíguo não libera.
 */

const BANK_WINDOW_BEFORE_MS = 7 * 24 * 3600 * 1000;
const BANK_WINDOW_AFTER_MS = 48 * 3600 * 1000;
const NAME_STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);

function nameTokens(name: string): string[] {
  return norm(name).replace(/[^a-z0-9 ]/g, ' ').split(' ')
    .filter((t) => t.length > 1 && !NAME_STOP.has(t));
}

/** Pagador da notificação compatível com o nome do comprador/comprovante. */
export function payerCompatible(payer: string, candidate: string): boolean {
  const a = nameTokens(payer);
  const b = nameTokens(candidate);
  if (!a.length || !b.length) return false;
  const setB = new Set(b);
  const common = a.filter((t) => setB.has(t));
  if (a[0] !== b[0]) return false;
  // Nome curto de um lado contido no outro, ou primeiro + outro nome batendo.
  return common.length >= Math.min(a.length, b.length) || common.length >= 2;
}

export type BankCandidate = {
  id: string; name: string; payerName: string; status: string; createdAt: number;
};

export type BankMatch =
  | { decision: 'released' | 'already_released'; enrollmentId: string }
  | { decision: 'ambiguous' | 'no_match'; reason: string };

/** Regra pura de cruzamento notificação × fila (testável sem banco). */
export function matchBankConfirmation(
  input: { amountCents: number; payerName: string; notifiedAt: number },
  candidates: BankCandidate[],
  now = Date.now()
): BankMatch {
  if (input.amountCents !== TURMA_PRICE_CENTS) {
    return { decision: 'no_match', reason: `Valor da notificação divergente: R$ ${(input.amountCents / 100).toFixed(2).replace('.', ',')} (esperado R$ 97,00).` };
  }
  if (!Number.isFinite(input.notifiedAt) || input.notifiedAt > now + 3600 * 1000) {
    return { decision: 'no_match', reason: 'Horário da notificação inválido ou no futuro.' };
  }
  if (now - input.notifiedAt > BANK_WINDOW_BEFORE_MS) {
    return { decision: 'no_match', reason: 'Notificação antiga (mais de 7 dias).' };
  }
  const compatible = candidates.filter((c) =>
    (payerCompatible(input.payerName, c.name) || payerCompatible(input.payerName, c.payerName)) &&
    input.notifiedAt >= c.createdAt - BANK_WINDOW_BEFORE_MS &&
    input.notifiedAt <= c.createdAt + BANK_WINDOW_AFTER_MS
  );
  const pending = compatible.filter((c) => c.status === 'pending_review');
  if (pending.length > 1) {
    return { decision: 'ambiguous', reason: `${pending.length} comprovantes na fila batem com este pagador e horário; conferência manual necessária.` };
  }
  if (pending.length === 1) return { decision: 'released', enrollmentId: pending[0].id };
  const approved = compatible.filter((c) => c.status === 'approved');
  if (approved.length >= 1) return { decision: 'already_released', enrollmentId: approved[0].id };
  return { decision: 'no_match', reason: 'Nenhum comprovante na fila bate com pagador e horário desta notificação.' };
}

export function bankConfirmCanonical(f: {
  pairingId: string; amountCents: number; payerName: string;
  bankApp: string; notifiedAt: string; summary: string;
}): string {
  return ['heniza-educa-bank-confirm-v1', f.pairingId, String(f.amountCents),
    f.payerName, f.bankApp, f.notifiedAt, f.summary].join('\n');
}

function fingerprintOf(publicKeyPem: string): string | null {
  try {
    const key = crypto.createPublicKey(publicKeyPem);
    if (key.asymmetricKeyType !== 'ed25519') return null;
    const der = key.export({ type: 'spki', format: 'der' });
    return sha256(der.toString('base64')).slice(0, 16).toUpperCase()
      .replace(/(.{4})(?=.)/g, '$1-');
  } catch {
    return null;
  }
}

async function bankCandidates(): Promise<BankCandidate[]> {
  const r = await query(
    `SELECT id, name, status, created_at, extracted->>'payerName' AS payer_name
       FROM heniza_educa_enrollments
      WHERE status IN ('pending_review', 'approved')
        AND created_at > now() - interval '14 days'
      ORDER BY created_at DESC LIMIT 100`
  );
  return (r?.rows || []).map((row: Record<string, unknown>) => ({
    id: String(row.id), name: String(row.name),
    payerName: String(row.payer_name || ''), status: String(row.status),
    createdAt: new Date(String(row.created_at)).getTime(),
  }));
}

async function recordBankDecision(
  confirmationId: string, decision: string, reason: string | null, enrollmentId: string | null
) {
  await query(
    `UPDATE heniza_educa_bank_confirmations
        SET decision = $2, reason = $3, matched_enrollment_id = $4 WHERE id = $1`,
    [confirmationId, decision, reason, enrollmentId]
  );
}

/** Confirmação bancária assinada: cruza com a fila e libera se único. */
async function handleBankConfirm(req: VercelRequest, res: VercelResponse, body: Record<string, unknown>) {
  if (rateLimited(req, 'bank-confirm', 30)) {
    return res.status(429).json({ ok: false, error: 'Muitas confirmações seguidas.' });
  }
  const pairingId = String(body.pairingId || '').slice(0, 80);
  const amountCents = Math.round(Number(body.amountCents));
  const payerName = String(body.payerName || '').trim().slice(0, 160);
  const bankApp = String(body.bankApp || '').trim().slice(0, 80);
  const notifiedAt = String(body.notifiedAt || '').slice(0, 40);
  const summary = String(body.summary || '').trim().slice(0, 300);
  const signature = String(body.signature || '');
  if (!pairingId || !Number.isFinite(amountCents) || !payerName || !bankApp || !signature) {
    return res.status(400).json({ ok: false, error: 'Confirmação incompleta.' });
  }
  const pairing = await query(
    `SELECT public_key, status FROM heniza_educa_bank_pairings WHERE id = $1`, [pairingId]
  );
  const prow = pairing?.rows[0] as Record<string, unknown> | undefined;
  if (!prow || prow.status !== 'active') {
    return res.status(403).json({ ok: false, error: 'Ponte bancária não ativada para este pareamento.' });
  }
  let verified = false;
  try {
    verified = crypto.verify(
      null,
      Buffer.from(bankConfirmCanonical({ pairingId, amountCents, payerName, bankApp, notifiedAt, summary })),
      crypto.createPublicKey(String(prow.public_key)),
      Buffer.from(signature, 'base64')
    );
  } catch { verified = false; }
  if (!verified) {
    return res.status(401).json({ ok: false, error: 'Assinatura da confirmação inválida.' });
  }
  const notifiedMs = Date.parse(notifiedAt);
  const dedupKey = sha256([amountCents, norm(payerName), notifiedAt, norm(bankApp)].join('|'));
  const id = newId();
  const inserted = await query(
    `INSERT INTO heniza_educa_bank_confirmations
       (id, pairing_id, amount_cents, payer_name, bank_app, notified_at, summary, dedup_key, decision)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'received')
     ON CONFLICT (dedup_key) DO NOTHING RETURNING id`,
    [id, pairingId, amountCents, payerName, bankApp,
     Number.isFinite(notifiedMs) ? new Date(notifiedMs).toISOString() : new Date().toISOString(),
     summary || null, dedupKey]
  );
  if (!inserted) return res.status(503).json({ ok: false, error: 'Banco indisponível; nada foi liberado.' });
  if (!inserted.rows[0]) {
    const prev = await query(
      `SELECT decision, reason, matched_enrollment_id FROM heniza_educa_bank_confirmations WHERE dedup_key = $1`,
      [dedupKey]
    );
    const prow2 = prev?.rows[0] as Record<string, unknown> | undefined;
    return res.status(200).json({ ok: true, duplicate: true,
      decision: prow2?.decision || 'received', reason: prow2?.reason || null,
      message: 'Esta notificação já tinha sido registrada; nada liberado de novo.' });
  }
  const match = matchBankConfirmation(
    { amountCents, payerName, notifiedAt: notifiedMs }, await bankCandidates()
  );
  if (match.decision === 'released') {
    const approved = await approveEnrollment(match.enrollmentId, 'notificacao-bancaria', true);
    if (!approved) {
      await recordBankDecision(id, 'ambiguous', 'Caso mudou de estado durante a liberação; conferência manual.', match.enrollmentId);
      return res.status(200).json({ ok: true, decision: 'ambiguous',
        message: 'Caso mudou de estado; ficou na fila para conferência.' });
    }
    await recordBankDecision(id, 'released', null, match.enrollmentId);
    return res.status(200).json({ ok: true, decision: 'released', emailed: approved.emailed,
      message: `Pix confirmado pelo banco: curso liberado para ${approved.email}${approved.emailed ? ' e código enviado por e-mail' : ''}.` });
  }
  if (match.decision === 'already_released') {
    await recordBankDecision(id, 'already_released', null, match.enrollmentId);
    return res.status(200).json({ ok: true, decision: 'already_released',
      message: 'Pix confirmado pelo banco; o acesso já estava liberado pelo comprovante.' });
  }
  const failReason = match.decision === 'ambiguous' || match.decision === 'no_match' ? match.reason : '';
  await recordBankDecision(id, match.decision, failReason, null);
  return res.status(200).json({ ok: true, decision: match.decision, reason: failReason,
    message: match.decision === 'ambiguous'
      ? 'Notificação registrada, mas há mais de um caso compatível: nada liberado sozinho, fila sinalizada.'
      : 'Notificação registrada sem caso compatível na fila; se o comprovante chegar depois, o cruzamento acontece no envio.' });
}

/** Comprovante chegou depois da notificação: cruza no envio. */
async function claimBankConfirmation(enrollmentId: string, buyerName: string, payerName: string): Promise<boolean> {
  const r = await query(
    `SELECT id, amount_cents, payer_name, notified_at FROM heniza_educa_bank_confirmations
      WHERE decision = 'no_match' AND matched_enrollment_id IS NULL
        AND amount_cents = $1 AND created_at > now() - interval '7 days'
      ORDER BY created_at DESC LIMIT 20`,
    [TURMA_PRICE_CENTS]
  );
  const rows = (r?.rows || []) as Record<string, unknown>[];
  const compatible = rows.filter((row) =>
    payerCompatible(String(row.payer_name), buyerName) ||
    payerCompatible(String(row.payer_name), payerName)
  );
  if (compatible.length !== 1) return false;
  const claimed = await query(
    `UPDATE heniza_educa_bank_confirmations
        SET decision = 'released', reason = NULL, matched_enrollment_id = $2
      WHERE id = $1 AND matched_enrollment_id IS NULL RETURNING id`,
    [String(compatible[0].id), enrollmentId]
  );
  return Boolean(claimed?.rows[0]);
}

/**
 * Handler do agente financeiro. Ações públicas: submit, redeem, login.
 * Ações admin (platformAdmin, sessão conferida em misc.ts): queue,
 * approve, reject — misc passa `adminEmail` só com sessão válida.
 */
export async function educaFinanceHandler(
  req: VercelRequest, res: VercelResponse, adminEmail: string | null
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  if (!(await ensureTable())) {
    return res.status(503).json({
      ok: false,
      error: 'Liberação automática indisponível no momento. Envie o comprovante para pix@heniza.com que liberamos manualmente em até 1 dia útil.',
    });
  }
  const body = parseBody(req);
  const action = String(body.action || 'submit');

  if (action === 'queue' || action === 'approve' || action === 'reject' ||
      action === 'bank-pair-activate' || action === 'bank-pair-revoke') {
    if (!adminEmail) return res.status(403).json({ ok: false, error: 'Só a HENIZA administradora confere comprovantes.' });
    if (action === 'queue') {
      const r = await query(
        `SELECT id, email, name, status, amount_cents, tx_id, reason, created_at, decided_at, decided_by, expires_at
           FROM heniza_educa_enrollments ORDER BY created_at DESC LIMIT 50`
      );
      const pairings = await query(
        `SELECT id, label, fingerprint, status, created_at, expires_at
           FROM heniza_educa_bank_pairings
          WHERE status = 'active' OR (status = 'pending' AND expires_at > now())
          ORDER BY created_at DESC LIMIT 5`
      );
      const confirmations = await query(
        `SELECT id, amount_cents, payer_name, bank_app, notified_at, decision, reason, created_at
           FROM heniza_educa_bank_confirmations ORDER BY created_at DESC LIMIT 10`
      );
      return res.status(200).json({ ok: true, enrollments: r?.rows || [],
        bankPairings: pairings?.rows || [], bankConfirmations: confirmations?.rows || [] });
    }
    if (action === 'bank-pair-activate' || action === 'bank-pair-revoke') {
      const pid = String(body.id || '');
      if (action === 'bank-pair-revoke') {
        const r = await query(
          `UPDATE heniza_educa_bank_pairings SET status = 'revoked', decided_at = now(), decided_by = $2
            WHERE id = $1 AND status IN ('pending', 'active') RETURNING id`,
          [pid, adminEmail]
        );
        if (!r?.rows[0]) return res.status(404).json({ ok: false, error: 'Pareamento não encontrado.' });
        return res.status(200).json({ ok: true, message: 'Ponte bancária desligada.' });
      }
      await query(`UPDATE heniza_educa_bank_pairings SET status = 'revoked'
                    WHERE status = 'active' AND id <> $1`, [pid]);
      const r = await query(
        `UPDATE heniza_educa_bank_pairings
            SET status = 'active', decided_at = now(), decided_by = $2
          WHERE id = $1 AND status = 'pending' AND expires_at > now()
          RETURNING fingerprint`,
        [pid, adminEmail]
      );
      if (!r?.rows[0]) {
        const cur = await query(
          `SELECT status FROM heniza_educa_bank_pairings WHERE id = $1`, [pid]
        );
        if (cur?.rows[0]?.status === 'active') {
          return res.status(200).json({ ok: true, message: 'Ponte ativada ✓ já estava ligada — não precisa clicar de novo.' });
        }
        return res.status(404).json({ ok: false, error: 'Pareamento expirado ou não encontrado. Peça ao Heninho para reiniciar o pareamento e toque de novo.' });
      }
      return res.status(200).json({ ok: true,
        message: 'Ponte ativada ✓ notificação de Pix de R$ 97 confirmada pelo Heninho libera o caso compatível da fila.' });
    }
    const id = String(body.id || '');
    if (action === 'reject') {
      const r = await query(
        `UPDATE heniza_educa_enrollments SET status = 'rejected', decided_at = now(), decided_by = $2
          WHERE id = $1 AND status = 'pending_review' RETURNING id`,
        [id, adminEmail]
      );
      if (!r?.rows[0]) return res.status(404).json({ ok: false, error: 'Matrícula não encontrada na fila.' });
      return res.status(200).json({ ok: true, message: 'Comprovante recusado. O comprador pode enviar outro ou falar com o suporte.' });
    }
    const approved = await approveEnrollment(id, adminEmail);
    if (!approved) return res.status(404).json({ ok: false, error: 'Matrícula não encontrada.' });
    return res.status(200).json({ ok: true, message: `Acesso liberado para ${approved.email}${approved.emailed ? ' e código enviado por e-mail' : ''}.` });
  }

  if (action === 'bank-pair-start') {
    if (rateLimited(req, 'bank-pair-start', 5)) {
      return res.status(429).json({ ok: false, error: 'Muitos pareamentos seguidos. Aguarde.' });
    }
    const publicKey = String(body.publicKey || '').slice(0, 2000);
    const label = String(body.label || 'Heninho').trim().slice(0, 80) || 'Heninho';
    const fingerprint = fingerprintOf(publicKey);
    if (!fingerprint) {
      return res.status(400).json({ ok: false, error: 'Chave pública inválida (esperado Ed25519).' });
    }
    const id = newId();
    const inserted = await query(
      `INSERT INTO heniza_educa_bank_pairings (id, label, public_key, fingerprint, status, expires_at)
       VALUES ($1,$2,$3,$4,'pending', now() + interval '30 minutes') RETURNING id`,
      [id, label, publicKey, fingerprint]
    );
    if (!inserted?.rows[0]) return res.status(503).json({ ok: false, error: 'Banco indisponível.' });
    return res.status(200).json({ ok: true, pairingId: id, fingerprint,
      message: 'Pareamento iniciado. O Tael ativa na área admin do AVA conferindo a impressão digital em até 30 minutos.' });
  }

  if (action === 'bank-confirm') {
    return handleBankConfirm(req, res, body);
  }

  if (action === 'redeem' || action === 'login') {
    if (rateLimited(req, action, 10)) {
      return res.status(429).json({ ok: false, error: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.' });
    }
    const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
    const password = String(body.password || '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
      return res.status(400).json({ ok: false, error: 'Informe e-mail válido e senha com pelo menos 8 caracteres.' });
    }
    if (action === 'redeem') {
      const code = String(body.code || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      if (code.length < 8) return res.status(400).json({ ok: false, error: 'Informe o código de acesso recebido.' });
      const r = await query(
        `UPDATE heniza_educa_enrollments
            SET password_hash = $3, code_redeemed_at = now()
          WHERE email = $1 AND access_code_hash = $2 AND status = 'approved'
            AND expires_at > now() AND code_redeemed_at IS NULL
          RETURNING id, email, name, course_id, status, expires_at`,
        [email, sha256(code), hashPassword(password)]
      );
      const row = r?.rows[0] as Record<string, unknown> | undefined;
      if (!row) return res.status(401).json({ ok: false, error: 'Código inválido, já usado ou acesso vencido. Confira o e-mail e o código.' });
      const enrollment: EducaEnrollment = {
        id: String(row.id), email, name: String(row.name),
        courseId: String(row.course_id), status: 'approved',
        expiresAt: row.expires_at ? new Date(String(row.expires_at)).toISOString() : null,
      };
      const { token, exp } = studentToken(enrollment);
      return res.status(200).json({ ok: true, token, expiresAt: exp * 1000,
        user: { name: enrollment.name, email, workshopName: 'HENIZA EDUCA', sector: 'aluno-educa' } });
    }
    const r = await query(
      `SELECT id, name, course_id, password_hash, expires_at FROM heniza_educa_enrollments
        WHERE email = $1 AND status = 'approved' AND expires_at > now()
          AND password_hash IS NOT NULL ORDER BY created_at DESC LIMIT 1`,
      [email]
    );
    const row = r?.rows[0] as Record<string, unknown> | undefined;
    if (!row || !checkPasswordHash(String(row.password_hash), password)) {
      return res.status(401).json({ ok: false, error: 'E-mail ou senha inválidos, ou acesso vencido.' });
    }
    const enrollment: EducaEnrollment = {
      id: String(row.id), email, name: String(row.name),
      courseId: String(row.course_id), status: 'approved',
      expiresAt: row.expires_at ? new Date(String(row.expires_at)).toISOString() : null,
    };
    const { token, exp } = studentToken(enrollment);
    return res.status(200).json({ ok: true, token, expiresAt: exp * 1000,
      user: { name: enrollment.name, email, workshopName: 'HENIZA EDUCA', sector: 'aluno-educa' } });
  }

  // submit: comprador envia o comprovante.
  if (rateLimited(req, 'submit', 8)) {
    return res.status(429).json({ ok: false, error: 'Muitos envios seguidos. Aguarde alguns minutos ou fale com pix@heniza.com.' });
  }
  const name = String(body.name || '').trim().slice(0, 120);
  const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
  const image = String(body.imageBase64 || '').replace(/^data:[^;]+;base64,/, '');
  const mimeType = String(body.mimeType || 'image/jpeg').toLowerCase();
  if (!name) return res.status(400).json({ ok: false, error: 'Informe seu nome.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false, error: 'Informe um e-mail válido: é nele que o acesso chega.' });
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType) || image.length < 1000) {
    return res.status(400).json({ ok: false, error: 'Envie a foto ou captura do comprovante (JPG, PNG ou WebP).' });
  }
  if (image.length > 5_500_000) {
    return res.status(400).json({ ok: false, error: 'Imagem muito pesada. Envie uma captura menor do comprovante.' });
  }
  const receiptHash = sha256(image);
  const dupReceipt = await query(
    `SELECT id, status FROM heniza_educa_enrollments WHERE receipt_hash = $1 LIMIT 1`, [receiptHash]
  );
  if (dupReceipt?.rows[0]) {
    return res.status(409).json({ ok: false,
      error: 'Este comprovante já foi enviado. Se o acesso não chegou, fale com pix@heniza.com.' });
  }
  const already = await activeEducaEnrollment(email);
  if (already) {
    return res.status(409).json({ ok: false,
      error: 'Este e-mail já tem acesso ativo à Turma Fundadora. Entre em educa.heniza.com com seu e-mail e senha, ou peça ajuda em pix@heniza.com.' });
  }

  const extracted = await extractReceipt(image, mimeType);
  const verdict: ReceiptVerdict = extracted
    ? evaluateReceipt(extracted)
    : { ok: false, reasons: ['Leitura automática indisponível no momento.'] };
  const id = newId();
  const inserted = await query(
    `INSERT INTO heniza_educa_enrollments
       (id, email, name, course_id, status, amount_cents, tx_id, receipt_hash, extracted, reason)
     VALUES ($1,$2,$3,$4,'pending_review',$5,$6,$7,$8::jsonb,$9)
     ON CONFLICT (tx_id) DO NOTHING RETURNING id`,
    [id, email, name, TURMA_COURSE_ID, extracted?.amountCents ?? null,
     extracted?.txId || null, receiptHash,
     JSON.stringify(extracted || {}), verdict.reasons.join(' ') || null]
  );
  if (!inserted) {
    return res.status(503).json({ ok: false, error: 'Não consegui registrar agora. Tente de novo ou envie para pix@heniza.com.' });
  }
  if (!inserted.rows[0]) {
    return res.status(409).json({ ok: false,
      error: 'Este pagamento já foi usado para liberar um acesso. Se foi você, confira seu e-mail ou fale com pix@heniza.com.' });
  }

  if (!verdict.ok) {
    // Notificação bancária já registrada e compatível destrava a fila:
    // o banco confirmou o Pix, o comprovante só identifica o comprador.
    const bankClaimed = await claimBankConfirmation(id, name, extracted?.payerName || '');
    if (bankClaimed) {
      const approvedByBank = await approveEnrollment(id, 'notificacao-bancaria', true);
      if (approvedByBank) {
        return res.status(200).json({ ok: true, status: 'approved', accessCode: approvedByBank.code,
          emailed: approvedByBank.emailed, expiresAt: approvedByBank.expiresAt,
          message: 'Pix confirmado pelo banco e curso liberado! Guarde seu código de acesso: ele cria sua senha uma única vez.' });
      }
    }
    return res.status(200).json({ ok: true, status: 'pending_review',
      message: 'Recebemos seu comprovante. Ele precisa de uma conferência rápida da HENIZA antes de liberar — ' +
        'avisamos neste e-mail em até 1 dia útil. Motivo: ' + verdict.reasons.join(' ') });
  }
  const approved = await approveEnrollment(id, 'agente-financeiro');
  if (!approved) {
    return res.status(200).json({ ok: true, status: 'pending_review',
      message: 'Recebemos seu comprovante e ele entrou para conferência. Avisamos neste e-mail em até 1 dia útil.' });
  }
  return res.status(200).json({ ok: true, status: 'approved', accessCode: approved.code,
    emailed: approved.emailed, expiresAt: approved.expiresAt,
    message: 'Pagamento conferido e curso liberado! Guarde seu código de acesso: ele cria sua senha uma única vez.' });
}
