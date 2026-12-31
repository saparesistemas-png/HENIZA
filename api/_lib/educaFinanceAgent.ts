import crypto from 'crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { isPostgresEnabled, query } from './pg.js';
import { AI_TIMEOUT_MS, GEMINI_MODELS, extractJson, getGenAIClient, isQuotaError, withTimeout } from './gemini.js';
import { signToken } from './authTokens.js';
import { EDUCA_PRODUCTS, findEducaProduct, isOficiaProduct, type EducaProduct } from './educaPrices.js';
import {
  recordReviewerPayoutsForEnrollment, reverseReviewerPayoutsForEnrollment,
} from './reviewerPayouts.js';

/**
 * Agente financeiro do curso OficIA EDUCA (pedido do Tael,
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
export function evaluateReceipt(x: ReceiptExtract, now = Date.now(), expectedCents = TURMA_PRICE_CENTS): ReceiptVerdict {
  const reasons: string[] = [];
  if (!x.readable) reasons.push('Comprovante ilegível para leitura automática.');
  if (x.amountCents !== expectedCents) {
    reasons.push(x.amountCents == null
      ? 'Valor não identificado no comprovante.'
      : `Valor divergente: R$ ${(x.amountCents / 100).toFixed(2).replace('.', ',')} (esperado R$ ${(expectedCents / 100).toFixed(2).replace('.', ',')}).`);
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

/** Ações conhecidas do agente financeiro. Desconhecida NÃO vira submit. */
export const EDUCA_FINANCE_ACTIONS = new Set([
  'submit', 'redeem', 'login', 'queue', 'approve', 'reject',
  'bank-pair-activate', 'bank-pair-revoke', 'bank-pair-start', 'bank-confirm',
  'scholarship-create', 'scholarship-cancel', 'scholarship-check',
  'feedback-submit', 'feedback-resolve', 'card-config', 'card-checkout', 'turma-vagas',
]);
export function isKnownEducaFinanceAction(action: string): boolean {
  return EDUCA_FINANCE_ACTIONS.has(action);
}

/** Cartão aberto e ainda sem confirmação do Asaas (pode ter sido
 * abandonado na página de pagamento): nunca entra na fila de aprovar
 * nem nos candidatos da ponte Pix — só libera pelo webhook pago. */
export const CARD_WAITING_REASON = 'Cartão Asaas aguardando confirmação';
export function isCardWaiting(row: { status?: unknown; reason?: unknown }): boolean {
  // Só o estado "aberto e sem confirmação". Cartão divergente na
  // conferência muda o motivo e volta a ser caso de conferência.
  return row.status === 'pending_review' && row.reason === CARD_WAITING_REASON;
}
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
  // Bolsas de estudo (pedido do Tael, 2026-12-20): ele cria com a
  // barra de 0 a 100%; 100% integral libera sem Pix, parcial paga só
  // o resto e a fila/ponte conferem pelo valor esperado reduzido.
  // Nenhum agente concede: toda bolsa nasce de toque do Tael logado.
  await query(`ALTER TABLE heniza_educa_enrollments
                 ADD COLUMN IF NOT EXISTS scholarship_code TEXT,
                 ADD COLUMN IF NOT EXISTS expected_amount_cents INTEGER`);
  // Venda dos cursos/combos EDUCA (2026-12-22): uma matrícula pode
  // liberar vários cursos; course_id guarda o primeiro, course_ids
  // a lista completa separada por vírgula, product_id o item comprado.
  await query(`ALTER TABLE heniza_educa_enrollments
                 ADD COLUMN IF NOT EXISTS course_ids TEXT,
                 ADD COLUMN IF NOT EXISTS product_id TEXT`);
  // Canal de sugestão/reclamação por curso (pedido do Tael,
  // 2026-12-22): curso atualizável ouve quem estuda. Fila da
  // administradora, sem função serverless nova.
  await query(
    `CREATE TABLE IF NOT EXISTS heniza_educa_feedback (
       id TEXT PRIMARY KEY,
       course_id TEXT NOT NULL,
       kind TEXT NOT NULL,
       message TEXT NOT NULL,
       email TEXT,
       name TEXT,
       status TEXT NOT NULL DEFAULT 'open',
       created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
       resolved_at TIMESTAMPTZ,
       resolved_by TEXT
     )`
  );
  await query(
    `CREATE TABLE IF NOT EXISTS heniza_educa_scholarships (
       id TEXT PRIMARY KEY,
       code TEXT UNIQUE NOT NULL,
       course_id TEXT NOT NULL,
       percent INTEGER NOT NULL,
       seats_total INTEGER NOT NULL,
       seats_used INTEGER NOT NULL DEFAULT 0,
       valid_until TIMESTAMPTZ NOT NULL,
       bound_email TEXT,
       reason TEXT,
       status TEXT NOT NULL DEFAULT 'active',
       created_by TEXT NOT NULL,
       created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
       cancelled_at TIMESTAMPTZ
     )`
  );
  await query(
    `CREATE TABLE IF NOT EXISTS heniza_educa_scholarship_uses (
       id TEXT PRIMARY KEY,
       scholarship_id TEXT NOT NULL,
       enrollment_id TEXT NOT NULL,
       email TEXT NOT NULL,
       name TEXT NOT NULL,
       percent INTEGER NOT NULL,
       amount_cents INTEGER NOT NULL,
       created_at TIMESTAMPTZ NOT NULL DEFAULT now()
     )`
  );
  await query(`CREATE UNIQUE INDEX IF NOT EXISTS heniza_educa_scholarship_uses_enrollment_idx
                 ON heniza_educa_scholarship_uses (enrollment_id)`);
  // Bolsa pode valer para cursos escolhidos (2026-12-30, Tael): a
  // Berenice quer os cursos em que se inscreveu nas introduções
  // (Crochê, Teoria Musical e IA Tech arquitetura), não o OficIA.
  // course_ids guarda a lista; vazio = bolsa antiga, só OficIA.
  await query(`ALTER TABLE heniza_educa_scholarships
                 ADD COLUMN IF NOT EXISTS course_ids TEXT`);
  await query(
    `UPDATE heniza_educa_scholarships
        SET percent = 100,
            course_ids = 'croche-art-do-fio-a-peca,teoria-musical-cult-do-som-ao-arranjo,ia-tech-arquitetura-e-governanca'
      WHERE code = 'BOLSA-D4CCJH' AND status = 'active' AND seats_used = 0`);
  tableReady = true;
  return true;
}

export type EducaEnrollment = {
  id: string; email: string; name: string; courseId: string;
  status: string; expiresAt: string | null;
};

/** Todos os cursos com acesso ativo do aluno (união das matrículas). */
export async function activeEducaCourseIds(email: string): Promise<string[]> {
  if (!(await ensureTable())) return [];
  const r = await query(
    `SELECT course_id, course_ids FROM heniza_educa_enrollments
      WHERE email = $1 AND status = 'approved' AND expires_at > now()`,
    [email.trim().toLowerCase()]
  );
  const ids = new Set<string>();
  for (const row of (r?.rows || []) as Record<string, unknown>[]) {
    String(row.course_ids || row.course_id || '')
      .split(',').map((x) => x.trim()).filter(Boolean)
      .forEach((id) => ids.add(id));
  }
  return [...ids];
}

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

