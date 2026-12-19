/**
 * Cotação de peças com fornecedores — Fase 1 (link por token).
 * Rota: /api/quotes (vercel.json reescreve para /api/misc?r=quotes).
 *
 * Autenticado (gestor/orcamento, platformAdmin ok):
 *   GET  ?osId=...                 -> { ok, quotes: [QuoteView] }
 *   POST { action:'create', osId, supplierIds, items, note? }
 *                                  -> { ok, quote, links } (token só aqui)
 *   POST { action:'choose', quoteId, choices } -> { ok, quote }
 *   POST { action:'close', quoteId }           -> { ok, quote }
 * Público por token (sem login, quem tem o link responde):
 *   GET  /api/quotes?t=TOKEN       -> HTML do formulário (celular primeiro)
 *   POST /api/quotes?t=TOKEN       -> grava a resposta, HTML de obrigado
 *
 * Privacidade: o fornecedor vê só peça + veículo. Placa, cliente e a
 * observação interna nunca entram na cotação nem na página pública.
 * Nada de raspagem: quem envia o link é a pessoa (WhatsApp pronto).
 * Desenho em docs/oficia-cotacao-fornecedores.md.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAiSession } from './aiGuard.js';
import { normalizeRole, getOsFlow } from './sectorStore.js';
import { listSuppliers } from './supplierStore.js';
import {
  createQuote,
  findQuoteByToken,
  getQuote,
  listQuotes,
  quoteViewStatus,
  saveQuote,
  toQuoteView,
  type QuoteAvailability,
  type QuoteItem,
  type QuoteResponse,
  type QuoteResponseItem,
  type SupplierQuote,
} from './quoteStore.js';

const QUOTE_TTL_MS = 72 * 60 * 60 * 1000;
const MAX_ITEMS = 20;
const MAX_SUPPLIERS = 20;
const MAX_PRICE = 1_000_000;
const MAX_LEAD_HOURS = 24 * 365;

const clean = (v: unknown, max = 200) => String(v ?? '').trim().slice(0, max);
const round2 = (v: number) => Math.round(v * 100) / 100;

function escapeHtml(s: string): string {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function brl(v: number): string {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function fmtDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  } catch { return iso; }
}

function publicBase(req: VercelRequest): string {
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || 'heniza.vercel.app';
  const proto = (req.headers['x-forwarded-proto'] as string) || 'https';
  return `${proto}://${host}`;
}

/** Aceita JSON e form urlencoded, objeto já parseado ou string crua. */
function parseBody(req: VercelRequest): Record<string, unknown> {
  const body = req.body as unknown;
  if (!body) return {};
  if (typeof body === 'object') return body as Record<string, unknown>;
  if (typeof body === 'string') {
    const text = body.trim().slice(0, 100_000);
    if (!text) return {};
    try { return JSON.parse(text) as Record<string, unknown>; } catch { /* form */ }
    const out: Record<string, unknown> = {};
    for (const [key, value] of new URLSearchParams(text)) out[key] = value;
    return out;
  }
  return {};
}

/** "1.234,56", "1234,56" e "1234.56" viram 1234.56. Vazio/inválido = null. */
function parseNumber(raw: unknown): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  let text = clean(raw, 40).replace(/R\$\s*/i, '').replace(/\s/g, '');
  if (!text) return null;
  if (text.includes(',')) text = text.replace(/\./g, '').replace(',', '.');
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}

// ---------------------------------------------------------------------------
// Rate limit do POST público (por IP, em memória da instância, best-effort)
// ---------------------------------------------------------------------------
const PUBLIC_WINDOW_MS = 15 * 60 * 1000;
const PUBLIC_MAX = 30;
const publicHits = new Map<string, number[]>();

