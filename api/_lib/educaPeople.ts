/**
 * HENIZA EDUCA — professores (pedido do Tael, 2026-12-30).
 *
 * Cada professor tem perfil próprio: foto, nome, biografia,
 * formações, área de atuação e cursos que ministra. Quem cria é a
 * administradora HENIZA (convite com código de uso único, o
 * professor cria a própria senha); quem edita é só o dono do
 * perfil. A página pública só mostra perfil que o próprio
 * professor preencheu e aprovou publicar — nada de biografia ou
 * formação inventada: perfil nasce em branco.
 */
import crypto from 'crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { isPostgresEnabled, query } from './pg.js';
import { signToken } from './authTokens.js';
import { requireWorkshopSession } from './platformStore.js';
import { listCourses } from './courseCatalog.js';

const clean = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);
const cleanEmail = (v: unknown) => clean(v, 160).toLowerCase();
const sha256 = (v: string) => crypto.createHash('sha256').update(v).digest('hex');

function newInviteCode(): string {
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

export function teacherSlug(name: string): string {
  const slug = name
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'professor';
}

let tableReady = false;
async function ensureTable(): Promise<boolean> {
  if (!isPostgresEnabled()) return false;
  if (tableReady) return true;
  const r = await query(
    `CREATE TABLE IF NOT EXISTS heniza_educa_teachers (
       email TEXT PRIMARY KEY,
       slug TEXT UNIQUE,
       display_name TEXT NOT NULL DEFAULT '',
       photo_data TEXT,
       bio TEXT NOT NULL DEFAULT '',
       formations TEXT NOT NULL DEFAULT '',
       area TEXT NOT NULL DEFAULT '',
       course_ids TEXT NOT NULL DEFAULT '',
       published BOOLEAN NOT NULL DEFAULT false,
       active BOOLEAN NOT NULL DEFAULT true,
       invite_code_hash TEXT,
       password_hash TEXT,
       invited_by TEXT,
       created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
       updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
     )`
  );
  if (!r) return false;
  tableReady = true;
  return true;
}

type TeacherRow = Record<string, unknown>;

function publicTeacher(row: TeacherRow, courseTitles: Map<string, string>) {
  const courseIds = String(row.course_ids || '').split(',').map((x) => x.trim()).filter(Boolean);
  return {
    slug: String(row.slug || ''),
    name: String(row.display_name || ''),
    photo: row.photo_data ? String(row.photo_data) : '',
    bio: String(row.bio || ''),
    formations: String(row.formations || ''),
    area: String(row.area || ''),
    courses: courseIds
      .filter((id) => courseTitles.has(id))
      .map((id) => ({ id, title: courseTitles.get(id) })),
  };
}

function ownTeacher(row: TeacherRow) {
  return {
    email: String(row.email || ''),
    slug: String(row.slug || ''),
    name: String(row.display_name || ''),
    photo: row.photo_data ? String(row.photo_data) : '',
    bio: String(row.bio || ''),
    formations: String(row.formations || ''),
    area: String(row.area || ''),
    courseIds: String(row.course_ids || '').split(',').map((x) => x.trim()).filter(Boolean),
    published: row.published === true,
    active: row.active !== false,
    hasPassword: Boolean(row.password_hash),
  };
}

async function courseTitleMap(): Promise<Map<string, string>> {
  const courses = await listCourses(false).catch(() => []);
  return new Map<string, string>(courses.map((c): [string, string] => [c.id, c.title]));
}

async function teacherByEmail(email: string): Promise<TeacherRow | null> {
  const r = await query(`SELECT * FROM heniza_educa_teachers WHERE email = $1`, [email]);
  return (r?.rows[0] as TeacherRow | undefined) || null;
}

/** Perfil do Tael (administradora) nasce em branco, para ele preencher. */
async function ensureOwnRow(email: string, invitedBy: string): Promise<TeacherRow | null> {
  await query(
    `INSERT INTO heniza_educa_teachers (email, invited_by)
     VALUES ($1, $2) ON CONFLICT (email) DO NOTHING`,
    [email, invitedBy]
  );
  return teacherByEmail(email);
}

async function uniqueSlug(base: string, email: string): Promise<string> {
  let slug = base;
  for (let i = 2; i < 50; i++) {
    const r = await query(
      `SELECT email FROM heniza_educa_teachers WHERE slug = $1 AND email <> $2`,
      [slug, email]
    );
    if (!r?.rows.length) return slug;
    slug = `${base}-${i}`;
  }
  return `${base}-${sha256(email).slice(0, 6)}`;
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

function teacherToken(row: TeacherRow) {
  return signToken({
    id: `professor:${String(row.email)}`,
    email: String(row.email),
    name: String(row.display_name || 'Professor HENIZA EDUCA'),
    role: 'Professor EDUCA',
    sector: 'professor-educa',
    isAdmin: false,
    workshopId: 'educa-professores',
    workshopName: 'HENIZA EDUCA',
    platformAdmin: false,
    educaTeacher: true,
  });
}

export async function educaPeopleHandler(req: VercelRequest, res: VercelResponse) {
  if (!(await ensureTable())) {
    return res.status(503).json({ ok: false, error: 'Área de professores indisponível agora. Tente de novo em instantes.' });
  }

  // ---- Público: lista e página de cada professor publicado ----
  if (req.method === 'GET') {
    const slug = clean(req.query?.slug, 80).toLowerCase();
    const titles = await courseTitleMap();
    if (slug) {
      const r = await query(
        `SELECT * FROM heniza_educa_teachers
          WHERE slug = $1 AND published = true AND active = true AND display_name <> ''`,
        [slug]
      );
      const row = r?.rows[0] as TeacherRow | undefined;
      if (!row) return res.status(404).json({ ok: false, error: 'Professor não encontrado.' });
      return res.status(200).json({ ok: true, teacher: publicTeacher(row, titles) });
    }
    const r = await query(
      `SELECT * FROM heniza_educa_teachers
        WHERE published = true AND active = true AND display_name <> ''
        ORDER BY display_name ASC`
    );
    const teachers = ((r?.rows || []) as TeacherRow[]).map((row) => publicTeacher(row, titles));
    return res.status(200).json({ ok: true, teachers });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  const body = parseBody(req);
  const action = String(body.action || '');

  // ---- Convite: professor cria a própria senha com o código ----
  if (action === 'redeem' || action === 'login') {
    if (rateLimited(req, 'professor-login', 20)) {
      return res.status(429).json({ ok: false, error: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.' });
    }
    const email = cleanEmail(body.email);
    const password = String(body.password || '');
    const row = email ? await teacherByEmail(email) : null;
    if (!row || row.active === false) {
      return res.status(401).json({ ok: false, error: 'E-mail ou senha inválidos. Confira o convite com a HENIZA.' });
    }
    if (action === 'redeem') {
      const code = clean(body.code, 40).replace(/-/g, '').toUpperCase();
      if (!code || !row.invite_code_hash || sha256(code) !== String(row.invite_code_hash)) {
        return res.status(401).json({ ok: false, error: 'Código de convite inválido ou já usado. Peça um novo para a HENIZA.' });
      }
      if (password.length < 8) {
        return res.status(400).json({ ok: false, error: 'A senha deve ter no mínimo 8 caracteres.' });
      }
      await query(
        `UPDATE heniza_educa_teachers
            SET password_hash = $2, invite_code_hash = NULL, updated_at = now()
          WHERE email = $1`,
        [email, hashPassword(password)]
      );
    } else if (!checkPasswordHash(String(row.password_hash || ''), password)) {
      return res.status(401).json({ ok: false, error: 'E-mail ou senha inválidos.' });
    }
    const fresh = (await teacherByEmail(email)) || row;
    const { token, exp } = teacherToken(fresh);
    return res.status(200).json({
      ok: true,
      token,
      expiresAt: exp * 1000,
      user: { name: String(fresh.display_name || ''), email, sector: 'professor-educa', workshopName: 'HENIZA EDUCA' },
      teacher: ownTeacher(fresh),
    });
  }

  // ---- Daqui para baixo, só logado ----
  const session = await requireWorkshopSession(req, res, {
    allowEducaStudent: true,
    allowEducaTeacher: true,
  });
  if (!session) return;
  const email = session.email.trim().toLowerCase();

  if (action === 'mine') {
    // Administradora ganha o próprio perfil em branco na primeira vez.
    const row = session.platformAdmin
      ? await ensureOwnRow(email, email)
      : await teacherByEmail(email);
    if (!row) {
      return res.status(403).json({ ok: false, error: 'Este login ainda não é de professor. Peça o convite para a HENIZA.' });
    }
    const titles = await courseTitleMap();
    return res.status(200).json({
      ok: true,
      teacher: ownTeacher(row),
      platformAdmin: session.platformAdmin,
      courses: [...titles.entries()].map(([id, title]) => ({ id, title })),
    });
  }

  if (action === 'save') {
    const row = session.platformAdmin
      ? await ensureOwnRow(email, email)
      : await teacherByEmail(email);
    if (!row) {
      return res.status(403).json({ ok: false, error: 'Este login ainda não é de professor. Peça o convite para a HENIZA.' });
    }
    if (row.active === false) {
      return res.status(403).json({ ok: false, error: 'Perfil de professor desativado. Fale com contato@heniza.com.' });
    }
    const name = clean(body.name, 120);
    const bio = clean(body.bio, 3000);
    const formations = clean(body.formations, 3000);
    const area = clean(body.area, 160);
    const photo = typeof body.photo === 'string' ? body.photo : '';
    if (photo && (!/^data:image\/(jpeg|png|webp);base64,/.test(photo) || photo.length > 400_000)) {
      return res.status(400).json({ ok: false, error: 'Foto grande demais. Escolha outra foto, que a gente reduz aqui.' });
    }
    const titles = await courseTitleMap();
    const courseIds = (Array.isArray(body.courseIds) ? body.courseIds : [])
      .map((x) => clean(x, 80)).filter((id) => titles.has(id));
    const published = body.published === true;
    if (published && !name) {
      return res.status(400).json({ ok: false, error: 'Para publicar, preencha pelo menos o seu nome.' });
    }
    const slug = name ? await uniqueSlug(teacherSlug(name), email) : (row.slug ? String(row.slug) : null);
    const r = await query(
      `UPDATE heniza_educa_teachers
          SET display_name = $2, photo_data = $3, bio = $4, formations = $5,
              area = $6, course_ids = $7, published = $8, slug = $9, updated_at = now()
        WHERE email = $1 RETURNING *`,
      [email, name, photo || null, bio, formations, area, courseIds.join(','), published, slug]
    );
    const saved = r?.rows[0] as TeacherRow | undefined;
    if (!saved) return res.status(500).json({ ok: false, error: 'Não consegui salvar agora. Nada mudou — tente de novo.' });
    return res.status(200).json({
      ok: true,
      teacher: ownTeacher(saved),
      message: published
        ? 'Perfil salvo e publicado ✓ Ele já aparece na lista de professores da EDUCA.'
        : 'Perfil salvo ✓ Ele ainda não aparece para o público — publique quando estiver pronto.',
    });
  }

  // ---- Só administradora convida/gerencia professores ----
  if (action === 'admin-invite' || action === 'admin-list' || action === 'admin-set-active') {
    if (!session.platformAdmin) {
      return res.status(403).json({ ok: false, error: 'Só a HENIZA administradora convida professores.' });
    }
    if (action === 'admin-list') {
      const r = await query(`SELECT * FROM heniza_educa_teachers ORDER BY created_at ASC`);
      const teachers = ((r?.rows || []) as TeacherRow[]).map((row) => ({
        ...ownTeacher(row),
        invitedBy: String(row.invited_by || ''),
      }));
      return res.status(200).json({ ok: true, teachers });
    }
    if (action === 'admin-set-active') {
      const target = cleanEmail(body.email);
      const active = body.active === true;
      const r = await query(
        `UPDATE heniza_educa_teachers SET active = $2, updated_at = now()
          WHERE email = $1 RETURNING email`,
        [target, active]
      );
      if (!r?.rows.length) return res.status(404).json({ ok: false, error: 'Professor não encontrado.' });
      return res.status(200).json({
        ok: true,
        message: active ? 'Professor reativado ✓' : 'Professor desativado ✓ A página pública dele saiu do ar.',
      });
    }
    const target = cleanEmail(body.email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      return res.status(400).json({ ok: false, error: 'Informe o e-mail do professor (é o login dele).' });
    }
    const code = newInviteCode();
    await query(
      `INSERT INTO heniza_educa_teachers (email, invite_code_hash, invited_by)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE
         SET invite_code_hash = EXCLUDED.invite_code_hash, active = true, updated_at = now()`,
      [target, sha256(code.replace(/-/g, '').toUpperCase()), email]
    );
    return res.status(200).json({
      ok: true,
      code,
      message: `Convite criado para ${target}. Passe o código para o professor: ele entra em educa.heniza.com/professor, toca em "Tenho um convite" e cria a própria senha. O código é de uso único.`,
    });
  }

  return res.status(400).json({ ok: false, error: 'Ação não reconhecida.' });
}
