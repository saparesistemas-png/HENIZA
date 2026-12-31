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
import { REVIEW_PDFS } from './reviewMaterials.js';
import {
  cancelReviewerPayout, ensureReviewerPayoutTable, listReviewerPayouts,
  markReviewerPayoutPaid, maskPixKey, normalizePixKey, payoutTotals,
  PIX_KEY_TYPES, REVIEWER_PERCENT,
} from './reviewerPayouts.js';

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


export const REVIEW_PROFESSIONS: { id: string; label: string }[] = [
  { id: 'pedagogo', label: 'Pedagogo / professor' },
  { id: 'educacao-fisica', label: 'Educação física' },
  { id: 'mecanico', label: 'Mecânico / oficina' },
  { id: 'contador', label: 'Contador' },
  { id: 'financas', label: 'Economista / gestor de finanças' },
  { id: 'advogado', label: 'Advogado' },
  { id: 'eletrificacao', label: 'Eletrificação veicular' },
  { id: 'saude-estetica', label: 'Saúde — Estética' },
  { id: 'saude-beleza', label: 'Saúde — Beleza' },
  { id: 'saude-medicos', label: 'Saúde — Médicos' },
  { id: 'saude-dentistas', label: 'Saúde — Dentistas' },
  { id: 'saude-psicologia', label: 'Saúde — Psicologia' },
  { id: 'saude-fisioterapia', label: 'Saúde — Fisioterapia' },
  { id: 'saude-nutricao', label: 'Saúde — Nutrição' },
  { id: 'saude-terapias', label: 'Saúde — Terapias' },
  { id: 'saude-fonoaudiologia', label: 'Saúde — Fonoaudiologia' },
  { id: 'saude-terapia-ocupacional', label: 'Saúde — Terapia ocupacional' },
  { id: 'saude-podologia', label: 'Saúde — Podologia' },
  { id: 'saude-personal', label: 'Saúde — Personal' },
];
const professionIds = new Set(REVIEW_PROFESSIONS.map((x) => x.id));
const cleanProfessions = (v: unknown): string[] =>
  (Array.isArray(v) ? v : []).map((x) => clean(x, 60)).filter((x) => professionIds.has(x));

/**
 * Inscrição pública de revisor por área (regra do Tael, 2026-12-31):
 * área fecha sozinha quando um profissional é aprovado nela; quem
 * chega depois vai para a lista de espera daquela área. Áreas com
 * convidado dele em andamento não são abertas ao público — só entra
 * como solicitação quem marcar que foi convidado diretamente; os
 * demais vão para a espera. Tael aprova no administrador; nada
 * aprova sozinho.
 */
export const REVIEW_RESERVED_AREAS = new Set([
  'advogado', 'saude-estetica', 'contador', 'pedagogo', 'educacao-fisica', 'mecanico',
]);
export type ReviewAreaStatus = 'aberta' | 'convite' | 'fechada';
async function reviewAreas(): Promise<{ id: string; label: string; status: ReviewAreaStatus }[]> {
  const teachers = await query(
    `SELECT reviewer_professions FROM heniza_educa_teachers WHERE active = true AND reviewer_professions <> ''`
  );
  const taken = new Set<string>();
  for (const row of ((teachers?.rows || []) as TeacherRow[])) {
    for (const id of String(row.reviewer_professions || '').split(',').map((x) => x.trim()).filter(Boolean)) taken.add(id);
  }
  const approved = await query(
    `SELECT DISTINCT profession FROM heniza_educa_review_requests WHERE status = 'aprovado'`
  );
  for (const row of ((approved?.rows || []) as TeacherRow[])) taken.add(String(row.profession));
  return REVIEW_PROFESSIONS.map((x) => ({
    id: x.id, label: x.label,
    status: taken.has(x.id) ? 'fechada' : REVIEW_RESERVED_AREAS.has(x.id) ? 'convite' : 'aberta',
  }));
}

/**
 * Crédito público do revisor (regra do Tael, 2026-12-31): só aparece
 * depois que o parecer é aprovado, o revisor autorizou exibir nome +
 * formação/profissão + registro, e a HENIZA (admin) publica/libera.
 * Sem autorização marcada, nunca exibir.
 */
export function reviewerCreditText(name: string, formation: string, professionLabel: string, registry: string): string {
  const who = [clean(name, 120), clean(formation, 160) || clean(professionLabel, 120), clean(registry, 80)]
    .filter(Boolean).join(', ');
  return who ? `Revisado por ${who}` : '';
}