function publicRateLimited(req: VercelRequest): boolean {
  const fwd = req.headers['x-forwarded-for'];
  const ip = (Array.isArray(fwd) ? fwd[0] : fwd || '').split(',')[0].trim() || 'unknown';
  const now = Date.now();
  const list = (publicHits.get(ip) || []).filter((ts) => now - ts < PUBLIC_WINDOW_MS);
  list.push(now);
  publicHits.set(ip, list);
  if (publicHits.size > 5000) publicHits.clear();
  return list.length > PUBLIC_MAX;
}

// ---------------------------------------------------------------------------
// Parte autenticada
// ---------------------------------------------------------------------------

function whatsappUrl(whatsapp: string | undefined, text: string): string | null {
  const digits = String(whatsapp || '').replace(/\D/g, '');
  let withCountry: string | null = null;
  if (digits.length === 10 || digits.length === 11) withCountry = `55${digits}`;
  else if ((digits.length === 12 || digits.length === 13) && digits.startsWith('55')) withCountry = digits;
  if (!withCountry) return null;
  return `https://wa.me/${withCountry}?text=${encodeURIComponent(text)}`;
}

async function createQuoteAction(
  req: VercelRequest,
  res: VercelResponse,
  workshopId: string,
  createdBy: string,
  body: Record<string, unknown>
) {
  const osId = clean(body.osId, 80);
  if (!osId) return res.status(400).json({ ok: false, error: 'Informe a OS da cotação.' });
  const os = await getOsFlow(workshopId, osId);
  if (!os) return res.status(404).json({ ok: false, error: 'OS não encontrada nesta oficina.' });

  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length < 1 || rawItems.length > MAX_ITEMS) {
    return res.status(400).json({ ok: false, error: `Informe de 1 a ${MAX_ITEMS} peças para cotar.` });
  }
  const items: QuoteItem[] = [];
  for (const raw of rawItems) {
    const item = (raw || {}) as Record<string, unknown>;
    const description = clean(item.description, 200);
    const qty = parseNumber(item.qty ?? 1);
    if (!description) {
      return res.status(400).json({ ok: false, error: 'Toda peça precisa de descrição.' });
    }
    if (qty === null || qty <= 0 || qty > 9999) {
      return res.status(400).json({ ok: false, error: `Quantidade inválida para "${description}".` });
    }
    items.push({ description, qty });
  }

  const supplierIds = [...new Set(
    (Array.isArray(body.supplierIds) ? body.supplierIds : [])
      .map((id) => clean(id, 110)).filter(Boolean)
  )];
  if (supplierIds.length < 1 || supplierIds.length > MAX_SUPPLIERS) {
    return res.status(400).json({ ok: false, error: `Escolha de 1 a ${MAX_SUPPLIERS} fornecedores de peças.` });
  }
  const partsSuppliers = await listSuppliers(workshopId, 'parts');
  const chosen = supplierIds.map((id) => partsSuppliers.find((s) => s.id === id));
  const invalidAt = chosen.findIndex((s) => !s || !s.active);
  if (invalidAt >= 0) {
    const supplier = chosen[invalidAt];
    return res.status(400).json({
      ok: false,
      error: supplier
        ? `O fornecedor "${supplier.name}" está inativo. Reative no cadastro ou tire da cotação.`
        : 'Fornecedor não encontrado ou não é fornecedor de peças desta oficina.',
    });
  }
  const suppliers = chosen as NonNullable<(typeof chosen)[number]>[];

  // Veículo vem da OS. Placa e cliente NUNCA entram na cotação.
  const vehicle = clean(os.vehicle, 160) || 'Veículo da OS';
  const { quote, tokens } = await createQuote(workshopId, {
    osId,
    vehicle,
    items,
    note: clean(body.note, 500) || undefined,
    suppliers: suppliers.map((s) => ({ id: s.id, name: s.name, supplierType: s.supplierType })),
    createdBy,
    expiresAt: new Date(Date.now() + QUOTE_TTL_MS).toISOString(),
  });

  const base = publicBase(req);
  const links = suppliers.map((supplier) => {
    const token = tokens.find((t) => t.supplierId === supplier.id)?.token || '';
    const url = `${base}/api/quotes?t=${token}`;
    const text =
      `Olá, ${supplier.name}! Pode cotar ${items.length === 1 ? 'esta peça' : `estas ${items.length} peças`} ` +
      `para ${vehicle}? É só responder neste link (vale 72h): ${url}`;
    return {
      supplierId: supplier.id,
      supplierName: supplier.name,
      supplierType: supplier.supplierType || 'outro',
      url,
      whatsappUrl: whatsappUrl(supplier.whatsapp, text),
    };
  });

  return res.status(200).json({ ok: true, quote: toQuoteView(quote), links });
}

