/**
 * Santé Clínica / HENIZA Santé — plataforma por cliente.
 * A Renata Frenhan é a primeira cliente (dados legados, sem cliente_id);
 * cada nova clínica/profissional que entra ganha endereço próprio
 * sante.heniza.com/<nome>, logomarca e dados próprios, senha própria e
 * agenda/fichas só dela (cliente_id em agenda e fichas). Projeto à parte
 * dentro da função misc (limite Hobby), no Postgres existente. Dados de
 * saúde: nunca listados publicamente; leitura só com a senha da dona.
 * Primeiro acesso da Renata: código
 * de 6 dígitos por e-mail (Resend) para o e-mail dela, ela cria a senha
 * (hash scrypt em renata_anamnese_admin, nunca texto puro). O mesmo código
 * serve para redefinir a senha se esquecer. ANAMNESE_ADMIN_PASSWORD (env)
 * segue aceita como reserva. Sem banco, falha fechado.
 */
import crypto from 'crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { isPostgresEnabled, query } from './pg.js';
import { GEMINI_MODELS, extractJson, getGenAIClient, isQuotaError, withTimeout } from './gemini.js';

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
function codeHashFor(email: string, code: string): string {
  return crypto.createHash('sha256').update(email.trim().toLowerCase() + ':' + code).digest('hex');
}
function emailMaskedFor(email: string): string {
  const [user, domain] = String(email || '').split('@');
  return (user ? user.slice(0, 2) + '***' : '***') + '@' + (domain || '');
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
async function sendEmailTo(to: string, subject: string, text: string, marca = 'HENIZA Santé'): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key || !to) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.ANAMNESE_FROM_EMAIL || `${marca} <contato@heniza.com>`,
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
function sendEmail(subject: string, text: string, marca = 'Estética Renata Frenhan'): Promise<boolean> {
  return sendEmailTo(RENATA_EMAIL, subject, text, marca);
}
// Marca por segmento: 'sante' é a agenda da Renata (cliente da HENIZA);
// beleza e as outras profissões são HENIZA Santé, sem marca/contato dela.
function marcaDoSegmento(segmento?: string | null): string {
  if (!segmento || segmento === 'sante') return 'Estética Renata Frenhan';
  if (segmento === 'beleza') return 'Agenda Beleza HENIZA';
  return `HENIZA ${SEGMENTOS[segmento]?.titulo || 'Santé'}`;
}

// --- Agenda automática (Santé Clínica) ---
// Aviso de agendado: horário livre já fica agendado na hora, sem pedir
// confirmação de ninguém. A profissional e a cliente recebem mensagens
// automáticas específicas para cada uma (e-mail; WhatsApp oficial se ligado).
// Lembrete: cron diário da Vercel (Hobby: 1x/dia) chama action=reminders.
// WhatsApp de verdade só pela API oficial (Cloud API) e só se TODAS as
// variáveis abaixo existirem E WHATSAPP_AUTOMATION_ENABLED=true: template
// utilidade é cobrado por mensagem pela Meta, então nada liga sozinho nem
// gera custo sem decisão explícita. Sem isso, o botão wa.me segue manual.
type AgendaRow = {
  id: string; nome: string; whatsapp: string; email: string | null;
  servico: string; data_hora: string; duracao_min: number; status: string;
  confirmacao_enviada_em: string | null; lembrete_enviado_em: string | null;
  segmento?: string | null;
  cliente_id?: string | null;
  cliente_nome?: string | null;
  cliente_slug?: string | null;
  cliente_email?: string | null;
  cliente_whatsapp?: string | null;
  ficha_status?: string | null;
  ficha_link?: string;
  confirmacao_link?: string;
};
function quandoTexto(dataHora: string | Date): { data: string; hora: string; completo: string } {
  const q = new Date(dataHora);
  const data = q.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  const hora = q.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
  return { data, hora, completo: `${data} às ${hora}` };
}
// Fichas do atendimento (Tael, 27/12/2026): ao confirmar o horário,
// o sistema gera link único e seguro das fichas daquele serviço,
// amarrado a clínica/profissional, serviço, data/hora e cliente.
// Token só como hash no banco; expira 24h depois do atendimento.
function fichaDoServico(especialidadeOuSegmento: string, servico: string): string {
  const seg = especialidadeOuSegmento || 'sante';
  if (seg !== 'sante' && seg !== 'estetica') return seg;
  const sv = servico.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (sv.includes('criolipolise') || sv.includes('crio')) return 'criolipolise';
  if (sv.includes('pos-operatorio corporal') || sv.includes('pos corporal')) return 'pos-corporal';
  if (sv.includes('pos-operatorio') || sv.includes('pos facial')) return 'pos-facial';
  if (sv.includes('corporal')) return 'corporal';
  return 'facial';
}
function novoTokenFicha(): { token: string; hash: string } {
  const token = crypto.randomBytes(24).toString('hex');
  return { token, hash: crypto.createHash('sha256').update(token).digest('hex') };
}
function hashTokenFicha(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}
function linkFichas(slug: string | null | undefined, ficha: string, token: string): string {
  const qs = `?ficha=${encodeURIComponent(ficha)}&atendimento=${encodeURIComponent(token)}`;
  return slug
    ? `https://sante.heniza.com/${slug}${qs}`
    : `https://anamnese.heniza.com/${qs}`;
}
function linkConfirmacaoDia(slug: string | null | undefined, token: string): string {
  const qs = `?confirmacao=${encodeURIComponent(token)}`;
  return slug
    ? `https://sante.heniza.com/${slug}${qs}`
    : `https://anamnese.heniza.com/${qs}`;
}
function mesmoDiaSP(dataHora: string | Date): boolean {
  const fmt = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  return fmt(new Date(dataHora)) === fmt(new Date());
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
    const marca = a.cliente_nome || marcaDoSegmento(a.segmento);
    const remarcar = a.cliente_whatsapp
      ? `Se precisar remarcar, avise no WhatsApp ${a.cliente_whatsapp}.`
      : (!a.segmento || a.segmento === 'sante') ? 'Se precisar remarcar, avise no WhatsApp (12) 99668-9801.' : 'Se precisar remarcar, avise o profissional pelo WhatsApp.';
    email = await sendEmailTo(
      a.email,
      tipo === 'confirmacao' ? `Horário agendado — ${marca}` : `Lembrete do seu horário — ${marca}`,
      (tipo === 'confirmacao'
        ? `Olá, ${primeiro}!\n\nSeu horário está agendado: ${a.servico}, ${q.completo}.\n\nNão precisa confirmar nada, é só comparecer. ${remarcar}`
        : `Olá, ${primeiro}!\n\nLembrete: seu atendimento de ${a.servico} é ${q.completo}.\n\n${remarcar}`)
        + (a.confirmacao_link
          ? `\n\nNo dia do atendimento, conte para a profissional se algo mudou desde o preenchimento das fichas (saúde, medicamento, alergia, dor, gestação ou qualquer outra coisa):\n${a.confirmacao_link}`
          : '')
        + (a.ficha_link && a.ficha_status !== 'preenchida'
          ? `\n\nAntes do atendimento, preencha suas fichas (cadastro, anamnese, contrato e consentimento quando cabem) neste link único e seguro:\n${a.ficha_link}\n\nA profissional recebe tudo antecipadamente.`
          : '')
        + `\n\n${marca}`,
      marca,
    );
  }
  return { whatsapp, email };
}
// Mensagem específica da profissional: quem agendou, contato, serviço e
// quando. Só aviso de agendado, sem pedir confirmação dela.
async function avisarProfissional(a: AgendaRow, origem: 'cliente' | 'profissional', clienteAvisada = false): Promise<boolean> {
  const q = quandoTexto(a.data_hora);
  const beleza = a.segmento === 'beleza' && !a.cliente_id;
  const marca = a.cliente_nome || marcaDoSegmento(a.segmento);
  const link = a.cliente_slug
    ? `https://sante.heniza.com/${a.cliente_slug}?area=1`
    : beleza ? 'https://anamnese.heniza.com/?renata=1&beleza=1' : 'https://sante.heniza.com/estetica_renata_frenhan?area=1';
  const abertura = origem === 'cliente'
    ? 'Uma cliente agendou um horário livre pelo link. Já está agendado na sua agenda, sem precisar confirmar nada.'
    : 'Horário agendado na sua agenda. Já está registrado, sem precisar confirmar nada.';
  const enviar = a.cliente_email && emailValido(a.cliente_email)
    ? (subject: string, text: string) => sendEmailTo(a.cliente_email as string, subject, text, marca)
    : (subject: string, text: string) => sendEmail(subject, text, marca);
  // WhatsApp para a profissional só com a API oficial ligada
  // (WHATSAPP_AUTOMATION_ENABLED + token + template próprio aprovado);
  // sem isso, nada é prometido e o aviso dela é o e-mail abaixo.
  const whatsProfissional = a.cliente_whatsapp || ((!a.segmento || a.segmento === 'sante') && !beleza ? '(12) 99668-9801' : '');
  const whatsappOk = whatsProfissional
    ? await sendWhatsAppTemplate(whatsProfissional, 'WHATSAPP_TEMPLATE_PROFISSIONAL', a)
    : false;
  const emailOk = await enviar(
    beleza ? 'Agenda Beleza: novo horário agendado' : (a.cliente_id || !a.segmento || a.segmento === 'sante' ? 'Novo horário agendado na agenda' : `${marca}: novo horário agendado`),
    `Olá!\n\n${abertura}\n\nCliente: ${a.nome}\nWhatsApp da cliente: ${a.whatsapp}${a.email ? `\nE-mail da cliente: ${a.email}` : ''}\nServiço: ${a.servico}\nQuando: ${q.completo} (${a.duracao_min} min)\n\n${clienteAvisada ? 'A cliente também recebeu o aviso de agendado dela.' : 'A cliente viu a confirmação na tela; sem e-mail dela, o aviso automático não teve para onde ir.'} Para ver ou cancelar: ${link}\n\n${marca}`,
  );
  return emailOk || whatsappOk;
}
async function enviarLembretes(escopoClienteId?: string | null): Promise<{ enviados: number; semCanal: number; falhas: number }> {
  // Janela: começa em mais de 1h e em até 36h. O cron roda 1x/dia de manhã
  // (Hobby), então cobre hoje à tarde e amanhã; a trava lembrete_enviado_em
  // impede duplicar se o cron/manual rodar de novo.
  const r = await query(
    `SELECT a.id, a.nome, a.whatsapp, a.email, a.servico, a.data_hora, a.duracao_min, a.status, a.confirmacao_enviada_em, a.lembrete_enviado_em, a.segmento, a.cliente_id, a.ficha_status,
            p.nome AS cliente_nome, p.slug AS cliente_slug, p.email AS cliente_email, p.whatsapp AS cliente_whatsapp
     FROM renata_anamnese_agenda a
     LEFT JOIN renata_anamnese_profissionais p ON p.id = a.cliente_id
     WHERE a.status IN ('agendado','confirmado') AND a.lembrete_enviado_em IS NULL
       AND a.data_hora > now() + interval '1 hour' AND a.data_hora <= now() + interval '36 hours'
       ${escopoClienteId === undefined ? '' : escopoClienteId ? 'AND a.cliente_id = $1' : 'AND a.cliente_id IS NULL'}
     ORDER BY a.data_hora ASC LIMIT 100`,
    escopoClienteId ? [escopoClienteId] : [],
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
    if (mesmoDiaSP(row.data_hora)) {
      const tc = novoTokenFicha();
      const upc = await query('UPDATE renata_anamnese_agenda SET confirmacao_token_hash = $2, confirmacao_enviada_em = now(), updated_at = now() WHERE id = $1', [row.id, tc.hash]);
      if (upc) row.confirmacao_link = linkConfirmacaoDia(row.cliente_slug || ((!row.segmento || row.segmento === 'sante') ? RENATA_SLUG : null), tc.token);
    }
    if (row.ficha_status !== 'preenchida') {
      const t = novoTokenFicha();
      const upd = await query('UPDATE renata_anamnese_agenda SET ficha_token_hash = $2, updated_at = now() WHERE id = $1', [row.id, t.hash]);
      if (upd) row.ficha_link = linkFichas(row.cliente_slug || ((!row.segmento || row.segmento === 'sante') ? RENATA_SLUG : null), fichaDoServico(row.segmento || 'sante', row.servico), t.token);
    }
    const aviso = await avisarCliente(row, 'lembrete');
    if (aviso.whatsapp || aviso.email) enviados++;
    else {
      falhas++;
      await query('UPDATE renata_anamnese_agenda SET lembrete_enviado_em = NULL, updated_at = now() WHERE id = $1', [row.id]);
    }
  }
  // Confirmação do dia: quem já recebeu o lembrete ontem ainda recebe,
  // no dia do atendimento, a pergunta "algo mudou?" — sem duplicar
  // (trava confirmacao_enviada_em) e só por e-mail automático.
  const hoje = await query(
    `SELECT a.id, a.nome, a.whatsapp, a.email, a.servico, a.data_hora, a.duracao_min, a.status, a.segmento, a.cliente_id, a.ficha_status,
            p.nome AS cliente_nome, p.slug AS cliente_slug, p.email AS cliente_email, p.whatsapp AS cliente_whatsapp
       FROM renata_anamnese_agenda a
       LEFT JOIN renata_anamnese_profissionais p ON p.id = a.cliente_id
      WHERE a.status IN ('agendado','confirmado') AND a.confirmacao_enviada_em IS NULL
        AND a.email IS NOT NULL AND a.data_hora > now()
        AND (a.data_hora AT TIME ZONE 'America/Sao_Paulo')::date = (now() AT TIME ZONE 'America/Sao_Paulo')::date
        ${escopoClienteId === undefined ? '' : escopoClienteId ? 'AND a.cliente_id = $1' : 'AND a.cliente_id IS NULL'}
      ORDER BY a.data_hora ASC LIMIT 100`,
    escopoClienteId ? [escopoClienteId] : [],
  );
  if (hoje) {
    for (const row of hoje.rows as AgendaRow[]) {
      if (!row.email || !emailValido(row.email)) continue;
      const tc = novoTokenFicha();
      const claim = await query(
        'UPDATE renata_anamnese_agenda SET confirmacao_token_hash = $2, confirmacao_enviada_em = now(), updated_at = now() WHERE id = $1 AND confirmacao_enviada_em IS NULL RETURNING id',
        [row.id, tc.hash]);
      if (!claim || !claim.rows.length) continue;
      row.confirmacao_link = linkConfirmacaoDia(row.cliente_slug || ((!row.segmento || row.segmento === 'sante') ? RENATA_SLUG : null), tc.token);
      const q = quandoTexto(row.data_hora);
      const marca = row.cliente_nome || marcaDoSegmento(row.segmento);
      const ok = await sendEmailTo(row.email,
        `Hoje é seu atendimento — algo mudou? ${marca}`,
        `Olá, ${row.nome.split(' ')[0]}!\n\nSeu atendimento de ${row.servico} é hoje, ${q.completo}.\n\nAlgo mudou desde o preenchimento das fichas? Conte para a profissional neste link seguro:\n${row.confirmacao_link}\n\nÉ só tocar em "Nada mudou" ou "Algo mudou".\n\n${marca}`,
        marca);
      if (ok) enviados++;
      else {
        falhas++;
        await query('UPDATE renata_anamnese_agenda SET confirmacao_enviada_em = NULL, updated_at = now() WHERE id = $1', [row.id]);
      }
    }
  }
  return { enviados, semCanal, falhas };
}