type ReviewItemSeed = { id:string; title:string; profession:string; category:string; materialKind:string; materialRef:string; description:string; sort:number };
const santeItem = (id:string,label:string,sort:number): ReviewItemSeed => ({
  id:`sante-${id}`, title:`Santé — fichas e trilha de ${label}`, profession:`saude-${id}`,
  category:'Santé', materialKind:'link', materialRef:'https://sante.heniza.com',
  description:'Revisar fichas, perguntas e trilha do curso desta profissão. Sem parecer aprovado, não vende como revisado.', sort,
});
const REVIEW_ITEMS: ReviewItemSeed[] = [
  { id:'infantil-aventuras', title:'Apostila Aventuras de Viagem (4 a 6 anos)', profession:'pedagogo', category:'Infantil', materialKind:'pdf', materialRef:'aventuras', description:'Protótipo de 40 atividades. Revisão pedagógica antes de publicar ou vender.', sort:10 },
  { id:'infantil-psicomotricidade', title:'Apostila Psicomotricidade Infantil', profession:'pedagogo', category:'Infantil', materialKind:'pdf', materialRef:'psicomotricidade', description:'Protótipo com 6 vivências e guia da profissional. Não é diagnóstico nem terapia.', sort:11 },
  { id:'infantil-educacao-fisica', title:'Apostila Educação Física Infantil', profession:'educacao-fisica', category:'Infantil', materialKind:'pdf', materialRef:'educacao-fisica', description:'Protótipo com 6 vivências e guia da profissional.', sort:12 },
  { id:'infantil-ava', title:'AVA infantil (piloto no tablet/celular)', profession:'pedagogo', category:'Infantil', materialKind:'link', materialRef:'https://educa.heniza.com/infantil', description:'Piloto escondido atrás de login de adulto. Jogar os três caminhos e ouvir as falas.', sort:13 },
  { id:'fiscal-reforma', title:'Reforma Tributária explicada (página pública)', profession:'contador', category:'Fiscal', materialKind:'link', materialRef:'https://www.heniza.com/utilidade-publica/reforma-tributaria', description:'Conferir exatidão tributária. Não é curso e não substitui contador.', sort:20 },
  { id:'fiscal-curso', title:'Curso Fiscal e Tributário (projeto)', profession:'contador', category:'Fiscal', materialKind:'link', materialRef:'https://www.heniza.com/utilidade-publica/reforma-tributaria', description:'Curso só desenhado: não produzir nem vender sem revisor contador/tributarista nomeado.', sort:21 },
  { id:'juridico-modelos', title:'Modelos, contratos e termos HENIZA', profession:'advogado', category:'Jurídico', materialKind:'link', materialRef:'https://sante.heniza.com', description:'Revisar modelos de contrato/ficha e termos antes de apresentar como validados.', sort:22 },
  { id:'finance-lab', title:'HENIZA Finance Lab (protótipo)', profession:'financas', category:'Financeiro', materialKind:'link', materialRef:'https://heniza-finance-lab.pages.dev', description:'Revisar diagnóstico financeiro, linha do tempo, laboratório de decisões e histórico. Protótipo com dados fictícios rotulados, sem promessa de rendimento.', sort:23 },
  { id:'gestao-financeira-pessoal', title:'Apostila Gestão Financeira Pessoal e Familiar (80h)', profession:'financas', category:'Financeiro', materialKind:'pdf', materialRef:'gestao-financeira-pessoal', description:'Edição piloto, 12 módulos. Revisar conteúdo financeiro antes de publicar ou vender.', sort:24 },
  { id:'gestao-financeira-empresarial', title:'Apostila Gestão Financeira Empresarial (80h)', profession:'financas', category:'Financeiro', materialKind:'pdf', materialRef:'gestao-financeira-empresarial', description:'Edição piloto, 12 módulos. Revisar conteúdo financeiro antes de publicar ou vender.', sort:25 },
  { id:'eletrificacao-curso', title:'Curso Eletrificação na Oficina', profession:'eletrificacao', category:'Eletrificação', materialKind:'link', materialRef:'https://educa.heniza.com/cursos', description:'Em construção. Sem prometer diploma, MEC ou habilitação em alta tensão. Revisor da área obrigatório.', sort:30 },
  { id:'oficia-tecnica', title:'OficIA | Mecânica - Elétrica & Tecnologias aplicadas', profession:'mecanico', category:'Oficina', materialKind:'link', materialRef:'https://educa.heniza.com/cursos', description:'Revisar conteúdo técnico de mecânica e elétrica da oficina.', sort:31 },
  santeItem('estetica','Estética',40), santeItem('beleza','Beleza',41),
  santeItem('medicos','Médicos',42), santeItem('dentistas','Dentistas',43),
  santeItem('psicologia','Psicologia',44), santeItem('fisioterapia','Fisioterapia',45),
  santeItem('nutricao','Nutrição',46), santeItem('terapias','Terapias',47),
  santeItem('fonoaudiologia','Fonoaudiologia',48), santeItem('terapia-ocupacional','Terapia ocupacional',49),
  santeItem('podologia','Podologia',50), santeItem('personal','Personal',51),
];