async function chooseQuoteAction(
  res: VercelResponse,
  workshopId: string,
  body: Record<string, unknown>
) {
  const quote = await getQuote(workshopId, clean(body.quoteId, 80));
  if (!quote) return res.status(404).json({ ok: false, error: 'Cotação não encontrada nesta oficina.' });
  if (quote.status === 'encerrada') {
    return res.status(409).json({ ok: false, error: 'Cotação encerrada: não dá mais para escolher.' });
  }
  const rawChoices = Array.isArray(body.choices) ? body.choices : [];
  if (rawChoices.length < 1 || rawChoices.length > quote.items.length) {
    return res.status(400).json({ ok: false, error: 'Informe a escolha de pelo menos uma peça.' });
  }
  // Mescla com as escolhas já gravadas (escolha nova por peça substitui).
  const merged = new Map(quote.choices.map((c) => [c.itemIndex, c.supplierId]));
  for (const raw of rawChoices) {
    const choice = (raw || {}) as Record<string, unknown>;
    const itemIndex = Number(choice.itemIndex);
    const supplierId = clean(choice.supplierId, 110);
    if (!Number.isInteger(itemIndex) || itemIndex < 0 || itemIndex >= quote.items.length) {
      return res.status(400).json({ ok: false, error: 'Peça da escolha não existe nesta cotação.' });
    }
    const invite = quote.invites.find((i) => i.supplierId === supplierId);
    const answered = invite?.response?.items[itemIndex];
    if (!invite || !answered || answered.availability === 'sem') {
      return res.status(400).json({
        ok: false,
        error: `O fornecedor escolhido ainda não respondeu (ou não tem) a peça "${quote.items[itemIndex].description}".`,
      });
    }
    merged.set(itemIndex, supplierId);
  }
  quote.choices = [...merged.entries()]
    .map(([itemIndex, supplierId]) => ({ itemIndex, supplierId }))
    .sort((a, b) => a.itemIndex - b.itemIndex);
  quote.status = 'escolhida';
  return res.status(200).json({ ok: true, quote: toQuoteView(await saveQuote(quote)) });
}

