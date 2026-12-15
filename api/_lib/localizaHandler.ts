/**
 * Localiza — Peça Errada (peca.errada.heniza.com) e Perda Total
 * (processo.pt.heniza.com). Contas individuais, cadastro só por convite
 * (primeiro admin via LOCALIZA_BOOTSTRAP_CODE, uso único enquanto não há
 * usuários). Fail-closed: sem DATABASE_URL ou sem código, nada abre.
 * Fotos comprimidas no cliente, guardadas no Postgres existente (Neon).
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { getPool } from './pg.js';
import { GEMINI_MODELS, getGenAIClient, withTimeout } from './gemini.js';
import { checkPhotoWithAi, photoExpectation } from './localizaPhotoCheck.js';

const MAX_PHOTO_BYTES = 900_000;
const SESSION_DAYS = 30;

type User = { id: string; email: string; name: string; role: string };

let schemaReady: Promise<void> | null = null;
async function db() {
  const pool = await getPool();
  if (!pool) throw new Error('DATABASE_URL não configurada');
  if (!schemaReady) {
    schemaReady = (async () => {
      await pool.query(`CREATE TABLE IF NOT EXISTS localiza_users(
        id text PRIMARY KEY, email text UNIQUE NOT NULL, name text NOT NULL,
        role text NOT NULL DEFAULT 'user', pass_hash text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now())`);
      await pool.query(`CREATE TABLE IF NOT EXISTS localiza_sessions(
        token_hash text PRIMARY KEY, user_id text NOT NULL,
        expires_at timestamptz NOT NULL)`);
      await pool.query(`CREATE TABLE IF NOT EXISTS localiza_invites(
        code_hash text PRIMARY KEY, created_by text NOT NULL,
        used_by text, created_at timestamptz NOT NULL DEFAULT now())`);
      await pool.query(`CREATE TABLE IF NOT EXISTS localiza_records(
        id text PRIMARY KEY, module text NOT NULL, user_id text NOT NULL,
        data jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now())`);
      await pool.query(`CREATE INDEX IF NOT EXISTS localiza_records_idx
        ON localiza_records(module, created_at DESC)`);
    })();
  }
  await schemaReady;
  return pool;
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}
function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split('$');
  if (parts.length !== 3) return false;
  const hash = scryptSync(password, parts[1], 64);
  const expected = Buffer.from(parts[2], 'hex');
  return hash.length === expected.length && timingSafeEqual(hash, expected);
}
const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
const newId = () => randomBytes(12).toString('hex');

const attempts = new Map<string, number[]>();
function rateLimited(req: VercelRequest, bucket: string, max: number): boolean {
  const fwd = req.headers['x-forwarded-for'];
  const ip = (Array.isArray(fwd) ? fwd[0] : fwd || '').split(',')[0].trim() || 'unknown';
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const list = (attempts.get(key) || []).filter((t) => now - t < 15 * 60 * 1000);
  list.push(now);
  attempts.set(key, list);
  return list.length > max;
}

async function sessionUser(req: VercelRequest): Promise<User | null> {
  const cookie = req.headers.cookie || '';
  const match = cookie.match(/localiza_session=([A-Za-z0-9_-]+)/);
  if (!match) return null;
  const pool = await db();
  const { rows } = await pool.query(
    `SELECT u.id,u.email,u.name,u.role FROM localiza_sessions s
     JOIN localiza_users u ON u.id=s.user_id
     WHERE s.token_hash=$1 AND s.expires_at>now()`, [sha256(match[1])]);
  return rows[0] || null;
}

function setSessionCookie(res: VercelResponse, token: string) {
  res.setHeader('Set-Cookie',
    `localiza_session=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Domain=.heniza.com; Max-Age=${SESSION_DAYS * 86400}`);
}

function validPhoto(v: unknown): boolean {
  if (v === undefined || v === null || v === '') return true;
  if (typeof v !== 'string') return false;
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(v)) return false;
  return v.length <= MAX_PHOTO_BYTES * 1.4;
}

export async function localizaHandler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  const action = String(req.query.action || '');
  try {
    const pool = await db();
    const body = (req.body || {}) as Record<string, unknown>;

    if (action === 'status') {
      const { rows } = await pool.query('SELECT count(*)::int AS n FROM localiza_users');
      const user = await sessionUser(req);
      return res.status(200).json({ ok: true, hasUsers: rows[0].n > 0, user });
    }

    if (action === 'register' && req.method === 'POST') {
      if (rateLimited(req, 'register', 10)) return res.status(429).json({ error: 'Muitas tentativas. Aguarde 15 minutos.' });
      const email = String(body.email || '').trim().toLowerCase();
      const name = String(body.name || '').trim().slice(0, 80);
      const password = String(body.password || '');
      const code = String(body.code || '').trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !name || password.length < 10)
        return res.status(400).json({ error: 'Informe nome, e-mail válido e senha com pelo menos 10 caracteres.' });
      const { rows: count } = await pool.query('SELECT count(*)::int AS n FROM localiza_users');
      let role = 'user';
      if (count[0].n === 0) {
        const bootstrap = process.env.LOCALIZA_BOOTSTRAP_CODE || '';
        if (!bootstrap || code.length !== bootstrap.length ||
            !timingSafeEqual(Buffer.from(code), Buffer.from(bootstrap)))
          return res.status(403).json({ error: 'Código de primeiro acesso inválido.' });
        role = 'admin';
      } else {
        const { rows: inv } = await pool.query(
          'SELECT code_hash FROM localiza_invites WHERE code_hash=$1 AND used_by IS NULL', [sha256(code)]);
        if (!inv[0]) return res.status(403).json({ error: 'Convite inválido ou já usado.' });
      }
      const id = newId();
      try {
        await pool.query('INSERT INTO localiza_users(id,email,name,role,pass_hash) VALUES($1,$2,$3,$4,$5)',
          [id, email, name, role, hashPassword(password)]);
      } catch {
        return res.status(409).json({ error: 'Este e-mail já tem conta. Faça login.' });
      }
      if (role === 'user')
        await pool.query('UPDATE localiza_invites SET used_by=$1 WHERE code_hash=$2', [id, sha256(code)]);
      const token = randomBytes(32).toString('base64url');
      await pool.query('INSERT INTO localiza_sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+make_interval(days=>$3))',
        [sha256(token), id, SESSION_DAYS]);
      setSessionCookie(res, token);
      return res.status(201).json({ user: { id, email, name, role } });
    }

    if (action === 'login' && req.method === 'POST') {
      if (rateLimited(req, 'login', 10)) return res.status(429).json({ error: 'Muitas tentativas. Aguarde 15 minutos.' });
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const { rows } = await pool.query('SELECT * FROM localiza_users WHERE email=$1', [email]);
      const row = rows[0];
      if (!row || !verifyPassword(password, row.pass_hash))
        return res.status(401).json({ error: 'E-mail ou senha inválidos.' });
      const token = randomBytes(32).toString('base64url');
      await pool.query('INSERT INTO localiza_sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+make_interval(days=>$3))',
        [sha256(token), row.id, SESSION_DAYS]);
      setSessionCookie(res, token);
      return res.status(200).json({ user: { id: row.id, email: row.email, name: row.name, role: row.role } });
    }

    if (action === 'logout' && req.method === 'POST') {
      const match = (req.headers.cookie || '').match(/localiza_session=([A-Za-z0-9_-]+)/);
      if (match) await pool.query('DELETE FROM localiza_sessions WHERE token_hash=$1', [sha256(match[1])]);
      res.setHeader('Set-Cookie', 'localiza_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Domain=.heniza.com; Max-Age=0');
      return res.status(200).json({ ok: true });
    }

    const user = await sessionUser(req);
    if (!user) return res.status(401).json({ error: 'Faça login para continuar.' });

    if (action === 'check-photo' && req.method === 'POST') {
      // Conferência com IA: exige login, não guarda a foto e nunca trava o
      // registro — falha da IA volta como "nao-conferida" e a pessoa salva.
      if (rateLimited(req, `check-photo:${user.id}`, 90))
        return res.status(200).json({ ok: true, checked: false, status: 'nao-conferida',
          motivo: 'Muitas conferências seguidas. Você pode salvar assim mesmo.' });
      const moduleName = String(body.module || '');
      const field = String(body.field || '');
      const fieldLabel = String(body.fieldLabel || field).slice(0, 80);
      const photo = body.photo;
      if (!photoExpectation(moduleName, field) || typeof photo !== 'string' || !photo || !validPhoto(photo))
        return res.status(400).json({ error: 'Foto ou campo inválido para conferência.' });
      const ai = getGenAIClient();
      if (!ai)
        return res.status(200).json({ ok: true, checked: false, status: 'nao-conferida',
          motivo: 'Não consegui conferir agora. Você pode salvar assim mesmo.' });
      const result = await checkPhotoWithAi(ai, GEMINI_MODELS, withTimeout,
        moduleName, field, fieldLabel, photo);
      return res.status(200).json({ ok: true, ...result });
    }

    if (action === 'delete-account' && req.method === 'POST') {
      const { rows } = await pool.query('SELECT pass_hash FROM localiza_users WHERE id=$1', [user.id]);
      if (!rows[0] || !verifyPassword(String(body.password || ''), rows[0].pass_hash))
        return res.status(401).json({ error: 'Senha inválida.' });
      await pool.query('DELETE FROM localiza_sessions WHERE user_id=$1', [user.id]);
      await pool.query('DELETE FROM localiza_records WHERE user_id=$1', [user.id]);
      await pool.query('DELETE FROM localiza_users WHERE id=$1', [user.id]);
      res.setHeader('Set-Cookie', 'localiza_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Domain=.heniza.com; Max-Age=0');
      return res.status(200).json({ ok: true });
    }

    if (action === 'invite' && req.method === 'POST') {
      if (user.role !== 'admin') return res.status(403).json({ error: 'Só o administrador gera convites.' });
      const code = randomBytes(9).toString('base64url');
      await pool.query('INSERT INTO localiza_invites(code_hash,created_by) VALUES($1,$2)', [sha256(code), user.id]);
      return res.status(201).json({ code });
    }

    if (action === 'users' && req.method === 'GET') {
      if (user.role !== 'admin') return res.status(403).json({ error: 'Só o administrador vê usuários.' });
      const { rows } = await pool.query('SELECT id,email,name,role,created_at FROM localiza_users ORDER BY created_at');
      return res.status(200).json({ users: rows });
    }

    if (action === 'delete-user' && req.method === 'POST') {
      if (user.role !== 'admin') return res.status(403).json({ error: 'Só o administrador exclui usuários.' });
      const target = String(body.userId || '');
      if (target === user.id) return res.status(400).json({ error: 'Você não pode excluir a si mesmo.' });
      await pool.query('DELETE FROM localiza_sessions WHERE user_id=$1', [target]);
      await pool.query('DELETE FROM localiza_records WHERE user_id=$1', [target]);
      await pool.query('DELETE FROM localiza_users WHERE id=$1', [target]);
      return res.status(200).json({ ok: true });
    }

    if (action === 'records' && req.method === 'GET') {
      const moduleName = String(req.query.module || '');
      if (!['peca', 'pt'].includes(moduleName)) return res.status(400).json({ error: 'Módulo inválido.' });
      const params: unknown[] = [moduleName];
      let where = 'module=$1';
      if (user.role !== 'admin') { where += ' AND user_id=$2'; params.push(user.id); }
      const { rows } = await pool.query(
        `SELECT r.id,r.module,r.user_id,r.data,r.created_at,r.updated_at,u.name AS user_name
         FROM localiza_records r JOIN localiza_users u ON u.id=r.user_id
         WHERE ${where} ORDER BY r.created_at DESC LIMIT 500`, params);
      return res.status(200).json({ records: rows });
    }

    if (action === 'records' && req.method === 'POST') {
      const moduleName = String(body.module || '');
      const data = body.data as Record<string, unknown> | undefined;
      if (!['peca', 'pt'].includes(moduleName) || !data || typeof data !== 'object')
        return res.status(400).json({ error: 'Registro inválido.' });
      const photos = (data.photos || {}) as Record<string, unknown>;
      for (const v of Object.values(photos))
        if (!validPhoto(v)) return res.status(413).json({ error: 'Foto inválida ou grande demais.' });
      if (JSON.stringify(data).length > 8_000_000)
        return res.status(413).json({ error: 'Registro grande demais.' });
      const id = String(body.id || '') || newId();
      const { rows: existing } = await pool.query('SELECT user_id FROM localiza_records WHERE id=$1', [id]);
      if (existing[0] && existing[0].user_id !== user.id && user.role !== 'admin')
        return res.status(403).json({ error: 'Este registro é de outro usuário.' });
      await pool.query(
        `INSERT INTO localiza_records(id,module,user_id,data) VALUES($1,$2,$3,$4)
         ON CONFLICT(id) DO UPDATE SET data=$4, updated_at=now()`,
        [id, moduleName, existing[0]?.user_id || user.id, JSON.stringify(data)]);
      return res.status(200).json({ id });
    }

    if (action === 'delete-record' && req.method === 'POST') {
      const id = String(body.id || '');
      const { rows } = await pool.query('SELECT user_id FROM localiza_records WHERE id=$1', [id]);
      if (!rows[0]) return res.status(404).json({ error: 'Registro não encontrado.' });
      if (rows[0].user_id !== user.id && user.role !== 'admin')
        return res.status(403).json({ error: 'Este registro é de outro usuário.' });
      await pool.query('DELETE FROM localiza_records WHERE id=$1', [id]);
      return res.status(200).json({ ok: true });
    }

    return res.status(404).json({ error: 'Ação não encontrada.' });
  } catch (err) {
    console.error('localiza error', err instanceof Error ? err.message : err);
    return res.status(500).json({ error: 'Erro interno. Tente de novo.' });
  }
}