async function sendAccessEmail(email: string, name: string, code: string, productTitle = 'OficIA — da recepção à entrega'): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EDUCA_FROM_EMAIL || 'HENIZA EDUCA <educa@heniza.com>',
        reply_to: 'contato@heniza.com',
        to: [email],
        subject: `${productTitle} — seu acesso foi liberado`,
        text:
          `Olá, ${name}!\n\nSeu pagamento (${productTitle}) foi conferido e o acesso está liberado por 12 meses.\n\n` +
          `Seu código de acesso: ${code}\n\nEntre em https://educa.heniza.com, toque em "Entrar com código de acesso", ` +
          `informe este e-mail, o código e crie sua senha. Depois é só entrar com e-mail e senha.\n\n` +
          `Guarde o código: ele é de uso único para criar sua senha. Dúvidas: contato@heniza.com\n\nHENIZA EDUCA`,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function sendCardRefusedEmail(email: string, name: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EDUCA_FROM_EMAIL || 'HENIZA EDUCA <educa@heniza.com>',
        reply_to: 'contato@heniza.com',
        to: [email],
        subject: 'HENIZA EDUCA — pagamento no cartão não foi aprovado',
        text:
          `Olá, ${name}!\n\nO pagamento no cartão não foi aprovado pela operadora e nenhum acesso foi liberado por essa tentativa.\n\n` +
          `Você pode tentar outro cartão ou pagar no Pix em https://educa.heniza.com/cursos — no Pix, o código de acesso libera assim que o comprovante é conferido.\n\n` +
          `Se o banco mostrar cobrança mesmo assim, escreva para contato@heniza.com antes de pagar outra vez.\n\nHENIZA EDUCA`,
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
  // Bolsa: a vaga só fecha AQUI, na aprovação de verdade (comprovante
  // conferido, banco, cartão confirmado ou toque do Tael). Enviar
  // comprovante e cair na fila não queima vaga de ninguém.
  const settled = await settleScholarshipForEnrollment(id);
  if (!settled.ok) {
    const settleReason = settled.reason || 'Bolsa sem vaga; conferência manual do Tael.';
    await query(
      `UPDATE heniza_educa_enrollments SET reason = $2
        WHERE id = $1 AND status = 'pending_review'`,
      [id, settleReason]);
    return null;
  }
  const code = newAccessCode();
  const expires = new Date(Date.now() + ACCESS_MS).toISOString();
  const r = await query(
    `UPDATE heniza_educa_enrollments
        SET status = 'approved', access_code_hash = $2, expires_at = $3,
            decided_at = now(), decided_by = $4, reason = NULL
      WHERE id = $1 AND status IN ('pending_review', 'approved')
        AND ($5::boolean = false OR status = 'pending_review')
      RETURNING email, name, product_id`,
    [id, sha256(code.replace(/-/g, '').toUpperCase()), expires, decidedBy, onlyPending]
  );
  const row = r?.rows[0] as Record<string, unknown> | undefined;
  if (!row) return null;
  // Venda confirmada: se o curso tem crédito de revisor publicado,
  // nasce aqui o devido de 20% dele (idempotente; falha no registro
  // não derruba a liberação do aluno — ver reviewerPayouts.ts).
  await recordReviewerPayoutsForEnrollment(id);
  const product = findEducaProduct(String(row.product_id || 'turma-fundadora'));
  const emailed = await sendAccessEmail(String(row.email), String(row.name), code, product?.title || 'HENIZA EDUCA');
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
  expectedAmountCents?: number;
  /** 'asaas'/'hotmart' = pagamento por outro canal: fora da ponte Pix. */
  provider?: string;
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
  const amountOk = candidates.some((c) =>
    (c.expectedAmountCents ?? TURMA_PRICE_CENTS) === input.amountCents);
  if (!amountOk) {
    return { decision: 'no_match', reason: `Valor da notificação divergente: R$ ${(input.amountCents / 100).toFixed(2).replace('.', ',')} (nenhum caso na fila espera esse valor).` };
  }
  if (!Number.isFinite(input.notifiedAt) || input.notifiedAt > now + 3600 * 1000) {
    return { decision: 'no_match', reason: 'Horário da notificação inválido ou no futuro.' };
  }
  if (now - input.notifiedAt > BANK_WINDOW_BEFORE_MS) {
    return { decision: 'no_match', reason: 'Notificação antiga (mais de 7 dias).' };
  }
  const compatible = candidates.filter((c) =>
    c.provider !== 'asaas' && c.provider !== 'hotmart' &&
    (c.expectedAmountCents ?? TURMA_PRICE_CENTS) === input.amountCents &&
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
    `SELECT id, name, status, created_at, expected_amount_cents,
            extracted->>'payerName' AS payer_name,
            extracted->>'provider' AS provider
       FROM heniza_educa_enrollments
      WHERE status IN ('pending_review', 'approved')
        AND receipt_hash IS NOT NULL
        AND COALESCE(extracted->>'provider', '') NOT IN ('asaas', 'hotmart')
        AND created_at > now() - interval '14 days'
      ORDER BY created_at DESC LIMIT 100`
  );
  return (r?.rows || []).map((row: Record<string, unknown>) => ({
    id: String(row.id), name: String(row.name),
    payerName: String(row.payer_name || ''), status: String(row.status),
    createdAt: new Date(String(row.created_at)).getTime(),
    expectedAmountCents: row.expected_amount_cents == null
      ? TURMA_PRICE_CENTS : Number(row.expected_amount_cents),
    provider: String(row.provider || ''),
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
async function claimBankConfirmation(enrollmentId: string, buyerName: string, payerName: string, expectedCents = TURMA_PRICE_CENTS): Promise<boolean> {
  const r = await query(
    `SELECT id, amount_cents, payer_name, notified_at FROM heniza_educa_bank_confirmations
      WHERE decision = 'no_match' AND matched_enrollment_id IS NULL
        AND amount_cents = $1 AND created_at > now() - interval '7 days'
      ORDER BY created_at DESC LIMIT 20`,
    [expectedCents]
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


/* ---------------- Bolsas de estudo ----------------
 * Tael cria logado como administradora, arrastando a barra de
 * 0 a 100%. 100% = integral, libera sem Pix. Parcial paga só o
 * resto no Pix atual; fila e ponte conferem pelo valor esperado.
 * Código conferido no servidor, vaga fecha ao usar, validade
 * obrigatória, uso registrado. Nenhum agente concede sozinho.
 */

export function scholarshipFinalCents(percent: number, priceCents = TURMA_PRICE_CENTS): number {
  return Math.round(priceCents * (100 - percent) / 100);
}

/** Alunos aprovados da opção técnica (regra dos primeiros 100 a R$ 97). */
async function tecnicaEnrolledCount(): Promise<number | null> {
  const r = await query(
    `SELECT COUNT(DISTINCT lower(email))::int AS n
       FROM heniza_educa_enrollments
      WHERE status = 'approved' AND product_id = 'oficia-mecanica-eletrica'`);
  if (!r) return null;
  return Number(r.rows[0]?.n || 0);
}

/** R$ 97 da técnica só para os primeiros 100: depois disso a venda
 *  da técnica pausa até Tael definir o preço regular — nada de
 *  desconto ou preço inventado. Bolsa concedida por Tael não pausa:
 *  quem tem código usa o código. Completa (179 promo) e gestão
 *  (97 promo) não têm regra dos 100. */
/** Já tem tudo que o item libera, contando as opções do OficIA:
 *  completa cobre técnica e gestão; técnica + gestão cobre a completa. */
function ownsProduct(owned: string[], product: EducaProduct): boolean {
  const ids = new Set(owned);
  if (ids.has('diagnostico-automotivo-essencial')) {
    ids.add('mecanica-eletrica-oficia'); ids.add('gestao-operacao-oficia');
  }
  if (ids.has('mecanica-eletrica-oficia') && ids.has('gestao-operacao-oficia')) {
    ids.add('diagnostico-automotivo-essencial');
  }
  return product.courseIds.every((id) => ids.has(id));
}

async function tecnicaPromoBlock(product: EducaProduct, hasBolsa: boolean): Promise<string | null> {
  if (product.id !== 'oficia-mecanica-eletrica' || hasBolsa) return null;
  const n = await tecnicaEnrolledCount();
  if (n !== null && n >= 100) {
    return 'As 100 vagas da técnica a R$ 97 foram preenchidas e o preço regular ainda não foi definido. Fale com contato@heniza.com — a completa promocional de R$ 179 e a gestão de R$ 97 seguem abertas.';
  }
  return null;
}

function newScholarshipCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const part = () => Array.from(crypto.randomBytes(6), (b) => alphabet[b % alphabet.length]).join('');
  return `BOLSA-${part()}`;
}

type Scholarship = {
  id: string; code: string; percent: number; seatsTotal: number;
  seatsUsed: number; validUntil: string; boundEmail: string | null;
  status: string; courseIds: string[];
};

/** Cursos de uma bolsa de cursos escolhidos, com título e preço da
 * tabela aprovada. Curso fora da tabela não entra (falha fechado). */
function scholarshipCourseProducts(b: Scholarship): EducaProduct[] {
  return b.courseIds
    .map((id) => EDUCA_PRODUCTS.find((p) => p.id === id && p.sellable) || null)
    .filter((p): p is EducaProduct => Boolean(p));
}

/** Item sintético da bolsa de cursos: libera todos de uma vez numa
 * matrícula só, pelo mesmo caminho oficial de aprovação. */
function scholarshipProduct(b: Scholarship): EducaProduct | null {
  const products = scholarshipCourseProducts(b);
  if (!products.length || products.length !== b.courseIds.length) return null;
  return {
    id: 'bolsa-cursos-escolhidos',
    title: products.map((p) => p.title).join(' + '),
    trail: 'EDUCA',
    courseIds: products.flatMap((p) => p.courseIds),
    priceCents: products.reduce((sum, p) => sum + p.priceCents, 0),
    fullPriceCents: products.reduce((sum, p) => sum + p.fullPriceCents, 0),
    sellable: true, combo: true,
  };
}

async function findScholarship(codeRaw: string): Promise<Scholarship | null> {
  const code = codeRaw.trim().toUpperCase().slice(0, 40);
  if (!code) return null;
  const r = await query(
    `SELECT id, code, percent, seats_total, seats_used, valid_until,
            bound_email, status, course_ids
       FROM heniza_educa_scholarships WHERE code = $1 LIMIT 1`, [code]);
  const row = r?.rows[0] as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    id: String(row.id), code: String(row.code), percent: Number(row.percent),
    seatsTotal: Number(row.seats_total), seatsUsed: Number(row.seats_used),
    validUntil: new Date(String(row.valid_until)).toISOString(),
    boundEmail: row.bound_email ? String(row.bound_email) : null,
    status: String(row.status),
    courseIds: String(row.course_ids || '').split(',')
      .map((x) => x.trim()).filter(Boolean),
  };
}

function scholarshipProblem(b: Scholarship | null, email: string): string | null {
  if (!b) return 'Este código de bolsa não existe. Confira e tente de novo, ou fale com contato@heniza.com.';
  if (b.status !== 'active') return 'Esta bolsa foi cancelada. Fale com contato@heniza.com.';
  if (Date.parse(b.validUntil) <= Date.now()) return 'Esta bolsa venceu. Fale com contato@heniza.com.';
  if (b.seatsUsed >= b.seatsTotal) return 'As vagas desta bolsa já foram usadas. Fale com contato@heniza.com.';
  if (b.boundEmail && email && b.boundEmail !== email) {
    return 'Esta bolsa foi feita para outro e-mail. Use o e-mail que recebeu a bolsa.';
  }
  return null;
}

/** Fecha a vaga da bolsa desta matrícula, uma única vez, na aprovação.
 * Idempotente pelo registro de uso: reaprovar não consome de novo.
 * Validade conferida contra a data da matrícula (quem pagou dentro da
 * validade não perde a vaga porque a conferência demorou). */
async function settleScholarshipForEnrollment(
  enrollmentId: string
): Promise<{ ok: boolean; reason?: string }> {
  const r = await query(
    `SELECT email, name, scholarship_code, created_at, status, expected_amount_cents
       FROM heniza_educa_enrollments WHERE id = $1 LIMIT 1`, [enrollmentId]);
  const row = r?.rows[0] as Record<string, unknown> | undefined;
  if (!row || !row.scholarship_code) return { ok: true };
  // Só matrícula aguardando aprovação fecha vaga: recusada/estornada
  // não consome, e reaprovada já tem o uso registrado.
  if (row.status !== 'pending_review') return { ok: true };
  const bolsa = await findScholarship(String(row.scholarship_code));
  if (!bolsa) {
    return { ok: false, reason: 'Bolsa desta matrícula não encontrada; conferência manual do Tael antes de liberar.' };
  }
  // O registro de uso é a trava (índice único por matrícula): duas
  // aprovações ao mesmo tempo, só uma fecha a vaga.
  const claimId = newId();
  const claim = await query(
    `INSERT INTO heniza_educa_scholarship_uses
       (id, scholarship_id, enrollment_id, email, name, percent, amount_cents)
     VALUES ($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT (enrollment_id) DO NOTHING RETURNING id`,
    [claimId, bolsa.id, enrollmentId, String(row.email), String(row.name),
     bolsa.percent, row.expected_amount_cents == null
      ? scholarshipFinalCents(bolsa.percent) : Number(row.expected_amount_cents)]);
  if (!claim) {
    return { ok: false, reason: 'Banco indisponível ao fechar a vaga da bolsa; nada liberado, tente de novo.' };
  }
  if (!claim.rows[0]) return { ok: true }; // já fechada antes
  const createdMs = new Date(String(row.created_at)).getTime();
  const r2 = await query(
    `UPDATE heniza_educa_scholarships SET seats_used = seats_used + 1
      WHERE id = $1 AND status = 'active' AND seats_used < seats_total
        AND valid_until > $3
        AND (bound_email IS NULL OR bound_email = $2)
      RETURNING id`,
    [bolsa.id, String(row.email),
     Number.isFinite(createdMs) ? new Date(createdMs).toISOString() : new Date().toISOString()]);
  if (!r2?.rows[0]) {
    await query(`DELETE FROM heniza_educa_scholarship_uses WHERE id = $1`, [claimId]);
    return { ok: false, reason: 'Pagamento conferido, mas as vagas desta bolsa acabaram (ou ela venceu/cancelou); conferência manual do Tael antes de liberar.' };
  }
  return { ok: true };
}

/* ---------------- Cartão de crédito via Asaas ----------------
 * Pedido do Tael (2026-12-20): conta Asaas aprovada no CPF, taxa
 * conferida na tela dele (1,99% + R$ 0,49, 32 dias), sem repassar
 * taxa ao aluno. Pix manual continua na frente; cartão é a segunda
 * opção, até 3x sem juros no R$ 97. Nenhum número de cartão passa
 * pela HENIZA: o aluno paga na fatura hospedada do Asaas e o
 * webhook PAYMENT_CONFIRMED libera pelo mesmo caminho oficial.
 * Chave só no servidor (ASAAS_API_KEY nas variáveis da Vercel);
 * sem chave, o cartão nem aparece na página (falha fechado).
 * O webhook é registrado pela própria integração na primeira
 * cobrança, com token derivado da chave — o Tael só cola a chave.
 */

const ASAAS_WEBHOOK_URL = 'https://educa.heniza.com/api/educa-finance';
const ASAAS_EVENTS = [
  'PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED', 'PAYMENT_REFUNDED',
  'PAYMENT_PARTIALLY_REFUNDED', 'PAYMENT_CHARGEBACK_REQUESTED',
  'PAYMENT_CREDIT_CARD_CAPTURE_REFUSED',
];

function asaasApiKey(): string {
  return String(process.env.ASAAS_API_KEY || '').trim();
}

function asaasBase(): string {
  const key = asaasApiKey();
  return key.includes('_hmlg_')
    ? 'https://api-sandbox.asaas.com/v3'
    : 'https://api.asaas.com/v3';
}

function asaasWebhookToken(): string {
  const explicit = String(process.env.ASAAS_WEBHOOK_TOKEN || '').trim();
  if (explicit) return explicit;
  return sha256(`heniza-educa-asaas-webhook:${asaasApiKey()}`);
}

async function asaasFetch(path: string, init: { method?: string; body?: unknown } = {}) {
  const res = await fetch(`${asaasBase()}${path}`, {
    method: init.method || 'GET',
    headers: {
      access_token: asaasApiKey(),
      'User-Agent': 'HENIZA-EDUCA',
      'Content-Type': 'application/json',
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  return { ok: res.ok, status: res.status, json };
}

/** Registra o webhook uma vez; sem webhook não há liberação, então
 *  a cobrança não nasce se o registro falhar. */
let asaasWebhookReady = false;
async function ensureAsaasWebhook(): Promise<boolean> {
  if (asaasWebhookReady) return true;
  const list = await asaasFetch('/webhooks?limit=100');
  const data = (list.json?.data || []) as Record<string, unknown>[];
  if (list.ok && data.some((w) => String(w.url || '') === ASAAS_WEBHOOK_URL)) {
    asaasWebhookReady = true;
    return true;
  }
  const created = await asaasFetch('/webhooks', {
    method: 'POST',
    body: {
      name: 'HENIZA EDUCA OficIA',
      url: ASAAS_WEBHOOK_URL,
      email: 'contato@heniza.com',
      enabled: true,
      interrupted: false,
      apiVersion: 3,
      authToken: asaasWebhookToken(),
      sendType: 'SEQUENTIALLY',
      events: ASAAS_EVENTS,
    },
  });
  if (!created.ok) {
    console.error('[educa-finance] asaas webhook', created.status,
      JSON.stringify(created.json || {}).slice(0, 300));
    return false;
  }
  asaasWebhookReady = true;
  return true;
}

/** Valor da cobrança confere com o esperado (parcela ou total). */
export function asaasAmountMatches(
  payment: { value?: unknown; totalValue?: unknown; installmentNumber?: unknown },
  expectedCents: number, installments: number
): boolean {
  const total = typeof payment.totalValue === 'number'
    ? Math.round(payment.totalValue * 100) : null;
  if (total !== null) return Math.abs(total - expectedCents) <= 1;
  const value = typeof payment.value === 'number'
    ? Math.round(payment.value * 100) : null;
  if (value === null) return false;
  if (installments <= 1) return Math.abs(value - expectedCents) <= 1;
  // Parcela: valor × nº de parcelas fecha o total a menos do
  // arredondamento de centavos entre parcelas.
  return Math.abs(value * installments - expectedCents) <= installments;
}

/** Decisão pura de estorno/chargeback (testável sem Asaas nem banco).
 * Estorno parcial NÃO encerra o acesso: só estorno total (evento
 * PAYMENT_REFUNDED ou valor estornado que cobre o esperado) e
 * chargeback suspendem, conforme os termos. Sem prova de total,
 * o acesso pago continua e o caso fica registrado para conferência. */
export function asaasRefundDecision(
  event: string,
  payment: { status?: unknown; refundedValue?: unknown; refundValue?: unknown },
  expectedCents: number
): 'suspend-chargeback' | 'suspend-refunded' | 'keep-partial' {
  if (event === 'PAYMENT_CHARGEBACK_REQUESTED') return 'suspend-chargeback';
  if (event === 'PAYMENT_REFUNDED') return 'suspend-refunded';
  const status = String(payment.status || '').toUpperCase();
  if (status === 'REFUNDED' || status === 'CHARGEBACK_REQUESTED') {
    return status === 'REFUNDED' ? 'suspend-refunded' : 'suspend-chargeback';
  }
  const refunded = [payment.refundedValue, payment.refundValue]
    .find((v) => typeof v === 'number') as number | undefined;
  if (refunded !== undefined && expectedCents > 0 &&
      Math.round(refunded * 100) >= expectedCents - 1) return 'suspend-refunded';
  return 'keep-partial';
}

async function handleCardCheckout(req: VercelRequest, res: VercelResponse, body: Record<string, unknown>) {
  if (rateLimited(req, 'card-checkout', 8)) {
    return res.status(429).json({ ok: false, error: 'Muitas tentativas seguidas. Aguarde alguns minutos ou pague no Pix.' });
  }
  if (!asaasApiKey()) {
    return res.status(503).json({ ok: false,
      error: 'Cartão ainda não está ligado. Pague no Pix aqui em cima que libera do mesmo jeito.' });
  }
  const name = String(body.name || '').trim().slice(0, 120);
  const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
  const installments = Math.min(3, Math.max(1, Math.round(Number(body.installments || 1)) || 1));
  if (!name) return res.status(400).json({ ok: false, error: 'Informe seu nome antes de pagar no cartão.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, error: 'Informe um e-mail válido: é nele que o acesso chega.' });
  }
  let bolsa: Scholarship | null = null;
  const scholarshipCode = String(body.scholarshipCode || '').trim();
  if (scholarshipCode) {
    bolsa = await findScholarship(scholarshipCode);
    const problem = scholarshipProblem(bolsa, email);
    if (problem || !bolsa) return res.status(400).json({ ok: false, error: problem });
  }
  const product: EducaProduct | null = bolsa?.courseIds.length
    ? scholarshipProduct(bolsa)
    : findEducaProduct(String(body.productId || 'turma-fundadora'));
  if (!product || !product.sellable) {
    return res.status(400).json({ ok: false, error: 'Este curso ainda não está à venda.' });
  }
  if (bolsa && !bolsa.courseIds.length && !isOficiaProduct(product.id)) {
    return res.status(400).json({ ok: false, error: 'Código de bolsa vale só para as opções do OficIA (técnica, gestão ou completa).' });
  }
  let expectedCents = product.priceCents;
  if (bolsa) {
    expectedCents = scholarshipFinalCents(bolsa.percent, product.priceCents);
  }
  const promoBlock = await tecnicaPromoBlock(product, Boolean(bolsa));
  if (promoBlock) return res.status(409).json({ ok: false, error: promoBlock });
  if (expectedCents <= 0) {
    return res.status(400).json({ ok: false, error: 'Bolsa integral não paga nada: use o botão de liberar aqui em cima.' });
  }
  if (expectedCents < 500) {
    return res.status(400).json({ ok: false, error: 'Valor final muito baixo para cartão. Pague no Pix aqui em cima.' });
  }
  const owned = await activeEducaCourseIds(email);
  if (ownsProduct(owned, product)) {
    return res.status(409).json({ ok: false,
      error: 'Este e-mail já tem acesso ativo a tudo que este item libera. Entre em educa.heniza.com com seu e-mail e senha, ou peça ajuda em contato@heniza.com.' });
  }
  if (!(await ensureAsaasWebhook())) {
    return res.status(503).json({ ok: false,
      error: 'Não consegui preparar o cartão agora. Pague no Pix aqui em cima ou tente de novo em alguns minutos.' });
  }
  const id = newId();
  const inserted = await query(
    `INSERT INTO heniza_educa_enrollments
       (id, email, name, course_id, status, amount_cents, extracted, reason,
        scholarship_code, expected_amount_cents, course_ids, product_id)
     VALUES ($1,$2,$3,$4,'pending_review',$5,$6::jsonb,$7,$8,$9,$10,$11) RETURNING id`,
    [id, email, name, product.courseIds[0], expectedCents,
     JSON.stringify({ provider: 'asaas', installments }),
     CARD_WAITING_REASON, bolsa?.code || null, expectedCents,
     product.courseIds.join(','), product.id]
  );
  if (!inserted?.rows[0]) {
    return res.status(503).json({ ok: false, error: 'Não consegui registrar agora. Tente de novo ou pague no Pix.' });
  }
  const customer = await asaasFetch('/customers', {
    method: 'POST',
    body: { name, email, externalReference: id, notificationDisabled: true },
  });
  const customerId = String(customer.json?.id || '');
  if (!customer.ok || !customerId) {
    console.error('[educa-finance] asaas customer', customer.status,
      JSON.stringify(customer.json || {}).slice(0, 300));
    await query(`UPDATE heniza_educa_enrollments SET status = 'rejected',
                   reason = 'Cartão: falha ao criar cliente no Asaas' WHERE id = $1`, [id]);
    return res.status(503).json({ ok: false, error: 'Não consegui abrir o pagamento no cartão agora. Pague no Pix ou tente de novo.' });
  }
  const due = new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  const paymentBody: Record<string, unknown> = {
    customer: customerId,
    billingType: 'CREDIT_CARD',
    dueDate: due,
    description: `HENIZA EDUCA — ${product.title} (curso livre, 12 meses)`,
    externalReference: id,
    callback: {
      successUrl: isOficiaProduct(product.id)
        ? 'https://educa.heniza.com/turma-fundadora?cartao=ok'
        : 'https://educa.heniza.com/cursos?cartao=ok',
      autoRedirect: true,
    },
  };
  if (installments > 1) {
    paymentBody.installmentCount = installments;
    paymentBody.totalValue = expectedCents / 100;
  } else {
    paymentBody.value = expectedCents / 100;
  }
  const payment = await asaasFetch('/payments', { method: 'POST', body: paymentBody });
  const paymentId = String(payment.json?.id || '');
  const invoiceUrl = String(payment.json?.invoiceUrl || '');
  if (!payment.ok || !paymentId || !invoiceUrl) {
    console.error('[educa-finance] asaas payment', payment.status,
      JSON.stringify(payment.json || {}).slice(0, 300));
    await query(`UPDATE heniza_educa_enrollments SET status = 'rejected',
                   reason = 'Cartão: falha ao criar cobrança no Asaas' WHERE id = $1`, [id]);
    return res.status(503).json({ ok: false, error: 'Não consegui abrir o pagamento no cartão agora. Pague no Pix ou tente de novo.' });
  }
  await query(
    `UPDATE heniza_educa_enrollments
        SET tx_id = $2, extracted = $3::jsonb WHERE id = $1`,
    [id, `asaas:${paymentId}`,
     JSON.stringify({ provider: 'asaas', installments, paymentId, invoiceUrl })]
  );
  return res.status(200).json({ ok: true, invoiceUrl,
    message: 'Abrindo o pagamento seguro do Asaas. Depois de pagar, o código de acesso chega no seu e-mail.' });
}

/* ---------------- Hotmart: entrega automática por webhook ----------------
 * Tael aprovou em 2026-12-22. Produto "OficIA — da recepção à
 * entrega" na Hotmart (R$ 127, Pix/cartão até 12x, afiliados 30%).
 * Webhook versão 2.0.0 dentro desta mesma função (limite de 12
 * funções serverless): valida o Hottok do header X-HOTMART-HOTTOK
 * contra HOTMART_HOTTOK (só variável de ambiente da Vercel, nunca
 * Git/chat). Compra aprovada/completa libera código de uso único
 * vinculado ao e-mail do comprador (12 meses) e envia por e-mail;
 * reembolso/chargeback/cancelamento revoga. Idempotência pelo ID
 * da transação (tx_id único "hotmart:<transaction>"): reenvio não
 * libera duas vezes. Produto/valor/e-mail divergente e evento
 * desconhecido caem na fila de conferência, nunca liberam no
 * escuro. Sem banco ou sem Hottok configurado, falha fechado.
 */

export const HOTMART_PRODUCT_ID = 9380267;
export const HOTMART_PRICE_CENTS = 12700;

export type HotmartDecision =
  | { kind: 'release' | 'revoke' | 'queue' | 'ignore';
      status: string; reason: string | null;
      transaction: string; email: string; name: string;
      amountCents: number | null };

const HOTMART_RELEASE = new Set(['PURCHASE_APPROVED', 'PURCHASE_COMPLETE']);
const HOTMART_REVOKE: Record<string, string> = {
  PURCHASE_REFUNDED: 'refunded',
  PURCHASE_CHARGEBACK: 'chargeback',
  PURCHASE_CANCELED: 'cancelled',
  PURCHASE_PROTEST: 'chargeback',
};

/** Decisão pura do webhook Hotmart 2.0.0 (testável sem banco). */
export function hotmartDecision(body: Record<string, unknown>): HotmartDecision {
  const data = (body.data || {}) as Record<string, unknown>;
  const product = (data.product || {}) as Record<string, unknown>;
  const buyer = (data.buyer || {}) as Record<string, unknown>;
  const purchase = (data.purchase || {}) as Record<string, unknown>;
  const price = (purchase.price || {}) as Record<string, unknown>;
  const event = String(body.event || '');
  const transaction = String(purchase.transaction || '').trim().slice(0, 80);
  const email = String(buyer.email || '').trim().toLowerCase().slice(0, 160);
  const name = String(buyer.name || '').trim().slice(0, 120);
  const amountCents = Number.isFinite(Number(price.value))
    ? Math.round(Number(price.value) * 100) : null;
  const base = { transaction, email, name, amountCents };

  if (!transaction) {
    return { ...base, kind: 'queue', status: 'pending_review',
      reason: `Hotmart: evento ${event || '?'} sem ID de transação; conferência manual.` };
  }
  if (HOTMART_REVOKE[event]) {
    return { ...base, kind: 'revoke', status: HOTMART_REVOKE[event],
      reason: event === 'PURCHASE_REFUNDED'
        ? 'Reembolso na Hotmart: acesso encerrado.'
        : event === 'PURCHASE_CANCELED'
          ? 'Compra cancelada na Hotmart: acesso encerrado.'
          : 'Chargeback na Hotmart: acesso suspenso.' };
  }
  if (!HOTMART_RELEASE.has(event)) {
    // Boleto impresso, atraso, expiração etc. não liberam nada e
    // não poluem a fila; evento fora do mapa vai para conferência.
    const known = new Set(['PURCHASE_BILLET_PRINTED', 'PURCHASE_DELAYED',
      'PURCHASE_EXPIRED', 'PURCHASE_OUT_OF_SHOPPING_CART']);
    return known.has(event)
      ? { ...base, kind: 'ignore', status: 'ignored', reason: null }
      : { ...base, kind: 'queue', status: 'pending_review',
          reason: `Hotmart: evento desconhecido ${event || '?'}; conferência manual.` };
  }
  const problems: string[] = [];
  if (Number(product.id) !== HOTMART_PRODUCT_ID) {
    problems.push(`produto ${String(product.id || '?')} diferente do OficIA (${HOTMART_PRODUCT_ID})`);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problems.push('e-mail do comprador inválido');
  if (amountCents !== HOTMART_PRICE_CENTS) {
    problems.push(amountCents == null ? 'valor não identificado'
      : `valor R$ ${(amountCents / 100).toFixed(2).replace('.', ',')} diferente de R$ 127,00`);
  }
  const currency = String(price.currency_value || 'BRL').toUpperCase();
  if (currency !== 'BRL') problems.push(`moeda ${currency} diferente de BRL`);
  if (problems.length) {
    return { ...base, kind: 'queue', status: 'pending_review',
      reason: `Hotmart divergente (${problems.join('; ')}); conferência manual.` };
  }
  return { ...base, kind: 'release', status: 'approved', reason: null };
}

async function handleHotmartWebhook(req: VercelRequest, res: VercelResponse, body: Record<string, unknown>) {
  const expected = String(process.env.HOTMART_HOTTOK || '').trim();
  if (!expected) {
    return res.status(503).json({ ok: false,
      error: 'Webhook Hotmart não configurado (HOTMART_HOTTOK ausente); nada foi liberado.' });
  }
  const header = req.headers['x-hotmart-hottok'];
  const received = String(Array.isArray(header) ? header[0] : header || '');
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ ok: false, error: 'Hottok inválido.' });
  }
  const d = hotmartDecision(body);
  if (d.kind === 'ignore') return res.status(200).json({ ok: true, ignored: true });
  const txId = d.transaction ? `hotmart:${d.transaction}` : null;
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)
    ? d.email : 'sem-email@hotmart.invalid';
  const extracted = JSON.stringify({ provider: 'hotmart',
    event: String(body.event || ''), transaction: d.transaction });

  if (d.kind === 'revoke') {
    const updated = await query(
      `UPDATE heniza_educa_enrollments
          SET status = $2, expires_at = now(), decided_at = now(),
              decided_by = 'hotmart-webhook', reason = $3
        WHERE tx_id = $1 AND status IN ('approved', 'pending_review')
        RETURNING id`,
      [txId, d.status, d.reason]);
    if (updated?.rows[0]) {
      // Venda voltou: devido do revisor cancela/reverte junto.
      await reverseReviewerPayoutsForEnrollment(
        String((updated.rows[0] as Record<string, unknown>).id),
        `Hotmart: ${d.reason || 'venda revogada'}`);
      return res.status(200).json({ ok: true, decision: 'revoked' });
    }
    // Reembolso sem matrícula conhecida: registra na fila para o
    // Tael ver, sem liberar nada.
    await query(
      `INSERT INTO heniza_educa_enrollments
         (id, email, name, course_id, status, amount_cents, tx_id, extracted,
          reason, expected_amount_cents, course_ids, product_id)
       VALUES ($1,$2,$3,$4,'pending_review',$5,$6,$7::jsonb,$8,$9,$10,'turma-fundadora')
       ON CONFLICT (tx_id) DO NOTHING`,
      [newId(), email, d.name || 'Comprador Hotmart', TURMA_COURSE_ID,
       d.amountCents, txId, extracted,
       `${d.reason} (sem matrícula encontrada para a transação; conferir)`,
       HOTMART_PRICE_CENTS, TURMA_COURSE_ID]);
    return res.status(200).json({ ok: true, decision: 'manual_review' });
  }

  // release ou queue: uma matrícula por transação.
  const id = newId();
  const inserted = await query(
    `INSERT INTO heniza_educa_enrollments
       (id, email, name, course_id, status, amount_cents, tx_id, extracted,
        reason, expected_amount_cents, course_ids, product_id)
     VALUES ($1,$2,$3,$4,'pending_review',$5,$6,$7::jsonb,$8,$9,$10,'turma-fundadora')
     ON CONFLICT (tx_id) DO NOTHING RETURNING id`,
    [id, email, d.name || 'Comprador Hotmart', TURMA_COURSE_ID,
     d.amountCents, txId, extracted, d.reason,
     HOTMART_PRICE_CENTS, TURMA_COURSE_ID]);
  if (!inserted) {
    return res.status(503).json({ ok: false, error: 'Banco indisponível; nada foi liberado.' });
  }
  let enrollmentId: string | null = inserted.rows[0] ? id : null;
  if (!enrollmentId) {
    const prev = await query(
      `SELECT id, status FROM heniza_educa_enrollments WHERE tx_id = $1 LIMIT 1`, [txId]);
    const prow = prev?.rows[0] as Record<string, unknown> | undefined;
    if (!prow) return res.status(503).json({ ok: false, error: 'Banco indisponível; nada foi liberado.' });
    if (prow.status === 'approved') {
      return res.status(200).json({ ok: true, duplicate: true,
        message: 'Transação Hotmart já liberada; nada feito de novo.' });
    }
    if (prow.status !== 'pending_review' || d.kind !== 'release') {
      return res.status(200).json({ ok: true, duplicate: true,
        decision: String(prow.status) });
    }
    enrollmentId = String(prow.id); // reenvio após falha: completa a liberação
  }
  if (d.kind === 'queue') {
    return res.status(200).json({ ok: true, decision: 'manual_review', reason: d.reason });
  }
  const approved = await approveEnrollment(enrollmentId, 'hotmart-webhook', true);
  if (!approved) return res.status(200).json({ ok: true, duplicate: true });
  return res.status(200).json({ ok: true, decision: 'released', emailed: approved.emailed });
}

async function handleAsaasWebhook(req: VercelRequest, res: VercelResponse, body: Record<string, unknown>) {
  const header = req.headers['asaas-access-token'];
  const received = String(Array.isArray(header) ? header[0] : header || '');
  const expected = asaasWebhookToken();
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  if (!asaasApiKey() || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ ok: false, error: 'Token do webhook inválido.' });
  }
  const event = String(body.event || '');
  const payment = (body.payment || {}) as Record<string, unknown>;
  const paymentId = String(payment.id || '');
  const enrollmentId = String(payment.externalReference || '');
  if (!paymentId || !enrollmentId) return res.status(200).json({ ok: true, ignored: true });

  const found = await query(
    `SELECT id, email, name, status, expected_amount_cents, scholarship_code, extracted
       FROM heniza_educa_enrollments WHERE id = $1 LIMIT 1`, [enrollmentId]);
  const row = found?.rows[0] as Record<string, unknown> | undefined;
  if (!row) return res.status(200).json({ ok: true, ignored: true });
  const expectedCents = row.expected_amount_cents == null
    ? TURMA_PRICE_CENTS : Number(row.expected_amount_cents);
  const extracted = (row.extracted || {}) as Record<string, unknown>;
  const installments = Math.max(1, Number(extracted.installments || 1) || 1);

  if (event === 'PAYMENT_CONFIRMED' || event === 'PAYMENT_RECEIVED') {
    if (row.status === 'approved') return res.status(200).json({ ok: true, duplicate: true });
    if (row.status !== 'pending_review') return res.status(200).json({ ok: true, ignored: true });
    // Confere a cobrança de volta na API antes de liberar: o corpo
    // do webhook sozinho não libera nada.
    const check = await asaasFetch(`/payments/${encodeURIComponent(paymentId)}`);
    const p = (check.json || {}) as Record<string, unknown>;
    const statusOk = ['CONFIRMED', 'RECEIVED'].includes(String(p.status || ''));
    const refOk = String(p.externalReference || '') === enrollmentId;
    const amountOk = asaasAmountMatches(p, expectedCents, installments);
    if (!check.ok || !statusOk || !refOk || !amountOk) {
      await query(`UPDATE heniza_educa_enrollments
                      SET reason = $2 WHERE id = $1 AND status = 'pending_review'`,
        [enrollmentId, `Cartão Asaas divergente na conferência (status ${String(p.status || '?')}); conferência manual.`]);
      return res.status(200).json({ ok: true, decision: 'manual_review' });
    }
    // Bolsa parcial: a vaga fecha dentro da aprovação, não no clique
    // nem antes dela; sem vaga, approveEnrollment segura na fila com
    // o motivo escrito.
    const approved = await approveEnrollment(enrollmentId, 'asaas-cartao', true);
    if (!approved) return res.status(200).json({ ok: true, duplicate: true });
    return res.status(200).json({ ok: true, decision: 'released', emailed: approved.emailed });
  }

  if (event === 'PAYMENT_CREDIT_CARD_CAPTURE_REFUSED') {
    // Cartão recusado: sai da fila, fica registrado e o comprador é
    // avisado por e-mail para tentar outro meio — nada de silêncio.
    const refused = await query(
      `UPDATE heniza_educa_enrollments
          SET status = 'rejected', decided_at = now(), decided_by = 'asaas-cartao',
              reason = 'Cartão recusado na captura (Asaas). Nenhum acesso liberado; comprador avisado para pagar no Pix ou tentar outro cartão.'
        WHERE id = $1 AND status = 'pending_review' RETURNING id`,
      [enrollmentId]);
    if (refused?.rows[0]) {
      await sendCardRefusedEmail(String(row.email), String(row.name));
    }
    return res.status(200).json({ ok: true, decision: 'card_refused' });
  }

  if (event === 'PAYMENT_REFUNDED' || event === 'PAYMENT_PARTIALLY_REFUNDED' ||
      event === 'PAYMENT_CHARGEBACK_REQUESTED') {
    // Estorno parcial não derruba o acesso inteiro: confere a cobrança
    // de volta na API e só suspende em estorno total ou chargeback.
    let decision = asaasRefundDecision(event, payment, expectedCents);
    if (decision === 'keep-partial') {
      const check = await asaasFetch(`/payments/${encodeURIComponent(paymentId)}`);
      if (check.ok && check.json) {
        decision = asaasRefundDecision(event, check.json, expectedCents);
      }
    }
    if (decision === 'keep-partial') {
      await query(
        `UPDATE heniza_educa_enrollments
            SET reason = 'Estorno parcial no cartão: acesso mantido; conferir o valor estornado e, se houver devido de revisor, ajustar no relatório Pix dos revisores.'
          WHERE id = $1 AND status = 'approved'`,
        [enrollmentId]);
      return res.status(200).json({ ok: true, decision: 'partial_refund_kept' });
    }
    await query(
      `UPDATE heniza_educa_enrollments
          SET status = $2, expires_at = now(), decided_at = now(),
              decided_by = 'asaas-cartao', reason = $3
        WHERE id = $1 AND status IN ('approved', 'pending_review')`,
      [enrollmentId,
       decision === 'suspend-chargeback' ? 'chargeback' : 'refunded',
       decision === 'suspend-chargeback'
         ? 'Chargeback no cartão: acesso suspenso até decisão do banco.'
         : 'Estorno total no cartão: acesso encerrado.']);
    // Venda voltou: devido do revisor cancela (não pago) ou reverte
    // (já pago), registrado no relatório.
    await reverseReviewerPayoutsForEnrollment(enrollmentId,
      decision === 'suspend-chargeback'
        ? 'Chargeback no cartão (Asaas)' : 'Estorno total no cartão (Asaas)');
    return res.status(200).json({ ok: true, decision: 'suspended' });
  }

  return res.status(200).json({ ok: true, ignored: true });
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
      error: 'Liberação automática indisponível no momento. Envie o comprovante para contato@heniza.com que liberamos manualmente em até 1 dia útil.',
    });
  }
  const body = parseBody(req);
  const action = String(body.action || '');
  const isWebhook = String(body.event || '').startsWith('PAYMENT_')
    || String(body.event || '').startsWith('PURCHASE_')
    || Boolean(req.headers['x-hotmart-hottok']);
  if (!isWebhook && !isKnownEducaFinanceAction(action)) {
    return res.status(400).json({ ok: false,
      error: 'Ação desconhecida. Nada foi registrado; confira a tela e tente de novo.' });
  }

  if (action === 'queue' || action === 'approve' || action === 'reject' ||
      action === 'bank-pair-activate' || action === 'bank-pair-revoke' ||
      action === 'scholarship-create' || action === 'scholarship-cancel' ||
      action === 'feedback-resolve') {
    if (!adminEmail) return res.status(403).json({ ok: false, error: 'Só a HENIZA administradora confere comprovantes.' });
    if (action === 'queue') {
      // Fila de verdade: pendente que precisa de conferência, do mais
      // antigo para o mais novo, sem teto de 50 misturado com histórico
      // (pendente antigo não some atrás de liberado recente). Cartão
      // aberto sem confirmação vai separado, sem botão de aprovar.
      const cols = `id, email, name, status, amount_cents, tx_id, reason, created_at, decided_at, decided_by, expires_at, product_id, expected_amount_cents`;
      const r = await query(
        `SELECT ${cols} FROM heniza_educa_enrollments
          WHERE status = 'pending_review' AND COALESCE(reason, '') <> $1
          ORDER BY created_at ASC LIMIT 200`, [CARD_WAITING_REASON]
      );
      const cardWaiting = await query(
        `SELECT ${cols} FROM heniza_educa_enrollments
          WHERE status = 'pending_review' AND reason = $1
          ORDER BY created_at DESC LIMIT 50`, [CARD_WAITING_REASON]
      );
      const recent = await query(
        `SELECT ${cols} FROM heniza_educa_enrollments
          WHERE status <> 'pending_review'
          ORDER BY created_at DESC LIMIT 50`
      );
      if (!r || !cardWaiting || !recent) {
        return res.status(503).json({ ok: false,
          error: 'Não consegui carregar a fila financeira agora (banco indisponível). Ela NÃO está vazia — tente de novo em instantes.' });
      }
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
      const scholarships = await query(
        `SELECT id, code, percent, seats_total, seats_used, valid_until,
                bound_email, reason, status, created_at
           FROM heniza_educa_scholarships ORDER BY created_at DESC LIMIT 50`
      );
      const scholarshipUses = await query(
        `SELECT u.email, u.name, u.percent, u.amount_cents, u.created_at, s.code
           FROM heniza_educa_scholarship_uses u
           JOIN heniza_educa_scholarships s ON s.id = u.scholarship_id
          ORDER BY u.created_at DESC LIMIT 50`
      );
      const feedback = await query(
        `SELECT id, course_id, kind, message, email, name, status, created_at
           FROM heniza_educa_feedback ORDER BY created_at DESC LIMIT 100`
      );
      return res.status(200).json({ ok: true, enrollments: r.rows,
        cardWaiting: cardWaiting.rows, recent: recent.rows,
        bankPairings: pairings?.rows || [], bankConfirmations: confirmations?.rows || [],
        scholarships: scholarships?.rows || [], scholarshipUses: scholarshipUses?.rows || [],
        feedback: feedback?.rows || [] });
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
        message: 'Ponte ativada ✓ notificação de Pix confirmada pelo Heninho libera o caso compatível da fila pelo valor esperado.' });
    }
    if (action === 'scholarship-create') {
      const percent = Math.round(Number(body.percent));
      const seats = Math.round(Number(body.seats || 1));
      const validDays = Math.round(Number(body.validDays || 7));
      const boundEmail = String(body.boundEmail || '').trim().toLowerCase().slice(0, 160) || null;
      const reason = String(body.reason || '').trim().slice(0, 200) || null;
      const courseIds = Array.isArray(body.courseIds)
        ? [...new Set(body.courseIds.map((x: unknown) => String(x).trim()).filter(Boolean))]
        : [];
      if (courseIds.length > 20 ||
          courseIds.some((id) => !EDUCA_PRODUCTS.some((p) => p.id === id && p.sellable))) {
        return res.status(400).json({ ok: false, error: 'Curso da bolsa fora da tabela de cursos à venda.' });
      }
      if (!Number.isFinite(percent) || percent < 1 || percent > 100) {
        return res.status(400).json({ ok: false, error: 'Arraste a barra para um valor entre 1% e 100%.' });
      }
      if (!Number.isFinite(seats) || seats < 1 || seats > 100) {
        return res.status(400).json({ ok: false, error: 'Vagas entre 1 e 100.' });
      }
      if (!Number.isFinite(validDays) || validDays < 1 || validDays > 365) {
        return res.status(400).json({ ok: false, error: 'Validade entre 1 e 365 dias.' });
      }
      if (boundEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(boundEmail)) {
        return res.status(400).json({ ok: false, error: 'E-mail da bolsa inválido.' });
      }
      for (let attempt = 0; attempt < 5; attempt++) {
        const code = newScholarshipCode();
        const inserted = await query(
          `INSERT INTO heniza_educa_scholarships
             (id, code, course_id, percent, seats_total, valid_until,
              bound_email, reason, created_by, course_ids)
           VALUES ($1,$2,$3,$4,$5, now() + ($6 || ' days')::interval, $7,$8,$9,$10)
           ON CONFLICT (code) DO NOTHING RETURNING code, valid_until`,
          [newId(), code, courseIds[0] || TURMA_COURSE_ID, percent, seats, String(validDays),
           boundEmail, reason, adminEmail, courseIds.join(',') || null]);
        const row = inserted?.rows[0] as Record<string, unknown> | undefined;
        if (row) {
          return res.status(200).json({ ok: true, code: String(row.code),
            percent,
            link: courseIds.length
              ? `https://educa.heniza.com/bolsa?bolsa=${String(row.code)}`
              : `https://educa.heniza.com/turma-fundadora?bolsa=${String(row.code)}`,
            message: courseIds.length
              ? `Bolsa de ${percent}% criada: ${String(row.code)} — vale nos cursos escolhidos, liberando todos numa matrícula só.`
              : percent === 100
                ? `Bolsa integral criada: ${String(row.code)} — a pessoa entra sem pagar, em qualquer opção do OficIA.`
                : `Bolsa de ${percent}% criada: ${String(row.code)} — o desconto vale sobre a opção escolhida (técnica ou gestão R$ 97, completa promocional R$ 179).` });
        }
      }
      return res.status(503).json({ ok: false, error: 'Não consegui gerar o código agora. Tente de novo.' });
    }
    if (action === 'scholarship-cancel') {
      const r = await query(
        `UPDATE heniza_educa_scholarships
            SET status = 'cancelled', cancelled_at = now()
          WHERE id = $1 AND status = 'active' RETURNING code`,
        [String(body.id || '')]);
      if (!r?.rows[0]) return res.status(404).json({ ok: false, error: 'Bolsa não encontrada ou já cancelada.' });
      return res.status(200).json({ ok: true, message: 'Bolsa cancelada. Quem já entrou não perde o acesso.' });
    }
    if (action === 'feedback-resolve') {
      const r = await query(
        `UPDATE heniza_educa_feedback
            SET status = 'resolved', resolved_at = now(), resolved_by = $2
          WHERE id = $1 AND status = 'open' RETURNING id`,
        [String(body.id || ''), adminEmail]);
      if (!r?.rows[0]) return res.status(404).json({ ok: false, error: 'Sugestão não encontrada ou já resolvida.' });
      return res.status(200).json({ ok: true, message: 'Sugestão marcada como resolvida.' });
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
    const target = await query(
      `SELECT status, reason FROM heniza_educa_enrollments WHERE id = $1 LIMIT 1`, [id]);
    const targetRow = target?.rows[0] as Record<string, unknown> | undefined;
    if (!targetRow) return res.status(404).json({ ok: false, error: 'Matrícula não encontrada.' });
    if (isCardWaiting(targetRow)) {
      return res.status(409).json({ ok: false,
        error: 'Este é um cartão aberto ainda sem confirmação do Asaas — pode ter sido abandonado e NÃO foi pago. Não dá para aprovar à mão; ele libera sozinho se o pagamento confirmar, ou a pessoa paga no Pix.' });
    }
    const approved = await approveEnrollment(id, adminEmail);
    if (!approved) return res.status(409).json({ ok: false, error: 'Não liberei: confira o motivo atualizado na fila (ex.: vaga de bolsa esgotada) antes de tentar de novo.' });
    return res.status(200).json({ ok: true, message: `Acesso liberado para ${approved.email}${approved.emailed ? ' e código enviado por e-mail' : ''}.` });
  }

  if (action === 'feedback-submit') {
    if (rateLimited(req, 'feedback', 10)) {
      return res.status(429).json({ ok: false, error: 'Muitos envios seguidos. Aguarde alguns minutos.' });
    }
    const courseId = String(body.courseId || '').slice(0, 80);
    const kind = body.kind === 'reclamacao' ? 'reclamacao' : 'sugestao';
    const message = String(body.message || '').trim().slice(0, 2000);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
    const name = String(body.name || '').trim().slice(0, 120);
    const known = findEducaProduct(courseId)
      || { courseIds: [courseId] };
    if (!known.courseIds.includes(courseId) || courseId.length < 3) {
      return res.status(400).json({ ok: false, error: 'Escolha o curso da sugestão.' });
    }
    if (message.length < 10) {
      return res.status(400).json({ ok: false, error: 'Conte um pouco mais (pelo menos 10 caracteres) para a gente entender e melhorar.' });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ ok: false, error: 'E-mail inválido. Corrija ou envie sem e-mail.' });
    }
    const inserted = await query(
      `INSERT INTO heniza_educa_feedback (id, course_id, kind, message, email, name)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [newId(), courseId, kind, message, email || null, name || null]);
    if (!inserted?.rows[0]) {
      return res.status(503).json({ ok: false, error: 'Não consegui registrar agora. Tente de novo ou fale com contato@heniza.com.' });
    }
    return res.status(200).json({ ok: true,
      message: kind === 'reclamacao'
        ? 'Reclamação registrada. A HENIZA lê todas e responde pelo e-mail informado.'
        : 'Sugestão registrada. Obrigado — curso bom é curso que ouve quem estuda.' });
  }

  if (action === 'scholarship-check') {
    if (rateLimited(req, 'scholarship-check', 20)) {
      return res.status(429).json({ ok: false, error: 'Muitas tentativas. Aguarde alguns minutos.' });
    }
    const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
    const bolsa = await findScholarship(String(body.code || ''));
    const problem = scholarshipProblem(bolsa, email);
    if (problem || !bolsa) return res.status(200).json({ ok: false, error: problem });
    // Bolsa de cursos escolhidos: vale nos cursos dela, não no OficIA.
    if (bolsa.courseIds.length) {
      const item = scholarshipProduct(bolsa);
      if (!item) {
        return res.status(200).json({ ok: false,
          error: 'Esta bolsa está com curso fora da tabela. Fale com contato@heniza.com.' });
      }
      const finalCents = scholarshipFinalCents(bolsa.percent, item.priceCents);
      const courses = scholarshipCourseProducts(bolsa)
        .map((c) => ({ id: c.id, title: c.title, priceCents: c.priceCents }));
      return res.status(200).json({ ok: true, code: bolsa.code, percent: bolsa.percent,
        finalCents, productId: item.id, courses,
        priceCents: item.priceCents,
        message: bolsa.percent === 100
          ? `Bolsa integral aplicada nos seus cursos (${courses.map((c) => c.title).join(', ')}) — você não paga nada.`
          : `Bolsa de ${bolsa.percent}% aplicada nos seus cursos — de R$ ${(item.priceCents / 100).toFixed(2).replace('.', ',')} por R$ ${(finalCents / 100).toFixed(2).replace('.', ',')}.` });
    }
    const product = findEducaProduct(String(body.productId || 'turma-fundadora'));
    if (!product || !isOficiaProduct(product.id)) {
      return res.status(200).json({ ok: false,
        error: 'Código de bolsa vale só para as opções do OficIA (técnica, gestão ou completa).' });
    }
    const finalCents = scholarshipFinalCents(bolsa.percent, product.priceCents);
    return res.status(200).json({ ok: true, code: bolsa.code, percent: bolsa.percent,
      finalCents, productId: product.id,
      message: bolsa.percent === 100
        ? 'Bolsa integral aplicada — você não paga nada.'
        : `Bolsa de ${bolsa.percent}% aplicada em ${product.title} — de R$ ${(product.priceCents / 100).toFixed(2).replace('.', ',')} por R$ ${(finalCents / 100).toFixed(2).replace('.', ',')}.` });
  }

  if (action === 'turma-vagas') {
    // Contagem pública e real da opção técnica (Tael, 2026-12-28):
    // R$ 97 só para os primeiros 100 alunos dela. Conta e-mails
    // distintos com matrícula aprovada da técnica. Só devolve
    // números agregados, nenhum dado de aluno. Banco fora do ar:
    // ok=false e a página mostra só a regra, sem inventar vaga.
    const enrolled = await tecnicaEnrolledCount();
    if (enrolled === null) return res.status(503).json({ ok: false, error: 'Contagem indisponível agora.' });
    return res.status(200).json({ ok: true, limit: 100, enrolled,
      remaining: Math.max(0, 100 - enrolled) });
  }

  if (action === 'card-config') {
    return res.status(200).json({ ok: true, cardEnabled: Boolean(asaasApiKey()),
      maxInstallments: 3 });
  }

  if (action === 'card-checkout') {
    return handleCardCheckout(req, res, body);
  }

  if (String(body.event || '').startsWith('PAYMENT_')) {
    return handleAsaasWebhook(req, res, body);
  }

  if (String(body.event || '').startsWith('PURCHASE_') ||
      req.headers['x-hotmart-hottok']) {
    return handleHotmartWebhook(req, res, body);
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
    return res.status(429).json({ ok: false, error: 'Muitos envios seguidos. Aguarde alguns minutos ou fale com contato@heniza.com.' });
  }
  const name = String(body.name || '').trim().slice(0, 120);
  const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
  const image = String(body.imageBase64 || '').replace(/^data:[^;]+;base64,/, '');
  const mimeType = String(body.mimeType || 'image/jpeg').toLowerCase();
  if (!name) return res.status(400).json({ ok: false, error: 'Informe seu nome.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false, error: 'Informe um e-mail válido: é nele que o acesso chega.' });

  // Produto comprado (curso, combo ou Turma): preço e cursos vêm da
  // tabela aprovada no servidor, nunca do cliente. SANTÉ não vende.
  // Bolsa de estudo: código conferido no servidor antes de qualquer
  // liberação. Integral não passa pela ponte nem pede comprovante.
  // Bolsa antiga vale só para o OficIA; bolsa com cursos escolhidos
  // vale nesses cursos, liberando todos numa matrícula só.
  let bolsa: Scholarship | null = null;
  const scholarshipCode = String(body.scholarshipCode || '').trim();
  if (scholarshipCode) {
    bolsa = await findScholarship(scholarshipCode);
    const problem = scholarshipProblem(bolsa, email);
    if (problem || !bolsa) return res.status(400).json({ ok: false, error: problem });
  }
  const product: EducaProduct | null = bolsa?.courseIds.length
    ? scholarshipProduct(bolsa)
    : findEducaProduct(String(body.productId || 'turma-fundadora'));
  if (!product || !product.sellable) {
    return res.status(400).json({ ok: false,
      error: 'Este curso ainda não está à venda. Veja os cursos abertos em educa.heniza.com/cursos.' });
  }
  if (bolsa && !bolsa.courseIds.length && !isOficiaProduct(product.id)) {
    return res.status(400).json({ ok: false, error: 'Código de bolsa vale só para as opções do OficIA (técnica, gestão ou completa).' });
  }
  let expectedCents = product.priceCents;
  if (bolsa) {
    expectedCents = scholarshipFinalCents(bolsa.percent, product.priceCents);
  }
  const promoBlockSubmit = await tecnicaPromoBlock(product, Boolean(bolsa));
  if (promoBlockSubmit) return res.status(409).json({ ok: false, error: promoBlockSubmit });
  const integral = Boolean(bolsa && bolsa.percent === 100);

  if (integral && bolsa) {
    const ownedIntegral = await activeEducaCourseIds(email);
    if (ownsProduct(ownedIntegral, product)) {
      return res.status(409).json({ ok: false,
        error: 'Este e-mail já tem acesso ativo a este curso. Entre em educa.heniza.com com seu e-mail e senha, ou peça ajuda em contato@heniza.com.' });
    }
    const id = newId();
    const inserted = await query(
      `INSERT INTO heniza_educa_enrollments
         (id, email, name, course_id, status, amount_cents,
          scholarship_code, expected_amount_cents, reason, course_ids, product_id)
       VALUES ($1,$2,$3,$4,'pending_review',0,$5,0,'Bolsa integral',$6,$7) RETURNING id`,
      [id, email, name, product.courseIds[0], bolsa.code,
       product.courseIds.join(','), product.id]);
    if (!inserted?.rows[0]) {
      return res.status(503).json({ ok: false, error: 'Não consegui registrar agora. Tente de novo ou fale com contato@heniza.com.' });
    }
    const approved = await approveEnrollment(id, 'bolsa-integral', true);
    if (!approved) {
      return res.status(200).json({ ok: true, status: 'pending_review',
        message: 'Bolsa registrada. A HENIZA confere e avisa neste e-mail em até 1 dia útil.' });
    }
    return res.status(200).json({ ok: true, status: 'approved', accessCode: approved.code,
      emailed: approved.emailed, expiresAt: approved.expiresAt,
      message: `Bolsa integral aplicada e curso liberado! Guarde seu código de acesso: ele cria sua senha uma única vez.` });
  }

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
      error: 'Este comprovante já foi enviado. Se o acesso não chegou, fale com contato@heniza.com.' });
  }
  const ownedCard = await activeEducaCourseIds(email);
  if (ownsProduct(ownedCard, product)) {
    return res.status(409).json({ ok: false,
      error: 'Este e-mail já tem acesso ativo a tudo que este item libera. Entre em educa.heniza.com com seu e-mail e senha, ou peça ajuda em contato@heniza.com.' });
  }

  // Bolsa parcial: vaga NÃO fecha no envio — só na aprovação do
  // pagamento (approveEnrollment). Comprovante recusado ou abandonado
  // não queima vaga.
  const extracted = await extractReceipt(image, mimeType);
  const verdict: ReceiptVerdict = extracted
    ? evaluateReceipt(extracted, Date.now(), expectedCents)
    : { ok: false, reasons: ['Leitura automática indisponível no momento.'] };
  const id = newId();
  const inserted = await query(
    `INSERT INTO heniza_educa_enrollments
       (id, email, name, course_id, status, amount_cents, tx_id, receipt_hash, extracted, reason,
        scholarship_code, expected_amount_cents, course_ids, product_id)
     VALUES ($1,$2,$3,$4,'pending_review',$5,$6,$7,$8::jsonb,$9,$10,$11,$12,$13)
     ON CONFLICT (tx_id) DO NOTHING RETURNING id`,
    [id, email, name, product.courseIds[0], extracted?.amountCents ?? null,
     extracted?.txId || null, receiptHash,
     JSON.stringify(extracted || {}), verdict.reasons.join(' ') || null,
     bolsa?.code || null, expectedCents,
     product.courseIds.join(','), product.id]
  );
  if (!inserted) {
    return res.status(503).json({ ok: false, error: 'Não consegui registrar agora. Tente de novo ou envie para contato@heniza.com.' });
  }
  if (!inserted.rows[0]) {
    return res.status(409).json({ ok: false,
      error: 'Este pagamento já foi usado para liberar um acesso. Se foi você, confira seu e-mail ou fale com contato@heniza.com.' });
  }
  if (!verdict.ok) {
    // Notificação bancária já registrada e compatível destrava a fila:
    // o banco confirmou o Pix, o comprovante só identifica o comprador.
    const bankClaimed = await claimBankConfirmation(id, name, extracted?.payerName || '', expectedCents);
    if (bankClaimed) {
      const approvedByBank = await approveEnrollment(id, 'notificacao-bancaria', true);
      if (approvedByBank) {
        return res.status(200).json({ ok: true, status: 'approved', accessCode: approvedByBank.code,
          emailed: approvedByBank.emailed, expiresAt: approvedByBank.expiresAt,
          message: `Pix confirmado pelo banco e acesso liberado (${product.title})! Guarde seu código de acesso: ele cria sua senha uma única vez.` });
      }
    }
    return res.status(200).json({ ok: true, status: 'pending_review',
      message: 'Recebemos seu comprovante. Ele precisa de uma conferência rápida da HENIZA antes de liberar — ' +
        'avisamos neste e-mail em até 1 dia útil. Motivo: ' + verdict.reasons.join(' ') +
        (bolsa ? ' A vaga da sua bolsa fecha na aprovação do pagamento, não agora.' : '') });
  }
  const approved = await approveEnrollment(id, 'agente-financeiro');
  if (!approved) {
    return res.status(200).json({ ok: true, status: 'pending_review',
      message: 'Recebemos seu comprovante e ele entrou para conferência. Avisamos neste e-mail em até 1 dia útil.' });
  }
  return res.status(200).json({ ok: true, status: 'approved', accessCode: approved.code,
    emailed: approved.emailed, expiresAt: approved.expiresAt,
    message: `Pagamento conferido e acesso liberado (${product.title})! Guarde seu código de acesso: ele cria sua senha uma única vez.` });
}