function sendCodeEmail(code: string): Promise<boolean> {
  return sendEmail(
    'Seu código de acesso — Ficha de Anamnese',
    `Olá!\n\nSeu código para criar (ou redefinir) a senha da sua área de fichas é: ${code}\n\n` +
      `Ele vale por 10 minutos. Digite o código na tela https://sante.heniza.com/estetica_renata_frenhan?area=1 e crie sua senha.\n\n` +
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
      if (r) await query("ALTER TABLE renata_anamnese_agenda ADD COLUMN IF NOT EXISTS segmento TEXT NOT NULL DEFAULT 'sante'");
      if (r) await query(`
        CREATE TABLE IF NOT EXISTS renata_anamnese_profissionais (
          id TEXT PRIMARY KEY,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          nome TEXT NOT NULL, especialidade TEXT NOT NULL, cidade TEXT NOT NULL,
          whatsapp TEXT NOT NULL, email TEXT, registro TEXT, sobre TEXT,
          ativo BOOLEAN NOT NULL DEFAULT true
        )`);
      // Cliente Santé com endereço próprio: sante.heniza.com/<slug>,
      // logomarca e dados dela, senha própria. Agenda e fichas levam
      // cliente_id; NULL = dados legados da Renata (primeira cliente).
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS slug TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS logo TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS endereco TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS instagram TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS site TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS servicos TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS password_hash TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS code_hash TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS code_expires_at TIMESTAMPTZ');
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS code_attempts INT NOT NULL DEFAULT 0');
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS code_sent_at TIMESTAMPTZ');
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now()');
      if (r) await query('CREATE UNIQUE INDEX IF NOT EXISTS renata_profissionais_slug_idx ON renata_anamnese_profissionais (slug) WHERE slug IS NOT NULL');
      if (r) await query('ALTER TABLE renata_anamnese_agenda ADD COLUMN IF NOT EXISTS cliente_id TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_agenda ADD COLUMN IF NOT EXISTS ficha_token_hash TEXT');
      if (r) await query("ALTER TABLE renata_anamnese_agenda ADD COLUMN IF NOT EXISTS ficha_status TEXT NOT NULL DEFAULT 'aguardando'");
      if (r) await query('ALTER TABLE renata_anamnese_agenda ADD COLUMN IF NOT EXISTS ficha_preenchida_em TIMESTAMPTZ');
      if (r) await query('ALTER TABLE renata_anamnese_agenda ADD COLUMN IF NOT EXISTS confirmacao_token_hash TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_agenda ADD COLUMN IF NOT EXISTS confirmacao_enviada_em TIMESTAMPTZ');
      if (r) await query("ALTER TABLE renata_anamnese_agenda ADD COLUMN IF NOT EXISTS mudanca_status TEXT NOT NULL DEFAULT 'aguardando'");
      if (r) await query('ALTER TABLE renata_anamnese_agenda ADD COLUMN IF NOT EXISTS mudanca_texto TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_agenda ADD COLUMN IF NOT EXISTS mudanca_em TIMESTAMPTZ');
      if (r) await query('ALTER TABLE renata_anamnese ADD COLUMN IF NOT EXISTS cliente_id TEXT');
      if (r) await query('CREATE INDEX IF NOT EXISTS renata_agenda_cliente_idx ON renata_anamnese_agenda (cliente_id, data_hora)');
      if (r) await query('CREATE INDEX IF NOT EXISTS renata_anamnese_cliente_idx ON renata_anamnese (cliente_id, created_at DESC)');
      // Cadastro de profissional novo: contrato aceito, plano e
      // pagamento. Documento/responsável nunca vão para o catálogo.
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS responsavel TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS documento TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS plano TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS contrato_aceito_em TIMESTAMPTZ');
      if (r) await query("ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS pagamento_status TEXT NOT NULL DEFAULT 'pendente'");
      // Cobrança automática Asaas (Pix/cartão, mensal/anual): ids da
      // cobrança e contagem de parcelas/mensalidades confirmadas.
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS pagamento_metodo TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS pagamento_periodo TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS asaas_customer_id TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS asaas_subscription_id TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS asaas_invoice_url TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_profissionais ADD COLUMN IF NOT EXISTS parcelas_pagas INT NOT NULL DEFAULT 0');
      if (r) await query(`
        CREATE TABLE IF NOT EXISTS renata_anamnese_pagamentos (
          payment_id TEXT PRIMARY KEY,
          cliente_id TEXT NOT NULL,
          valor_cents INT NOT NULL DEFAULT 0,
          evento TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`);
      // Convite de ficha enviado pela profissional (Tael, 27/12/2026):
      // ficha só abre após o agendamento (link do atendimento) ou por
      // link que a profissional gera na área dela e envia à cliente.
      // Token só como hash; vale 30 dias e para uma ficha daquele endereço.
      if (r) await query(`
        CREATE TABLE IF NOT EXISTS renata_anamnese_convites_ficha (
          id TEXT PRIMARY KEY,
          token_hash TEXT UNIQUE NOT NULL,
          cliente_id TEXT,
          slug TEXT,
          ficha TEXT NOT NULL,
          expira_em TIMESTAMPTZ NOT NULL,
          usado_em TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`);
      // Pagamento da cliente para a profissional (Tael, 28/12/2026):
      // Pix/cartão automáticos na conta Asaas DA PROFISSIONAL. A conta
      // HENIZA hoje é CPF e conta CPF não cria subconta no Asaas (só
      // conta-pai CNPJ), então cada profissional conecta a conta Asaas
      // dela na área dela; a chave fica criptografada e o dinheiro cai
      // direto nela, sem passar pela HENIZA. Sem ativação, pagamento
      // automático desligado e serviço sem preço agenda como hoje.
      if (r) await query(`
        CREATE TABLE IF NOT EXISTS renata_anamnese_recebimento (
          chave TEXT PRIMARY KEY,
          cliente_id TEXT,
          slug TEXT,
          precos JSONB NOT NULL DEFAULT '{}'::jsonb,
          asaas_api_key_enc TEXT,
          asaas_conta_nome TEXT,
          webhook_token_hash TEXT,
          ativo BOOLEAN NOT NULL DEFAULT false,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`);
      // Valor no contrato só se a profissional colocar antes de enviar
      // o link (Tael, 28/12/2026); agenda ligável/desligável por ela.
      if (r) await query('ALTER TABLE renata_anamnese_convites_ficha ADD COLUMN IF NOT EXISTS valor_cents INT');
      if (r) await query('ALTER TABLE renata_anamnese_convites_ficha ADD COLUMN IF NOT EXISTS valor_tipo TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_convites_ficha ADD COLUMN IF NOT EXISTS contrato_ativo BOOLEAN NOT NULL DEFAULT true');
      // Contrato visível/editável pela profissional (Tael, 01/01/2027):
      // versão dela guardada; link leva cópia do texto da época.
      if (r) await query(`CREATE TABLE IF NOT EXISTS renata_anamnese_contrato_modelo (
          chave TEXT PRIMARY KEY, texto TEXT NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
      if (r) await query('ALTER TABLE renata_anamnese_convites_ficha ADD COLUMN IF NOT EXISTS contrato_texto TEXT');
      if (r) await query(`CREATE TABLE IF NOT EXISTS renata_anamnese_agenda_config (
          chave TEXT PRIMARY KEY, ativa BOOLEAN NOT NULL DEFAULT true,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
      if (r) await query("ALTER TABLE renata_anamnese_agenda ADD COLUMN IF NOT EXISTS cobranca_status TEXT NOT NULL DEFAULT 'sem-cobranca'");
      if (r) await query('ALTER TABLE renata_anamnese_agenda ADD COLUMN IF NOT EXISTS cobranca_valor_cents INT');
      if (r) await query('ALTER TABLE renata_anamnese_agenda ADD COLUMN IF NOT EXISTS cobranca_metodo TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_agenda ADD COLUMN IF NOT EXISTS cobranca_payment_id TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_agenda ADD COLUMN IF NOT EXISTS cobranca_invoice_url TEXT');
      if (r) await query('ALTER TABLE renata_anamnese_agenda ADD COLUMN IF NOT EXISTS cobranca_pago_em TIMESTAMPTZ');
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
// Agenda Beleza: somente agenda (cabeleireiros, manicures, barbearias e
// afins), separada da Santé Clínica completa e sem anamnese. Os
// agendamentos levam segmento='beleza' e não se misturam com os da
// Renata (segmento='sante'). Em desenvolvimento, sem preço nem venda.
const SERVICOS_BELEZA = ['Corte de cabelo', 'Escova / finalização', 'Coloração / mechas', 'Manicure', 'Pedicure', 'Unha em gel / alongamento', 'Barba', 'Corte + barba', 'Sobrancelha', 'Maquiagem', 'Depilação', 'Outro serviço de beleza'];
const SEGMENTOS: Record<string, { titulo: string; servicos: string[] }> = {
  "beleza": { titulo: "Santé Beleza", servicos: ["Corte de cabelo", "Escova / finalização", "Coloração / mechas", "Manicure", "Pedicure", "Unha em gel / alongamento", "Barba", "Corte + barba", "Sobrancelha", "Maquiagem", "Depilação", "Outro serviço de beleza"] },
  "medicos": { titulo: "Santé Médicos", servicos: ["Primeira consulta", "Retorno", "Avaliação", "Outro atendimento médico"] },
  "odonto": { titulo: "Santé Odonto", servicos: ["Avaliação odontológica", "Dor de dente", "Limpeza", "Restauração", "Clareamento", "Ortodontia", "Implante", "Outro atendimento odontológico"] },
  "psicologia": { titulo: "Santé Psicologia", servicos: ["Primeira sessão", "Sessão de acompanhamento", "Avaliação", "Outro atendimento psicológico"] },
  "fisioterapia": { titulo: "Santé Fisioterapia", servicos: ["Avaliação fisioterapêutica", "Sessão de fisioterapia", "Reabilitação pós-cirúrgica", "Outro atendimento de fisioterapia"] },
  "fonoaudiologia": { titulo: "Santé Fonoaudiologia", servicos: ["Avaliação fonoaudiológica", "Sessão de fonoaudiologia", "Voz", "Linguagem infantil", "Deglutição", "Outro atendimento fonoaudiológico"] },
  "terapia-ocupacional": { titulo: "Santé Terapia Ocupacional", servicos: ["Avaliação de terapia ocupacional", "Sessão de terapia ocupacional", "Outro atendimento de terapia ocupacional"] },
  "nutricao": { titulo: "Santé Nutrição", servicos: ["Primeira consulta nutricional", "Retorno nutricional", "Avaliação nutricional", "Outro atendimento nutricional"] },
  "terapias": { titulo: "Santé Terapias", servicos: ["Massoterapia", "Acupuntura", "Quiropraxia", "Drenagem", "Reflexologia", "Outra terapia"] },
  "podologia": { titulo: "Santé Podologia", servicos: ["Avaliação podológica", "Unha encravada", "Calosidade", "Pé diabético — avaliação", "Outro atendimento podológico"] },
  "personal": { titulo: "Santé Personal", servicos: ["Avaliação física", "Treino personal", "Pilates", "Aula experimental", "Outro atendimento de personal/pilates"] }
};
function segmentoValido(v: unknown): string { const s = clean(v, 30); return s === 'beleza' || SEGMENTOS[s] ? s : 'sante'; }
function servicosDoSegmento(seg: string): string[] { return seg === 'beleza' ? SERVICOS_BELEZA : SEGMENTOS[seg] ? SEGMENTOS[seg].servicos : SERVICOS_AGENDA; }

// --- Cliente Santé: endereço, logo e dados próprios ---
// Quem entra (comprando depois, em desenvolvimento agora) escolhe o
// endereço sante.heniza.com/<slug>, sobe a logomarca e os dados dela e
// cria a senha dela. Agenda e fichas dela levam cliente_id e só ela vê.
const SLUGS_RESERVADOS = new Set([
  'api', 'assets', 'catalogo', 'cadastrar', 'cadastro', 'cursos', 'introducoes',
  'turma-fundadora', 'utilidade-publica', 'visitacao-oficia', 'oficia', 'oricia',
  'predicia', 'gestao', 'anamnese', 'radio', 'privacidade', 'termos', 'meta',
  'covers', 'home', 'sante', 'heniza', 'admin', 'area', 'agendar', 'ficha',
  'renata', 'beleza', 'medicos', 'odonto', 'psicologia', 'fisioterapia',
  'fonoaudiologia', 'terapia-ocupacional', 'nutricao', 'terapias', 'podologia',
  'personal', 'estetica', 'login', 'profissionais', 'cliente', 'clientes',
  'logo', 'favicon', 'robots', 'sitemap', 'manifest', 'sw', 'avaliacao',
  'localiza', 'index', '404', 'www', 'tech', 'cult', 'art', 'educa', 'portal',
  'sonora', 'universidade', 'escola',
]);
// A Renata, primeira cliente, fica em sante.heniza.com/estetica_renata_frenhan
// (endereço fechado pelo Tael, com sublinhados). Os dados dela são os
// legados (cliente_id NULL) e a senha é a dela de sempre: nada migra,
// nada se perde. Só esse endereço pode ter sublinhado.
const RENATA_SLUG = 'estetica_renata_frenhan';
function slugValido(v: unknown): string {
  const slug = clean(v, 48).toLowerCase();
  if (slug === RENATA_SLUG) return slug;
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length >= 3 && !SLUGS_RESERVADOS.has(slug) ? slug : '';
}
type ClienteRow = {
  id: string; nome: string; especialidade: string; cidade: string;
  whatsapp: string; email: string | null; registro: string | null;
  sobre: string | null; slug: string | null; logo: string | null;
  endereco: string | null; instagram: string | null; site: string | null;
  servicos: string | null; password_hash: string | null;
  code_hash: string | null; code_expires_at: string | null;
  code_attempts: number; code_sent_at: string | null; ativo: boolean;
  pagamento_status?: string | null; pagamento_metodo?: string | null;
  pagamento_periodo?: string | null; asaas_invoice_url?: string | null;
  parcelas_pagas?: number | null; documento?: string | null;
};
const CLIENTE_COLS = 'id, nome, especialidade, cidade, whatsapp, email, registro, sobre, slug, logo, endereco, instagram, site, servicos, password_hash, code_hash, code_expires_at, code_attempts, code_sent_at, ativo, pagamento_status, pagamento_metodo, pagamento_periodo, asaas_invoice_url, parcelas_pagas, documento';
function segmentoDoCliente(especialidade: string): string {
  return especialidade === 'estetica' ? 'sante' : segmentoValido(especialidade);
}
function servicosDoCliente(c: Pick<ClienteRow, 'especialidade' | 'servicos'>): string[] {
  const proprios = String(c.servicos || '').split(/[\n;]+/).map((x) => x.trim().slice(0, 80)).filter(Boolean).slice(0, 30);
  return proprios.length ? proprios : servicosDoSegmento(segmentoDoCliente(c.especialidade));
}
function tituloDoCliente(c: Pick<ClienteRow, 'especialidade'>): string {
  return c.especialidade === 'estetica' ? 'Esteticistas · pós-operatório' : (SEGMENTOS[c.especialidade]?.titulo || c.especialidade);
}
// Gate de pagamento (prova real 2026-12-27): cadastro novo nasce
// pendente e só libera agenda/fichas/página/catálogo após o webhook
// confirmar na API do Asaas. Atraso só avisa; estorno/chargeback
// suspende. Renata é piloto ativa, sem cobrança por esta regra.
function clienteLiberado(c: ClienteRow): boolean {
  if (c.slug === RENATA_SLUG) return true;
  const st = String(c.pagamento_status || 'pendente');
  if (st === 'estornado' || st === 'chargeback') return false;
  return st === 'em-dia' || Number(c.parcelas_pagas || 0) > 0;
}
function assinaturaPublica(c: ClienteRow) {
  return {
    status: c.slug === RENATA_SLUG ? 'piloto' : String(c.pagamento_status || 'pendente'),
    liberado: clienteLiberado(c),
    metodo: c.pagamento_metodo || 'pix',
    periodo: c.pagamento_periodo || 'mensal',
    invoiceUrl: c.asaas_invoice_url || '',
    parcelasPagas: Number(c.parcelas_pagas || 0),
    mensalFundador: 49, mesesFundador: 3, mensalNormal: 99,
    anualTotal: 891, anualParcelas: 3, anualParcela: 297,
    pix: 'pix@heniza.com', recebedor: 'Natanael Souza',
    contato: 'contato@heniza.com',
  };
}
function clientePublico(c: ClienteRow) {
  if (!clienteLiberado(c)) {
    // Página pública pendente: sem dados de atendimento.
    return {
      nome: c.nome, especialidade: c.especialidade, titulo: tituloDoCliente(c),
      cidade: '', whatsapp: '', registro: '', sobre: '', slug: c.slug || '',
      endereco: '', instagram: '', site: '', servicos: [] as string[],
      logoUrl: '', url: c.slug ? `https://sante.heniza.com/${c.slug}` : '',
      aguardandoAtivacao: true, precos: {} as Record<string, number>, pagamentoOnline: false,
    };
  }
  return {
    nome: c.nome, especialidade: c.especialidade, titulo: tituloDoCliente(c),
    cidade: c.cidade, whatsapp: c.whatsapp, registro: c.registro || '',
    sobre: c.sobre || '', slug: c.slug || '', endereco: c.endereco || '',
    instagram: c.instagram || '', site: c.site || '',
    servicos: servicosDoCliente(c),
    vitrine: c.slug === RENATA_SLUG ? RENATA_VITRINE : null,
    logoUrl: c.logo && c.slug ? `/api/anamnese?action=logo&slug=${encodeURIComponent(c.slug)}` : '',
    url: c.slug ? `https://sante.heniza.com/${c.slug}` : '',
    precos: {} as Record<string, number>, pagamentoOnline: false,
  };
}

// Vitrine pública da Renata (01/01/2027, Tael autorizou copiar do
// site antigo dela, clini.site/esteticarenata): formação, procedimentos
// com preço/duração, horários, endereço e contato. Criolipólise NÃO
// volta: saiu da vitrine em 27/12/2026 a pedido e segue fora.
const RENATA_VITRINE = {
  formacao: 'Esteticista técnica e graduada em Estética e Cosmética, com pós-graduação em pré e pós-operatórios e mais de 10 anos de experiência clínica.',
  emailContato: 'renatafrenhan@hotmail.com',
  horarios: [
    ['Segunda a sexta', '09:00 – 18:30'],
    ['Sábado e domingo', 'Fechado'],
  ] as [string, string][],
  procedimentos: [
    ['Avaliação', 'R$ 50,00', '30 min'],
    ['Limpeza de pele completa', 'R$ 150,00', '2h'],
    ['Esculpe Detox (massagem manual)', 'R$ 130,00', '1h'],
    ['Drenagem linfática corporal', 'R$ 150,00', '1h 30 min'],
    ['Radiofrequência (por região)', 'R$ 150,00', '1h'],
    ['Vibrocell', 'R$ 130,00', '1h'],
    ['Peeling de diamantes', 'R$ 100,00', '1h'],
    ['Pós-operatório (a partir de R$ 150,00 — consultar antes)', 'R$ 150,00', '1h 30 min'],
    ['Drenagem linfática facial', 'R$ 150,00', '1h'],
    ['Fotobiomodulação (por região)', 'R$ 100,00', '1h'],
    ['Máscara de clorofila e ácido hialurônico', 'R$ 130,00', '1h'],
    ['Máscara de ouro', 'R$ 130,00', '1h'],
    ['Gomagem corporal (esfoliação)', 'R$ 130,00', '1h'],
    ['Revitalização facial', 'R$ 130,00', '1h'],
    ['Depilação buço (com linha)', 'R$ 40,00', '30 min'],
    ['Depilação facial completa (com linha)', 'R$ 100,00', '1h'],
    ['Tratamento para celulites (pacotes)', 'R$ 130,00', '1h'],
    ['Tratamento para flacidez (pacotes)', 'R$ 150,00', '1h'],
    ['Tratamento para acnes (pacotes)', 'R$ 130,00', '1h'],
    ['Taping pós-parto', 'R$ 150,00', '1h'],
    ['Manta térmica (detox corporal)', 'R$ 130,00', '1h'],
    ['Taping linfático (por região — consultar valores)', 'R$ 100,00', '1h'],
  ] as [string, string, string][],
};
function renataCliente(): ClienteRow {
  // id nulo de propósito: agenda e fichas dela seguem cliente_id NULL,
  // do mesmo jeito que sempre foram gravadas.
  return {
    id: null as unknown as string, nome: 'Estética Renata Frenhan',
    especialidade: 'estetica', cidade: 'Caraguatatuba/SP', whatsapp: '(12) 99668-9801',
    email: RENATA_EMAIL, registro: null,
    sobre: 'Oferecemos tratamentos personalizados, com profissionalismo, dedicação e atenção a cada detalhe, para valorizar sua beleza, fortalecer sua autoestima e promover seu bem-estar. Aqui você não encontra protocolos engessados nem métodos agressivos: cada atendimento é planejado de forma única — respeitando sua pele, seu corpo, sua rotina e o que você realmente busca.',
    slug: RENATA_SLUG, logo: null, endereco: 'Avenida Pernambuco, 316, Jardim Primavera, Caraguatatuba/SP, 11660-640',
    instagram: 'estetica.renatafrenhan', site: null, servicos: 'Facial\nCorporal\nPós-operatório facial\nPós-operatório corporal\nAvaliação\nOutro',
    password_hash: null, code_hash: null, code_expires_at: null,
    code_attempts: 0, code_sent_at: null, ativo: true,
    pagamento_status: 'piloto', parcelas_pagas: 0,
  };
}
async function getClienteBySlug(slug: string): Promise<ClienteRow | null | undefined> {
  if (slug === RENATA_SLUG) return renataCliente();
  const r = await query(`SELECT ${CLIENTE_COLS} FROM renata_anamnese_profissionais WHERE slug = $1 LIMIT 1`, [slug]);
  if (!r) return undefined;
  return (r.rows[0] as ClienteRow) || null;
}
function logoValida(v: unknown): string | null {
  const logo = String(v || '');
  if (!logo) return '';
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(logo) || logo.length > 900_000) return null;
  return logo;
}
function siteValido(v: unknown): string | null {
  let site = clean(v, 200);
  if (!site) return '';
  if (!/^https?:\/\//i.test(site)) site = 'https://' + site;
  try {
    const u = new URL(site);
    if (!['http:', 'https:'].includes(u.protocol) || !u.hostname.includes('.')) return null;
    return u.toString().slice(0, 200);
  } catch { return null; }
}
function instagramValido(v: unknown): string {
  return clean(v, 80).replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/\/.*$/, '').replace(/[^a-zA-Z0-9._]/g, '').slice(0, 40);
}
type AuthContext = { kind: 'renata' } | { kind: 'cliente'; cliente: ClienteRow };
async function authContext(req: VercelRequest): Promise<{ status: 'ok'; ctx: AuthContext } | { status: 'bad' | 'unset' | 'db' }> {
  if (req.headers['x-sante-cliente'] && !slugValido(req.headers['x-sante-cliente'])) return { status: 'bad' };
  const slug = slugValido(req.headers['x-sante-cliente']);
  if (slug && slug !== RENATA_SLUG) {
    if (!(await ensureSchema())) return { status: 'db' };
    const cliente = await getClienteBySlug(slug);
    if (cliente === undefined) return { status: 'db' };
    if (!cliente?.password_hash) return { status: 'bad' };
    const given = String(req.headers['x-anamnese-password'] || '');
    return given && verifyPassword(given, cliente.password_hash)
      ? { status: 'ok', ctx: { kind: 'cliente', cliente } }
      : { status: 'bad' };
  }
  const legacy = await adminOk(req);
  return legacy === 'ok' ? { status: 'ok', ctx: { kind: 'renata' } } : { status: legacy };
}
async function requireAuth(req: VercelRequest, res: VercelResponse): Promise<AuthContext | null> {
  const auth = await authContext(req);
  if (auth.status === 'ok') return auth.ctx;
  if (auth.status === 'db') res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
  else if (auth.status === 'unset') res.status(503).json({ ok: false, error: 'Primeiro acesso: peça o código por e-mail e crie sua senha nesta tela.' });
  else res.status(401).json({ ok: false, error: 'Senha incorreta.' });
  return null;
}
function requireLiberado(ctx: AuthContext, res: VercelResponse): boolean {
  if (ctx.kind === 'renata' || clienteLiberado(ctx.cliente)) return true;
  res.status(403).json({ ok: false, codigo: 'pagamento-pendente',
    error: 'Assinatura aguardando pagamento: agenda e fichas liberam após a confirmação do pagamento. Toque em Assinatura, no topo da sua área, para pagar.' });
  return false;
}
function clienteIdDoContexto(ctx: AuthContext): string | null {
  return ctx.kind === 'cliente' ? ctx.cliente.id : null;
}
async function fichaDoContexto(id: string, ctx: AuthContext) {
  const clienteId = clienteIdDoContexto(ctx);
  return query(
    clienteId
      ? 'SELECT id FROM renata_anamnese WHERE id = $1 AND cliente_id = $2'
      : 'SELECT id FROM renata_anamnese WHERE id = $1 AND cliente_id IS NULL',
    clienteId ? [id, clienteId] : [id],
  );
}
function agendaRowDoCliente(base: AgendaRow, c: ClienteRow): AgendaRow {
  return { ...base, cliente_id: c.id, cliente_nome: c.nome, cliente_slug: c.slug, cliente_email: c.email, cliente_whatsapp: c.whatsapp };
}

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


// Senha da cliente Santé: código de 6 dígitos para o e-mail dela,
// igual ao primeiro acesso da Renata, mas por endereço (slug).
async function clienteAuthHandler(req: VercelRequest, res: VercelResponse, body: Record<string, unknown>) {
  const action = clean(body.action, 40);
  const slug = slugValido(body.cliente || body.slug);
  if (!slug) return res.status(400).json({ ok: false, error: 'Endereço inválido.' });
  // Renata: código e senha são os de sempre (e-mail dela), só muda o endereço.
  if (slug === RENATA_SLUG) {
    return authHandler(req, res, { ...body, action: action === 'request-cliente-code' ? 'request-code' : 'set-password' });
  }
  if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento. Tente de novo em alguns minutos.' });
  const cliente = await getClienteBySlug(slug);
  if (cliente === undefined) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
  if (!cliente) return res.status(404).json({ ok: false, error: 'Endereço não encontrado.' });
  const email = String(cliente.email || '').trim().toLowerCase();
  if (!emailValido(email)) return res.status(400).json({ ok: false, error: 'Este endereço não tem e-mail de recuperação cadastrado.' });

  if (action === 'request-cliente-code') {
    if (rateLimited(req, 5, 15 * 60 * 1000, 'codigo-cliente')) return res.status(429).json({ ok: false, error: 'Muitos códigos pedidos. Aguarde alguns minutos e tente de novo.' });
    if (cliente.code_sent_at && Date.now() - new Date(cliente.code_sent_at).getTime() < 60_000) {
      return res.status(429).json({ ok: false, error: 'Código já enviado há pouco. Confira seu e-mail (e o spam) ou aguarde 1 minuto para pedir outro.' });
    }
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
    const r = await query(
      `UPDATE renata_anamnese_profissionais
       SET code_hash = $1, code_expires_at = now() + interval '10 minutes',
           code_attempts = 0, code_sent_at = now(), updated_at = now()
       WHERE id = $2`,
      [codeHashFor(email, code), cliente.id],
    );
    if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível gerar o código agora. Tente de novo.' });
    const sent = await sendEmailTo(
      email,
      `Seu código de acesso — ${cliente.nome}`,
      `Olá!\n\nSeu código para criar (ou redefinir) a senha da sua área em https://sante.heniza.com/${slug}?area=1 é: ${code}\n\nEle vale por 10 minutos.\n\nSe você não pediu este código, ignore este e-mail — ninguém entra sem ele.\n\n${cliente.nome} · HENIZA Santé`,
      cliente.nome,
    );
    if (!sent) return res.status(503).json({ ok: false, error: 'Não foi possível enviar o e-mail com o código agora. Tente de novo em alguns minutos.' });
    return res.status(200).json({ ok: true, emailMasked: emailMaskedFor(email), message: `Código enviado para ${emailMaskedFor(email)}. Vale por 10 minutos.` });
  }

  if (action === 'set-cliente-password') {
    if (rateLimited(req, 10, 15 * 60 * 1000, 'senha-cliente')) return res.status(429).json({ ok: false, error: 'Muitas tentativas. Aguarde alguns minutos.' });
    const code = clean(body.code, 10);
    const password = String(body.password || '');
    if (!/^\d{6}$/.test(code)) return res.status(400).json({ ok: false, error: 'Digite o código de 6 dígitos que chegou no seu e-mail.' });
    if (password.length < 8) return res.status(400).json({ ok: false, error: 'Crie uma senha com pelo menos 8 caracteres.' });
    if (password.length > 200) return res.status(400).json({ ok: false, error: 'Senha longa demais.' });
    if (!cliente.code_hash || !cliente.code_expires_at) return res.status(400).json({ ok: false, error: 'Nenhum código ativo. Toque em enviar código primeiro.' });
    if (new Date(cliente.code_expires_at).getTime() < Date.now()) return res.status(400).json({ ok: false, error: 'O código venceu (10 minutos). Peça um código novo.' });
    if (cliente.code_attempts >= 5) return res.status(429).json({ ok: false, error: 'Muitas tentativas com este código. Peça um código novo.' });
    const given = Buffer.from(codeHashFor(email, code));
    const stored = Buffer.from(cliente.code_hash);
    if (given.length !== stored.length || !crypto.timingSafeEqual(given, stored)) {
      await query('UPDATE renata_anamnese_profissionais SET code_attempts = code_attempts + 1, updated_at = now() WHERE id = $1', [cliente.id]);
      return res.status(401).json({ ok: false, error: 'Código incorreto. Confira o e-mail e tente de novo.' });
    }
    const r = await query(
      `UPDATE renata_anamnese_profissionais
       SET password_hash = $1, code_hash = NULL, code_expires_at = NULL,
           code_attempts = 0, updated_at = now()
       WHERE id = $2`,
      [hashPassword(password), cliente.id],
    );
    if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível salvar a senha agora. Tente de novo.' });
    return res.status(200).json({ ok: true, message: 'Senha criada! Agora é só entrar com ela.' });
  }

  return res.status(400).json({ ok: false, error: 'Ação desconhecida.' });
}

// --- Agente de estética (Santé Clínica) ---
// Um campo só, só na área da profissional (senha dela): ela escreve a
// dúvida (dela ou da cliente) e o agente devolve um rascunho em linguagem
// simples para Aprovar / Ajustar / Recusar. Nada é enviado à cliente pelo
// agente: quem aprova, copia e envia é a profissional. Sem diagnosticar,
// sem prescrever remédio/dose e sem prometer resultado. Sem IA (sem chave,
// cota ou erro), responde da base local abaixo, rotulado "sem IA".
// A pergunta não é guardada no banco; CPF/telefone/e-mail são mascarados
// antes de qualquer chamada de IA.
function semAcento(v: string): string {
  return v.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}
function mascararDadosPessoais(v: string): string {
  return v
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[e-mail]')
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '[CPF]')
    .replace(/(\+?55[\s-]?)?(\(?\d{2}\)?[\s-]?)?9?\d{4}[\s-]?\d{4}\b/g, '[telefone]');
}
type RespostaAgente = { resposta: string; pontosAtencao: string[]; precisaAvaliacao: boolean };
const BASE_LOCAL: { termos: string[]; r: RespostaAgente }[] = [
  {
    termos: ['falta de ar', 'dor no peito', 'desmaio', 'febre', 'pus', 'secrecao', 'vermelhidao aumentando', 'dor forte', 'inchaco na perna', 'sangramento'],
    r: {
      resposta: 'Olá! Pelo que você contou, isso precisa de atendimento médico agora, não dá para esperar a próxima sessão de estética. Se houver falta de ar, dor no peito ou desmaio, ligue 192 (SAMU) ou vá ao pronto-socorro. Depois que estiver bem e liberada pelo médico, a gente retoma o cuidado estético com segurança.',
      pontosAtencao: ['Sinal de alerta relatado: não tratar na estética antes de avaliação médica.', 'Registrar o relato e a orientação dada no histórico da cliente.'],
      precisaAvaliacao: true,
    },
  },
  {
    termos: ['criolipolise', 'crio', 'congelamento de gordura'],
    r: {
      resposta: 'Olá! A criolipólise usa frio controlado numa área de gordura localizada. Não é tratamento para emagrecer e o resultado varia de pessoa para pessoa, sem promessa de medida. Antes, a gente faz a triagem da ficha: algumas condições de saúde, sensibilidade ao frio, hérnia, ferida ou cirurgia recente na área podem impedir ou adiar. Depois da sessão pode haver vermelhidão, dormência e sensibilidade por alguns dias. Quer que eu agende uma avaliação para ver se é indicada para você?',
      pontosAtencao: ['Conferir contraindicações do frio na ficha de criolipólise antes de confirmar.', 'Não prometer redução de medida nem número de sessões sem avaliar.'],
      precisaAvaliacao: true,
    },
  },
  {
    termos: ['protetor solar', 'fps', 'filtro solar'],
    r: {
      resposta: 'Olá! O protetor solar é o passo mais importante da rotina: use pela manhã, em quantidade generosa no rosto e no pescoço, e reaplique se suar, molhar ou ficar muito tempo no sol. FPS 30 ou mais, de preferência com proteção UVA, costuma atender a maioria das pessoas; quem tem mancha ou pele muito sensível geralmente se beneficia de FPS 50 ou mais. Ele não substitui chapéu e sombra nos horários de sol forte.',
      pontosAtencao: ['Perguntar marca e FPS que ela já usa (campo novo da ficha facial).', 'Se houver mancha em tratamento, reforçar reaplicação.'],
      precisaAvaliacao: false,
    },
  },
  {
    termos: ['mancha', 'melasma', 'hiperpigmentacao'],
    r: {
      resposta: 'Olá! Mancha na pele tem várias causas e só avaliando pessoalmente dá para entender a sua — não dá para fechar diagnóstico por mensagem. O que ajuda desde já: protetor solar todo dia com reaplicação, evitar sol forte e não usar clareador ou ácido por conta própria, porque pode irritar e piorar a mancha. Na avaliação a gente vê o tipo de pele, o histórico e monta o cuidado certo, sem promessa de apagar a mancha.',
      pontosAtencao: ['Não diagnosticar melasma por mensagem.', 'Checar uso de ácidos/clareadores e exposição ao sol na anamnese.'],
      precisaAvaliacao: true,
    },
  },
  {
    termos: ['acne', 'espinha', 'cravo', 'oleosidade'],
    r: {
      resposta: 'Olá! Espinha e cravo melhoram com rotina simples e constância: limpeza suave, hidratação leve e protetor solar que não pese na pele. Evite espremer, porque pode inflamar e deixar marca. Se houver dor, nódulos, pus ou marca ficando, o certo é avaliar pessoalmente — e, em alguns casos, procurar dermatologista, porque estética não substitui tratamento médico.',
      pontosAtencao: ['Não indicar antibiótico, isotretinoína ou dose de nenhum remédio.', 'Se usa ácido ou tratamento dermatológico, conferir antes de procedimento facial.'],
      precisaAvaliacao: true,
    },
  },
  {
    termos: ['limpeza de pele'],
    r: {
      resposta: 'Olá! A limpeza de pele remove impurezas e cravos e deixa a pele preparada para os cuidados seguintes. Na sessão pode haver leve vermelhidão passageira. Depois, evite sol forte, maquiagem pesada no mesmo dia e produtos com ácido até a pele acalmar; protetor solar é obrigatório. Se você usa algum tratamento dermatológico ou tem alergia, me conte antes para a gente adaptar.',
      pontosAtencao: ['Conferir alergias e tratamentos dermatológicos em uso.', 'Orientar fotoproteção no pós.'],
      precisaAvaliacao: false,
    },
  },
  {
    termos: ['peeling', 'microagulhamento', 'acido', 'retinol', 'vitamina c'],
    r: {
      resposta: 'Olá! Ácidos, peeling e microagulhamento podem ajudar em textura e viço, mas também irritam se forem fortes demais para a sua pele ou usados junto sem orientação. Não comece nem combine esses produtos por conta própria: na avaliação a gente vê sua pele, o que você já usa e monta a ordem e a frequência com segurança. Protetor solar todo dia é parte do tratamento, não opcional.',
      pontosAtencao: ['Não prescrever concentração/frequência de ácido por mensagem.', 'Listar produtos em uso (nome, marca e foto na ficha) antes de decidir.'],
      precisaAvaliacao: true,
    },
  },
  {
    termos: ['drenagem', 'pos-operatorio', 'pos operatorio', 'cirurgia', 'lipo', 'abdominoplastia', 'fibrose', 'seroma'],
    r: {
      resposta: 'Olá! No pós-operatório, o cuidado estético (como drenagem) só começa com a liberação do seu cirurgião e respeitando o tempo de cicatrização. Inchaço e roxos fazem parte do começo, mas febre, dor que aumenta, secreção, abertura de ponto ou falta de ar são sinais para procurar o médico na hora. Me envie a liberação e a data da cirurgia que eu organizo o plano com segurança, sem promessa de resultado.',
      pontosAtencao: ['Exigir liberação médica registrada (campo da ficha pós-operatório).', 'Sinais de alerta: encaminhar ao cirurgião/SAMU, não tratar na estética.'],
      precisaAvaliacao: true,
    },
  },
  {
    termos: ['gestante', 'gravida', 'amamentando', 'gravidez'],
    r: {
      resposta: 'Olá! Na gravidez e na amamentação, vários procedimentos e produtos precisam ser evitados ou adaptados, então a gente só decide depois de avaliar e, quando necessário, com liberação do seu médico. Não use ácido, clareador ou aparelho por conta própria nesse período. Me conte de quantas semanas você está (ou a idade do bebê) que eu te digo o que pode ser feito com segurança.',
      pontosAtencao: ['Não liberar procedimento para gestante sem avaliação e, se preciso, liberação médica.', 'Conferir o campo gravidez/amamentação da anamnese.'],
      precisaAvaliacao: true,
    },
  },
  {
    termos: ['anticoagulante', 'diabetes', 'marcapasso', 'implante', 'protese', 'trombose', 'queloide'],
    r: {
      resposta: 'Olá! Com essa condição de saúde, a escolha do procedimento precisa ser individual: alguns aparelhos e técnicas podem ser contraindicados ou precisar de liberação médica. Não suspenda nenhum remédio por conta própria para fazer estética. Preencha a ficha de anamnese com calma e, na avaliação, a gente decide junto o que é seguro para você.',
      pontosAtencao: ['Nunca orientar suspender anticoagulante/remédio.', 'Pedir liberação médica quando a técnica exigir.'],
      precisaAvaliacao: true,
    },
  },
  {
    termos: ['alergia', 'coceira', 'ardencia', 'irritacao', 'vermelhidao'],
    r: {
      resposta: 'Olá! Se a pele ardeu, coçou ou ficou vermelha depois de um produto, pare de usar esse produto e não teste outro por cima até a pele acalmar. Compressa fria e hidratação simples costumam aliviar irritação leve. Se houver inchaço nos lábios/olhos, bolha, dor ou falta de ar, procure atendimento médico na hora. Me conte qual produto foi (nome e marca, foto se tiver) para registrarmos na sua ficha.',
      pontosAtencao: ['Registrar alergia/reação na ficha com produto e marca.', 'Inchaço de lábios/olhos ou falta de ar: urgência médica.'],
      precisaAvaliacao: true,
    },
  },
  {
    termos: ['preco', 'valor', 'quanto custa', 'quantas sessoes', 'pacote', 'desconto'],
    r: {
      resposta: 'Olá! O valor e o número de sessões dependem da avaliação: área, condição da pele/corpo e objetivo mudam o plano, e eu não quero te passar um número que depois não se confirme. Na avaliação eu te mostro as opções, o que cada uma faz e o investimento, sem compromisso e sem promessa de resultado. Quer que eu veja um horário para você?',
      pontosAtencao: ['Agente não inventa preço, pacote nem desconto: quem fecha valor é a profissional.', 'Oferecer agendamento pelo link ?agendar=1.'],
      precisaAvaliacao: true,
    },
  },
  {
    termos: ['laser', 'depilacao', 'radiofrequencia', 'ultrassom', 'gordura localizada', 'celulite', 'flacidez', 'carboxiterapia'],
    r: {
      resposta: 'Olá! Esse tipo de tecnologia pode ajudar no objetivo que você procura, mas a indicação depende da avaliação: tipo de pele/corpo, histórico de saúde, implantes, remédios em uso e expectativa realista. Resultado varia de pessoa para pessoa e nenhum procedimento sério promete medida ou prazo garantido. Na avaliação eu explico como funciona, cuidados antes/depois e se é o caminho certo para você.',
      pontosAtencao: ['Conferir contraindicações de aparelho (implante, marcapasso, gravidez) na anamnese.', 'Sem promessa de medida, prazo ou eliminação.'],
      precisaAvaliacao: true,
    },
  },
  {
    termos: ['hidratacao', 'rotina', 'skincare', 'sabonete', 'tonico', 'serum'],
    r: {
      resposta: 'Olá! Rotina boa é rotina simples que você consegue manter: limpar com suavidade, hidratar e proteger do sol de manhã; à noite, limpar e hidratar. Produto novo entra um de cada vez, observando a pele por alguns dias. Se arder, coçar ou descamar muito, pare e me conte. Na avaliação eu monto a ordem com os produtos que você já tem — traga nome e marca, ou foto deles.',
      pontosAtencao: ['Aproveitar nome/marca/foto dos produtos da ficha facial.', 'Um produto novo por vez; irritação é sinal para pausar.'],
      precisaAvaliacao: false,
    },
  },
];
function respostaLocal(pergunta: string): RespostaAgente {
  const q = semAcento(pergunta);
  for (const item of BASE_LOCAL) {
    if (item.termos.some((t) => q.includes(t))) return item.r;
  }
  return {
    resposta: 'Olá! Boa pergunta. Para responder certo, preciso avaliar pessoalmente: o mesmo sintoma ou objetivo pode ter causas e caminhos diferentes em cada pessoa, e eu não quero te orientar no escuro nem prometer resultado. Me conte um pouco mais (desde quando, o que você já usa/faz e se tem alguma condição de saúde ou alergia) ou agende uma avaliação que eu te explico tudo com calma.',
    pontosAtencao: ['Sem cobertura na base local: resposta genérica segura, sem diagnóstico.', 'Pedir contexto e oferecer avaliação; não inventar conduta.'],
    precisaAvaliacao: true,
  };
}
const PROMESSA_PROIBIDA = /garant\w+ (o )?resultado|resultado garantido|vai eliminar|elimina (a|o|de vez)|cura(r|ndo)?\b|100%|sem risco nenhum/i;
async function respostaComIA(pergunta: string): Promise<RespostaAgente | null> {
  const ai = getGenAIClient();
  if (!ai) return null;
  const prompt = [
    'Você é o agente especialista em estética da Santé Clínica (HENIZA), ajudando a profissional de estética a responder dúvidas.',
    'Escreva um RASCUNHO de resposta para a cliente, em português simples e acolhedor, pronto para a profissional aprovar, ajustar ou recusar. Nada é enviado automaticamente.',
    'Regras que não podem ser quebradas:',
    '- Não diagnostique: nada de afirmar o que a pessoa tem. Diga que só avaliando pessoalmente dá para saber, quando for o caso.',
    '- Não prescreva remédio, dose, concentração de ácido nem suspenda medicamento.',
    '- Não prometa resultado, medida, prazo, cura ou eliminação. Resultado varia de pessoa para pessoa.',
    '- Não invente preço, pacote, desconto, horário, marca de produto nem credencial da profissional.',
    '- Sinais de alerta (falta de ar, dor no peito, febre, secreção, dor forte, inchaço em uma perna, sangramento): oriente atendimento médico agora / SAMU 192.',
    '- Gestação, amamentação, anticoagulante, diabetes, marcapasso, implante, trombose, queloide: trate como avaliação individual e possível liberação médica.',
    '- Resposta curta: no máximo 3 parágrafos curtos, linguagem de conversa, sem juridiquês.',
    'Responda SOMENTE em JSON: {"resposta":"...","pontosAtencao":["só para a profissional conferir, não vai para a cliente"],"precisaAvaliacao":true|false}',
    '',
    'Dúvida (dados pessoais já mascarados): ' + pergunta,
  ].join('\n');
  for (const model of GEMINI_MODELS) {
    try {
      const response: any = await withTimeout(
        ai.models.generateContent({
          model,
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          config: { responseMimeType: 'application/json', temperature: 0.2 },
        }),
        20_000,
      );
      const parsed = extractJson(String(response?.text || ''));
      const resposta = clean(parsed?.resposta, 1600);
      if (!resposta || PROMESSA_PROIBIDA.test(resposta)) return null;
      const pontos = Array.isArray(parsed?.pontosAtencao)
        ? (parsed!.pontosAtencao as unknown[]).map((x) => clean(x, 240)).filter(Boolean).slice(0, 4)
        : [];
      return { resposta, pontosAtencao: pontos, precisaAvaliacao: parsed?.precisaAvaliacao !== false };
    } catch (err) {
      if (isQuotaError(err)) return null; // cota: não queimar o segundo modelo
    }
  }
  return null;
}

/* ---------------- Cobrança automática HENIZA Santé (Asaas) ----------------
 * Pedido do Tael (2026-12-27): desde o início, opção de pagamento no
 * cartão ou no Pix, ambos com cobrança automática; preço R$ 49/mês
 * nos 3 primeiros meses e depois o valor normal R$ 99/mês; opção
 * anual com 25% de desconto sobre 12 x R$ 99 (= R$ 891), dividida
 * em 3x de R$ 297. Mesma conta/chave Asaas já integrada na HENIZA
 * (EDUCA): ASAAS_API_KEY só no servidor; sem chave, nada de cobrança
 * automática é prometido e cai no Pix manual com comprovante para
 * contato@heniza.com. Nenhum dado de cartão passa pela HENIZA: a
 * pessoa paga na fatura hospedada do Asaas. Mensal = assinatura
 * Asaas (Pix ou cartão) de R$ 49; quando a 3ª mensalidade confirma
 * no webhook, a assinatura sobe para R$ 99 nas cobranças seguintes.
 * Anual = cobrança parcelada em 3x (Pix ou cartão). Webhook próprio
 * da Santé, token derivado da chave, pagamento conferido de volta
 * na API do Asaas antes de marcar em dia — nunca libera no escuro.
 * pix@heniza.com é somente a chave Pix; contato é contato@heniza.com.
 */
const SANTE_MENSAL_FUNDADOR_CENTS = 4900;
const SANTE_MESES_FUNDADOR = 3;
const SANTE_MENSAL_NORMAL_CENTS = 9900;
const SANTE_ANUAL_TOTAL_CENTS = Math.round(12 * SANTE_MENSAL_NORMAL_CENTS * 0.75); // 89100
const SANTE_ANUAL_PARCELAS = 3;
const SANTE_ASAAS_WEBHOOK_URL = 'https://sante.heniza.com/api/anamnese';
const SANTE_ASAAS_EVENTS = [
  'PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED', 'PAYMENT_OVERDUE',
  'PAYMENT_REFUNDED', 'PAYMENT_PARTIALLY_REFUNDED',
  'PAYMENT_CHARGEBACK_REQUESTED', 'PAYMENT_CREDIT_CARD_CAPTURE_REFUSED',
];
function santeAsaasApiKey(): string {
  return String(process.env.ASAAS_API_KEY || '').trim();
}
function santeAsaasBase(): string {
  return santeAsaasApiKey().includes('_hmlg_')
    ? 'https://api-sandbox.asaas.com/v3'
    : 'https://api.asaas.com/v3';
}
function santeAsaasWebhookToken(): string {
  const explicit = String(process.env.ASAAS_SANTE_WEBHOOK_TOKEN || '').trim();
  if (explicit) return explicit;
  return crypto.createHash('sha256')
    .update(`heniza-sante-asaas-webhook:${santeAsaasApiKey()}`).digest('hex');
}
async function santeAsaasFetch(path: string, init: { method?: string; body?: unknown } = {}) {
  const res = await fetch(`${santeAsaasBase()}${path}`, {
    method: init.method || 'GET',
    headers: {
      access_token: santeAsaasApiKey(),
      'User-Agent': 'HENIZA-SANTE',
      'Content-Type': 'application/json',
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  return { ok: res.ok, status: res.status, json };
}
let santeAsaasWebhookReady = false;
async function ensureSanteAsaasWebhook(): Promise<boolean> {
  if (santeAsaasWebhookReady) return true;
  const list = await santeAsaasFetch('/webhooks?limit=100');
  const data = (list.json?.data || []) as Record<string, unknown>[];
  if (list.ok && data.some((w) => String(w.url || '') === SANTE_ASAAS_WEBHOOK_URL)) {
    santeAsaasWebhookReady = true;
    return true;
  }
  const created = await santeAsaasFetch('/webhooks', {
    method: 'POST',
    body: {
      name: 'HENIZA Santé',
      url: SANTE_ASAAS_WEBHOOK_URL,
      email: 'contato@heniza.com',
      enabled: true,
      interrupted: false,
      apiVersion: 3,
      authToken: santeAsaasWebhookToken(),
      sendType: 'SEQUENTIALLY',
      events: SANTE_ASAAS_EVENTS,
    },
  });
  if (!created.ok) {
    console.error('[sante] asaas webhook', created.status,
      JSON.stringify(created.json || {}).slice(0, 300));
    return false;
  }
  santeAsaasWebhookReady = true;
  return true;
}
type SanteCobranca = {
  ok: boolean; invoiceUrl?: string; subscriptionId?: string;
  customerId?: string; motivo?: string;
};
async function criarCobrancaSante(
  cliente: { id: string; nome: string; email: string; whatsapp: string; documento: string; slug: string },
  metodo: 'pix' | 'cartao', periodo: 'mensal' | 'anual',
): Promise<SanteCobranca> {
  if (!santeAsaasApiKey()) return { ok: false, motivo: 'sem-chave' };
  if (!(await ensureSanteAsaasWebhook())) return { ok: false, motivo: 'webhook' };
  const billingType = metodo === 'cartao' ? 'CREDIT_CARD' : 'PIX';
  const customer = await santeAsaasFetch('/customers', {
    method: 'POST',
    body: {
      name: cliente.nome, email: cliente.email, cpfCnpj: cliente.documento,
      mobilePhone: cliente.whatsapp.replace(/\D/g, ''),
      externalReference: cliente.id,
    },
  });
  const customerId = String(customer.json?.id || '');
  if (!customer.ok || !customerId) {
    console.error('[sante] asaas customer', customer.status,
      JSON.stringify(customer.json || {}).slice(0, 300));
    return { ok: false, motivo: 'cliente' };
  }
  const vencimento = new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 10);
  let subscriptionId = '';
  let invoiceUrl = '';
  if (periodo === 'mensal') {
    const sub = await santeAsaasFetch('/subscriptions', {
      method: 'POST',
      body: {
        customer: customerId, billingType,
        value: SANTE_MENSAL_FUNDADOR_CENTS / 100,
        nextDueDate: vencimento, cycle: 'MONTHLY',
        description: 'HENIZA Santé — Plano Fundador: R$ 49/mês nos 3 primeiros meses, depois R$ 99/mês',
        externalReference: cliente.id,
      },
    });
    subscriptionId = String(sub.json?.id || '');
    if (!sub.ok || !subscriptionId) {
      console.error('[sante] asaas subscription', sub.status,
        JSON.stringify(sub.json || {}).slice(0, 300));
      return { ok: false, motivo: 'assinatura', customerId };
    }
    const pays = await santeAsaasFetch(
      `/payments?subscription=${encodeURIComponent(subscriptionId)}&limit=1`);
    const first = ((pays.json?.data || []) as Record<string, unknown>[])[0];
    invoiceUrl = String(first?.invoiceUrl || '');
  } else {
    const pay = await santeAsaasFetch('/payments', {
      method: 'POST',
      body: {
        customer: customerId, billingType,
        installmentCount: SANTE_ANUAL_PARCELAS,
        totalValue: SANTE_ANUAL_TOTAL_CENTS / 100,
        dueDate: vencimento,
        description: 'HENIZA Santé — Plano Anual com 25% de desconto: 3x de R$ 297 (12 meses)',
        externalReference: cliente.id,
        callback: {
          successUrl: `https://sante.heniza.com/${cliente.slug}`,
          autoRedirect: true,
        },
      },
    });
    invoiceUrl = String(pay.json?.invoiceUrl || '');
    if (!pay.ok || !invoiceUrl) {
      console.error('[sante] asaas annual payment', pay.status,
        JSON.stringify(pay.json || {}).slice(0, 300));
      return { ok: false, motivo: 'anual', customerId };
    }
  }
  await query(
    `UPDATE renata_anamnese_profissionais
        SET pagamento_metodo = $2, pagamento_periodo = $3,
            asaas_customer_id = $4, asaas_subscription_id = $5,
            asaas_invoice_url = $6, pagamento_status = 'aguardando-pagamento',
            updated_at = now()
      WHERE id = $1`,
    [cliente.id, metodo, periodo, customerId, subscriptionId || null, invoiceUrl || null],
  );
  return { ok: true, invoiceUrl, subscriptionId, customerId };
}
async function handleSanteAsaasWebhook(req: VercelRequest, res: VercelResponse, body: Record<string, unknown>) {
  const header = req.headers['asaas-access-token'];
  const received = Buffer.from(String(Array.isArray(header) ? header[0] : header || ''));
  const expected = Buffer.from(santeAsaasWebhookToken());
  if (!santeAsaasApiKey() || received.length !== expected.length ||
      !crypto.timingSafeEqual(received, expected)) {
    return res.status(401).json({ ok: false, error: 'Não autorizado.' });
  }
  const event = String(body.event || '');
  const paymentBody = (body.payment || {}) as Record<string, unknown>;
  const paymentId = String(paymentBody.id || '');
  if (!paymentId || !(await ensureSchema())) {
    return res.status(200).json({ ok: true, ignorado: true });
  }
  // Confere de volta na API: o corpo do webhook sozinho não libera nada.
  // Se a API falhar, responde 503 para o Asaas reenviar depois — nunca
  // ativa, suspende ou conta parcela só pelo corpo recebido.
  const check = await santeAsaasFetch(`/payments/${encodeURIComponent(paymentId)}`);
  if (!check.ok || !check.json || String(check.json.id || '') !== paymentId) {
    console.error('[sante] asaas webhook check', check.status, paymentId);
    return res.status(503).json({ ok: false, error: 'Não foi possível conferir o pagamento agora.' });
  }
  const p = check.json;
  const subscriptionId = String(p.subscription || '');
  const externalReference = String(p.externalReference || '');
  const found = await query(
    `SELECT id, nome, email, slug, pagamento_periodo, pagamento_metodo,
            asaas_subscription_id, parcelas_pagas, ativo
       FROM renata_anamnese_profissionais
      WHERE ($1 <> '' AND asaas_subscription_id = $1) OR id = $2
      LIMIT 1`,
    [subscriptionId, externalReference],
  );
  const cliente = found?.rows[0] as {
    id: string; nome: string; email: string | null; slug: string | null;
    pagamento_periodo: string | null; pagamento_metodo: string | null;
    asaas_subscription_id: string | null; parcelas_pagas: number; ativo: boolean;
  } | undefined;
  if (!cliente) return res.status(200).json({ ok: true, ignorado: true });
  const valorCents = typeof p.value === 'number' ? Math.round(p.value * 100) : 0;
  const esperado = cliente.pagamento_periodo === 'anual'
    ? [Math.round(SANTE_ANUAL_TOTAL_CENTS / SANTE_ANUAL_PARCELAS)]
    : [SANTE_MENSAL_FUNDADOR_CENTS, SANTE_MENSAL_NORMAL_CENTS];
  const valorOk = esperado.some((v) => Math.abs(v - valorCents) <= 1);
  const valorLabel = `R$ ${(valorCents / 100).toFixed(2).replace('.', ',')}`;
  if ((event === 'PAYMENT_CONFIRMED' || event === 'PAYMENT_RECEIVED') && valorOk) {
    const inserted = await query(
      `INSERT INTO renata_anamnese_pagamentos (payment_id, cliente_id, valor_cents, evento)
       VALUES ($1,$2,$3,$4) ON CONFLICT (payment_id) DO NOTHING RETURNING payment_id`,
      [paymentId, cliente.id, valorCents, event],
    );
    if (inserted?.rows.length) {
      const pagas = Number(cliente.parcelas_pagas || 0) + 1;
      await query(
        `UPDATE renata_anamnese_profissionais
            SET parcelas_pagas = $2, pagamento_status = 'em-dia', ativo = true,
                updated_at = now()
          WHERE id = $1`,
        [cliente.id, pagas],
      );
      // 3 primeiros meses a R$ 49: confirmada a 3ª, a assinatura sobe
      // para o valor normal de R$ 99 nas cobranças seguintes.
      if (cliente.pagamento_periodo !== 'anual' && pagas === SANTE_MESES_FUNDADOR &&
          cliente.asaas_subscription_id) {
        const upd = await santeAsaasFetch(
          `/subscriptions/${encodeURIComponent(cliente.asaas_subscription_id)}`,
          { method: 'PUT', body: {
            value: SANTE_MENSAL_NORMAL_CENTS / 100, updatePendingPayments: true,
          } });
        if (!upd.ok) console.error('[sante] asaas subscription update', upd.status,
          JSON.stringify(upd.json || {}).slice(0, 300));
      }
      const proxima = cliente.pagamento_periodo === 'anual'
        ? (pagas >= SANTE_ANUAL_PARCELAS
          ? 'As 3 parcelas do plano anual estão pagas: 12 meses garantidos.'
          : `Parcela ${pagas} de ${SANTE_ANUAL_PARCELAS} do plano anual paga; as próximas são cobradas automaticamente no mesmo meio.`)
        : (pagas < SANTE_MESES_FUNDADOR
          ? `Mensalidade ${pagas} de ${SANTE_MESES_FUNDADOR} a R$ 49,00 paga; a cobrança seguinte é automática no mesmo meio.`
          : 'A partir da próxima mensalidade vale o valor normal de R$ 99,00/mês, com cobrança automática no mesmo meio.');
      if (cliente.email) await sendEmailTo(cliente.email,
        'Pagamento confirmado — HENIZA Santé',
        `Olá, ${cliente.nome}!\n\nRecebemos ${valorLabel} da sua HENIZA Santé (sante.heniza.com/${cliente.slug || ''}).\n${proxima}\n\nDúvidas ou cancelamento: contato@heniza.com\n\nHENIZA Santé`);
      await sendEmailTo('contato@heniza.com',
        `Santé: pagamento confirmado — ${cliente.nome}`,
        `${cliente.nome} (sante.heniza.com/${cliente.slug || ''}) pagou ${valorLabel} via ${cliente.pagamento_metodo || ''} ${cliente.pagamento_periodo || ''}. Parcelas/mensalidades pagas: ${pagas}.`);
    }
    return res.status(200).json({ ok: true });
  }
  if (event === 'PAYMENT_OVERDUE') {
    await query(
      `UPDATE renata_anamnese_profissionais
          SET pagamento_status = 'atrasado', updated_at = now() WHERE id = $1`,
      [cliente.id]);
    if (cliente.email) await sendEmailTo(cliente.email,
      'Mensalidade vencida — HENIZA Santé',
      `Olá, ${cliente.nome}!\n\nA cobrança de ${valorLabel} da sua HENIZA Santé venceu. Pague pelo link da cobrança automática ou fale com contato@heniza.com para não suspender sua página.\n\nHENIZA Santé`);
    return res.status(200).json({ ok: true });
  }
  if (event === 'PAYMENT_CHARGEBACK_REQUESTED' || event === 'PAYMENT_REFUNDED' || event === 'PAYMENT_PARTIALLY_REFUNDED') {
    await query(
      `UPDATE renata_anamnese_profissionais
          SET pagamento_status = $2, ativo = false, updated_at = now() WHERE id = $1`,
      [cliente.id, event === 'PAYMENT_CHARGEBACK_REQUESTED' ? 'chargeback' : 'estornado']);
    if (cliente.email) await sendEmailTo(cliente.email,
      'Pagamento estornado/contestado — HENIZA Santé',
      `Olá, ${cliente.nome}!\n\nO pagamento de ${valorLabel} foi ${event === 'PAYMENT_CHARGEBACK_REQUESTED' ? 'contestado (chargeback)' : 'estornado'} e sua página foi suspensa. Se foi engano, fale com contato@heniza.com.\n\nHENIZA Santé`);
    await sendEmailTo('contato@heniza.com',
      `Santé: ${event === 'PAYMENT_CHARGEBACK_REQUESTED' ? 'chargeback' : 'estorno'} — ${cliente.nome}`,
      `${cliente.nome} (sante.heniza.com/${cliente.slug || ''}): ${valorLabel} ${event}. Página suspensa.`);
    return res.status(200).json({ ok: true });
  }
  if (event === 'PAYMENT_CREDIT_CARD_CAPTURE_REFUSED') {
    await query(
      `UPDATE renata_anamnese_profissionais
          SET pagamento_status = 'cartao-recusado', updated_at = now() WHERE id = $1`,
      [cliente.id]);
    if (cliente.email) await sendEmailTo(cliente.email,
      'Cartão recusado — HENIZA Santé',
      `Olá, ${cliente.nome}!\n\nO cartão recusou a cobrança de ${valorLabel} da HENIZA Santé. Tente outro cartão pelo link da cobrança ou fale com contato@heniza.com para pagar no Pix.\n\nHENIZA Santé`);
    return res.status(200).json({ ok: true });
  }
  return res.status(200).json({ ok: true, ignorado: true });
}


/* -------- Pagamento da cliente para a profissional (Asaas dela) --------
 * Tael fechou (28/12/2026): cliente paga a profissional no agendamento,
 * Pix ou cartão automáticos desde o início. O dinheiro é da
 * profissional: subconta/split pela conta HENIZA não serve hoje porque
 * a conta Asaas da HENIZA é CPF e, pelas regras do Asaas/Banco Central,
 * só conta-pai CNPJ cria subcontas. Caminho honesto: a profissional
 * conecta a conta Asaas DELA na área dela (cadastro guiado), a chave
 * fica criptografada no servidor, o webhook é criado na conta dela e a
 * cobrança nasce na conta dela — cai direto nela, com as taxas dela.
 * Nunca cobramos para a conta da HENIZA fingindo que é dela. Enquanto
 * não ativa, pagamento automático fica desligado com explicação clara;
 * serviço sem preço agenda sem pagamento, como hoje. Confirmação só
 * pelo webhook conferido de volta na API da conta dela.
 */
type RecebimentoRow = {
  chave: string; cliente_id: string | null; slug: string | null;
  precos: Record<string, number> | null; asaas_api_key_enc: string | null;
  asaas_conta_nome: string | null; webhook_token_hash: string | null;
  ativo: boolean;
};
function chaveRecebimento(cliente: ClienteRow | null): string {
  if (!cliente || cliente.slug === RENATA_SLUG) return RENATA_SLUG;
  return String(cliente.id || cliente.slug || '');
}
async function agendaAtiva(cliente: ClienteRow | null): Promise<boolean> {
  const r = await query('SELECT ativa FROM renata_anamnese_agenda_config WHERE chave = $1 LIMIT 1', [chaveRecebimento(cliente)]);
  if (!r || !r.rows.length) return true;
  return Boolean((r.rows[0] as { ativa: boolean }).ativa);
}
function valorCentsLimpo(raw: unknown): number | null {
  if (raw === undefined || raw === null || raw === '') return null;
  const txt = String(raw).replace(/[^\d,.]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  const v = Number(txt);
  if (!Number.isFinite(v) || v <= 0) return null;
  return Math.min(100000000, Math.round(v * 100));
}
function precosLimpos(raw: unknown, servicos: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const servico of servicos.slice(0, 30)) {
    const v = Number((raw as Record<string, unknown>)[servico]);
    if (Number.isFinite(v) && v > 0) out[servico] = Math.min(1000000, Math.round(v));
  }
  return out;
}
function segredoRecebimento(): string {
  return String(process.env.SANTE_RECEBIMENTO_SECRET || process.env.ASAAS_API_KEY || '').trim();
}
function cifrarChaveAsaas(chave: string): string {
  const segredo = segredoRecebimento();
  if (!segredo) return '';
  const key = crypto.createHash('sha256').update('heniza-sante-recebimento:' + segredo).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(chave, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), enc].map((b) => b.toString('base64')).join(':');
}
function decifrarChaveAsaas(enc: string | null): string {
  const segredo = segredoRecebimento();
  if (!segredo || !enc) return '';
  try {
    const [iv, tag, data] = enc.split(':').map((x) => Buffer.from(x, 'base64'));
    const key = crypto.createHash('sha256').update('heniza-sante-recebimento:' + segredo).digest();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch { return ''; }
}
async function getRecebimento(chave: string): Promise<RecebimentoRow | null> {
  if (!chave) return null;
  const r = await query(
    'SELECT chave, cliente_id, slug, precos, asaas_api_key_enc, asaas_conta_nome, webhook_token_hash, ativo FROM renata_anamnese_recebimento WHERE chave = $1 LIMIT 1',
    [chave]);
  return (r?.rows[0] as RecebimentoRow) || null;
}
function recebimentoPublico(rec: RecebimentoRow | null) {
  return {
    ativo: Boolean(rec?.ativo && rec?.asaas_api_key_enc),
    contaNome: rec?.asaas_conta_nome || '',
    precos: (rec?.precos || {}) as Record<string, number>,
  };
}
async function asaasDaProfissional(apiKey: string, path: string, init: { method?: string; body?: unknown } = {}) {
  const base = apiKey.includes('_hmlg_') ? 'https://api-sandbox.asaas.com/v3' : 'https://api.asaas.com/v3';
  const res = await fetch(`${base}${path}`, {
    method: init.method || 'GET',
    headers: { access_token: apiKey, 'User-Agent': 'HENIZA-SANTE', 'Content-Type': 'application/json' },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  return { ok: res.ok, status: res.status, json };
}
async function ativarRecebimento(chave: string, clienteId: string | null, slug: string, apiKey: string, precos: Record<string, number>) {
  if (!segredoRecebimento()) return { ok: false as const, error: 'Pagamento automático ainda não está configurado no servidor da HENIZA. Fale com contato@heniza.com.' };
  if (!/^\$aact_[A-Za-z0-9_\-]{20,}$/.test(apiKey)) {
    return { ok: false as const, error: 'Essa não parece uma chave de API do Asaas. No Asaas, abra Integrações > Chave de API, gere a chave e cole aqui — nunca mande a chave por chat ou WhatsApp.' };
  }
  const conta = await asaasDaProfissional(apiKey, '/myAccount/commercialInfo');
  const conta2 = conta.ok ? conta : await asaasDaProfissional(apiKey, '/myAccount');
  if (!conta2.ok) {
    return { ok: false as const, error: 'O Asaas recusou essa chave. Confira se a conta já foi aprovada e se a chave é da conta certa, e tente de novo.' };
  }
  const nome = clean(conta2.json?.name || conta2.json?.companyName || conta2.json?.tradingName || '', 120);
  const url = `https://sante.heniza.com/api/anamnese?recebimento=${encodeURIComponent(chave)}`;
  const token = crypto.randomBytes(32).toString('hex');
  const lista = await asaasDaProfissional(apiKey, '/webhooks?limit=100');
  const existentes = ((lista.json?.data || []) as Record<string, unknown>[])
    .filter((w) => String(w.url || '') === url);
  for (const w of existentes) {
    if (w.id) await asaasDaProfissional(apiKey, `/webhooks/${encodeURIComponent(String(w.id))}`, { method: 'DELETE' });
  }
  const criado = await asaasDaProfissional(apiKey, '/webhooks', {
    method: 'POST',
    body: {
      name: 'HENIZA Santé — pagamento de agendamento', url,
      email: 'contato@heniza.com', enabled: true, interrupted: false,
      apiVersion: 3, authToken: token, sendType: 'SEQUENTIALLY',
      events: SANTE_ASAAS_EVENTS,
    },
  });
  if (!criado.ok) {
    console.error('[sante] webhook da profissional', criado.status, JSON.stringify(criado.json || {}).slice(0, 300));
    return { ok: false as const, error: 'A chave foi aceita, mas o Asaas não deixou criar o aviso automático de pagamento. Confira as permissões da chave e tente de novo.' };
  }
  const enc = cifrarChaveAsaas(apiKey);
  const r = await query(
    `INSERT INTO renata_anamnese_recebimento (chave, cliente_id, slug, precos, asaas_api_key_enc, asaas_conta_nome, webhook_token_hash, ativo, updated_at)
     VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7,true,now())
     ON CONFLICT (chave) DO UPDATE SET cliente_id = $2, slug = $3, precos = $4::jsonb,
       asaas_api_key_enc = $5, asaas_conta_nome = $6, webhook_token_hash = $7, ativo = true, updated_at = now()`,
    [chave, clienteId, slug, JSON.stringify(precos), enc, nome || null,
     crypto.createHash('sha256').update(token).digest('hex')]);
  if (!r) return { ok: false as const, error: 'Não foi possível salvar a ativação agora. Tente de novo.' };
  return { ok: true as const, contaNome: nome };
}
async function criarCobrancaCliente(rec: RecebimentoRow, dados: {
  agendamentoId: string; nome: string; whatsapp: string; email: string;
  servico: string; valorCents: number; metodo: 'pix' | 'cartao';
  quando: Date; slug: string; nomeProfissional: string;
}) {
  const apiKey = decifrarChaveAsaas(rec.asaas_api_key_enc);
  if (!apiKey) return { ok: false as const };
  const customer = await asaasDaProfissional(apiKey, '/customers', {
    method: 'POST',
    body: {
      name: dados.nome, email: dados.email || undefined,
      mobilePhone: dados.whatsapp.replace(/\D/g, ''),
      externalReference: `sante-agenda:${dados.agendamentoId}`,
    },
  });
  const customerId = String(customer.json?.id || '');
  if (!customer.ok || !customerId) {
    console.error('[sante] customer da profissional', customer.status, JSON.stringify(customer.json || {}).slice(0, 300));
    return { ok: false as const };
  }
  const vencimento = dados.quando.toISOString().slice(0, 10);
  const pay = await asaasDaProfissional(apiKey, '/payments', {
    method: 'POST',
    body: {
      customer: customerId,
      billingType: dados.metodo === 'cartao' ? 'CREDIT_CARD' : 'PIX',
      value: dados.valorCents / 100, dueDate: vencimento,
      description: `${dados.servico} — ${dados.nomeProfissional} (agendamento HENIZA Santé)`,
      externalReference: `sante-agenda:${dados.agendamentoId}`,
      callback: { successUrl: `https://sante.heniza.com/${dados.slug}`, autoRedirect: true },
    },
  });
  const invoiceUrl = String(pay.json?.invoiceUrl || '');
  const paymentId = String(pay.json?.id || '');
  if (!pay.ok || !invoiceUrl || !paymentId) {
    console.error('[sante] cobranca da profissional', pay.status, JSON.stringify(pay.json || {}).slice(0, 300));
    return { ok: false as const };
  }
  return { ok: true as const, invoiceUrl, paymentId };
}
async function handleRecebimentoWebhook(req: VercelRequest, res: VercelResponse, body: Record<string, unknown>) {
  const chave = clean(req.query?.recebimento, 80);
  const rec = chave ? await getRecebimento(chave) : null;
  const header = req.headers['asaas-access-token'];
  const recebido = String(Array.isArray(header) ? header[0] : header || '');
  const hashRecebido = crypto.createHash('sha256').update(recebido).digest('hex');
  if (!rec?.webhook_token_hash || hashRecebido !== rec.webhook_token_hash) {
    return res.status(401).json({ ok: false, error: 'Não autorizado.' });
  }
  const event = String(body.event || '');
  const paymentId = String(((body.payment || {}) as Record<string, unknown>).id || '');
  if (!paymentId) return res.status(200).json({ ok: true, ignorado: true });
  const apiKey = decifrarChaveAsaas(rec.asaas_api_key_enc);
  if (!apiKey) return res.status(503).json({ ok: false, error: 'Conta de recebimento indisponível.' });
  // Confere de volta na API da conta dela: corpo sozinho não marca pago.
  const check = await asaasDaProfissional(apiKey, `/payments/${encodeURIComponent(paymentId)}`);
  if (!check.ok || !check.json || String(check.json.id || '') !== paymentId) {
    return res.status(503).json({ ok: false, error: 'Não foi possível conferir o pagamento agora.' });
  }
  const p = check.json;
  const ref = String(p.externalReference || '');
  if (!ref.startsWith('sante-agenda:')) return res.status(200).json({ ok: true, ignorado: true });
  const agendamentoId = ref.slice('sante-agenda:'.length);
  const valorCents = typeof p.value === 'number' ? Math.round(p.value * 100) : 0;
  const statusMap: Record<string, string> = {
    PAYMENT_CONFIRMED: 'pago', PAYMENT_RECEIVED: 'pago',
    PAYMENT_REFUNDED: 'estornado', PAYMENT_PARTIALLY_REFUNDED: 'estornado',
    PAYMENT_CHARGEBACK_REQUESTED: 'chargeback',
    PAYMENT_OVERDUE: 'vencido', PAYMENT_CREDIT_CARD_CAPTURE_REFUSED: 'recusado',
  };
  const novo = statusMap[event];
  if (!novo) return res.status(200).json({ ok: true, ignorado: true });
  const r = await query(
    `UPDATE renata_anamnese_agenda
        SET cobranca_status = $2, cobranca_payment_id = $3,
            cobranca_pago_em = CASE WHEN $2 = 'pago' THEN COALESCE(cobranca_pago_em, now()) ELSE cobranca_pago_em END,
            updated_at = now()
      WHERE id = $1 AND cobranca_valor_cents IS NOT NULL
        AND ABS(cobranca_valor_cents - $4) <= 1
      RETURNING id, nome, email, servico, data_hora, cliente_id, cobranca_valor_cents, cobranca_metodo`,
    [agendamentoId, novo, paymentId, valorCents]);
  if (!r) return res.status(503).json({ ok: false, error: 'Banco indisponível.' });
  if (!r.rows.length) return res.status(200).json({ ok: true, ignorado: true });
  const a = r.rows[0] as AgendaRow & { cobranca_valor_cents: number; cobranca_metodo: string };
  const valor = `R$ ${(Number(a.cobranca_valor_cents) / 100).toFixed(2).replace('.', ',')}`;
  const rotulo = novo === 'pago' ? 'Pagamento confirmado ✅'
    : novo === 'chargeback' ? 'Pagamento contestado (chargeback) ⚠️'
    : novo === 'estornado' ? 'Pagamento estornado ⚠️'
    : novo === 'vencido' ? 'Cobrança vencida sem pagamento ⚠️' : 'Cartão recusado ⚠️';
  const corpo = `${rotulo}\n\nCliente: ${a.nome}\nServiço: ${a.servico}\nValor: ${valor} (${a.cobranca_metodo === 'cartao' ? 'cartão' : 'Pix'})\n\nO estado já está na sua agenda. O dinheiro cai na sua conta Asaas, pelas regras e taxas dela.`;
  if (a.cliente_id) {
    const rp = await query('SELECT email, nome FROM renata_anamnese_profissionais WHERE id = $1 LIMIT 1', [a.cliente_id]);
    const emailProf = String(rp?.rows[0]?.email || '');
    if (emailProf && emailValido(emailProf)) await sendEmailTo(emailProf, rotulo + ' — agendamento', corpo, 'HENIZA Santé');
  } else {
    await sendEmail(rotulo + ' — agendamento', corpo, 'Estética Renata Frenhan');
  }
  if (novo === 'pago' && a.email && emailValido(a.email)) {
    await sendEmailTo(a.email, 'Pagamento confirmado — seu agendamento',
      `Olá, ${a.nome}!\n\nPagamento de ${valor} confirmado para ${a.servico}. Seu horário segue agendado.\n\nHENIZA Santé`);
  }
  return res.status(200).json({ ok: true });
}

// ---------------------------------------------------------------------------
// Prévia de compartilhamento da página da profissional (WhatsApp etc.):
// o título da mensagem é o nome da empresa dela (ex.: "Estética Renata
// Frenhan"), não o da plataforma. A rota sante.heniza.com/<slug> passa por
// aqui, que entrega o mesmo anamnese.html com <title>, descrição e Open
// Graph trocados pelos dados públicos daquela profissional. Fachada,
// catálogo e cadastro seguem servindo o HTML original HENIZA Santé.
// Só dado público entra na prévia (nome, sobre, cidade, logomarca pública);
// nada de cliente, ficha ou token. Sem profissional liberada/encontrada,
// entrega o HTML original sem inventar nome.
// ---------------------------------------------------------------------------
function escaparHtml(v: string): string {
  return v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
export async function santeClientePageHandler(req: VercelRequest, res: VercelResponse) {
  const host = String(req.headers.host || 'sante.heniza.com').split(',')[0].trim();
  const proto = host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https';
  let html = '';
  try {
    const r = await fetch(`${proto}://${host}/anamnese.html`, { headers: { 'x-sante-previa': '1' } });
    if (r.ok) html = await r.text();
  } catch { /* cai no erro abaixo */ }
  if (!html) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).send('Página indisponível no momento. Tente de novo em instantes.');
  }
  const slug = slugValido(req.query?.cliente);
  let cliente: ClienteRow | null = null;
  if (slug === RENATA_SLUG) cliente = renataCliente();
  else if (slug && await ensureSchema()) {
    const achado = await getClienteBySlug(slug);
    if (achado) cliente = achado;
  }
  const sensivel = Boolean(req.query?.token || req.query?.area);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Cache-Control', sensivel ? 'no-store' : 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
  if (!cliente || !cliente.nome) return res.status(200).send(html);
  const nome = clean(cliente.nome, 120);
  const liberado = clienteLiberado(cliente);
  const descricao = liberado
    ? clean(cliente.sobre || '', 220) ||
      `${nome}: agendamento, anamnese, contratos e termos pelo celular.${cliente.cidade ? ' ' + clean(cliente.cidade, 80) + '.' : ''}`
    : `${nome}: página em ativação.`;
  const url = `https://sante.heniza.com/${cliente.slug || slug}`;
  const imagem = liberado && cliente.logo && cliente.slug
    ? `https://sante.heniza.com/api/anamnese?action=logo&slug=${encodeURIComponent(cliente.slug)}`
    : '';
  const meta = [
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${escaparHtml(nome)}">`,
    `<meta property="og:title" content="${escaparHtml(nome)}">`,
    `<meta property="og:description" content="${escaparHtml(descricao)}">`,
    `<meta property="og:url" content="${escaparHtml(url)}">`,
    imagem ? `<meta property="og:image" content="${escaparHtml(imagem)}">` : '',
    `<meta name="twitter:card" content="${imagem ? 'summary_large_image' : 'summary'}">`,
    `<meta name="twitter:title" content="${escaparHtml(nome)}">`,
    `<meta name="twitter:description" content="${escaparHtml(descricao)}">`,
  ].filter(Boolean).join('\n');
  html = html
    .replace(/<title>[^<]*<\/title>/, `<title>${escaparHtml(nome)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/,
      `<meta name="description" content="${escaparHtml(descricao)}">\n${meta}`);
  return res.status(200).send(html);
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
      let escopoLembretes: string | null | undefined = undefined; // cron: todas
      if (cronSecret && authHeader.startsWith('Bearer ')) {
        const a = Buffer.from(authHeader.slice(7));
        const b = Buffer.from(cronSecret);
        autorizado = a.length === b.length && crypto.timingSafeEqual(a, b);
      }
      if (!autorizado && req.headers['x-anamnese-password']) {
        const auth = await authContext(req);
        autorizado = auth.status === 'ok';
        if (auth.status === 'ok') escopoLembretes = clienteIdDoContexto(auth.ctx);
      }
      if (!autorizado) return res.status(401).json({ ok: false, error: 'Não autorizado.' });
      if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      const resultado = await enviarLembretes(escopoLembretes);
      return res.status(200).json({ ok: true, ...resultado });
    }
    if (action === 'pagamento-config') {
      return res.status(200).json({ ok: true,
        automatico: Boolean(santeAsaasApiKey()),
        mensalFundador: SANTE_MENSAL_FUNDADOR_CENTS / 100,
        mesesFundador: SANTE_MESES_FUNDADOR,
        mensalNormal: SANTE_MENSAL_NORMAL_CENTS / 100,
        anualTotal: SANTE_ANUAL_TOTAL_CENTS / 100,
        anualParcelas: SANTE_ANUAL_PARCELAS,
        anualParcela: SANTE_ANUAL_TOTAL_CENTS / SANTE_ANUAL_PARCELAS / 100 });
    }
    if (action === 'catalog') {
      if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      const r = await query(`SELECT id, nome, especialidade, cidade, whatsapp, registro, sobre, slug, (logo IS NOT NULL) AS tem_logo, endereco, instagram, site, servicos, ativo, pagamento_status, parcelas_pagas FROM renata_anamnese_profissionais WHERE ativo AND (pagamento_status = 'em-dia' OR parcelas_pagas > 0) AND pagamento_status NOT IN ('estornado','chargeback') ORDER BY nome ASC LIMIT 500`);
      if (!r) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      const profissionais = (r.rows as (ClienteRow & { tem_logo?: boolean })[]).map((x) => ({
        ...clientePublico({ ...x, logo: x.tem_logo ? 'logo' : null }),
      }));
      if (!profissionais.some((x) => x.slug === RENATA_SLUG)) {
        profissionais.unshift(clientePublico(renataCliente()));
      }
      return res.status(200).json({ ok: true, profissionais });
    }
    if (action === 'cliente' || action === 'logo') {
      const slug = slugValido(req.query?.slug);
      if (!slug) return res.status(400).json({ ok: false, error: 'Endereço inválido.' });
      if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      const cliente = await getClienteBySlug(slug);
      if (cliente === undefined) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      if (!cliente) return res.status(404).json({ ok: false, error: 'Endereço não encontrado. Confira o nome depois de sante.heniza.com/' });
      if (action === 'logo') {
        if (!clienteLiberado(cliente)) return res.status(404).json({ ok: false, error: 'Sem logomarca.' });
        const m = String(cliente.logo || '').match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
        if (!m) return res.status(404).json({ ok: false, error: 'Sem logomarca.' });
        res.setHeader('Content-Type', m[1]);
        res.setHeader('Cache-Control', 'public, max-age=3600');
        return res.status(200).send(Buffer.from(m[2], 'base64'));
      }
      const rec = clienteLiberado(cliente) ? await getRecebimento(chaveRecebimento(cliente)) : null;
      const pub = recebimentoPublico(rec);
      return res.status(200).json({ ok: true, cliente: { ...clientePublico(cliente), precos: pub.precos, pagamentoOnline: pub.ativo, agendaAtiva: await agendaAtiva(cliente) } });
    }
    if (action === 'ficha-link') {
      if (rateLimited(req, 30, 15 * 60 * 1000, 'ficha-link')) return res.status(429).json({ ok: false, error: 'Muitas consultas seguidas. Aguarde alguns minutos.' });
      const token = clean(req.query?.token, 80);
      if (!/^[a-f0-9]{48}$/.test(token)) return res.status(400).json({ ok: false, error: 'Link das fichas inválido.' });
      if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      const r = await query(
        `SELECT a.id, a.nome, a.whatsapp, a.email, a.servico, a.data_hora, a.segmento, a.cliente_id, a.ficha_status, a.cobranca_valor_cents,
                p.nome AS cliente_nome, p.slug AS cliente_slug, p.especialidade AS cliente_especialidade
           FROM renata_anamnese_agenda a
           LEFT JOIN renata_anamnese_profissionais p ON p.id = a.cliente_id
          WHERE a.ficha_token_hash = $1 AND a.status IN ('agendado','confirmado')
            AND a.data_hora + interval '24 hours' > now()
          LIMIT 1`, [hashTokenFicha(token)]);
      if (!r) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      const a = r.rows[0] as Record<string, unknown> | undefined;
      if (!a) return res.status(404).json({ ok: false, error: 'Este link das fichas venceu ou não vale mais. Peça um link novo para a profissional.' });
      return res.status(200).json({ ok: true, atendimento: {
        nome: a.nome, whatsapp: a.whatsapp, email: a.email || '',
        servico: a.servico, dataHora: a.data_hora,
        ficha: fichaDoServico(String(a.cliente_especialidade || a.segmento || 'sante'), String(a.servico)),
        fichaStatus: a.ficha_status || 'aguardando', valorCents: a.cobranca_valor_cents || null,
        clienteNome: a.cliente_nome || '', clienteSlug: a.cliente_slug || '',
      } });
    }
    if (action === 'convite-ficha') {
      if (rateLimited(req, 30, 15 * 60 * 1000, 'convite-ficha')) return res.status(429).json({ ok: false, error: 'Muitas consultas seguidas. Aguarde alguns minutos.' });
      const token = clean(req.query?.token, 80);
      if (!/^[a-f0-9]{48}$/.test(token)) return res.status(400).json({ ok: false, error: 'Link da ficha inválido.' });
      if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      const r = await query(
        `SELECT c.ficha, c.slug, c.valor_cents, c.valor_tipo, c.contrato_ativo, c.contrato_texto, p.nome AS cliente_nome
           FROM renata_anamnese_convites_ficha c
           LEFT JOIN renata_anamnese_profissionais p ON p.id = c.cliente_id
          WHERE c.token_hash = $1 AND c.expira_em > now() LIMIT 1`, [hashTokenFicha(token)]);
      if (!r) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      const c = r.rows[0] as Record<string, unknown> | undefined;
      if (!c) return res.status(404).json({ ok: false, error: 'Este link da ficha venceu ou não vale mais. Peça um link novo para a profissional.' });
      return res.status(200).json({ ok: true, convite: { ficha: c.ficha, slug: c.slug || '', clienteNome: c.cliente_nome || '', valorCents: c.valor_tipo === 'combinar' || c.contrato_ativo === false ? null : c.valor_cents || null, valorTipo: c.valor_tipo || null, contratoAtivo: c.contrato_ativo !== false, contratoTexto: c.contrato_ativo === false ? '' : (c.contrato_texto || '') } });
    }
    if (action === 'confirmacao-dia') {
      if (rateLimited(req, 30, 15 * 60 * 1000, 'confirmacao-dia')) return res.status(429).json({ ok: false, error: 'Muitas consultas seguidas. Aguarde alguns minutos.' });
      const token = clean(req.query?.token, 80);
      if (!/^[a-f0-9]{48}$/.test(token)) return res.status(400).json({ ok: false, error: 'Link inválido.' });
      if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      const r = await query(
        `SELECT a.nome, a.servico, a.data_hora, a.mudanca_status, p.nome AS cliente_nome
           FROM renata_anamnese_agenda a
           LEFT JOIN renata_anamnese_profissionais p ON p.id = a.cliente_id
          WHERE a.confirmacao_token_hash = $1 AND a.status IN ('agendado','confirmado')
            AND a.data_hora + interval '24 hours' > now() LIMIT 1`, [hashTokenFicha(token)]);
      if (!r) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      const a = r.rows[0] as Record<string, unknown> | undefined;
      if (!a) return res.status(404).json({ ok: false, error: 'Este link venceu ou não vale mais.' });
      return res.status(200).json({ ok: true, atendimento: {
        nome: a.nome, servico: a.servico, dataHora: a.data_hora,
        clienteNome: a.cliente_nome || '', mudancaStatus: a.mudanca_status || 'aguardando',
      } });
    }
    if (action === 'recebimento') {
      const ctx = await requireAuth(req, res);
      if (!ctx) return;
      if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      const cliente = ctx.kind === 'cliente' ? ctx.cliente : renataCliente();
      const rec = await getRecebimento(chaveRecebimento(cliente));
      return res.status(200).json({ ok: true, recebimento: recebimentoPublico(rec), servicos: servicosDoCliente(cliente) });
    }
    if (action === 'assinatura') {
      const ctx = await requireAuth(req, res);
      if (!ctx) return;
      if (ctx.kind === 'renata') {
        return res.status(200).json({ ok: true, assinatura: assinaturaPublica(renataCliente()) });
      }
      return res.status(200).json({ ok: true, assinatura: assinaturaPublica(ctx.cliente) });
    }
    if (action === 'cliente-profile') {
      const ctx = await requireAuth(req, res);
      if (!ctx) return;
      if (ctx.kind === 'renata' && slugValido(req.headers['x-sante-cliente']) === RENATA_SLUG) {
        const c = renataCliente();
        return res.status(200).json({
          ok: true,
          cliente: { ...clientePublico(c), email: c.email || '', servicosTexto: '' },
        });
      }
      if (ctx.kind !== 'cliente') return res.status(403).json({ ok: false, error: 'Esta área é da cliente Santé com endereço próprio.' });
      const c = ctx.cliente;
      return res.status(200).json({
        ok: true,
        cliente: { ...clientePublico(c), nome: c.nome, especialidade: c.especialidade, email: c.email || '', servicosTexto: c.servicos || '' },
        assinatura: assinaturaPublica(c),
      });
    }
    if (action === 'availability') {
      if (rateLimited(req, 60, 15 * 60 * 1000, 'disponibilidade')) return res.status(429).json({ ok: false, error: 'Muitas consultas seguidas. Aguarde alguns minutos.' });
      const data = clean(req.query?.date, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return res.status(400).json({ ok: false, error: 'Informe a data.' });
      if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      if (req.query?.cliente && !slugValido(req.query.cliente)) return res.status(400).json({ ok: false, error: 'Endereço inválido.' });
      const slug = slugValido(req.query?.cliente);
      let cliente: ClienteRow | null = null;
      if (slug) {
        const achado = await getClienteBySlug(slug);
        if (achado === undefined) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
        if (!achado) return res.status(404).json({ ok: false, error: 'Endereço não encontrado.' });
        if (!clienteLiberado(achado)) return res.status(403).json({ ok: false, codigo: 'pagamento-pendente', error: 'Esta página está aguardando ativação.' });
        if (!(await agendaAtiva(achado))) return res.status(403).json({ ok: false, codigo: 'agenda-desativada', error: 'A agenda está desativada no momento. Fale com a profissional pelo WhatsApp.' });
        cliente = achado;
      }
      const segmento = cliente ? segmentoDoCliente(cliente.especialidade) : segmentoValido(req.query?.segmento);
      const legado = cliente?.slug === RENATA_SLUG ? null : cliente;
      const inicio = new Date(data + 'T00:00:00-03:00');
      const fim = new Date(inicio.getTime() + 24 * 60 * 60 * 1000);
      const r = await query(
        legado
          ? `SELECT data_hora, duracao_min FROM renata_anamnese_agenda
             WHERE cliente_id = $3 AND status IN ('solicitado','agendado','confirmado') AND data_hora < $2 AND $1 < data_hora + (duracao_min * interval '1 minute')
             ORDER BY data_hora ASC LIMIT 100`
          : `SELECT data_hora, duracao_min FROM renata_anamnese_agenda
             WHERE cliente_id IS NULL AND COALESCE(segmento,'sante') = $3 AND status IN ('solicitado','agendado','confirmado') AND data_hora < $2 AND $1 < data_hora + (duracao_min * interval '1 minute')
             ORDER BY data_hora ASC LIMIT 100`,
        [inicio.toISOString(), fim.toISOString(), legado ? legado.id : segmento],
      );
      if (!r) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      // Só horários ocupados, sem nome nem qualquer dado da cliente.
      const busy = r.rows.map((a: any) => ({ inicio: new Date(a.data_hora).toISOString(), fim: new Date(new Date(a.data_hora).getTime() + Number(a.duracao_min) * 60000).toISOString() }));
      return res.status(200).json({ ok: true, busy });
    }
    if (action === 'list' || action === 'detail' || action === 'agenda') {
      if (rateLimited(req, 30, 15 * 60 * 1000)) return res.status(429).json({ ok: false, error: 'Muitas tentativas. Aguarde alguns minutos.' });
      const ctx = await requireAuth(req, res);
      if (!ctx) return;
      if (!requireLiberado(ctx, res)) return;
      if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      const clienteId = clienteIdDoContexto(ctx);
      if (action === 'agenda') {
        const segmento = ctx.kind === 'cliente' ? segmentoDoCliente(ctx.cliente.especialidade) : segmentoValido(req.query?.segmento);
        const r = await query(
          clienteId
            ? "SELECT id, ficha_id, nome, whatsapp, email, servico, data_hora, duracao_min, observacoes, status, confirmacao_enviada_em, lembrete_enviado_em, segmento, cliente_id, ficha_status, ficha_id, mudanca_status, mudanca_texto, cobranca_status, cobranca_valor_cents, cobranca_metodo, cobranca_invoice_url FROM renata_anamnese_agenda WHERE cliente_id = $1 AND data_hora >= now() - interval '1 day' ORDER BY data_hora ASC LIMIT 200"
            : "SELECT id, ficha_id, nome, whatsapp, email, servico, data_hora, duracao_min, observacoes, status, confirmacao_enviada_em, lembrete_enviado_em, segmento, cliente_id, ficha_status, ficha_id, mudanca_status, mudanca_texto, cobranca_status, cobranca_valor_cents, cobranca_metodo, cobranca_invoice_url FROM renata_anamnese_agenda WHERE cliente_id IS NULL AND COALESCE(segmento,'sante') = $1 AND data_hora >= now() - interval '1 day' ORDER BY data_hora ASC LIMIT 200",
          [clienteId || segmento],
        );
        if (!r) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
        return res.status(200).json({ ok: true, agenda: r.rows });
      }
      if (action === 'list') {
        const r = await query(
          clienteId
            ? "SELECT id, protocol, created_at, nome, whatsapp, payload->'dados'->>'ficha' AS ficha, payload->'dados'->>'cpf' AS cpf FROM renata_anamnese WHERE cliente_id = $1 ORDER BY created_at DESC LIMIT 200"
            : "SELECT id, protocol, created_at, nome, whatsapp, payload->'dados'->>'ficha' AS ficha, payload->'dados'->>'cpf' AS cpf FROM renata_anamnese WHERE cliente_id IS NULL ORDER BY created_at DESC LIMIT 200",
          clienteId ? [clienteId] : [],
        );
        if (!r) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
        return res.status(200).json({ ok: true, fichas: r.rows });
      }
      const id = clean(req.query?.id, 80);
      const r = await query(
        clienteId
          ? 'SELECT id, protocol, created_at, nome, whatsapp, payload, signature, integrity_hash, autorizacao, plano, fotos, cliente_id FROM renata_anamnese WHERE id = $1 AND cliente_id = $2'
          : 'SELECT id, protocol, created_at, nome, whatsapp, payload, signature, integrity_hash, autorizacao, plano, fotos, cliente_id FROM renata_anamnese WHERE id = $1 AND cliente_id IS NULL',
        clienteId ? [id, clienteId] : [id],
      );
      if (!r || !r.rows.length) return res.status(404).json({ ok: false, error: 'Ficha não encontrada.' });
      const sess = await query('SELECT id, tipo, data_sessao, dias_po, avaliacao, procedimento, resposta, intercorrencia, conduta, orientacoes, observacoes, medidas, mapa, created_at FROM renata_anamnese_sessoes WHERE ficha_id = $1 ORDER BY created_at ASC', [id]);
      return res.status(200).json({ ok: true, ficha: { ...r.rows[0], sessoes: sess ? sess.rows : [] } });
    }
    if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    if (req.query?.cliente && !slugValido(req.query.cliente)) return res.status(400).json({ ok: false, error: 'Endereço inválido.' });
    const slugStatus = slugValido(req.query?.cliente);
    if (slugStatus) {
      const cliente = await getClienteBySlug(slugStatus);
      if (cliente === undefined) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      if (!cliente) return res.status(404).json({ ok: false, error: 'Endereço não encontrado.' });
      if (slugStatus === RENATA_SLUG) {
        const admin = await getAdmin();
        return res.status(200).json({
          ok: true,
          adminConfigured: Boolean(admin?.password_hash || process.env.ANAMNESE_ADMIN_PASSWORD),
          emailMasked: emailMasked(),
          cliente: clientePublico(cliente),
        });
      }
      return res.status(200).json({
        ok: true,
        adminConfigured: Boolean(cliente.password_hash),
        emailMasked: cliente.email ? emailMaskedFor(cliente.email) : '',
        cliente: clientePublico(cliente),
      });
    }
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
  if (String(body.event || '').startsWith('PAYMENT_')) {
    if (req.query?.recebimento) return handleRecebimentoWebhook(req, res, body);
    return handleSanteAsaasWebhook(req, res, body);
  }
  if (body.action === 'agente-estetica') {
    if (rateLimited(req, 20, 15 * 60 * 1000, 'agente-estetica')) return res.status(429).json({ ok: false, error: 'Muitas perguntas seguidas ao agente. Aguarde alguns minutos.' });
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    if (!requireLiberado(ctx, res)) return;
    if (ctx.kind === 'cliente' && ctx.cliente.especialidade !== 'estetica') {
      return res.status(403).json({ ok: false, error: 'O agente de estética é da Santé Clínica (estética).' });
    }
    const pergunta = clean(body.pergunta, 1000);
    if (pergunta.length < 8) return res.status(400).json({ ok: false, error: 'Escreva a dúvida com um pouco mais de detalhe (sem CPF, telefone ou nome completo da cliente).' });
    const segura = mascararDadosPessoais(pergunta);
    const comIA = await respostaComIA(segura);
    const r = comIA || respostaLocal(segura);
    return res.status(200).json({
      ok: true,
      agente: 'EST',
      fonte: comIA ? 'ia' : 'sem-ia',
      rotulo: comIA
        ? 'Resposta com IA — rascunho para você Aprovar, Ajustar ou Recusar'
        : 'Resposta sem IA (base local da Santé Clínica) — rascunho para você Aprovar, Ajustar ou Recusar',
      resposta: r.resposta,
      pontosAtencao: r.pontosAtencao,
      precisaAvaliacao: r.precisaAvaliacao,
    });
  }
  if (body.action === 'request-code' || body.action === 'set-password') return authHandler(req, res, body);
  if (body.action === 'request-cliente-code' || body.action === 'set-cliente-password') return clienteAuthHandler(req, res, body);
  if (body.action === 'contrato-modelo' || body.action === 'salvar-contrato-modelo') {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    if (!requireLiberado(ctx, res)) return;
    if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    const chave = chaveRecebimento(ctx.kind === 'cliente' ? ctx.cliente : renataCliente());
    if (body.action === 'salvar-contrato-modelo') {
      const texto = clean(body.texto, 12000);
      if (texto.length < 50) return res.status(400).json({ ok: false, error: 'O contrato ficou curto demais. Escreva o texto completo ou restaure o padrão.' });
      const r = await query(
        `INSERT INTO renata_anamnese_contrato_modelo (chave, texto, updated_at) VALUES ($1, $2, now())
         ON CONFLICT (chave) DO UPDATE SET texto = $2, updated_at = now()`, [chave, texto]);
      if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível salvar o contrato agora.' });
      return res.status(200).json({ ok: true, texto });
    }
    const r = await query('SELECT texto FROM renata_anamnese_contrato_modelo WHERE chave = $1 LIMIT 1', [chave]);
    return res.status(200).json({ ok: true, texto: r?.rows[0]?.texto || '' });
  }
  if (body.action === 'gerar-link-ficha') {
    // A profissional gera, na área dela, o link da ficha para enviar à
    // cliente (WhatsApp/copiar). Sem esse link (ou o do agendamento),
    // a ficha não abre nem envia.
    if (rateLimited(req, 60, 15 * 60 * 1000, 'gerar-link-ficha')) return res.status(429).json({ ok: false, error: 'Muitas tentativas seguidas. Aguarde alguns minutos.' });
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    if (!requireLiberado(ctx, res)) return;
    if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    const ficha = clean(body.ficha, 40);
    const esp = ctx.kind === 'cliente' ? ctx.cliente.especialidade : 'estetica';
    const slug = ctx.kind === 'cliente' ? ctx.cliente.slug : RENATA_SLUG;
    const permitidas = esp === 'estetica'
      ? (slug === RENATA_SLUG ? ['facial', 'corporal', 'pos-facial', 'pos-corporal'] : ['facial', 'corporal', 'criolipolise', 'pos-facial', 'pos-corporal'])
      : esp === 'beleza' ? [] : [esp];
    if (!permitidas.includes(ficha)) return res.status(400).json({ ok: false, error: 'Esta ficha não existe neste endereço.' });
    const valorTipo = ['sessao', 'pacote', 'combinar'].includes(clean(body.valorTipo, 20)) ? clean(body.valorTipo, 20) : 'sessao';
    const contratoAtivo = body.contratoAtivo !== false;
    const valorCents = contratoAtivo && valorTipo !== 'combinar' ? valorCentsLimpo(body.valor) : null;
    let contratoTexto = contratoAtivo ? clean(body.contratoTexto, 12000) : '';
    if (contratoAtivo && contratoTexto.length < 50) {
      const chave = chaveRecebimento(ctx.kind === 'cliente' ? ctx.cliente : renataCliente());
      const m = await query('SELECT texto FROM renata_anamnese_contrato_modelo WHERE chave = $1 LIMIT 1', [chave]);
      contratoTexto = String(m?.rows[0]?.texto || '');
    }
    const t = novoTokenFicha();
    const r = await query(
      `INSERT INTO renata_anamnese_convites_ficha (id, token_hash, cliente_id, slug, ficha, expira_em, valor_cents, valor_tipo, contrato_ativo, contrato_texto)
       VALUES ($1, $2, $3, $4, $5, now() + interval '30 days', $6, $7, $8, $9)`,
      [crypto.randomUUID(), t.hash, clienteIdDoContexto(ctx), slug, ficha, valorCents, valorTipo, contratoAtivo, contratoTexto || null]);
    if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível gerar o link agora. Tente de novo.' });
    return res.status(200).json({ ok: true, fichaLink: `https://sante.heniza.com/${slug}?ficha=${encodeURIComponent(ficha)}&convite=${t.token}` });
  }
  if (body.action === 'agenda-ativar' || body.action === 'agenda-desativar') {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    if (!requireLiberado(ctx, res)) return;
    if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    const cliente = ctx.kind === 'cliente' ? ctx.cliente : renataCliente();
    const ativa = body.action === 'agenda-ativar';
    const r = await query(
      `INSERT INTO renata_anamnese_agenda_config (chave, ativa, updated_at) VALUES ($1, $2, now())
       ON CONFLICT (chave) DO UPDATE SET ativa = $2, updated_at = now()`,
      [chaveRecebimento(cliente), ativa]);
    if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível mudar a agenda agora.' });
    return res.status(200).json({ ok: true, agendaAtiva: ativa });
  }
  if (body.action === 'ficha-link-renovar') {
    if (rateLimited(req, 30, 15 * 60 * 1000, 'ficha-renovar')) return res.status(429).json({ ok: false, error: 'Muitas tentativas seguidas. Aguarde alguns minutos.' });
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    if (!requireLiberado(ctx, res)) return;
    if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    const clienteId = clienteIdDoContexto(ctx);
    const t = novoTokenFicha();
    const r = await query(
      clienteId
        ? `UPDATE renata_anamnese_agenda SET ficha_token_hash = $3, ficha_status = CASE WHEN ficha_status = 'preenchida' THEN ficha_status ELSE 'aguardando' END, updated_at = now()
            WHERE id = $1 AND cliente_id = $2 AND status IN ('agendado','confirmado') RETURNING id, nome, whatsapp, servico, data_hora, segmento, ficha_status`
        : `UPDATE renata_anamnese_agenda SET ficha_token_hash = $2, ficha_status = CASE WHEN ficha_status = 'preenchida' THEN ficha_status ELSE 'aguardando' END, updated_at = now()
            WHERE id = $1 AND cliente_id IS NULL AND status IN ('agendado','confirmado') RETURNING id, nome, whatsapp, servico, data_hora, segmento, ficha_status`,
      clienteId ? [clean(body.id, 80), clienteId, t.hash] : [clean(body.id, 80), t.hash]);
    if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível gerar o link agora.' });
    if (!r.rows.length) return res.status(404).json({ ok: false, error: 'Atendimento não encontrado.' });
    const a = r.rows[0] as AgendaRow;
    const slug = ctx.kind === 'cliente' ? ctx.cliente.slug : null;
    const esp = ctx.kind === 'cliente' ? ctx.cliente.especialidade : (a.segmento || 'sante');
    return res.status(200).json({ ok: true, fichaLink: linkFichas(slug, fichaDoServico(esp, a.servico), t.token), fichaStatus: a.ficha_status });
  }
  if (body.action === 'confirmacao-dia') {
    if (rateLimited(req, 20, 15 * 60 * 1000, 'confirmacao-resposta')) return res.status(429).json({ ok: false, error: 'Muitas tentativas seguidas. Aguarde alguns minutos.' });
    const token = clean(body.token, 80);
    const resposta = body.resposta === 'algo-mudou' ? 'algo-mudou' : body.resposta === 'nada-mudou' ? 'nada-mudou' : '';
    if (!/^[a-f0-9]{48}$/.test(token) || !resposta) return res.status(400).json({ ok: false, error: 'Toque em "Nada mudou" ou "Algo mudou".' });
    const texto = clean(body.texto, 1000);
    if (resposta === 'algo-mudou' && texto.length < 3) return res.status(400).json({ ok: false, error: 'Conte rapidinho o que mudou.' });
    if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    const r = await query(
      `UPDATE renata_anamnese_agenda
          SET mudanca_status = $2, mudanca_texto = $3, mudanca_em = now(), updated_at = now()
        WHERE confirmacao_token_hash = $1 AND status IN ('agendado','confirmado')
          AND data_hora + interval '24 hours' > now()
        RETURNING id, nome, servico, data_hora, segmento, cliente_id`,
      [hashTokenFicha(token), resposta, resposta === 'algo-mudou' ? texto : null]);
    if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível registrar agora.' });
    if (!r.rows.length) return res.status(410).json({ ok: false, error: 'Este link venceu. Avise a profissional pelo WhatsApp.' });
    const a = r.rows[0] as AgendaRow;
    let fichaLink = '';
    if (resposta === 'algo-mudou') {
      // Reabre só as fichas daquele atendimento para atualizar os pontos.
      const tf = novoTokenFicha();
      await query('UPDATE renata_anamnese_agenda SET ficha_token_hash = $2, updated_at = now() WHERE id = $1', [a.id, tf.hash]);
      let slug: string | null = null; let esp = a.segmento || 'sante'; let emailProf = '';
      if (a.cliente_id) {
        const rp = await query('SELECT slug, especialidade, email, nome FROM renata_anamnese_profissionais WHERE id = $1 LIMIT 1', [a.cliente_id]);
        slug = String(rp?.rows[0]?.slug || '') || null;
        esp = String(rp?.rows[0]?.especialidade || esp);
        emailProf = String(rp?.rows[0]?.email || '');
      }
      fichaLink = linkFichas(slug, fichaDoServico(esp, a.servico), tf.token);
      const q = quandoTexto(a.data_hora);
      const corpo = `Algo mudou antes do atendimento ⚠️\n\nCliente: ${a.nome}\nServiço: ${a.servico}\nQuando: ${q.completo}\n\nO que mudou: ${texto}\n\nA resposta já está na sua agenda, antes do atendimento.`;
      if (emailProf && emailValido(emailProf)) await sendEmailTo(emailProf, 'Algo mudou antes do atendimento', corpo, 'HENIZA Santé');
      else if (!a.cliente_id) await sendEmail('Algo mudou antes do atendimento', corpo, 'HENIZA Santé');
    }
    return res.status(200).json({ ok: true, resposta, fichaLink });
  }
  if (body.action === 'confirmacao-link-renovar') {
    if (rateLimited(req, 30, 15 * 60 * 1000, 'confirmacao-renovar')) return res.status(429).json({ ok: false, error: 'Muitas tentativas seguidas. Aguarde alguns minutos.' });
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    if (!requireLiberado(ctx, res)) return;
    if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    const clienteId = clienteIdDoContexto(ctx);
    const t = novoTokenFicha();
    const r = await query(
      clienteId
        ? `UPDATE renata_anamnese_agenda SET confirmacao_token_hash = $3, updated_at = now()
            WHERE id = $1 AND cliente_id = $2 AND status IN ('agendado','confirmado') RETURNING id`
        : `UPDATE renata_anamnese_agenda SET confirmacao_token_hash = $2, updated_at = now()
            WHERE id = $1 AND cliente_id IS NULL AND status IN ('agendado','confirmado') RETURNING id`,
      clienteId ? [clean(body.id, 80), clienteId, t.hash] : [clean(body.id, 80), t.hash]);
    if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível gerar o link agora.' });
    if (!r.rows.length) return res.status(404).json({ ok: false, error: 'Atendimento não encontrado.' });
    return res.status(200).json({ ok: true, confirmacaoLink: linkConfirmacaoDia(ctx.kind === 'cliente' ? ctx.cliente.slug : RENATA_SLUG, t.token) });
  }
  if (body.action === 'recebimento-salvar') {
    if (rateLimited(req, 10, 15 * 60 * 1000, 'recebimento')) return res.status(429).json({ ok: false, error: 'Muitas tentativas seguidas. Aguarde alguns minutos.' });
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    if (!requireLiberado(ctx, res)) return;
    if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    const cliente = ctx.kind === 'cliente' ? ctx.cliente : renataCliente();
    const chave = chaveRecebimento(cliente);
    const precos = precosLimpos(body.precos, servicosDoCliente(cliente));
    const apiKey = clean(body.apiKey, 300);
    if (apiKey) {
      const ativado = await ativarRecebimento(chave, clienteIdDoContexto(ctx), String(cliente.slug || ''), apiKey, precos)
        .catch(() => ({ ok: false as const, error: 'Não foi possível falar com o Asaas agora. Tente de novo.' }));
      if (!ativado.ok) return res.status(400).json({ ok: false, error: ativado.error });
      const rec = await getRecebimento(chave);
      return res.status(200).json({ ok: true, recebimento: recebimentoPublico(rec) });
    }
    const atual = await getRecebimento(chave);
    const r = await query(
      `INSERT INTO renata_anamnese_recebimento (chave, cliente_id, slug, precos, ativo, updated_at)
       VALUES ($1,$2,$3,$4::jsonb,false,now())
       ON CONFLICT (chave) DO UPDATE SET precos = $4::jsonb, updated_at = now()`,
      [chave, clienteIdDoContexto(ctx), String(cliente.slug || ''), JSON.stringify(precos)]);
    if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível salvar os preços agora.' });
    const rec = await getRecebimento(chave);
    return res.status(200).json({ ok: true, recebimento: recebimentoPublico(rec), jaAtivo: Boolean(atual?.ativo) });
  }
  if (body.action === 'recebimento-desativar') {
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    const cliente = ctx.kind === 'cliente' ? ctx.cliente : renataCliente();
    await query('UPDATE renata_anamnese_recebimento SET ativo = false, asaas_api_key_enc = NULL, webhook_token_hash = NULL, updated_at = now() WHERE chave = $1',
      [chaveRecebimento(cliente)]);
    return res.status(200).json({ ok: true, recebimento: { ativo: false, contaNome: '', precos: {} } });
  }
  if (body.action === 'criar-cobranca') {
    if (rateLimited(req, 10, 15 * 60 * 1000, 'criar-cobranca')) return res.status(429).json({ ok: false, error: 'Muitas tentativas seguidas. Aguarde alguns minutos.' });
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    if (ctx.kind !== 'cliente') return res.status(400).json({ ok: false, error: 'A Renata é piloto ativa: sem cobrança por aqui.' });
    const c = ctx.cliente;
    if (clienteLiberado(c) && c.pagamento_status === 'em-dia') {
      return res.status(200).json({ ok: true, assinatura: assinaturaPublica(c) });
    }
    const metodo = body.metodo === 'cartao' ? 'cartao' : 'pix';
    const periodo = body.periodo === 'anual' ? 'anual' : 'mensal';
    if (c.asaas_invoice_url && (c.pagamento_periodo || 'mensal') === periodo &&
        (c.pagamento_metodo || 'pix') === metodo) {
      return res.status(200).json({ ok: true, automatico: true, invoiceUrl: c.asaas_invoice_url, assinatura: assinaturaPublica(c) });
    }
    if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    const cobranca = await criarCobrancaSante(
      { id: c.id, nome: c.nome, email: c.email || '', whatsapp: c.whatsapp,
        documento: String(c.documento || ''), slug: c.slug || '' },
      metodo, periodo,
    ).catch(() => ({ ok: false, motivo: 'erro' } as SanteCobranca));
    if (!cobranca.ok || !cobranca.invoiceUrl) {
      // Reserva manual honesta: não libera sozinho.
      return res.status(200).json({ ok: true, automatico: false, invoiceUrl: '',
        assinatura: { ...assinaturaPublica(c), metodo, periodo },
        manual: { pix: 'pix@heniza.com', recebedor: 'Natanael Souza', contato: 'contato@heniza.com',
          valor: periodo === 'anual' ? 297 : 49 } });
    }
    return res.status(200).json({ ok: true, automatico: true, invoiceUrl: cobranca.invoiceUrl,
      assinatura: { ...assinaturaPublica(c), status: 'aguardando-pagamento', metodo, periodo, invoiceUrl: cobranca.invoiceUrl } });
  }
  if (body.action === 'update-cliente') {
    if (rateLimited(req, 30, 15 * 60 * 1000, 'editar-cliente')) return res.status(429).json({ ok: false, error: 'Muitas edições seguidas. Aguarde alguns minutos.' });
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    if (ctx.kind === 'renata') return res.status(400).json({ ok: false, error: 'Os dados da Estética Renata Frenhan nesta página são fixos por enquanto. Para mudar, fale com a HENIZA: contato@heniza.com.' });
    if (ctx.kind !== 'cliente') return res.status(403).json({ ok: false, error: 'Esta área é da cliente Santé com endereço próprio.' });
    if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    const nome = clean(body.nome, 120), cidade = clean(body.cidade, 80);
    const whatsapp = clean(body.whatsapp, 20).replace(/[^\d+()\- ]/g, '');
    const email = clean(body.email, 160).toLowerCase();
    const logo = body.logo === undefined ? undefined : logoValida(body.logo);
    const site = siteValido(body.site);
    const novaSenha = String(body.novaSenha || '');
    if (nome.length < 3) return res.status(400).json({ ok: false, error: 'Informe seu nome ou o do estabelecimento.' });
    if (cidade.length < 3) return res.status(400).json({ ok: false, error: 'Informe a cidade / bairro.' });
    const tel = whatsapp.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
    if (tel.length !== 10 && tel.length !== 11) return res.status(400).json({ ok: false, error: 'Informe WhatsApp válido com DDD.' });
    if (!emailValido(email)) return res.status(400).json({ ok: false, error: 'Informe um e-mail válido: ele recebe os avisos e recupera sua senha.' });
    if (logo === null) return res.status(400).json({ ok: false, error: 'A logomarca é grande demais ou não é imagem. Envie JPG, PNG ou WebP menor.' });
    if (site === null) return res.status(400).json({ ok: false, error: 'Site inválido. Confira o endereço ou deixe em branco.' });
    if (novaSenha && (novaSenha.length < 8 || novaSenha.length > 200)) return res.status(400).json({ ok: false, error: 'A nova senha precisa de pelo menos 8 caracteres.' });
    const r = await query(
      `UPDATE renata_anamnese_profissionais
       SET nome = $1, cidade = $2, whatsapp = $3, email = $4, registro = $5,
           sobre = $6, endereco = $7, instagram = $8, site = $9, servicos = $10,
           logo = CASE WHEN $11::boolean THEN $12 ELSE logo END,
           password_hash = CASE WHEN $13::boolean THEN $14 ELSE password_hash END,
           updated_at = now()
       WHERE id = $15
       RETURNING ${CLIENTE_COLS}`,
      [nome, cidade, whatsapp, email, clean(body.registro, 60) || null,
       clean(body.sobre, 300) || null, clean(body.endereco, 300) || null,
       instagramValido(body.instagram) || null, site || null,
       clean(body.servicos, 1200) || null,
       logo !== undefined, logo || null,
       Boolean(novaSenha), novaSenha ? hashPassword(novaSenha) : null,
       ctx.cliente.id],
    );
    if (!r || !r.rows.length) return res.status(503).json({ ok: false, error: 'Não foi possível salvar seus dados agora. Tente de novo.' });
    const atualizado = r.rows[0] as ClienteRow;
    return res.status(200).json({ ok: true, cliente: { ...clientePublico(atualizado), email: atualizado.email || '', servicosTexto: atualizado.servicos || '' } });
  }
  if (body.action === 'add-appointment' || body.action === 'update-appointment') {
    if (rateLimited(req, 60, 15 * 60 * 1000, 'agenda')) return res.status(429).json({ ok: false, error: 'Muitos registros seguidos. Aguarde alguns minutos.' });
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    if (!requireLiberado(ctx, res)) return;
    if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    const clienteId = clienteIdDoContexto(ctx);
    if (body.action === 'update-appointment') {
      const status = clean(body.status, 20);
      if (!['agendado', 'confirmado', 'cancelado', 'realizado'].includes(status)) return res.status(400).json({ ok: false, error: 'Situação inválida.' });
      const r = await query(
        clienteId
          ? 'UPDATE renata_anamnese_agenda SET status = $1, updated_at = now() WHERE id = $2 AND cliente_id = $3 RETURNING id, nome, whatsapp, email, servico, data_hora, duracao_min, status, confirmacao_enviada_em, lembrete_enviado_em, segmento, cliente_id'
          : 'UPDATE renata_anamnese_agenda SET status = $1, updated_at = now() WHERE id = $2 AND cliente_id IS NULL RETURNING id, nome, whatsapp, email, servico, data_hora, duracao_min, status, confirmacao_enviada_em, lembrete_enviado_em, segmento, cliente_id',
        clienteId ? [status, clean(body.id, 80), clienteId] : [status, clean(body.id, 80)],
      );
      if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível atualizar agora. Tente de novo.' });
      if (!r.rows.length) return res.status(404).json({ ok: false, error: 'Agendamento não encontrado.' });
      let confirmacao = { whatsapp: false, email: false };
      if (status === 'confirmado' && !r.rows[0].confirmacao_enviada_em) {
        const linhaAtualizada = ctx.kind === 'cliente'
          ? agendaRowDoCliente(r.rows[0] as AgendaRow, ctx.cliente)
          : r.rows[0] as AgendaRow;
        confirmacao = await avisarCliente(linhaAtualizada, 'confirmacao');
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
    const segmento = ctx.kind === 'cliente' ? segmentoDoCliente(ctx.cliente.especialidade) : segmentoValido(body.segmento);
    const fichaId = segmento === 'beleza' ? null : clean(body.fichaId, 80) || null;
    if (fichaId) {
      const existe = await fichaDoContexto(fichaId, ctx);
      if (!existe || !existe.rows.length) return res.status(404).json({ ok: false, error: 'Ficha da cliente não encontrada.' });
    }
    const conflito = await query(
      clienteId
        ? `SELECT id FROM renata_anamnese_agenda
           WHERE cliente_id = $3 AND status IN ('solicitado','agendado','confirmado')
             AND data_hora < $1::timestamptz + ($2::int * interval '1 minute')
             AND $1::timestamptz < data_hora + (duracao_min * interval '1 minute')
           LIMIT 1`
        : `SELECT id FROM renata_anamnese_agenda
           WHERE cliente_id IS NULL AND COALESCE(segmento,'sante') = $3 AND status IN ('solicitado','agendado','confirmado')
             AND data_hora < $1::timestamptz + ($2::int * interval '1 minute')
             AND $1::timestamptz < data_hora + (duracao_min * interval '1 minute')
           LIMIT 1`,
      [quando.toISOString(), duracao, clienteId || segmento],
    );
    if (conflito && conflito.rows.length) return res.status(409).json({ ok: false, error: 'Já existe atendimento nesse horário. Escolha outro horário ou cancele o anterior.' });
    const email = clean(body.email, 160).toLowerCase();
    if (email && !emailValido(email)) return res.status(400).json({ ok: false, error: 'E-mail da cliente inválido. Confira ou deixe em branco.' });
    const id = crypto.randomUUID();
    const tokenFicha = novoTokenFicha();
    const r = await query(
      `INSERT INTO renata_anamnese_agenda (id, ficha_id, nome, whatsapp, email, servico, data_hora, duracao_min, observacoes, status, segmento, cliente_id, ficha_token_hash, ficha_status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'confirmado',$10,$11,$12,$13)`,
      [id, fichaId, nome, whatsapp, email || null, servico, quando.toISOString(), duracao, clean(body.observacoes, 500) || null, segmento, clienteId, tokenFicha.hash, fichaId ? 'preenchida' : 'aguardando'],
    );
    if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível agendar agora. Tente de novo.' });
    const fichaLinkManual = linkFichas(ctx.kind === 'cliente' ? ctx.cliente.slug : (segmento === 'sante' ? RENATA_SLUG : null), fichaDoServico(ctx.kind === 'cliente' ? ctx.cliente.especialidade : segmento, servico), tokenFicha.token);
    const linhaBase: AgendaRow = { id, nome, whatsapp, email: email || null, servico, data_hora: quando.toISOString(), duracao_min: duracao, status: 'confirmado', confirmacao_enviada_em: null, lembrete_enviado_em: null, segmento, cliente_id: clienteId, ficha_status: fichaId ? 'preenchida' : 'aguardando', ficha_link: fichaLinkManual };
    const linhaManual = ctx.kind === 'cliente' ? agendaRowDoCliente(linhaBase, ctx.cliente) : linhaBase;
    const confirmacao = await avisarCliente(linhaManual, 'confirmacao');
    const avisoProfissional = await avisarProfissional(linhaManual, 'profissional', confirmacao.whatsapp || confirmacao.email);
    if (confirmacao.whatsapp || confirmacao.email) {
      await query('UPDATE renata_anamnese_agenda SET confirmacao_enviada_em = now(), updated_at = now() WHERE id = $1', [id]);
    }
    return res.status(201).json({ ok: true, id, status: 'confirmado', confirmacao, avisoProfissional, fichaLink: fichaLinkManual, fichaStatus: fichaId ? 'preenchida' : 'aguardando' });
  }
  if (body.action === 'register-professional') {
    if (rateLimited(req, 5, 15 * 60 * 1000, 'cadastro-profissional')) return res.status(429).json({ ok: false, error: 'Muitos cadastros seguidos deste aparelho. Aguarde alguns minutos.' });
    if (clean(body.website)) return res.status(400).json({ ok: false, error: 'Envio recusado.' });
    const nome = clean(body.nome, 120), especialidade = clean(body.especialidade, 30), cidade = clean(body.cidade, 80);
    const whatsapp = clean(body.whatsapp, 20).replace(/[^\d+()\- ]/g, '');
    const slug = slugValido(body.slug);
    const email = clean(body.email, 160).toLowerCase();
    const senha = String(body.senha || '');
    const logo = logoValida(body.logo);
    const site = siteValido(body.site);
    if (nome.length < 3) return res.status(400).json({ ok: false, error: 'Informe seu nome ou o do estabelecimento.' });
    if (especialidade !== 'estetica' && !SEGMENTOS[especialidade]) return res.status(400).json({ ok: false, error: 'Escolha a especialidade.' });
    if (!slug) return res.status(400).json({ ok: false, error: 'Escolha seu endereço: só letras minúsculas, números e hífen, com pelo menos 3 letras. Ex.: sante.heniza.com/clinica-da-ana' });
    if (cidade.length < 3) return res.status(400).json({ ok: false, error: 'Informe a cidade / bairro.' });
    const tel = whatsapp.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
    if (tel.length !== 10 && tel.length !== 11) return res.status(400).json({ ok: false, error: 'Informe WhatsApp válido com DDD.' });
    if (!emailValido(email)) return res.status(400).json({ ok: false, error: 'Informe um e-mail válido: ele recebe os avisos e recupera sua senha. Ele não aparece no catálogo.' });
    if (senha.length < 8 || senha.length > 200) return res.status(400).json({ ok: false, error: 'Crie uma senha com pelo menos 8 caracteres.' });
    if (logo === null) return res.status(400).json({ ok: false, error: 'A logomarca é grande demais ou não é imagem. Envie JPG, PNG ou WebP menor.' });
    if (site === null) return res.status(400).json({ ok: false, error: 'Site inválido. Confira o endereço ou deixe em branco.' });
    if (body.consentimento !== true) return res.status(400).json({ ok: false, error: 'Marque a autorização para aparecer no catálogo.' });
    if (body.contratoAceito !== true) return res.status(400).json({ ok: false, error: 'Leia o contrato e marque o aceite: R$ 49,00/mês nos 3 primeiros meses, depois R$ 99,00/mês, ou anual com 25% de desconto em 3x de R$ 297,00.' });
    const pagamentoMetodo = body.pagamentoMetodo === 'cartao' ? 'cartao' : 'pix';
    const pagamentoPeriodo = body.pagamentoPeriodo === 'anual' ? 'anual' : 'mensal';
    const planoSante = pagamentoPeriodo === 'anual'
      ? 'anual-891-3x' : 'fundador-49-3meses-depois-99';
    const responsavel = clean(body.responsavel, 120);
    if (responsavel.split(/\s+/).filter(Boolean).length < 2) return res.status(400).json({ ok: false, error: 'Informe o nome completo do responsável pelo contrato.' });
    const documento = clean(body.documento, 20).replace(/\D/g, '');
    if (documento.length !== 11 && documento.length !== 14) return res.status(400).json({ ok: false, error: 'Informe CPF (11 números) ou CNPJ (14 números) do responsável, para o contrato e o pagamento.' });
    if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento. Tente de novo em alguns minutos.' });
    const existente = await getClienteBySlug(slug);
    if (existente === undefined) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    if (existente) return res.status(409).json({ ok: false, error: `O endereço sante.heniza.com/${slug} já está em uso. Escolha outro nome para o endereço.` });
    const id = crypto.randomUUID();
    const r = await query(
      `INSERT INTO renata_anamnese_profissionais
       (id, nome, especialidade, cidade, whatsapp, email, registro, sobre, slug, logo, endereco, instagram, site, servicos, password_hash, responsavel, documento, plano, contrato_aceito_em, pagamento_status, ativo)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,now(),'pendente',false)
       RETURNING ${CLIENTE_COLS}`,
      [id, nome, especialidade, cidade, whatsapp, email, clean(body.registro, 60) || null,
       clean(body.sobre, 300) || null, slug, logo || null, clean(body.endereco, 300) || null,
       instagramValido(body.instagram) || null, site || null, clean(body.servicos, 1200) || null,
       hashPassword(senha), responsavel, documento, planoSante],
    );
    if (!r || !r.rows.length) {
      const corrida = await getClienteBySlug(slug);
      if (corrida) return res.status(409).json({ ok: false, error: `O endereço sante.heniza.com/${slug} já está em uso. Escolha outro nome para o endereço.` });
      return res.status(503).json({ ok: false, error: 'Não foi possível cadastrar agora. Tente de novo.' });
    }
    const cliente = r.rows[0] as ClienteRow;
    // Cobrança automática desde o início (Pix ou cartão, mensal ou
    // anual 3x). Cadastro nasce pendente/inativo: agenda, fichas,
    // página pública e catálogo só liberam após o webhook confirmar.
    // Se o Asaas falhar, cai no Pix manual (comprovante para
    // contato@heniza.com), sem liberar sozinho.
    const cobranca = await criarCobrancaSante(
      { id, nome, email, whatsapp, documento, slug },
      pagamentoMetodo, pagamentoPeriodo,
    ).catch(() => ({ ok: false, motivo: 'erro' } as SanteCobranca));
    return res.status(201).json({ ok: true, cliente: clientePublico(cliente),
      url: `https://sante.heniza.com/${slug}`, plano: planoSante,
      pagamento: {
        status: cobranca.ok ? 'aguardando-pagamento' : 'pendente',
        automatico: cobranca.ok, metodo: pagamentoMetodo, periodo: pagamentoPeriodo,
        invoiceUrl: cobranca.invoiceUrl || '',
        mensalFundador: SANTE_MENSAL_FUNDADOR_CENTS / 100,
        mesesFundador: SANTE_MESES_FUNDADOR,
        mensalNormal: SANTE_MENSAL_NORMAL_CENTS / 100,
        anualTotal: SANTE_ANUAL_TOTAL_CENTS / 100,
        anualParcelas: SANTE_ANUAL_PARCELAS,
        anualParcela: SANTE_ANUAL_TOTAL_CENTS / SANTE_ANUAL_PARCELAS / 100,
        pix: 'pix@heniza.com', recebedor: 'Natanael Souza',
        contato: 'contato@heniza.com',
      } });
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
    if (body.cliente && !slugValido(body.cliente)) return res.status(400).json({ ok: false, error: 'Endereço inválido.' });
    const slug = slugValido(body.cliente);
    let cliente: ClienteRow | null = null;
    if (slug) {
      const achado = await getClienteBySlug(slug);
      if (achado === undefined) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
      if (!achado) return res.status(404).json({ ok: false, error: 'Endereço não encontrado.' });
      if (!clienteLiberado(achado)) return res.status(403).json({ ok: false, codigo: 'pagamento-pendente', error: 'Esta página está aguardando ativação e ainda não recebe agendamentos.' });
      if (!(await agendaAtiva(achado))) return res.status(403).json({ ok: false, codigo: 'agenda-desativada', error: 'A agenda está desativada no momento. Fale com a profissional pelo WhatsApp.' });
      cliente = achado;
    }
    const segmento = cliente ? segmentoDoCliente(cliente.especialidade) : segmentoValido(body.segmento);
    const servicosAceitos = cliente ? servicosDoCliente(cliente) : servicosDoSegmento(segmento);
    if (!servicosAceitos.includes(servico)) return res.status(400).json({ ok: false, error: 'Escolha o serviço.' });
    if (Number.isNaN(quando.getTime())) return res.status(400).json({ ok: false, error: 'Escolha um horário livre.' });
    if (quando.getTime() <= Date.now()) return res.status(400).json({ ok: false, error: 'Esse horário já passou. Escolha outro.' });
    if (quando.getTime() > Date.now() + 60 * 24 * 60 * 60 * 1000) return res.status(400).json({ ok: false, error: 'Escolha uma data dentro dos próximos 60 dias.' });
    const sp = partesSP(quando);
    if (sp.diaSemana === 'Sun' || sp.minuto !== 0 || sp.hora < 8 || sp.hora > 18) return res.status(400).json({ ok: false, error: 'Horários de segunda a sábado, das 8h às 18h. Escolha um horário livre.' });
    const legado = cliente?.slug === RENATA_SLUG ? null : cliente;
    const conflito = await query(
      legado
        ? `SELECT id FROM renata_anamnese_agenda
           WHERE cliente_id = $2 AND status IN ('solicitado','agendado','confirmado')
             AND data_hora < $1::timestamptz + interval '60 minutes'
             AND $1::timestamptz < data_hora + (duracao_min * interval '1 minute')
           LIMIT 1`
        : `SELECT id FROM renata_anamnese_agenda
           WHERE cliente_id IS NULL AND COALESCE(segmento,'sante') = $2 AND status IN ('solicitado','agendado','confirmado')
             AND data_hora < $1::timestamptz + interval '60 minutes'
             AND $1::timestamptz < data_hora + (duracao_min * interval '1 minute')
           LIMIT 1`,
      [quando.toISOString(), legado ? legado.id : segmento],
    );
    if (!conflito) return res.status(503).json({ ok: false, error: 'Não foi possível pedir agora. Tente de novo.' });
    if (conflito.rows.length) return res.status(409).json({ ok: false, error: 'Esse horário acabou de ser ocupado. Escolha outro horário livre.' });
    const email = clean(body.email, 160).toLowerCase();
    if (email && !emailValido(email)) return res.status(400).json({ ok: false, error: 'E-mail inválido. Confira ou deixe em branco.' });
    const id = crypto.randomUUID();
    const tokenFicha = novoTokenFicha();
    // Pagamento da cliente para a profissional: só quando ela ativou a
    // conta Asaas dela E definiu preço para este serviço. Sem preço ou
    // sem ativação, agenda sem pagamento, como hoje — nunca cobramos
    // para a conta da HENIZA no lugar dela.
    const rec = cliente ? await getRecebimento(chaveRecebimento(cliente)) : null;
    const precoCents = rec?.ativo && rec.asaas_api_key_enc
      ? Number((rec.precos || {})[servico] || 0) : 0;
    const metodo = body.pagamentoMetodo === 'cartao' ? 'cartao' : body.pagamentoMetodo === 'pix' ? 'pix' : '';
    let cobranca: { invoiceUrl: string; paymentId: string } | null = null;
    if (precoCents > 0) {
      if (!metodo) return res.status(400).json({ ok: false, error: 'Este serviço tem pagamento online: escolha Pix ou cartão para concluir o agendamento.' });
      const criada = await criarCobrancaCliente(rec!, {
        agendamentoId: id, nome, whatsapp, email, servico,
        valorCents: precoCents, metodo, quando,
        slug: String(cliente?.slug || RENATA_SLUG),
        nomeProfissional: String(cliente?.nome || 'profissional'),
      }).catch(() => ({ ok: false as const }));
      if (!criada.ok) {
        return res.status(502).json({ ok: false, error: 'O horário não foi agendado porque a cobrança não abriu na conta da profissional. Tente de novo ou fale com ela pelo WhatsApp.' });
      }
      cobranca = criada;
    }
    const obs = ((segmento === 'beleza' && !cliente ? 'Agenda Beleza: agendado pela cliente pelo link, agendado automaticamente. ' : 'Agendado pela cliente pelo site, agendado automaticamente. ') + clean(body.observacoes, 400)).trim();
    const r = await query(
      `INSERT INTO renata_anamnese_agenda (id, ficha_id, nome, whatsapp, email, servico, data_hora, duracao_min, observacoes, status, segmento, cliente_id, ficha_token_hash, ficha_status, cobranca_status, cobranca_valor_cents, cobranca_metodo, cobranca_payment_id, cobranca_invoice_url)
       VALUES ($1,NULL,$2,$3,$4,$5,$6,60,$7,'confirmado',$8,$9,$10,'aguardando',$11,$12,$13,$14,$15)`,
      [id, nome, whatsapp, email || null, servico, quando.toISOString(), obs, segmento, cliente?.slug === RENATA_SLUG ? null : (cliente?.id || null), tokenFicha.hash,
       cobranca ? 'aguardando' : 'sem-cobranca', cobranca ? precoCents : null,
       cobranca ? metodo : null, cobranca?.paymentId || null, cobranca?.invoiceUrl || null],
    );
    if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível agendar agora. Tente de novo.' });
    const fichaLink = linkFichas(cliente?.slug, fichaDoServico(cliente?.especialidade || segmento, servico), tokenFicha.token);
    const linhaBase: AgendaRow = { id, nome, whatsapp, email: email || null, servico, data_hora: quando.toISOString(), duracao_min: 60, status: 'confirmado', confirmacao_enviada_em: null, lembrete_enviado_em: null, segmento, cliente_id: cliente?.id || null, ficha_status: 'aguardando', ficha_link: fichaLink };
    const linha = cliente ? agendaRowDoCliente(linhaBase, cliente) : linhaBase;
    const confirmacao = await avisarCliente(linha, 'confirmacao');
    if (confirmacao.whatsapp || confirmacao.email) {
      await query('UPDATE renata_anamnese_agenda SET confirmacao_enviada_em = now(), updated_at = now() WHERE id = $1', [id]);
    }
    // A profissional recebe a mensagem específica dela na hora, sem
    // precisar confirmar nada; a cliente já recebeu a dela acima.
    const avisoProfissional = await avisarProfissional(linha, 'cliente', confirmacao.whatsapp || confirmacao.email);
    return res.status(201).json({ ok: true, id, status: 'confirmado', confirmacao, avisoProfissional, fichaLink, fichaStatus: 'aguardando',
      pagamento: cobranca ? { status: 'aguardando', valorCents: precoCents, metodo, invoiceUrl: cobranca.invoiceUrl } : null });
  }
  if (body.action === 'save-plan') {
    if (rateLimited(req, 30, 15 * 60 * 1000, 'plano')) return res.status(429).json({ ok: false, error: 'Muitos registros seguidos. Aguarde alguns minutos.' });
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    if (!requireLiberado(ctx, res)) return;
    if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    const raw = (body.plano || {}) as Record<string, unknown>;
    const plano = Object.fromEntries(['valor', 'procedimento', 'regioes', 'frequencia', 'objetivo', 'cuidados'].map((k) => [k, clean(raw[k], 1500)]));
    const clienteId = clienteIdDoContexto(ctx);
    const r = await query(
      clienteId
        ? 'UPDATE renata_anamnese SET plano = $1::jsonb WHERE id = $2 AND cliente_id = $3 RETURNING id'
        : 'UPDATE renata_anamnese SET plano = $1::jsonb WHERE id = $2 AND cliente_id IS NULL RETURNING id',
      clienteId ? [JSON.stringify(plano), clean(body.fichaId, 80), clienteId] : [JSON.stringify(plano), clean(body.fichaId, 80)],
    );
    if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível salvar agora. Tente de novo.' });
    if (!r.rows.length) return res.status(404).json({ ok: false, error: 'Ficha não encontrada.' });
    return res.status(200).json({ ok: true });
  }
  if (body.action === 'add-session') {
    if (rateLimited(req, 30, 15 * 60 * 1000, 'sessao')) return res.status(429).json({ ok: false, error: 'Muitos registros seguidos. Aguarde alguns minutos.' });
    const ctx = await requireAuth(req, res);
    if (!ctx) return;
    if (!requireLiberado(ctx, res)) return;
    if (!(await ensureSchema())) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    const fichaId = clean(body.fichaId, 80);
    const tipo = body.tipo === 'intercorrencia' || body.tipo === 'avaliacao' ? body.tipo : 'sessao';
    const mapa = tipo === 'avaliacao' ? JSON.stringify(cleanObj(body.mapa) || {}) : null;
    if (mapa && mapa.length > 20_000) return res.status(400).json({ ok: false, error: 'Avaliação grande demais. Encurte as observações.' });
    const existe = await fichaDoContexto(fichaId, ctx);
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

  if (!(await ensureSchema())) {
    return res.status(503).json({ ok: false, error: 'Não foi possível salvar agora (banco indisponível). Tente de novo em alguns minutos ou avise a profissional.' });
  }
  if (body.cliente && !slugValido(body.cliente)) return res.status(400).json({ ok: false, error: 'Endereço inválido.' });
  const slugFicha = slugValido(body.cliente);
  const atendimentoToken = clean(body.atendimentoToken, 80);
  let atendimento: { id: string; servico: string; data_hora: string; segmento: string | null; cliente_id: string | null; cobranca_valor_cents?: number | null } | null = null;
  if (atendimentoToken) {
    if (!/^[a-f0-9]{48}$/.test(atendimentoToken)) return res.status(400).json({ ok: false, error: 'Link das fichas inválido. Peça um link novo para a profissional.' });
    const ra = await query(
      `SELECT id, servico, data_hora, segmento, cliente_id, cobranca_valor_cents FROM renata_anamnese_agenda
        WHERE ficha_token_hash = $1 AND status IN ('agendado','confirmado')
          AND data_hora + interval '24 hours' > now() LIMIT 1`,
      [hashTokenFicha(atendimentoToken)]);
    if (!ra) return res.status(503).json({ ok: false, error: 'Não foi possível conferir o link das fichas agora.' });
    if (!ra.rows.length) return res.status(410).json({ ok: false, error: 'Este link das fichas venceu. Peça um link novo para a profissional.' });
    atendimento = ra.rows[0] as typeof atendimento;
  }
  const conviteToken = clean(body.conviteToken, 80);
  let convite: { id: string; cliente_id: string | null; slug: string | null; ficha: string; valor_cents?: number | null; valor_tipo?: string | null; contrato_ativo?: boolean | null; contrato_texto?: string | null } | null = null;
  if (conviteToken) {
    if (!/^[a-f0-9]{48}$/.test(conviteToken)) return res.status(400).json({ ok: false, error: 'Link da ficha inválido. Peça um link novo para a profissional.' });
    const rc = await query(
      `SELECT id, cliente_id, slug, ficha, valor_cents, valor_tipo, contrato_ativo, contrato_texto FROM renata_anamnese_convites_ficha
        WHERE token_hash = $1 AND expira_em > now() LIMIT 1`, [hashTokenFicha(conviteToken)]);
    if (!rc) return res.status(503).json({ ok: false, error: 'Não foi possível conferir o link da ficha agora.' });
    if (!rc.rows.length) return res.status(410).json({ ok: false, error: 'Este link da ficha venceu. Peça um link novo para a profissional.' });
    convite = rc.rows[0] as typeof convite;
    if (slugFicha && convite.slug && convite.slug !== slugFicha) {
      return res.status(400).json({ ok: false, error: 'Este link da ficha é de outro endereço. Peça um link novo para a profissional.' });
    }
  }
  // Regra do Tael (27/12/2026): ficha só após o agendamento ou por
  // link enviado pela profissional — visitante sem link não envia.
  if (!atendimento && !convite) {
    return res.status(403).json({ ok: false, codigo: 'ficha-so-com-link', error: 'A ficha abre pelo link do seu agendamento ou pelo link que a profissional envia. Agende um horário ou peça o link para ela.' });
  }
  let clienteFicha: ClienteRow | null = null;
  if (slugFicha) {
    const achado = await getClienteBySlug(slugFicha);
    if (achado === undefined) return res.status(503).json({ ok: false, error: 'Banco indisponível no momento.' });
    if (!achado) return res.status(404).json({ ok: false, error: 'Endereço não encontrado.' });
    if (!clienteLiberado(achado)) return res.status(403).json({ ok: false, codigo: 'pagamento-pendente', error: 'Esta página está aguardando ativação e ainda não recebe fichas.' });
    clienteFicha = achado;
    if (clienteFicha.especialidade === 'beleza' && !atendimento) {
      return res.status(400).json({ ok: false, error: 'Este endereço é de agenda (beleza): a triagem leve chega pelo link das fichas do atendimento.' });
    }
    const trilha = clean((body.profissao as Record<string, unknown> | undefined)?.trilha, 80);
    if (clienteFicha.especialidade === 'estetica' && trilha) {
      return res.status(400).json({ ok: false, error: 'Ficha não confere com a especialidade deste endereço.' });
    }
    if (clienteFicha.especialidade !== 'estetica' && trilha !== SEGMENTOS[clienteFicha.especialidade]?.titulo) {
      return res.status(400).json({ ok: false, error: 'Ficha não confere com a especialidade deste endereço.' });
    }
  }
  // Valor do contrato vem só do link (profissional colocou antes de
  // enviar) ou da cobrança do agendamento; sem isso, campo some —
  // cliente não preenche valor e nada é inventado (Tael, 28/12/2026).
  const contratoBody = { ...((body.contrato || {}) as Record<string, unknown>) };
  if (convite && convite.contrato_ativo === false) {
    // Profissional desligou o contrato antes de enviar o link: a ficha
    // vai sem contrato, sem valor e sem aceite de contrato.
    for (const k of Object.keys(contratoBody)) delete contratoBody[k];
    contratoBody.contratoDesabilitado = 'Contrato não enviado neste link (desligado pela profissional)';
  } else {
    if (convite?.contrato_texto) contratoBody.contratoTexto = convite.contrato_texto;
    const valorContrato = convite?.valor_tipo === 'combinar' ? null : convite?.valor_cents || atendimento?.cobranca_valor_cents || null;
    if (valorContrato) {
      contratoBody.servicoValor = (Number(valorContrato) / 100).toFixed(2).replace('.', ',');
      if (convite?.valor_tipo === 'pacote') contratoBody.servicoValorTipo = 'Pacote';
      else if (convite?.valor_tipo === 'sessao') contratoBody.servicoValorTipo = 'Sessão individual';
    } else {
      delete contratoBody.servicoValor;
      if (convite?.valor_tipo === 'combinar') contratoBody.valorACombinar = 'A combinar — profissional preenche após o atendimento';
    }
  }
  const payload = cleanObj({
    dados: body.dados, cirurgia: body.cirurgia, saude: body.saude, habitos: body.habitos, criolipolise: body.criolipolise, contrato: contratoBody, profissao: body.profissao,
    posOperatorio: body.posOperatorio, consentimento: true, veracidade: true,
    assinadoEm: new Date().toISOString(),
  }) as Record<string, unknown>;
  if (clienteFicha) {
    payload.cliente = { slug: clienteFicha.slug, nome: clienteFicha.nome, especialidade: clienteFicha.especialidade };
  }
  if (atendimento) {
    payload.atendimento = { id: atendimento.id, servico: atendimento.servico, dataHora: atendimento.data_hora };
  }

  const id = crypto.randomUUID();
  const protocol = (clienteFicha ? 'HS-' : 'RF-') + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + crypto.randomBytes(3).toString('hex').toUpperCase();
  const integrity = crypto.createHash('sha256').update(JSON.stringify(payload) + signature + autorizacao + JSON.stringify(fotos)).digest('hex');
  const r = await query(
    'INSERT INTO renata_anamnese (id, protocol, nome, whatsapp, payload, signature, integrity_hash, autorizacao, fotos, cliente_id) VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9::jsonb,$10)',
    [id, protocol, nome, whatsapp, JSON.stringify(payload), signature, integrity, autorizacao || null, JSON.stringify(fotos), clienteFicha?.id || atendimento?.cliente_id || convite?.cliente_id || null],
  );
  if (!r) return res.status(503).json({ ok: false, error: 'Não foi possível salvar agora. Tente de novo em alguns minutos.' });
  if (convite) {
    await query('UPDATE renata_anamnese_convites_ficha SET usado_em = now() WHERE id = $1', [convite.id]);
  }
  if (atendimento) {
    await query(
      `UPDATE renata_anamnese_agenda SET ficha_id = $2, ficha_status = 'preenchida',
         ficha_preenchida_em = now(), updated_at = now() WHERE id = $1`,
      [atendimento.id, id]);
  }
  // aviso à profissional, sem dados de saúde; falha no e-mail não desfaz a ficha
  const trilhaProf = clean((body.profissao as Record<string, unknown> | undefined)?.trilha, 80);
  const marcaFicha = clienteFicha ? clienteFicha.nome : trilhaProf ? `HENIZA ${trilhaProf}` : 'Estética Renata Frenhan';
  const linkFicha = clienteFicha ? `https://sante.heniza.com/${clienteFicha.slug}?area=1` : 'https://sante.heniza.com/estetica_renata_frenhan?area=1';
  const textoFicha = atendimento
    ? `Fichas recebidas antes do atendimento ✓\n\nCliente: ${nome}\nServiço: ${atendimento.servico}\nQuando: ${quandoTexto(atendimento.data_hora).completo}\nProtocolo: ${protocol}\n\nA ficha já caiu no histórico da cliente. Para ver: ${linkFicha}\n\n${marcaFicha}`
    : `Uma nova ficha foi preenchida.\n\nCliente: ${nome}\nProtocolo: ${protocol}\n\nPara ver: ${linkFicha}\n\n${marcaFicha}`;
  let emailProfissional = clienteFicha?.email || '';
  if (!emailProfissional && atendimento?.cliente_id) {
    const rp = await query('SELECT email FROM renata_anamnese_profissionais WHERE id = $1 LIMIT 1', [atendimento.cliente_id]);
    emailProfissional = String(rp?.rows[0]?.email || '');
  }
  if (emailProfissional && emailValido(emailProfissional)) {
    await sendEmailTo(emailProfissional, atendimento ? 'Fichas recebidas antes do atendimento' : 'Nova ficha de anamnese preenchida', textoFicha, marcaFicha);
  } else if (!clienteFicha) {
    await sendEmail(
      trilhaProf ? `Nova ficha ${marcaFicha} preenchida` : 'Nova ficha de anamnese preenchida',
      textoFicha,
      marcaFicha,
    );
  }
  return res.status(201).json({ ok: true, protocol, nome });
}

function safeParse(s: string): Record<string, unknown> {
  try { return JSON.parse(s); } catch { return {}; }
}