async function reviewItemsFor(email: string, professions: string[], isAdmin: boolean) {
  const items = await query(`SELECT * FROM heniza_educa_review_items ORDER BY sort_order ASC, title ASC`);
  const assigns = await query(`SELECT item_id FROM heniza_educa_review_assignments WHERE reviewer_email=$1`, [email]);
  const assigned = new Set(((assigns?.rows||[]) as TeacherRow[]).map((r)=>String(r.item_id)));
  const mine = await query(`SELECT * FROM heniza_educa_reviews WHERE reviewer_email=$1`, [email]);
  const myReviews = new Map(((mine?.rows||[]) as TeacherRow[]).map((r)=>[String(r.item_id),r]));
  return ((items?.rows||[]) as TeacherRow[])
    .filter((it)=> isAdmin || professions.includes(String(it.profession)) || assigned.has(String(it.id)))
    .map((it)=>{
      const rev = myReviews.get(String(it.id));
      return {
        id:String(it.id), title:String(it.title), profession:String(it.profession),
        professionLabel: REVIEW_PROFESSIONS.find((x)=>x.id===String(it.profession))?.label || String(it.profession),
        category:String(it.category||''), materialKind:String(it.material_kind||'link'),
        materialRef: String(it.material_kind)==='pdf' ? '' : String(it.material_ref||''),
        description:String(it.description||''), assigned: assigned.has(String(it.id)),
        status: rev ? String(rev.status) : 'pendente',
        opinion: rev ? String(rev.opinion||'') : '',
        reviewedAt: rev?.updated_at ? new Date(String(rev.updated_at)).toISOString() : '',
      };
    });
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
  await query(`ALTER TABLE heniza_educa_teachers ADD COLUMN IF NOT EXISTS reviewer_professions TEXT NOT NULL DEFAULT ''`);
  await query(`ALTER TABLE heniza_educa_teachers ADD COLUMN IF NOT EXISTS reviewer_formation TEXT NOT NULL DEFAULT ''`);
  await query(`ALTER TABLE heniza_educa_teachers ADD COLUMN IF NOT EXISTS reviewer_registry TEXT NOT NULL DEFAULT ''`);
  await query(`ALTER TABLE heniza_educa_teachers ADD COLUMN IF NOT EXISTS reviewer_credit_authorized BOOLEAN NOT NULL DEFAULT false`);
  // Pix do revisor (20% das vendas, regra do Tael 2026-12-31): a
  // chave é cadastrada pelo próprio revisor na área logada dele,
  // nunca no chat, e só aparece mascarada nas telas.
  await query(`ALTER TABLE heniza_educa_teachers ADD COLUMN IF NOT EXISTS reviewer_pix_key TEXT NOT NULL DEFAULT ''`);
  await query(`ALTER TABLE heniza_educa_teachers ADD COLUMN IF NOT EXISTS reviewer_pix_key_type TEXT NOT NULL DEFAULT ''`);
  await query(`ALTER TABLE heniza_educa_teachers ADD COLUMN IF NOT EXISTS reviewer_pix_key_updated_at TIMESTAMPTZ`);
  await ensureReviewerPayoutTable();
  await query(
    `CREATE TABLE IF NOT EXISTS heniza_educa_review_items (
       id TEXT PRIMARY KEY, title TEXT NOT NULL, profession TEXT NOT NULL,
       category TEXT NOT NULL DEFAULT '', material_kind TEXT NOT NULL DEFAULT 'link',
       material_ref TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '',
       sort_order INT NOT NULL DEFAULT 0
     )`
  );
  await query(
    `CREATE TABLE IF NOT EXISTS heniza_educa_review_assignments (
       item_id TEXT NOT NULL, reviewer_email TEXT NOT NULL,
       PRIMARY KEY (item_id, reviewer_email)
     )`
  );
  await query(
    `CREATE TABLE IF NOT EXISTS heniza_educa_reviews (
       item_id TEXT NOT NULL, reviewer_email TEXT NOT NULL,
       status TEXT NOT NULL, opinion TEXT NOT NULL DEFAULT '',
       updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
       PRIMARY KEY (item_id, reviewer_email)
     )`
  );
  await query(`ALTER TABLE heniza_educa_reviews ADD COLUMN IF NOT EXISTS published BOOLEAN NOT NULL DEFAULT false`);
  await query(`ALTER TABLE heniza_educa_reviews ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ`);
  await query(
    `CREATE TABLE IF NOT EXISTS heniza_educa_review_requests (
       id TEXT PRIMARY KEY, name TEXT NOT NULL, profession TEXT NOT NULL,
       registry TEXT NOT NULL DEFAULT '', email TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '',
       area TEXT NOT NULL DEFAULT '', message TEXT NOT NULL DEFAULT '',
       status TEXT NOT NULL DEFAULT 'pendente',
       created_at TIMESTAMPTZ NOT NULL DEFAULT now(), decided_at TIMESTAMPTZ
     )`
  );
  await query(`ALTER TABLE heniza_educa_review_requests ADD COLUMN IF NOT EXISTS formation TEXT NOT NULL DEFAULT ''`);
  await query(`ALTER TABLE heniza_educa_review_requests ADD COLUMN IF NOT EXISTS credit_authorized BOOLEAN NOT NULL DEFAULT false`);
  await query(`ALTER TABLE heniza_educa_review_requests ADD COLUMN IF NOT EXISTS invited BOOLEAN NOT NULL DEFAULT false`);
  for (const item of REVIEW_ITEMS) {
    await query(
      `INSERT INTO heniza_educa_review_items (id,title,profession,category,material_kind,material_ref,description,sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title, profession=EXCLUDED.profession,
         category=EXCLUDED.category, material_kind=EXCLUDED.material_kind,
         material_ref=EXCLUDED.material_ref, description=EXCLUDED.description, sort_order=EXCLUDED.sort_order`,
      [item.id,item.title,item.profession,item.category,item.materialKind,item.materialRef,item.description,item.sort]
    );
  }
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
    reviewerProfessions: String(row.reviewer_professions || '').split(',').map((x) => x.trim()).filter(Boolean),
    reviewerFormation: String(row.reviewer_formation || ''),
    reviewerRegistry: String(row.reviewer_registry || ''),
    reviewerCreditAuthorized: row.reviewer_credit_authorized === true,
    // Chave Pix só mascarada, em qualquer tela (inclusive admin).
    reviewerPixKeyMasked: maskPixKey(
      String(row.reviewer_pix_key || ''), String(row.reviewer_pix_key_type || '')),
    reviewerPixKeyType: String(row.reviewer_pix_key_type || ''),
    hasReviewerPixKey: Boolean(row.reviewer_pix_key),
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

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  const body = parseBody(req);
  const action = String(body.action || '');

  // ---- Créditos públicos de revisão (sem login) ----
  // Só entra parecer aprovado + autorização do revisor + publicação
  // da HENIZA (admin). Qualquer um dos três faltando, nada aparece.
  if (action === 'review-credits') {
    const wanted = (Array.isArray(body.itemIds) ? body.itemIds : [])
      .map((x) => clean(x, 80)).filter((id) => REVIEW_ITEMS.some((i) => i.id === id));
    if (!wanted.length) return res.status(200).json({ ok: true, credits: [] });
    const r = await query(
      `SELECT r.item_id, t.display_name, t.reviewer_formation, t.reviewer_registry,
              t.reviewer_professions
         FROM heniza_educa_reviews r
         JOIN heniza_educa_teachers t ON t.email = r.reviewer_email
        WHERE r.item_id = ANY($1) AND r.status = 'aprovado' AND r.published = true
          AND t.reviewer_credit_authorized = true AND t.active = true
          AND t.display_name <> ''
        ORDER BY r.published_at ASC NULLS LAST, r.updated_at ASC`,
      [wanted]
    );
    const credits = ((r?.rows || []) as TeacherRow[]).map((x) => {
      const item = REVIEW_ITEMS.find((i) => i.id === String(x.item_id));
      const label = REVIEW_PROFESSIONS.find((y) => y.id === item?.profession)?.label || '';
      return {
        itemId: String(x.item_id),
        itemTitle: item?.title || String(x.item_id),
        credit: reviewerCreditText(String(x.display_name || ''), String(x.reviewer_formation || ''), label, String(x.reviewer_registry || '')),
      };
    }).filter((c) => c.credit);
    return res.status(200).json({ ok: true, credits });
  }

  // ---- Áreas de revisão: abertas, convite em andamento ou fechadas ----
  if (action === 'review-areas') {
    return res.status(200).json({ ok: true, areas: await reviewAreas() });
  }

  // ---- Solicitação pública de cadastro de revisor (link que Tael envia) ----
  if (action === 'review-request-create') {
    if (rateLimited(req, 'review-request', 10)) {
      return res.status(429).json({ ok: false, error: 'Muitas solicitações. Aguarde alguns minutos e tente de novo.' });
    }
    const name = clean(body.name, 120);
    const profession = clean(body.profession, 60);
    const formation = clean(body.formation, 160);
    const registry = clean(body.registry, 80);
    const creditAuthorized = body.creditAuthorized === true;
    const emailReq = cleanEmail(body.email);
    const phone = clean(body.phone, 40);
    const area = clean(body.area, 200);
    const message = clean(body.message, 2000);
    const invited = body.invited === true;
    if (!name || !formation || !professionIds.has(profession) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailReq)) {
      return res.status(400).json({ ok: false, error: 'Preencha nome, formação, profissão e um e-mail válido.' });
    }
    const areas = await reviewAreas();
    const areaStatus = areas.find((x) => x.id === profession)?.status || 'aberta';
    const label = REVIEW_PROFESSIONS.find((x) => x.id === profession)?.label || profession;
    // Área fechada, ou área de convite sem convite direto: lista de espera.
    const waitlist = areaStatus === 'fechada' || (areaStatus === 'convite' && !invited);
    const id = crypto.randomUUID();
    await query(
      `INSERT INTO heniza_educa_review_requests (id,name,profession,formation,registry,credit_authorized,email,phone,area,message,status,invited)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [id,name,profession,formation,registry,creditAuthorized,emailReq,phone,area,message,waitlist ? 'espera' : 'pendente',invited]
    );
    return res.status(200).json({ ok: true, waitlist, areaStatus, message: waitlist
      ? `Você entrou na lista de espera de ${label} ✓ Essa área já tem revisor aprovado ou convidado em andamento. Se abrir, a HENIZA chama por ordem de chegada.`
      : 'Solicitação enviada ✓ A HENIZA confere e, se aprovar, você recebe o código de acesso à fila da sua profissão. Revisor aprovado recebe 20% das vendas dos cursos que revisar, com nome e formação exibidos.' });
  }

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
      message: 'Perfil salvo ✓',
    });
  }


  // ---- Fila de revisão por profissão ----
  if (action === 'review-mine' || action === 'review-submit' || action === 'review-material' || action === 'review-credit-profile' || action === 'review-pix-key-save' || action === 'review-payouts-mine') {
    const row = session.platformAdmin ? await ensureOwnRow(email, email) : await teacherByEmail(email);
    if (!row || row.active === false) {
      return res.status(403).json({ ok: false, error: 'Este login ainda não é de professor/revisor. Peça o convite para a HENIZA.' });
    }
    const professions = String(row.reviewer_professions || '').split(',').map((x) => x.trim()).filter(Boolean);
    const items = await reviewItemsFor(email, professions, session.platformAdmin);
    if (action === 'review-mine') {
      return res.status(200).json({ ok: true, items, professions: REVIEW_PROFESSIONS, myProfessions: professions, platformAdmin: session.platformAdmin,
        creditProfile: {
          name: String(row.display_name || ''), formation: String(row.reviewer_formation || ''),
          registry: String(row.reviewer_registry || ''), creditAuthorized: row.reviewer_credit_authorized === true,
        } });
    }
    if (action === 'review-credit-profile') {
      // O revisor confirma como quer ser creditado e se autoriza a
      // exibição pública. Desmarcar a autorização tira o crédito do
      // ar na hora (a consulta pública exige autorização = true).
      const name = clean(body.name, 120);
      const formation = clean(body.formation, 160);
      const registry = clean(body.registry, 80);
      const creditAuthorized = body.creditAuthorized === true;
      if (!name || !formation) {
        return res.status(400).json({ ok: false, error: 'Preencha nome e formação para o crédito de revisão.' });
      }
      await query(
        `UPDATE heniza_educa_teachers
            SET display_name = $2, reviewer_formation = $3, reviewer_registry = $4,
                reviewer_credit_authorized = $5, updated_at = now()
          WHERE email = $1`,
        [email, name, formation, registry, creditAuthorized]
      );
      return res.status(200).json({ ok: true,
        message: creditAuthorized
          ? 'Crédito salvo ✓ Ele só aparece publicamente depois que a HENIZA publicar o item aprovado.'
          : 'Salvo sem autorização ✓ Seu nome não será exibido publicamente.' });
    }
    if (action === 'review-pix-key-save') {
      // Só o próprio revisor, logado, cadastra/troca a chave dele.
      // A resposta nunca devolve a chave inteira, só mascarada.
      if (!professions.length && !session.platformAdmin) {
        return res.status(403).json({ ok: false, error: 'Chave Pix de revisor é só para profissional aprovado numa área de revisão.' });
      }
      const normalized = normalizePixKey(body.pixKey, body.pixKeyType);
      if (normalized.ok === false) {
        return res.status(400).json({ ok: false, error: normalized.error });
      }
      await query(
        `UPDATE heniza_educa_teachers
            SET reviewer_pix_key = $2, reviewer_pix_key_type = $3,
                reviewer_pix_key_updated_at = now(), updated_at = now()
          WHERE email = $1`,
        [email, normalized.key, normalized.type]
      );
      return res.status(200).json({ ok: true,
        pixKeyMasked: maskPixKey(normalized.key, normalized.type),
        pixKeyType: normalized.type,
        message: `Chave Pix salva ✓ (${maskPixKey(normalized.key, normalized.type)}) É para ela que a HENIZA manda seus ${REVIEWER_PERCENT}% de cada venda confirmada do curso que você revisou.` });
    }
    if (action === 'review-payouts-mine') {
      const payouts = await listReviewerPayouts(email);
      if (!payouts) {
        return res.status(503).json({ ok: false, error: 'Extrato indisponível agora. Tente de novo em instantes.' });
      }
      return res.status(200).json({ ok: true, percent: REVIEWER_PERCENT,
        pixKeyTypes: PIX_KEY_TYPES,
        pixKeyMasked: maskPixKey(String(row.reviewer_pix_key || ''), String(row.reviewer_pix_key_type || '')),
        pixKeyType: String(row.reviewer_pix_key_type || ''),
        hasPixKey: Boolean(row.reviewer_pix_key),
        totals: payoutTotals(payouts), payouts });
    }
    const itemId = clean(body.itemId, 80);
    const item = items.find((x) => x.id === itemId);
    if (!item) return res.status(403).json({ ok: false, error: 'Este item não é da sua profissão nem foi atribuído a você.' });
    if (action === 'review-material') {
      const seed = REVIEW_ITEMS.find((x) => x.id === itemId);
      const pdf = seed && seed.materialKind === 'pdf' ? REVIEW_PDFS[seed.materialRef] : '';
      if (!pdf) return res.status(404).json({ ok: false, error: 'Material em PDF não encontrado.' });
      return res.status(200).json({ ok: true, pdfBase64: pdf, filename: `${itemId}.pdf` });
    }
    const status = clean(body.status, 20);
    const opinion = clean(body.opinion, 5000);
    if (!['aprovado','ajuste','recusado'].includes(status)) {
      return res.status(400).json({ ok: false, error: 'Escolha Aprovar, Ajustar ou Recusar.' });
    }
    if (status !== 'aprovado' && !opinion) {
      return res.status(400).json({ ok: false, error: 'Escreva o parecer: o que precisa ajustar ou por que recusou.' });
    }
    await query(
      `INSERT INTO heniza_educa_reviews (item_id, reviewer_email, status, opinion, updated_at)
       VALUES ($1,$2,$3,$4,now())
       ON CONFLICT (item_id, reviewer_email) DO UPDATE SET status=EXCLUDED.status, opinion=EXCLUDED.opinion, published=false, published_at=NULL, updated_at=now()`,
      [itemId, email, status, opinion]
    );
    return res.status(200).json({ ok: true, message: 'Parecer registrado ✓ Isso não libera venda sozinho: quem decide publicar é a HENIZA.' });
  }

  // ---- Só administradora convida/gerencia professores ----
  if (action === 'admin-invite' || action === 'admin-list' || action === 'admin-set-active' || action === 'admin-set-reviewer' || action === 'admin-review-list' || action === 'admin-review-requests' || action === 'admin-review-request-decide' || action === 'admin-review-publish' || action === 'admin-reviewer-payouts' || action === 'admin-reviewer-payout-paid' || action === 'admin-reviewer-payout-cancel' || action === 'admin-reviewer-pix-key') {
    if (!session.platformAdmin) {
      return res.status(403).json({ ok: false, error: 'Só a HENIZA administradora convida professores.' });
    }
    if (action === 'admin-list') {
      const r = await query(`SELECT * FROM heniza_educa_teachers ORDER BY created_at ASC`);
      const assigns = await query(`SELECT item_id, reviewer_email FROM heniza_educa_review_assignments`);
      const byEmail = new Map<string,string[]>();
      for (const a of ((assigns?.rows||[]) as TeacherRow[])) {
        const list = byEmail.get(String(a.reviewer_email)) || [];
        list.push(String(a.item_id)); byEmail.set(String(a.reviewer_email), list);
      }
      const teachers = ((r?.rows || []) as TeacherRow[]).map((row) => ({
        ...ownTeacher(row),
        invitedBy: String(row.invited_by || ''),
        assignedItemIds: byEmail.get(String(row.email)) || [],
      }));
      const items = await reviewItemsFor(email, [], true);
      return res.status(200).json({ ok: true, teachers, professions: REVIEW_PROFESSIONS, reviewItems: items });
    }
    if (action === 'admin-review-requests') {
      const r = await query(`SELECT * FROM heniza_educa_review_requests ORDER BY created_at DESC LIMIT 100`);
      const requests = ((r?.rows||[]) as TeacherRow[]).map((x)=>({
        id:String(x.id), name:String(x.name), profession:String(x.profession),
        professionLabel: REVIEW_PROFESSIONS.find((y)=>y.id===String(x.profession))?.label || String(x.profession),
        formation:String(x.formation||''), registry:String(x.registry||''),
        creditAuthorized:x.credit_authorized === true, invited:x.invited === true,
        email:String(x.email), phone:String(x.phone||''),
        area:String(x.area||''), message:String(x.message||''), status:String(x.status),
        createdAt:x.created_at?new Date(String(x.created_at)).toISOString():'',
      }));
      return res.status(200).json({ ok: true, requests, areas: await reviewAreas() });
    }
    if (action === 'admin-review-request-decide') {
      const id = clean(body.id, 80);
      const approve = body.approve === true;
      const r = await query(`SELECT * FROM heniza_educa_review_requests WHERE id=$1`, [id]);
      const reqRow = (r?.rows[0] as TeacherRow|undefined);
      if (!reqRow) return res.status(404).json({ ok: false, error: 'Solicitação não encontrada.' });
      if (!['pendente','espera'].includes(String(reqRow.status))) return res.status(400).json({ ok: false, error: 'Esta solicitação já foi decidida.' });
      if (!approve) {
        await query(`UPDATE heniza_educa_review_requests SET status='recusado', decided_at=now() WHERE id=$1`, [id]);
        return res.status(200).json({ ok: true, message: 'Solicitação recusada. Nenhum acesso foi liberado.' });
      }
      const areasNow = await reviewAreas();
      if (areasNow.find((x) => x.id === String(reqRow.profession))?.status === 'fechada') {
        return res.status(400).json({ ok: false, error: 'Essa área já fechou com um revisor aprovado. Para trocar, desative o revisor atual no Portal do professor e aprove o próximo da lista de espera.' });
      }
      const code = newInviteCode();
      const target = String(reqRow.email);
      await query(
        `INSERT INTO heniza_educa_teachers (email, display_name, invite_code_hash, invited_by, reviewer_professions, reviewer_formation, reviewer_registry, reviewer_credit_authorized)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (email) DO UPDATE SET invite_code_hash=EXCLUDED.invite_code_hash, active=true,
           reviewer_professions=EXCLUDED.reviewer_professions, display_name=EXCLUDED.display_name,
           reviewer_formation=EXCLUDED.reviewer_formation, reviewer_registry=EXCLUDED.reviewer_registry,
           reviewer_credit_authorized=EXCLUDED.reviewer_credit_authorized, updated_at=now()`,
        [target, String(reqRow.name), sha256(code.replace(/-/g,'').toUpperCase()), email, String(reqRow.profession),
         String(reqRow.formation || ''), String(reqRow.registry || ''), reqRow.credit_authorized === true]
      );
      await query(`UPDATE heniza_educa_review_requests SET status='aprovado', decided_at=now() WHERE id=$1`, [id]);
      // Área fechou: os demais pendentes dela vão para a lista de espera.
      await query(
        `UPDATE heniza_educa_review_requests SET status='espera'
          WHERE profession=$1 AND status='pendente' AND id<>$2`,
        [String(reqRow.profession), id]
      );
      return res.status(200).json({ ok: true, code, email: target,
        message: `Aprovado ✓ A área fechou para novas inscrições; os próximos vão para a lista de espera. Envie para ${target}: abra educa.heniza.com/professor, toque em "Tenho um convite", use o código ${code} e crie sua senha. Ela verá só a fila da profissão dela.` });
    }
    if (action === 'admin-review-publish') {
      // Publicar/liberar é ato da HENIZA (admin), nunca do revisor:
      // parecer aprovado sozinho não libera venda nem exibe crédito.
      const itemId = clean(body.itemId, 80);
      const reviewerEmail = cleanEmail(body.reviewerEmail);
      const publish = body.publish === true;
      const r = await query(
        `SELECT r.status, t.display_name, t.reviewer_formation, t.reviewer_registry, t.reviewer_credit_authorized
           FROM heniza_educa_reviews r
           LEFT JOIN heniza_educa_teachers t ON t.email = r.reviewer_email
          WHERE r.item_id = $1 AND r.reviewer_email = $2`,
        [itemId, reviewerEmail]
      );
      const rev = r?.rows[0] as TeacherRow | undefined;
      if (!rev) return res.status(404).json({ ok: false, error: 'Parecer não encontrado.' });
      if (publish && String(rev.status) !== 'aprovado') {
        return res.status(400).json({ ok: false, error: 'Só publica crédito de parecer aprovado.' });
      }
      if (publish && rev.reviewer_credit_authorized !== true) {
        return res.status(400).json({ ok: false, error: 'O revisor não autorizou exibir nome, formação e registro. Sem autorização, o crédito não aparece.' });
      }
      await query(
        `UPDATE heniza_educa_reviews
            SET published = $3, published_at = CASE WHEN $3 THEN now() ELSE NULL END
          WHERE item_id = $1 AND reviewer_email = $2`,
        [itemId, reviewerEmail, publish]
      );
      const item = REVIEW_ITEMS.find((i) => i.id === itemId);
      const label = REVIEW_PROFESSIONS.find((y) => y.id === item?.profession)?.label || '';
      const credit = reviewerCreditText(String(rev.display_name || ''), String(rev.reviewer_formation || ''), label, String(rev.reviewer_registry || ''));
      return res.status(200).json({ ok: true, published: publish,
        message: publish
          ? `Publicado ✓ Crédito público: “${credit}” — aparece na página do curso/material correspondente.`
          : 'Crédito retirado do ar ✓ O parecer continua registrado.' });
    }
    if (action === 'admin-review-list') {
      const items = await reviewItemsFor(email, [], true);
      const revs = await query(`SELECT r.*, t.display_name, t.reviewer_formation, t.reviewer_registry, t.reviewer_credit_authorized FROM heniza_educa_reviews r LEFT JOIN heniza_educa_teachers t ON t.email=r.reviewer_email ORDER BY r.updated_at DESC`);
      const reviews = ((revs?.rows||[]) as TeacherRow[]).map((r)=>{
        const item = REVIEW_ITEMS.find((i) => i.id === String(r.item_id));
        const label = REVIEW_PROFESSIONS.find((y) => y.id === item?.profession)?.label || '';
        return {
          itemId:String(r.item_id), reviewerEmail:String(r.reviewer_email),
          reviewerName:String(r.display_name||''), status:String(r.status),
          opinion:String(r.opinion||''), reviewedAt:r.updated_at?new Date(String(r.updated_at)).toISOString():'',
          formation:String(r.reviewer_formation||''), registry:String(r.reviewer_registry||''),
          creditAuthorized:r.reviewer_credit_authorized === true,
          published:r.published === true,
          creditPreview: reviewerCreditText(String(r.display_name||''), String(r.reviewer_formation||''), label, String(r.reviewer_registry||'')),
        };
      });
      return res.status(200).json({ ok: true, items, reviews, professions: REVIEW_PROFESSIONS });
    }
    if (action === 'admin-reviewer-payouts') {
      // Relatório dos 20%: cada venda confirmada de curso com crédito
      // publicado já nasce aqui como devido. Chave só mascarada.
      const payouts = await listReviewerPayouts();
      if (!payouts) {
        return res.status(503).json({ ok: false, error: 'Relatório de Pix dos revisores indisponível agora (banco). Ele NÃO está vazio — tente de novo.' });
      }
      return res.status(200).json({ ok: true, percent: REVIEWER_PERCENT,
        totals: payoutTotals(payouts), payouts });
    }
    if (action === 'admin-reviewer-payout-paid') {
      const paidAmount = body.paidAmountCents == null ? null : Number(body.paidAmountCents);
      const result = await markReviewerPayoutPaid(clean(body.id, 80), paidAmount, email);
      if (!result.ok) return res.status(400).json({ ok: false, error: result.error });
      return res.status(200).json({ ok: true,
        message: 'Pix marcado como pago ✓ Data e valor registrados no relatório e no painel do revisor.' });
    }
    if (action === 'admin-reviewer-payout-cancel') {
      const result = await cancelReviewerPayout(
        clean(body.id, 80), clean(body.reason, 200), email);
      if (!result.ok) return res.status(400).json({ ok: false, error: result.error });
      return res.status(200).json({ ok: true, message: 'Devido cancelado ✓ Fica registrado no relatório com o motivo.' });
    }
    if (action === 'admin-reviewer-pix-key') {
      // Único momento em que a chave inteira sai do servidor: admin
      // logado, no ato de fazer o Pix. Nunca vai em listagem.
      const target = cleanEmail(body.reviewerEmail);
      const r = await query(
        `SELECT display_name, reviewer_pix_key, reviewer_pix_key_type
           FROM heniza_educa_teachers WHERE email = $1`, [target]);
      const t = r?.rows[0] as TeacherRow | undefined;
      if (!t || !t.reviewer_pix_key) {
        return res.status(404).json({ ok: false, error: 'Este revisor ainda não cadastrou a chave Pix na área dele. Peça para ele cadastrar em educa.heniza.com/professor, na parte "Seu Pix de revisor".' });
      }
      console.log('[reviewer-payouts] chave Pix consultada pelo admin para pagamento:', target);
      return res.status(200).json({ ok: true,
        reviewerName: String(t.display_name || ''),
        pixKey: String(t.reviewer_pix_key),
        pixKeyType: String(t.reviewer_pix_key_type || '') });
    }
    if (action === 'admin-set-reviewer') {
      const target = cleanEmail(body.email);
      const professions = cleanProfessions(body.professions);
      const itemIds = (Array.isArray(body.itemIds) ? body.itemIds : []).map((x)=>clean(x,80)).filter((id)=>REVIEW_ITEMS.some((i)=>i.id===id));
      const r = await query(`UPDATE heniza_educa_teachers SET reviewer_professions=$2, updated_at=now() WHERE email=$1 RETURNING email`, [target, professions.join(',')]);
      if (!r?.rows.length) return res.status(404).json({ ok: false, error: 'Professor/revisor não encontrado.' });
      await query(`DELETE FROM heniza_educa_review_assignments WHERE reviewer_email=$1`, [target]);
      for (const id of itemIds) await query(`INSERT INTO heniza_educa_review_assignments (item_id,reviewer_email) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [id,target]);
      return res.status(200).json({ ok: true, message: 'Revisor atualizado ✓ Ele vê só a profissão dele e os itens atribuídos.' });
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
    const professions = cleanProfessions(body.professions);
    const itemIds = (Array.isArray(body.itemIds) ? body.itemIds : []).map((x)=>clean(x,80)).filter((id)=>REVIEW_ITEMS.some((i)=>i.id===id));
    await query(
      `INSERT INTO heniza_educa_teachers (email, invite_code_hash, invited_by, reviewer_professions)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE
         SET invite_code_hash = EXCLUDED.invite_code_hash, active = true,
             reviewer_professions = EXCLUDED.reviewer_professions, updated_at = now()`,
      [target, sha256(code.replace(/-/g, '').toUpperCase()), email, professions.join(',')]
    );
    await query(`DELETE FROM heniza_educa_review_assignments WHERE reviewer_email=$1`, [target]);
    for (const id of itemIds) await query(`INSERT INTO heniza_educa_review_assignments (item_id,reviewer_email) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [id,target]);
    return res.status(200).json({
      ok: true,
      code,
      message: `Convite criado para ${target}. Passe o código para o professor: ele entra em educa.heniza.com/professor, toca em "Tenho um convite" e cria a própria senha. O código é de uso único.`,
    });
  }

  return res.status(400).json({ ok: false, error: 'Ação não reconhecida.' });
}