async function authenticatedHandler(req: VercelRequest, res: VercelResponse) {
  const session = await requireAiSession(req, res, 240);
  if (!session) return;
  const role = normalizeRole(session.sector || session.role, session.isAdmin);
  if (!session.platformAdmin && role !== 'gestor' && role !== 'orcamento') {
    return res.status(403).json({ ok: false, error: 'Cotação com fornecedores é do Financeiro (ou gestor).' });
  }
  const workshopId = session.workshopId;

  if (req.method === 'GET') {
    const osId = clean(req.query?.osId, 80) || undefined;
    const quotes = await listQuotes(workshopId, osId, 50);
    return res.status(200).json({ ok: true, quotes: quotes.map(toQuoteView) });
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const body = parseBody(req);
  const action = clean(body.action, 40);
  if (action === 'create') {
    return createQuoteAction(req, res, workshopId, session.email, body);
  }
  if (action === 'choose') return chooseQuoteAction(res, workshopId, body);
  if (action === 'close') {
    const quote = await getQuote(workshopId, clean(body.quoteId, 80));
    if (!quote) return res.status(404).json({ ok: false, error: 'Cotação não encontrada nesta oficina.' });
    quote.status = 'encerrada';
    return res.status(200).json({ ok: true, quote: toQuoteView(await saveQuote(quote)) });
  }
  return res.status(400).json({ ok: false, error: 'Ação desconhecida.' });
}

// ---------------------------------------------------------------------------
// Parte pública (fornecedor com o link, sem login)
// ---------------------------------------------------------------------------

function htmlPage(res: VercelResponse, status: number, title: string, bodyHtml: string) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  return res.status(status).send(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${escapeHtml(title)}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 16px; font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
         background: #f4f6f4; color: #1c2a1e; }
  main { max-width: 560px; margin: 0 auto; width: 100%; }
  h1 { font-size: 22px; margin: 4px 0 6px; }
  h2 { font-size: 16px; margin: 0 0 10px; }
  p { line-height: 1.45; }
  .sub { color: #4a5a4c; margin: 0 0 16px; }
  .card { background: #fff; border: 1px solid #d8e2d8; border-radius: 12px;
          padding: 16px; margin: 0 0 14px; }
  .qty { display: inline-block; background: #e7f0e7; border-radius: 999px;
         padding: 2px 10px; font-size: 13px; font-weight: 600; }
  label { display: block; font-size: 14px; font-weight: 600; margin: 12px 0 4px; }
  input, select, textarea { width: 100%; max-width: 100%; padding: 11px 12px; font-size: 16px;
    border: 1px solid #b9c9b9; border-radius: 8px; background: #fff; color: inherit; }
  textarea { min-height: 72px; resize: vertical; }
  .row { display: flex; gap: 10px; }
  .row > div { flex: 1 1 0; min-width: 0; }
  button { width: 100%; padding: 15px; font-size: 17px; font-weight: 700; border: 0;
    border-radius: 10px; background: #1e7a34; color: #fff; cursor: pointer; }
  .erro { background: #fdecec; border: 1px solid #e5a3a3; color: #7a1d1d;
    border-radius: 10px; padding: 12px 14px; margin: 0 0 14px; }
  .aviso { background: #eef6ee; border: 1px solid #bcd6bc; border-radius: 10px;
    padding: 12px 14px; margin: 0 0 14px; }
  table { width: 100%; border-collapse: collapse; font-size: 15px; }
  td { padding: 7px 0; border-bottom: 1px solid #e4ece4; vertical-align: top;
       overflow-wrap: anywhere; }
  td.valor { text-align: right; white-space: nowrap; padding-left: 10px; }
  .total td { border-bottom: 0; font-weight: 700; font-size: 17px; }
  .rodape { color: #6b7a6d; font-size: 13px; text-align: center; margin-top: 18px; }
</style>
</head>
<body>
<main>
${bodyHtml}
<p class="rodape">Cotação enviada pela oficina · HENIZA OficIA</p>
</main>
</body>
</html>`);
}

function publicErrorPage(res: VercelResponse, status: number, message: string) {
  return htmlPage(res, status, 'Cotação de peças', `
    <h1>Cotação de peças</h1>
    <div class="card"><p>${escapeHtml(message)}</p></div>`);
}

const AVAIL_LABELS: Record<QuoteAvailability, string> = {
  pronta: 'Pronta entrega',
  prazo: 'Sob encomenda / prazo',
  sem: 'Não tenho esta peça',
};

type FormValues = Record<string, string>;

/** Valores do formulário: resposta já gravada (pré-preenche) ou o que veio no POST. */
function valuesFromResponse(quote: SupplierQuote, response?: QuoteResponse): FormValues {
  const values: FormValues = {
    deliveryFee: response ? String(response.deliveryFee).replace('.', ',') : '',
    validHours: response ? String(response.validHours) : '24',
    responderName: response?.responderName || '',
    notes: response?.notes || '',
  };
  quote.items.forEach((_, i) => {
    const item = response?.items[i];
    values[`price_${i}`] = item && item.availability !== 'sem'
      ? item.price.toFixed(2).replace('.', ',') : '';
    values[`avail_${i}`] = item?.availability || 'pronta';
    values[`leadHours_${i}`] = item && item.leadHours > 0 ? String(item.leadHours) : '';
    values[`brand_${i}`] = item?.brand || '';
    values[`code_${i}`] = item?.code || '';
  });
  return values;
}

function quoteFormPage(
  res: VercelResponse,
  status: number,
  quote: SupplierQuote,
  token: string,
  values: FormValues,
  error?: string,
  respondedAt?: string
) {
  const itemCards = quote.items.map((item, i) => {
    const avail = values[`avail_${i}`] || 'pronta';
    const options = (Object.keys(AVAIL_LABELS) as QuoteAvailability[])
      .map((key) => `<option value="${key}"${avail === key ? ' selected' : ''}>${AVAIL_LABELS[key]}</option>`)
      .join('');
    return `
    <section class="card">
      <h2>${escapeHtml(item.description)} <span class="qty">qtd ${escapeHtml(String(item.qty))}</span></h2>
      <label for="avail_${i}">Disponibilidade</label>
      <select id="avail_${i}" name="avail_${i}">${options}</select>
      <div class="row">
        <div>
          <label for="price_${i}">Preço unitário (R$)</label>
          <input id="price_${i}" name="price_${i}" inputmode="decimal" placeholder="0,00"
                 value="${escapeHtml(values[`price_${i}`] || '')}">
        </div>
        <div>
          <label for="leadHours_${i}">Prazo (horas)</label>
          <input id="leadHours_${i}" name="leadHours_${i}" inputmode="numeric" placeholder="0"
                 value="${escapeHtml(values[`leadHours_${i}`] || '')}">
        </div>
      </div>
      <div class="row">
        <div>
          <label for="brand_${i}">Marca</label>
          <input id="brand_${i}" name="brand_${i}" maxlength="80"
                 value="${escapeHtml(values[`brand_${i}`] || '')}">
        </div>
        <div>
          <label for="code_${i}">Código da peça</label>
          <input id="code_${i}" name="code_${i}" maxlength="60"
                 value="${escapeHtml(values[`code_${i}`] || '')}">
        </div>
      </div>
    </section>`;
  }).join('');

  return htmlPage(res, status, 'Cotação de peças', `
    <h1>Cotação de peças</h1>
    <p class="sub">Veículo: <strong>${escapeHtml(quote.vehicle)}</strong><br>
    Responda até ${escapeHtml(fmtDate(quote.expiresAt))}. Preço e prazo entram na decisão da oficina.</p>
    ${error ? `<div class="erro">${escapeHtml(error)}</div>` : ''}
    ${respondedAt && !error
      ? `<div class="aviso">Você já respondeu em ${escapeHtml(fmtDate(respondedAt))}. ` +
        `Pode corrigir abaixo e enviar de novo enquanto a cotação estiver aberta.</div>`
      : ''}
    <form method="POST" action="/api/quotes?t=${escapeHtml(encodeURIComponent(token))}">
      <input type="hidden" name="t" value="${escapeHtml(token)}">
      ${itemCards}
      <section class="card">
        <div class="row">
          <div>
            <label for="deliveryFee">Taxa de entrega (R$)</label>
            <input id="deliveryFee" name="deliveryFee" inputmode="decimal" placeholder="0,00"
                   value="${escapeHtml(values.deliveryFee || '')}">
          </div>
          <div>
            <label for="validHours">Validade da proposta (horas)</label>
            <input id="validHours" name="validHours" inputmode="numeric" placeholder="24"
                   value="${escapeHtml(values.validHours || '')}">
          </div>
        </div>
        <label for="responderName">Seu nome</label>
        <input id="responderName" name="responderName" maxlength="80"
               value="${escapeHtml(values.responderName || '')}">
        <label for="notes">Observações (condições, garantia, pagamento)</label>
        <textarea id="notes" name="notes" maxlength="500">${escapeHtml(values.notes || '')}</textarea>
      </section>
      <button type="submit">Enviar cotação</button>
    </form>`);
}

function thankYouPage(res: VercelResponse, quote: SupplierQuote, response: QuoteResponse) {
  const rows = quote.items.map((item, i) => {
    const answer = response.items[i];
    const detail = answer.availability === 'sem'
      ? 'sem a peça'
      : `${brl(answer.price)} × ${item.qty}` +
        (answer.availability === 'prazo' ? ` · prazo ${answer.leadHours}h` : ' · pronta entrega') +
        (answer.brand ? ` · ${escapeHtml(answer.brand)}` : '') +
        (answer.code ? ` · cód. ${escapeHtml(answer.code)}` : '');
    const subtotal = answer.availability === 'sem' ? '—' : brl(round2(answer.price * item.qty));
    return `<tr><td>${escapeHtml(item.description)}<br><small>${detail}</small></td>` +
      `<td class="valor">${subtotal}</td></tr>`;
  }).join('');
  return htmlPage(res, 200, 'Cotação enviada', `
    <h1>Obrigado! Cotação enviada.</h1>
    <p class="sub">Veículo: <strong>${escapeHtml(quote.vehicle)}</strong>. A oficina vai comparar
    preço e prazo e entra em contato se escolher a sua proposta.</p>
    <section class="card">
      <table>
        ${rows}
        <tr><td>Entrega</td><td class="valor">${brl(response.deliveryFee)}</td></tr>
        <tr class="total"><td>Total</td><td class="valor">${brl(response.total)}</td></tr>
      </table>
      <p>Prazo maior: <strong>${response.leadHoursMax === 0 ? 'pronta entrega' : `${response.leadHoursMax}h`}</strong> ·
      proposta válida por <strong>${response.validHours}h</strong>.</p>
      <p>Precisa corrigir algum preço? Abra este mesmo link de novo enquanto a cotação estiver aberta.</p>
    </section>`);
}

/** Estado do link público: aberto, ou a página honesta de recusa. */
function publicQuoteState(quote: SupplierQuote): { open: true } | { open: false; status: number; message: string } {
  const status = quoteViewStatus(quote);
  if (status === 'aberta') return { open: true };
  if (status === 'vencida') {
    return { open: false, status: 410, message: 'Esta cotação venceu. Fale com a oficina se ela ainda precisar das peças.' };
  }
  return { open: false, status: 410, message: 'Esta cotação já foi encerrada pela oficina. Obrigado pela atenção!' };
}

async function publicHandler(req: VercelRequest, res: VercelResponse, token: string) {
  const found = await findQuoteByToken(token);
  if (!found) {
    return publicErrorPage(res, 404, 'Link de cotação não encontrado. Confira se o link veio completo ou peça um novo para a oficina.');
  }
  const { quote, invite } = found;
  const state = publicQuoteState(quote);
  if (state.open === false) return publicErrorPage(res, state.status, state.message);

  if (req.method === 'GET') {
    return quoteFormPage(
      res, 200, quote, token,
      valuesFromResponse(quote, invite.response), undefined, invite.respondedAt
    );
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return publicErrorPage(res, 405, 'Método não permitido.');
  }
  if (publicRateLimited(req)) {
    res.setHeader('Retry-After', String(Math.ceil(PUBLIC_WINDOW_MS / 1000)));
    return publicErrorPage(res, 429, 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.');
  }

  const body = parseBody(req);
  // Pré-carrega tudo que foi enviado: se a validação falhar, o formulário
  // volta preenchido do jeito que o fornecedor deixou.
  const values: FormValues = {};
  const fieldNames = ['deliveryFee', 'validHours', 'responderName', 'notes'];
  quote.items.forEach((_, i) => {
    fieldNames.push(`price_${i}`, `avail_${i}`, `leadHours_${i}`, `brand_${i}`, `code_${i}`);
  });
  for (const name of fieldNames) values[name] = clean(body[name], 600);
  const field = (name: string) => values[name] ?? '';

  const fail = (message: string) =>
    quoteFormPage(res, 400, quote, token, values, message, invite.respondedAt);

  const responseItems: QuoteResponseItem[] = [];
  for (let i = 0; i < quote.items.length; i++) {
    const description = quote.items[i].description;
    const availRaw = field(`avail_${i}`);
    const availability: QuoteAvailability =
      availRaw === 'prazo' || availRaw === 'sem' ? availRaw : 'pronta';
    const priceRaw = field(`price_${i}`);
    const leadRaw = field(`leadHours_${i}`);
    const brand = clean(field(`brand_${i}`), 80) || undefined;
    const code = clean(field(`code_${i}`), 60) || undefined;

    if (availability === 'sem') {
      responseItems.push({ price: 0, availability, leadHours: 0, brand, code });
      continue;
    }
    const price = parseNumber(priceRaw);
    if (price === null || price <= 0 || price > MAX_PRICE) {
      return fail(`Informe o preço unitário de "${description}" (ou marque "Não tenho esta peça").`);
    }
    let leadHours = 0;
    if (availability === 'prazo') {
      const parsed = parseNumber(leadRaw);
      if (parsed === null || parsed <= 0 || parsed > MAX_LEAD_HOURS) {
        return fail(`Informe o prazo em horas de "${description}".`);
      }
      leadHours = Math.ceil(parsed);
    }
    responseItems.push({ price: round2(price), availability, leadHours, brand, code });
  }

  const deliveryRaw = field('deliveryFee');
  const deliveryFee = deliveryRaw ? parseNumber(deliveryRaw) : 0;
  if (deliveryFee === null || deliveryFee < 0 || deliveryFee > MAX_PRICE) {
    return fail('Taxa de entrega inválida. Use um valor em R$ (0 se não cobra).');
  }
  const validRaw = field('validHours');
  const validHours = validRaw ? parseNumber(validRaw) : 24;
  if (validHours === null || validHours < 1 || validHours > MAX_LEAD_HOURS) {
    return fail('Informe por quantas horas a proposta vale (ex.: 24).');
  }
  const responderName = clean(field('responderName'), 80) || undefined;
  const notes = clean(field('notes'), 500) || undefined;

  const available = responseItems
    .map((item, i) => ({ item, qty: quote.items[i].qty }))
    .filter(({ item }) => item.availability !== 'sem');
  const response: QuoteResponse = {
    items: responseItems,
    deliveryFee: round2(deliveryFee),
    validHours: Math.ceil(validHours),
    notes,
    responderName,
    total: round2(
      available.reduce((sum, { item, qty }) => sum + item.price * qty, 0) + deliveryFee
    ),
    leadHoursMax: available.reduce((max, { item }) => Math.max(max, item.leadHours), 0),
  };

  invite.response = response;
  invite.respondedAt = new Date().toISOString();
  await saveQuote(quote);
  return thankYouPage(res, quote, response);
}

// ---------------------------------------------------------------------------

export async function quoteHandler(req: VercelRequest, res: VercelResponse) {
  try {
    const body = req.method === 'POST' ? parseBody(req) : {};
    const token = clean(req.query?.t ?? body.t, 200);
    // Com token é o fornecedor (sem login); sem token, só logado.
    if (token) return await publicHandler(req, res, token);
    return await authenticatedHandler(req, res);
  } catch (err) {
    console.error('[quotes]', err instanceof Error ? err.message : err);
    if (res.headersSent) return;
    return res.status(500).json({ ok: false, error: 'Não deu para processar a cotação agora. Tente de novo.' });
  }
}
