/**
 * Ficha de anamnese pós-operatório — Esteticista Renata Frenhan.
 * Projeto à parte dentro da função misc (limite Hobby): tabela isolada
 * renata_anamnese no Postgres existente. Dados de saúde: nunca listados
 * publicamente; leitura só com ANAMNESE_ADMIN_PASSWORD (env na Vercel).
 * Sem banco ou sem senha de admin, falha fechado.
 */
import crypto from 'crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { isPostgresEnabled, query } from './pg.js';

const attempts = new Map<string, number[]>();
function rateLimited(req: VercelRequest, max: number, windowMs: number): boolean {
  const fwd = req.headers['x-forwarded-for'];
  const ip = (Array.isArray(fwd) ? fwd[0] : fwd || '').split(',')[0].trim() || 'unknown';
  const now = Date.now();
  const list = (attempts.get(ip) || []).filter((t) => now - t < windowMs);
  list.push(now);
  attempts.set(ip, list);
  return list.length > max;
}

let schemaPromise: Promise<boolean> | null = null;
async function ensureSchema(): Promise<boolean> {
  if (!isPostgresEnabled()) return false;
  if (!schemaPromise) {
    schemaPromise = (async () => {
      const r = await query(`
        CREATE TABLE IF NOT EXISTS renata_anamnese (
          id TEXT PRIMARY KEY,
          protocol TEXT UNIQUE NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          nome TEXT NOT NULL,
          whatsapp TEXT NOT NULL,
          payload JSONB NOT NULL,
          signature TEXT NOT NULL,
          integrity_hash TEXT NOT NULL
        )`);
      return Boolean(r);
    })().catch(() => false);
  }
  return schemaPromise;
}

function clean(v: unknown, max = 500): string {
  return String(v ?? '').trim().slice(0, max);
}
function cleanObj(raw: unknown, depth = 0): unknown {
  if (depth > 3) return undefined;
  if (typeof raw === 'string') return raw.trim().slice(0, 2000);
  if (typeof raw === 'number' || typeof raw === 'boolean') return raw;
  if (Array.isArray(raw)) return raw.slice(0, 30).map((x) => cleanObj(x, depth + 1));
  if (raw && typeof raw === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(raw as Record<string, unknown>).slice(0, 80)) {
      if (/^[a-zA-Z0-9_]{1,40}$/.test(k)) out[k] = cleanObj(v, depth + 1);
    }
    return out;
  }
  return undefined;
}

function adminOk(req: VercelRequest): 'ok' | 'unset' | 'bad' {
  const expected = process.env.ANAMNESE_ADMIN_PASSWORD || '';
  if (!expected) return 'unset';
  const given = String(req.headers['x-anamnese-password'] || '');
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return 'bad';
  return crypto.timingSafeEqual(a, b) ? 'ok' : 'bad';
}

export async function anamneseHandler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (req.method === 'GET') {
    const action = String(req.query?.action || '');
    if (action === 'list' || action === 'detail') {
      if (rateLimited(req, 30, 15 * 60 * 1000)) return res.status(429).json({ ok: false, error: 'Muitas tentativas. Aguarde alguns minutos.' });
      const auth = adminOk(req);
      if (auth === 'unset') return res.status(503).json({ ok: false, error: 'Área da Renata ainda sem senha definida. Defina ANAMNESE_ADMIN_PASSWORD na Vercel.' });
      if (auth === 'bad') return res.status(401).json({ ok: false, error: 'Senha incorreta.' });
      if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      if (action === 'list') {
        const r = await query('SELECT id, protocol, created_at, nome, whatsapp FROM renata_anamnese ORDER BY created_at DESC LIMIT 200');
        if (!r) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
        return res.status(200).json({ ok: true, fichas: r.rows });
      }
      const id = clean(req.query?.id, 80);
      const r = await query('SELECT id, protocol, created_at, nome, whatsapp, payload, signature, integrity_hash FROM renata_anamnese WHERE id = $1', [id]);
      if (!r || !r.rows.length) return res.status(404).json({ ok: false, error: 'Ficha não encontrada.' });
      return res.status(200).json({ ok: true, ficha: r.rows[0] });
    }
    return res.status(200).json({ ok: true, adminConfigured: Boolean(process.env.ANAMNESE_ADMIN_PASSWORD) });
  }

  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Método não permitido.' });
  if (rateLimited(req, 10, 15 * 60 * 1000)) return res.status(429).json({ ok: false, error: 'Muitas fichas seguidas deste aparelho. Aguarde alguns minutos e tente de novo.' });

  const body = (typeof req.body === 'string' ? safeParse(req.body) : req.body || {}) as Record<string, unknown>;
  if (clean(body.website)) return res.status(400).json({ ok: false, error: 'Envio recusado.' }); // honeypot

  const dados = (body.dados || {}) as Record<string, unknown>;
  const nome = clean(dados.nome, 160);
  const whatsapp = clean(dados.whatsapp, 30).replace(/[^\d+()\- ]/g, '');
  const signature = String(body.signature || '');
  if (nome.length < 3) return res.status(400).json({ ok: false, error: 'Informe seu nome completo.' });
  if (whatsapp.replace(/\D/g, '').length < 10) return res.status(400).json({ ok: false, error: 'Informe um WhatsApp válido com DDD.' });
  if (body.consentimento !== true) return res.status(400).json({ ok: false, error: 'É preciso aceitar o consentimento para salvar a ficha.' });
  if (body.veracidade !== true) return res.status(400).json({ ok: false, error: 'É preciso declarar que as informações são verdadeiras.' });
  if (!signature.startsWith('data:image/png;base64,') || signature.length < 2000 || signature.length > 600_000) {
    return res.status(400).json({ ok: false, error: 'Assine no quadro de assinatura antes de salvar.' });
  }

  const payload = cleanObj({
    dados: body.dados, cirurgia: body.cirurgia, saude: body.saude,
    posOperatorio: body.posOperatorio, consentimento: true, veracidade: true,
    assinadoEm: new Date().toISOString(),
  }) as Record<string, unknown>;

  if (!(await ensureSchema())) {
    return res.status(503).json({ ok: false, error: 'Não foi possível salvar agora (banco indisponível). Tente de novo em alguns minutos ou avise a Renata.' });
  }
  const id = crypto.randomUUID();
  const protocol = 'RF-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + crypto.randomBytes(3).toString('hex').toUpperCase();
  const integrity = crypto.createHash('sha256').update(JSON.stringify(payload) + signature).digest('hex');
  const r = await query(
    'INSERT INTO renata_anamnese (id, protocol, nome, whatsapp, payload, signature, integrity_hash) VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7)',
    [id, protocol, nome, whatsapp, JSON.stringify(payload), signature, integrity],
  );
  if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível salvar agora. Tente de novo em alguns minutos.' });
  return res.status(201).json({ ok: true, protocol, nome });
}

function safeParse(s: string): Record<string, unknown> {
  try { return JSON.parse(s); } catch { return {}; }
}
