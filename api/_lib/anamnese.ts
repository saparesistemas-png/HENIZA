/**
 * Ficha de anamnese pós-operatório — Esteticista Renata Frenhan.
 * Projeto à parte dentro da função misc (limite Hobby): tabela isolada
 * renata_anamnese no Postgres existente. Dados de saúde: nunca listados
 * publicamente; leitura só com a senha da Renata. Primeiro acesso: código
 * de 6 dígitos por e-mail (Resend) para o e-mail dela, ela cria a senha
 * (hash scrypt em renata_anamnese_admin, nunca texto puro). O mesmo código
 * serve para redefinir a senha se esquecer. ANAMNESE_ADMIN_PASSWORD (env)
 * segue aceita como reserva. Sem banco, falha fechado.
 */
import crypto from 'crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { isPostgresEnabled, query } from './pg.js';

const attempts = new Map<string, number[]>();
function rateLimited(req: VercelRequest, max: number, windowMs: number, bucket = 'geral'): boolean {
  const fwd = req.headers['x-forwarded-for'];
  const ip = (Array.isArray(fwd) ? fwd[0] : fwd || '').split(',')[0].trim() || 'unknown';
  const key = bucket + '|' + ip;
  const now = Date.now();
  const list = (attempts.get(key) || []).filter((t) => now - t < windowMs);
  list.push(now);
  attempts.set(key, list);
  return list.length > max;
}

