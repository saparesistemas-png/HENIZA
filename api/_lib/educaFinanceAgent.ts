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
    '{"readable":boolean,"amountCents":number|null,"receiverName":string,"pixKey":string,"paidAt":string,"txId":string}. ' +
    'amountCents é o valor pago em centavos (R$ 97,00 = 9700). receiverName é o nome de quem RECEBEU. ' +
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

async function approveEnrollment(id: string, decidedBy: string) {
  const code = newAccessCode();
  const expires = new Date(Date.now() + ACCESS_MS).toISOString();
  const r = await query(
    `UPDATE heniza_educa_enrollments
        SET status = 'approved', access_code_hash = $2, expires_at = $3,
            decided_at = now(), decided_by = $4, reason = NULL
      WHERE id = $1 AND status IN ('pending_review', 'approved')
      RETURNING email, name`,
    [id, sha256(code.replace(/-/g, '').toUpperCase()), expires, decidedBy]
  );
  const row = r?.rows[0] as Record<string, unknown> | undefined;
  if (!row) return null;
  const emailed = await sendAccessEmail(String(row.email), String(row.name), code);
  return { code, expiresAt: expires, emailed, email: String(row.email), name: String(row.name) };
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

  if (action === 'queue' || action === 'approve' || action === 'reject') {
    if (!adminEmail) return res.status(403).json({ ok: false, error: 'Só a HENIZA administradora confere comprovantes.' });
    if (action === 'queue') {
      const r = await query(
        `SELECT id, email, name, status, amount_cents, tx_id, reason, created_at, decided_at, expires_at
           FROM heniza_educa_enrollments ORDER BY created_at DESC LIMIT 50`
      );
      return res.status(200).json({ ok: true, enrollments: r?.rows || [] });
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