const RENATA_EMAIL = (process.env.ANAMNESE_ADMIN_EMAIL || 'renatafrenhan@hotmail.com').trim().toLowerCase();
function emailMasked(): string {
  const [user, domain] = RENATA_EMAIL.split('@');
  return (user ? user.slice(0, 2) + '***' : '***') + '@' + (domain || '');
}
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  return `scrypt:${salt}:${crypto.scryptSync(password, salt, 64).toString('hex')}`;
}
function verifyPassword(password: string, stored: string): boolean {
  const [kind, salt, hash] = String(stored || '').split(':');
  if (kind !== 'scrypt' || !salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}
function codeHash(code: string): string {
  return crypto.createHash('sha256').update(RENATA_EMAIL + ':' + code).digest('hex');
}
type AdminRow = {
  email: string; password_hash: string | null; code_hash: string | null;
  code_expires_at: string | null; code_attempts: number; code_sent_at: string | null;
};
async function getAdmin(): Promise<AdminRow | null | undefined> {
  // undefined = banco indisponível; null = ainda sem registro (primeiro acesso)
  const r = await query('SELECT email, password_hash, code_hash, code_expires_at, code_attempts, code_sent_at FROM renata_anamnese_admin WHERE id = 1');
  if (!r) return undefined;
  return (r.rows[0] as AdminRow) || null;
}
async function sendEmailTo(to: string, subject: string, text: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key || !to) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.ANAMNESE_FROM_EMAIL || 'Estética Renata Frenhan <contato@heniza.com>',
        reply_to: 'contato@heniza.com',
        to: [to],
        subject,
        text,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
function sendEmail(subject: string, text: string): Promise<boolean> {
  return sendEmailTo(RENATA_EMAIL, subject, text);
}

// --- Agenda automática (Santé Clínica) ---
// Confirmação: horário livre pedido pela cliente já nasce confirmado; a
// profissional recebe e-mail na hora e a cliente recebe e-mail se informar.
// Lembrete: cron diário da Vercel (Hobby: 1x/dia) chama action=reminders.
// WhatsApp de verdade só pela API oficial (Cloud API) e só se TODAS as
// variáveis abaixo existirem E WHATSAPP_AUTOMATION_ENABLED=true: template
// utilidade é cobrado por mensagem pela Meta, então nada liga sozinho nem
// gera custo sem decisão explícita. Sem isso, o botão wa.me segue manual.
type AgendaRow = {
  id: string; nome: string; whatsapp: string; email: string | null;
  servico: string; data_hora: string; duracao_min: number; status: string;
  confirmacao_enviada_em: string | null; lembrete_enviado_em: string | null;
};
function quandoTexto(dataHora: string | Date): { data: string; hora: string; completo: string } {
  const q = new Date(dataHora);
  const data = q.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  const hora = q.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
  return { data, hora, completo: `${data} às ${hora}` };
}
function emailValido(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 160;
}
async function sendWhatsAppTemplate(toWhatsApp: string, templateEnv: string, a: AgendaRow): Promise<boolean> {
  if (process.env.WHATSAPP_AUTOMATION_ENABLED !== 'true') return false;
  const token = process.env.WHATSAPP_CLOUD_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const template = process.env[templateEnv];
  if (!token || !phoneNumberId || !template) return false;
  const numero = toWhatsApp.replace(/\D/g, '');
  const destino = numero.startsWith('55') ? numero : '55' + numero;
  if (destino.length < 12 || destino.length > 13) return false;
  const q = quandoTexto(a.data_hora);
  try {
    const versao = (process.env.WHATSAPP_API_VERSION || 'v21.0').replace(/[^a-z0-9.]/gi, '');
    const res = await fetch(`https://graph.facebook.com/${versao}/${encodeURIComponent(phoneNumberId)}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: destino,
        type: 'template',
        template: {
          name: template,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG || 'pt_BR' },
          components: [{
            type: 'body',
            parameters: [a.nome.split(' ')[0], a.servico, q.data, q.hora].map((text) => ({ type: 'text', text })),
          }],
        },
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
async function avisarCliente(a: AgendaRow, tipo: 'confirmacao' | 'lembrete'): Promise<{ whatsapp: boolean; email: boolean }> {
  const q = quandoTexto(a.data_hora);
  const primeiro = a.nome.split(' ')[0];
  const whatsapp = await sendWhatsAppTemplate(
    a.whatsapp,
    tipo === 'confirmacao' ? 'WHATSAPP_TEMPLATE_CONFIRMACAO' : 'WHATSAPP_TEMPLATE_LEMBRETE',
    a,
  );
  let email = false;
  if (!whatsapp && a.email && emailValido(a.email)) {
    email = await sendEmailTo(
      a.email,
      tipo === 'confirmacao' ? 'Horário confirmado — Estética Renata Frenhan' : 'Lembrete do seu horário — Estética Renata Frenhan',
      tipo === 'confirmacao'
        ? `Olá, ${primeiro}!\n\nSeu horário está confirmado: ${a.servico}, ${q.completo}.\n\nSe precisar remarcar, avise no WhatsApp (12) 99668-9801.\n\nEstética Renata Frenhan`
        : `Olá, ${primeiro}!\n\nLembrete: seu atendimento de ${a.servico} é ${q.completo}.\n\nSe precisar remarcar, avise no WhatsApp (12) 99668-9801.\n\nEstética Renata Frenhan`,
    );
  }
  return { whatsapp, email };
}
async function enviarLembretes(): Promise<{ enviados: number; semCanal: number; falhas: number }> {
  // Janela: começa em mais de 1h e em até 36h. O cron roda 1x/dia de manhã
  // (Hobby), então cobre hoje à tarde e amanhã; a trava lembrete_enviado_em
  // impede duplicar se o cron/manual rodar de novo.
  const r = await query(
    `SELECT id, nome, whatsapp, email, servico, data_hora, duracao_min, status, confirmacao_enviada_em, lembrete_enviado_em
     FROM renata_anamnese_agenda
     WHERE status IN ('agendado','confirmado') AND lembrete_enviado_em IS NULL
       AND data_hora > now() + interval '1 hour' AND data_hora <= now() + interval '36 hours'
     ORDER BY data_hora ASC LIMIT 100`,
  );
  if (!r) return { enviados: 0, semCanal: 0, falhas: 1 };
  let enviados = 0; let semCanal = 0; let falhas = 0;
  for (const row of r.rows as AgendaRow[]) {
    const temCanal = process.env.WHATSAPP_AUTOMATION_ENABLED === 'true' || Boolean(row.email && emailValido(row.email));
    if (!temCanal) { semCanal++; continue; }
    const claim = await query(
      'UPDATE renata_anamnese_agenda SET lembrete_enviado_em = now(), updated_at = now() WHERE id = $1 AND lembrete_enviado_em IS NULL RETURNING id',
      [row.id],
    );
    if (!claim || !claim.rows.length) continue;
    const aviso = await avisarCliente(row, 'lembrete');
    if (aviso.whatsapp || aviso.email) enviados++;
    else {
      falhas++;
      await query('UPDATE renata_anamnese_agenda SET lembrete_enviado_em = NULL, updated_at = now() WHERE id = $1', [row.id]);
    }
  }
  return { enviados, semCanal, falhas };
}

function sendCodeEmail(code: string): Promise<boolean> {
  return sendEmail(
    'Seu código de acesso — Ficha de Anamnese',
    `Olá!\n\nSeu código para criar (ou redefinir) a senha da sua área de fichas é: ${code}\n\n` +
      `Ele vale por 10 minutos. Digite o código na tela https://anamnese.heniza.com/?renata=1 e crie sua senha.\n\n` +
      `Se você não pediu este código, ignore este e-mail — ninguém entra sem ele.\n\nEstética Renata Frenhan`,
  );
}

let schemaPromise: Promise<boolean> | null = null;
async function ensureSchema(): Promise<boolean> {
  if (!isPostgresEnabled()) return false;
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await query(`
        CREATE TABLE IF NOT EXISTS renata_anamnese_admin (
          id INT PRIMARY KEY CHECK (id = 1),
          email TEXT NOT NULL,
          password_hash TEXT,
          code_hash TEXT,
          code_expires_at TIMESTAMPTZ,
          code_attempts INT NOT NULL DEFAULT 0,
          code_sent_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`);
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
      if (r) await query(`
        CREATE TABLE IF NOT EXISTS renata_anamnese_sessoes (
          id TEXT PRIMARY KEY,
          ficha_id TEXT NOT NULL REFERENCES renata_anamnese(id) ON DELETE CASCADE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          tipo TEXT NOT NULL DEFAULT 'sessao',
          data_sessao TEXT, dias_po TEXT, avaliacao TEXT, procedimento TEXT,
          resposta TEXT, intercorrencia TEXT, conduta TEXT,
          orientacoes TEXT, observacoes TEXT
        )`);
      if (r) await query('ALTER TABLE renata_anamnese_sessoes ADD COLUMN IF NOT EXISTS medidas TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_sessoes ADD COLUMN IF NOT EXISTS mapa JSONB');
      if (r) await query('ALTER TABLE renata_anamnese ADD COLUMN IF NOT EXISTS autorizacao TEXT');
      if (r) await query('ALTER TABLE renata_anamnese ADD COLUMN IF NOT EXISTS plano JSONB');
      if (r) await query('ALTER TABLE renata_anamnese ADD COLUMN IF NOT EXISTS fotos JSONB');
      if (r) await query(`
        CREATE TABLE IF NOT EXISTS renata_anamnese_agenda (
          id TEXT PRIMARY KEY,
          ficha_id TEXT REFERENCES renata_anamnese(id) ON DELETE SET NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          nome TEXT NOT NULL,
          whatsapp TEXT NOT NULL,
          servico TEXT NOT NULL,
          data_hora TIMESTAMPTZ NOT NULL,
          duracao_min INT NOT NULL DEFAULT 60,
          observacoes TEXT,
          status TEXT NOT NULL DEFAULT 'agendado',
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`);
      if (r) await query('ALTER TABLE renata_anamnese_agenda ADD COLUMN IF NOT EXISTS email TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_agenda ADD COLUMN IF NOT EXISTS confirmacao_enviada_em TIMESTAMPTZ');
      if (r) await query('ALTER TABLE renata_anamnese_agenda ADD COLUMN IF NOT EXISTS lembrete_enviado_em TIMESTAMPTZ');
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

const SERVICOS_AGENDA = ['Facial', 'Corporal', 'Criolipólise', 'Pós-operatório facial', 'Pós-operatório corporal', 'Avaliação', 'Outro'];
function partesSP(d: Date) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(d);
  const get = (t: string) => parts.find((x) => x.type === t)?.value || '';
  return { diaSemana: get('weekday'), hora: Number(get('hour')) % 24, minuto: Number(get('minute')) };
}

async function adminOk(req: VercelRequest): Promise<'ok' | 'unset' | 'bad' | 'db'> {
  const given = String(req.headers['x-anamnese-password'] || '');
  const expected = process.env.ANAMNESE_ADMIN_PASSWORD || '';
  if (expected && given) {
    const a = Buffer.from(given);
    const b = Buffer.from(expected);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) return 'ok';
  }
  if (!(await ensureSchema())) return 'db';
  const admin = await getAdmin();
  if (admin === undefined) return 'db';
  if (!admin?.password_hash) return expected ? 'bad' : 'unset';
  return given && verifyPassword(given, admin.password_hash) ? 'ok' : 'bad';
}

async function authHandler(req: VercelRequest, res: VercelResponse, body: Record<string, unknown>) {
  const action = clean(body.action, 30);
  if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento. Tente de novo em alguns minutos.' });

  if (action === 'request-code') {
    if (rateLimited(req, 5, 15 * 60 * 1000, 'codigo')) return res.status(429).json({ ok: false, error: 'Muitos códigos pedidos. Aguarde alguns minutos e tente de novo.' });
    const admin = await getAdmin();
    if (admin === undefined) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    if (admin?.code_sent_at && Date.now() - new Date(admin.code_sent_at).getTime() < 60_000) {
      return res.status(429).json({ ok: false, error: 'Código já enviado há pouco. Confira seu e-mail (e o spam) ou aguarde 1 minuto para pedir outro.' });
    }
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
    const r = await query(
      `INSERT INTO renata_anamnese_admin (id, email, code_hash, code_expires_at, code_attempts, code_sent_at)
       VALUES (1, $1, $2, now() + interval '10 minutes', 0, now())
       ON CONFLICT (id) DO UPDATE SET email = $1, code_hash = $2,
         code_expires_at = now() + interval '10 minutes', code_attempts = 0,
         code_sent_at = now(), updated_at = now()`,
      [RENATA_EMAIL, codeHash(code)],
    );
    if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível gerar o código agora. Tente de novo.' });
    if (!(await sendCodeEmail(code))) {
      return res.status(503).json({ ok: false, error: 'Não foi possível enviar o e-mail com o código agora. Tente de novo em alguns minutos.' });
    }
    return res.status(200).json({ ok: true, emailMasked: emailMasked(), message: `Código enviado para ${emailMasked()}. Vale por 10 minutos.` });
  }

  if (action === 'set-password') {
    if (rateLimited(req, 10, 15 * 60 * 1000, 'senha')) return res.status(429).json({ ok: false, error: 'Muitas tentativas. Aguarde alguns minutos.' });
    const code = clean(body.code, 10);
    const password = String(body.password || '');
    if (!/^\d{6}$/.test(code)) return res.status(400).json({ ok: false, error: 'Digite o código de 6 dígitos que chegou no seu e-mail.' });
    if (password.length < 8) return res.status(400).json({ ok: false, error: 'Crie uma senha com pelo menos 8 caracteres.' });
    if (password.length > 200) return res.status(400).json({ ok: false, error: 'Senha longa demais.' });
    const admin = await getAdmin();
    if (admin === undefined) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    if (!admin?.code_hash || !admin.code_expires_at) return res.status(400).json({ ok: false, error: 'Nenhum código ativo. Toque em enviar código primeiro.' });
    if (new Date(admin.code_expires_at).getTime() < Date.now()) return res.status(400).json({ ok: false, error: 'O código venceu (10 minutos). Peça um código novo.' });
    if (admin.code_attempts >= 5) return res.status(429).json({ ok: false, error: 'Muitas tentativas com este código. Peça um código novo.' });
    const given = Buffer.from(codeHash(code));
    const stored = Buffer.from(admin.code_hash);
    if (given.length !== stored.length || !crypto.timingSafeEqual(given, stored)) {
      await query('UPDATE renata_anamnese_admin SET code_attempts = code_attempts + 1, updated_at = now() WHERE id = 1');
      return res.status(401).json({ ok: false, error: 'Código incorreto. Confira o e-mail e tente de novo.' });
    }
    const r = await query(
      `UPDATE renata_anamnese_admin SET password_hash = $1, code_hash = NULL,
         code_expires_at = NULL, code_attempts = 0, updated_at = now() WHERE id = 1`,
      [hashPassword(password)],
    );
    if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível salvar a senha agora. Tente de novo.' });
    return res.status(200).json({ ok: true, message: 'Senha criada! Agora é só entrar com ela.' });
  }

  return res.status(400).json({ ok: false, error: 'Ação desconhecida.' });
}

export async function anamneseHandler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (req.method === 'GET') {
    const action = String(req.query?.action || '');
    if (action === 'reminders') {
      // Cron diário da Vercel manda Authorization: Bearer CRON_SECRET.
      // Sem CRON_SECRET configurado, falha fechado. A profissional também
      // pode disparar na mão pela agenda, com a senha dela.
      const cronSecret = process.env.CRON_SECRET || '';
      const authHeader = String(req.headers.authorization || '');
      let autorizado = false;
      if (cronSecret && authHeader.startsWith('Bearer ')) {
        const a = Buffer.from(authHeader.slice(7));
        const b = Buffer.from(cronSecret);
        autorizado = a.length === b.length && crypto.timingSafeEqual(a, b);
      }
      if (!autorizado && req.headers['x-anamnese-password']) {
        autorizado = (await adminOk(req)) === 'ok';
      }
      if (!autorizado) return res.status(401).json({ ok: false, error: 'Não autorizado.' });
      if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      const resultado = await enviarLembretes();
      return res.status(200).json({ ok: true, ...resultado });
    }
    if (action === 'availability') {
      if (rateLimited(req, 60, 15 * 60 * 1000, 'disponibilidade')) return res.status(429).json({ ok: false, error: 'Muitas consultas seguidas. Aguarde alguns minutos.' });
      const data = clean(req.query?.date, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return res.status(400).json({ ok: false, error: 'Informe a data.' });
      if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      const inicio = new Date(data + 'T00:00:00-03:00');
      const fim = new Date(inicio.getTime() + 24 * 60 * 60 * 1000);
      const r = await query(
        `SELECT data_hora, duracao_min FROM renata_anamnese_agenda
         WHERE status IN ('solicitado','agendado','confirmado') AND data_hora < $2 AND $1 < data_hora + (duracao_min * interval '1 minute')
         ORDER BY data_hora ASC LIMIT 100`,
        [inicio.toISOString(), fim.toISOString()],
      );
      if (!r) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      // Só horários ocupados, sem nome nem qualquer dado da cliente.
      const busy = r.rows.map((a: any) => ({ inicio: new Date(a.data_hora).toISOString(), fim: new Date(new Date(a.data_hora).getTime() + Number(a.duracao_min) * 60000).toISOString() }));
      return res.status(200).json({ ok: true, busy });
    }
    if (action === 'list' || action === 'detail' || action === 'agenda') {
      if (rateLimited(req, 30, 15 * 60 * 1000)) return res.status(429).json({ ok: false, error: 'Muitas tentativas. Aguarde alguns minutos.' });
      const auth = await adminOk(req);
      if (auth === 'db') return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      if (auth === 'unset') return res.status(503).json({ ok: false, error: 'Primeiro acesso: peça o código por e-mail e crie sua senha nesta tela.' });
      if (auth === 'bad') return res.status(401).json({ ok: false, error: 'Senha incorreta.' });
      if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      if (action === 'agenda') {
        const r = await query("SELECT id, ficha_id, nome, whatsapp, email, servico, data_hora, duracao_min, observacoes, status, confirmacao_enviada_em, lembrete_enviado_em FROM renata_anamnese_agenda WHERE data_hora >= now() - interval '1 day' ORDER BY data_hora ASC LIMIT 200");
        if (!r) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
        return res.status(200).json({ ok: true, agenda: r.rows });
      }
      if (action === 'list') {
        const r = await query("SELECT id, protocol, created_at, nome, whatsapp, payload->'dados'->>'ficha' AS ficha, payload->'dados'->>'cpf' AS cpf FROM renata_anamnese ORDER BY created_at DESC LIMIT 200");
        if (!r) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
        return res.status(200).json({ ok: true, fichas: r.rows });
      }
      const id = clean(req.query?.id, 80);
      const r = await query('SELECT id, protocol, created_at, nome, whatsapp, payload, signature, integrity_hash, autorizacao, plano, fotos FROM renata_anamnese WHERE id = $1', [id]);
      if (!r || !r.rows.length) return res.status(404).json({ ok: false, error: 'Ficha não encontrada.' });
      const sess = await query('SELECT id, tipo, data_sessao, dias_po, avaliacao, procedimento, resposta, intercorrencia, conduta, orientacoes, observacoes, medidas, mapa, created_at FROM renata_anamnese_sessoes WHERE ficha_id = $1 ORDER BY created_at ASC', [id]);
      return res.status(200).json({ ok: true, ficha: { ...r.rows[0], sessoes: sess ? sess.rows : [] } });
    }
    if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    const admin = await getAdmin();
    if (admin === undefined) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    return res.status(200).json({
      ok: true,
      adminConfigured: Boolean(admin?.password_hash || process.env.ANAMNESE_ADMIN_PASSWORD),
      emailMasked: emailMasked(),
    });
  }

  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Método não permitido.' });

  const body = (typeof req.body === 'string' ? safeParse(req.body) : req.body || {}) as Record<string, unknown>;
  if (body.action === 'request-code' || body.action === 'set-password') return authHandler(req, res, body);
  if (body.action === 'add-appointment' || body.action === 'update-appointment') {
    if (rateLimited(req, 60, 15 * 60 * 1000, 'agenda')) return res.status(429).json({ ok: false, error: 'Muitos registros seguidos. Aguarde alguns minutos.' });
    const auth = await adminOk(req);
    if (auth === 'db') return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    if (auth !== 'ok') return res.status(401).json({ ok: false, error: 'Senha incorreta. Entre de novo na área da profissional.' });
    if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    if (body.action === 'update-appointment') {
      const status = clean(body.status, 20);
      if (!['agendado', 'confirmado', 'cancelado', 'realizado'].includes(status)) return res.status(400).json({ ok: false, error: 'Situação inválida.' });
      const r = await query(
        'UPDATE renata_anamnese_agenda SET status = $1, updated_at = now() WHERE id = $2 RETURNING id, nome, whatsapp, email, servico, data_hora, duracao_min, status, confirmacao_enviada_em, lembrete_enviado_em',
        [status, clean(body.id, 80)],
      );
      if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível atualizar agora. Tente de novo.' });
      if (!r.rows.length) return res.status(404).json({ ok: false, error: 'Agendamento não encontrado.' });
      let confirmacao = { whatsapp: false, email: false };
      if (status === 'confirmado' && !r.rows[0].confirmacao_enviada_em) {
        confirmacao = await avisarCliente(r.rows[0] as AgendaRow, 'confirmacao');
        if (confirmacao.whatsapp || confirmacao.email) {
          await query('UPDATE renata_anamnese_agenda SET confirmacao_enviada_em = now(), updated_at = now() WHERE id = $1', [r.rows[0].id]);
        }
      }
      return res.status(200).json({ ok: true, confirmacao });
    }
    const nome = clean(body.nome, 160);
    const whatsapp = clean(body.whatsapp, 30).replace(/[^\d+()\- ]/g, '');
    const telDigitos = whatsapp.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
    const servico = clean(body.servico, 160);
    const quando = new Date(clean(body.dataHora, 40));
    const duracao = Math.min(480, Math.max(15, Number(body.duracaoMin) || 60));
    if (nome.length < 3) return res.status(400).json({ ok: false, error: 'Informe o nome da cliente.' });
    if (telDigitos.length !== 10 && telDigitos.length !== 11) return res.status(400).json({ ok: false, error: 'Informe WhatsApp válido com DDD.' });
    if (!servico) return res.status(400).json({ ok: false, error: 'Informe o serviço.' });
    if (Number.isNaN(quando.getTime())) return res.status(400).json({ ok: false, error: 'Informe data e hora válidas.' });
    const fichaId = clean(body.fichaId, 80) || null;
    if (fichaId) {
      const existe = await query('SELECT id FROM renata_anamnese WHERE id = $1', [fichaId]);
      if (!existe || !existe.rows.length) return res.status(404).json({ ok: false, error: 'Ficha da cliente não encontrada.' });
    }
    const conflito = await query(
      `SELECT id FROM renata_anamnese_agenda
       WHERE status IN ('solicitado','agendado','confirmado')
         AND data_hora < $1::timestamptz + ($2::int * interval '1 minute')
         AND $1::timestamptz < data_hora + (duracao_min * interval '1 minute')
       LIMIT 1`,
      [quando.toISOString(), duracao],
    );
    if (conflito && conflito.rows.length) return res.status(409).json({ ok: false, error: 'Já existe atendimento nesse horário. Escolha outro horário ou cancele o anterior.' });
    const email = clean(body.email, 160).toLowerCase();
    if (email && !emailValido(email)) return res.status(400).json({ ok: false, error: 'E-mail da cliente inválido. Confira ou deixe em branco.' });
    const id = crypto.randomUUID();
    const r = await query(
      `INSERT INTO renata_anamnese_agenda (id, ficha_id, nome, whatsapp, email, servico, data_hora, duracao_min, observacoes, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'confirmado')`,
      [id, fichaId, nome, whatsapp, email || null, servico, quando.toISOString(), duracao, clean(body.observacoes, 500) || null],
    );
    if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível agendar agora. Tente de novo.' });
    const confirmacao = await avisarCliente(
      { id, nome, whatsapp, email: email || null, servico, data_hora: quando.toISOString(), duracao_min: duracao, status: 'confirmado', confirmacao_enviada_em: null, lembrete_enviado_em: null },
      'confirmacao',
    );
    if (confirmacao.whatsapp || confirmacao.email) {
      await query('UPDATE renata_anamnese_agenda SET confirmacao_enviada_em = now(), updated_at = now() WHERE id = $1', [id]);
    }
    return res.status(201).json({ ok: true, id, status: 'confirmado', confirmacao });
  }
  if (body.action === 'request-appointment') {
    if (rateLimited(req, 10, 15 * 60 * 1000, 'pedido-agenda')) return res.status(429).json({ ok: false, error: 'Muitos pedidos seguidos deste aparelho. Aguarde alguns minutos e tente de novo.' });
    if (clean(body.website)) return res.status(400).json({ ok: false, error: 'Envio recusado.' }); // honeypot
    if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento. Tente de novo em alguns minutos.' });
    const nome = clean(body.nome, 160);
    const whatsapp = clean(body.whatsapp, 30).replace(/[^\d+()\- ]/g, '');
    const telDigitos = whatsapp.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
    const servico = clean(body.servico, 80);
    const quando = new Date(clean(body.dataHora, 40));
    if (nome.length < 3 || /\d/.test(nome)) return res.status(400).json({ ok: false, error: 'Informe seu nome.' });
    if (telDigitos.length !== 10 && telDigitos.length !== 11) return res.status(400).json({ ok: false, error: 'Informe seu WhatsApp válido com DDD.' });
    if (!SERVICOS_AGENDA.includes(servico)) return res.status(400).json({ ok: false, error: 'Escolha o serviço.' });
    if (Number.isNaN(quando.getTime())) return res.status(400).json({ ok: false, error: 'Escolha um horário livre.' });
    if (quando.getTime() <= Date.now()) return res.status(400).json({ ok: false, error: 'Esse horário já passou. Escolha outro.' });
    if (quando.getTime() > Date.now() + 60 * 24 * 60 * 60 * 1000) return res.status(400).json({ ok: false, error: 'Escolha uma data dentro dos próximos 60 dias.' });
    const sp = partesSP(quando);
    if (sp.diaSemana === 'Sun' || sp.minuto !== 0 || sp.hora < 8 || sp.hora > 18) return res.status(400).json({ ok: false, error: 'Horários de segunda a sábado, das 8h às 18h. Escolha um horário livre.' });
    const conflito = await query(
      `SELECT id FROM renata_anamnese_agenda
       WHERE status IN ('solicitado','agendado','confirmado')
         AND data_hora < $1::timestamptz + interval '60 minutes'
         AND $1::timestamptz < data_hora + (duracao_min * interval '1 minute')
       LIMIT 1`,
      [quando.toISOString()],
    );
    if (!conflito) return res.status(503).json({ ok: false, error: 'Não foi possível pedir agora. Tente de novo.' });
    if (conflito.rows.length) return res.status(409).json({ ok: false, error: 'Esse horário acabou de ser ocupado. Escolha outro horário livre.' });
    const email = clean(body.email, 160).toLowerCase();
    if (email && !emailValido(email)) return res.status(400).json({ ok: false, error: 'E-mail inválido. Confira ou deixe em branco.' });
    const id = crypto.randomUUID();
    const obs = ('Agendado pela cliente pelo site, confirmado automaticamente. ' + clean(body.observacoes, 400)).trim();
    const r = await query(
      `INSERT INTO renata_anamnese_agenda (id, ficha_id, nome, whatsapp, email, servico, data_hora, duracao_min, observacoes, status)
       VALUES ($1,NULL,$2,$3,$4,$5,$6,60,$7,'confirmado')`,
      [id, nome, whatsapp, email || null, servico, quando.toISOString(), obs],
    );
    if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível agendar agora. Tente de novo.' });
    const linha: AgendaRow = { id, nome, whatsapp, email: email || null, servico, data_hora: quando.toISOString(), duracao_min: 60, status: 'confirmado', confirmacao_enviada_em: null, lembrete_enviado_em: null };
    const confirmacao = await avisarCliente(linha, 'confirmacao');
    if (confirmacao.whatsapp || confirmacao.email) {
      await query('UPDATE renata_anamnese_agenda SET confirmacao_enviada_em = now(), updated_at = now() WHERE id = $1', [id]);
    }
    // A profissional é avisada na hora, sem precisar abrir a agenda.
    const q = quandoTexto(quando);
    await sendEmail(
      'Novo horário confirmado na agenda',
      `Novo agendamento confirmado automaticamente pelo site.\n\nCliente: ${nome}\nWhatsApp: ${whatsapp}${email ? `\nE-mail: ${email}` : ''}\nServiço: ${servico}\nQuando: ${q.completo}\n\nPara ver ou cancelar: https://anamnese.heniza.com/?renata=1\n\nEstética Renata Frenhan`,
    );
    return res.status(201).json({ ok: true, id, status: 'confirmado', confirmacao });
  }
  if (body.action === 'save-plan') {
    if (rateLimited(req, 30, 15 * 60 * 1000, 'plano')) return res.status(429).json({ ok: false, error: 'Muitos registros seguidos. Aguarde alguns minutos.' });
    const auth = await adminOk(req);
    if (auth === 'db') return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    if (auth !== 'ok') return res.status(401).json({ ok: false, error: 'Senha incorreta. Entre de novo na área da profissional.' });
    if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    const raw = (body.plano || {}) as Record<string, unknown>;
    const plano = Object.fromEntries(['procedimento', 'regioes', 'frequencia', 'objetivo', 'cuidados'].map((k) => [k, clean(raw[k], 1500)]));
    const r = await query('UPDATE renata_anamnese SET plano = $1::jsonb WHERE id = $2 RETURNING id', [JSON.stringify(plano), clean(body.fichaId, 80)]);
    if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível salvar agora. Tente de novo.' });
    if (!r.rows.length) return res.status(404).json({ ok: false, error: 'Ficha não encontrada.' });
    return res.status(200).json({ ok: true });
  }
  if (body.action === 'add-session') {
    if (rateLimited(req, 30, 15 * 60 * 1000, 'sessao')) return res.status(429).json({ ok: false, error: 'Muitos registros seguidos. Aguarde alguns minutos.' });
    const auth = await adminOk(req);
    if (auth === 'db') return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    if (auth !== 'ok') return res.status(401).json({ ok: false, error: 'Senha incorreta. Entre de novo na área da Renata.' });
    if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    const fichaId = clean(body.fichaId, 80);
    const tipo = body.tipo === 'intercorrencia' || body.tipo === 'avaliacao' ? body.tipo : 'sessao';
    const mapa = tipo === 'avaliacao' ? JSON.stringify(cleanObj(body.mapa) || {}) : null;
    if (mapa && mapa.length > 20_000) return res.status(400).json({ ok: false, error: 'Avaliação grande demais. Encurte as observações.' });
    const existe = await query('SELECT id FROM renata_anamnese WHERE id = $1', [fichaId]);
    if (!existe || !existe.rows.length) return res.status(404).json({ ok: false, error: 'Ficha não encontrada.' });
    const r = await query(
      `INSERT INTO renata_anamnese_sessoes (id, ficha_id, tipo, data_sessao, dias_po, avaliacao, procedimento, resposta, intercorrencia, conduta, orientacoes, observacoes, medidas, mapa)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb)`,
      [crypto.randomUUID(), fichaId, tipo, clean(body.dataSessao, 20), clean(body.diasPo, 60),
       clean(body.avaliacao, 600), clean(body.procedimento, 600), clean(body.resposta, 1500),
       clean(body.intercorrencia, 1500), clean(body.conduta, 600), clean(body.orientacoes, 1500), clean(body.observacoes, 1500), clean(body.medidas, 1500), mapa],
    );
    if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível salvar o registro agora. Tente de novo.' });
    return res.status(201).json({ ok: true, message: 'Registro salvo.' });
  }
  if (rateLimited(req, 10, 15 * 60 * 1000, 'ficha')) return res.status(429).json({ ok: false, error: 'Muitas fichas seguidas deste aparelho. Aguarde alguns minutos e tente de novo.' });
  if (clean(body.website)) return res.status(400).json({ ok: false, error: 'Envio recusado.' }); // honeypot

  const dados = (body.dados || {}) as Record<string, unknown>;
  const nome = clean(dados.nome, 160);
  const whatsapp = clean(dados.whatsapp, 30).replace(/[^\d+()\- ]/g, '');
  const signature = String(body.signature || '');
  if (nome.split(/\s+/).filter((x) => x.length >= 2).length < 2 || /\d/.test(nome)) return res.status(400).json({ ok: false, error: 'Informe nome e sobrenome (sem números).' });
  // CPF: conferência só pelo dígito verificador, sem consulta a base externa.
  const cpfDigitos = clean(dados.cpf, 20).replace(/\D/g, '');
  const cpfOk = cpfDigitos.length === 11 && !/^(\d)\1{10}$/.test(cpfDigitos) && [9, 10].every((t) => {
    let soma = 0;
    for (let i = 0; i < t; i++) soma += Number(cpfDigitos[i]) * (t + 1 - i);
    let resto = (soma * 10) % 11;
    if (resto === 10) resto = 0;
    return resto === Number(cpfDigitos[t]);
  });
  if (!cpfOk) return res.status(400).json({ ok: false, error: 'CPF inválido ou incompleto: confira os números (dígito verificador).' });
  const endereco = clean(dados.endereco, 300);
  if (endereco.length < 12 || !/\d/.test(endereco)) return res.status(400).json({ ok: false, error: 'Informe o endereço completo: rua, número, bairro e cidade.' });
  const telDigitos = whatsapp.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  if (telDigitos.length !== 10 && telDigitos.length !== 11) return res.status(400).json({ ok: false, error: 'Informe telefone/WhatsApp válido com DDD.' });
  if (body.consentimento !== true) return res.status(400).json({ ok: false, error: 'É preciso aceitar o consentimento para salvar a ficha.' });
  if (body.veracidade !== true) return res.status(400).json({ ok: false, error: 'É preciso declarar que as informações são verdadeiras.' });
  if (!signature.startsWith('data:image/png;base64,') || signature.length < 2000 || signature.length > 600_000) {
    return res.status(400).json({ ok: false, error: 'Assine no quadro de assinatura antes de salvar.' });
  }

  const autorizacao = String(body.autorizacao || '');
  if (autorizacao && (!/^data:(image\/jpeg|application\/pdf);base64,[A-Za-z0-9+/=]+$/.test(autorizacao) || autorizacao.length > 2_900_000)) {
    return res.status(400).json({ ok: false, error: 'O arquivo da autorização é grande demais ou não é foto/PDF.' });
  }

  // Fotos opcionais (protetor solar, produtos faciais, medicamentos, suplementos): JPEG
  // comprimido no aparelho, guardadas fora do payload de texto.
  const fotosBrutas = (body.fotos || {}) as Record<string, unknown>;
  const fotos: Record<string, { legenda: string; foto: string }[]> = {};
  let fotosTotal = 0;
  for (const grupo of ['protetor', 'produtos', 'medicamentos', 'suplementos']) {
    const itens = Array.isArray(fotosBrutas[grupo]) ? (fotosBrutas[grupo] as unknown[]).slice(0, 10) : [];
    fotos[grupo] = [];
    for (const item of itens) {
      const o = (item || {}) as Record<string, unknown>;
      const foto = String(o.foto || '');
      if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(foto) || foto.length > 800_000) {
        return res.status(400).json({ ok: false, error: 'Uma foto enviada é grande demais ou não é foto. Remova essa foto e tente de novo.' });
      }
      fotosTotal += foto.length;
      fotos[grupo].push({ legenda: clean(o.legenda, 200), foto });
    }
  }
  if (fotosTotal > 3_200_000) {
    return res.status(400).json({ ok: false, error: 'Fotos demais para um envio. Remova algumas fotos (elas são opcionais) e tente de novo.' });
  }

  const payload = cleanObj({
    dados: body.dados, cirurgia: body.cirurgia, saude: body.saude, habitos: body.habitos, criolipolise: body.criolipolise, contrato: body.contrato,
    posOperatorio: body.posOperatorio, consentimento: true, veracidade: true,
    assinadoEm: new Date().toISOString(),
  }) as Record<string, unknown>;

  if (!(await ensureSchema())) {
    return res.status(503).json({ ok: false, error: 'Não foi possível salvar agora (banco indisponível). Tente de novo em alguns minutos ou avise a profissional.' });
  }
  const id = crypto.randomUUID();
  const protocol = 'RF-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + crypto.randomBytes(3).toString('hex').toUpperCase();
  const integrity = crypto.createHash('sha256').update(JSON.stringify(payload) + signature + autorizacao + JSON.stringify(fotos)).digest('hex');
  const r = await query(
    'INSERT INTO renata_anamnese (id, protocol, nome, whatsapp, payload, signature, integrity_hash, autorizacao, fotos) VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9::jsonb)',
    [id, protocol, nome, whatsapp, JSON.stringify(payload), signature, integrity, autorizacao || null, JSON.stringify(fotos)],
  );
  if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível salvar agora. Tente de novo em alguns minutos.' });
  // aviso à profissional, sem dados de saúde; falha no e-mail não desfaz a ficha
  await sendEmail(
    'Nova ficha de anamnese preenchida',
    `Uma nova ficha foi preenchida.\n\nCliente: ${nome}\nProtocolo: ${protocol}\n\nPara ver: https://anamnese.heniza.com/?renata=1\n\nEstética Renata Frenhan`,
  );
  return res.status(201).json({ ok: true, protocol, nome });
}

function safeParse(s: string): Record<string, unknown> {
  try { return JSON.parse(s); } catch { return {}; }
}
