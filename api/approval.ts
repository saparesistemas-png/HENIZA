/**
 * Aprovação locadora/seguradora — Postgres se DATABASE_URL, senão memória.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  createApproval,
  decide,
  getById,
  getByToken,
  listRecent,
  confirmPayment,
  revokeApproval,
  revokePendingForOs,
  MoneyStoreUnavailable,
  healthPostgres,
  type ApprovalRequest,
} from './_lib/approvalStore.js';
import { getWorkshop, requireWorkshopSession } from './_lib/platformStore.js';
import { applyClientDecisionToOs, applyPixConfirmedToOs, attachApprovalToOs, budgetTotal, getOsFlow, normalizeRole } from './_lib/sectorStore.js';
import { syncFeeForOs } from './_lib/platformFee.js';
import { publishFeedEvent } from './_lib/realtimeStore.js';
import { isPostgresEnabled } from './_lib/pg.js';
import { cancelPlannedForRoot, syncPlannedFromApproval } from './_lib/reverseLogisticsStore.js';

/** Aprovação gera entrada prevista na logística reversa; recusa cancela a prevista. */
async function syncReverseOnDecision(row: ApprovalRequest): Promise<void> {
  try {
    const rootKey = row.caseId || row.parentId || row.id;
    if (row.status === 'rejected') { await cancelPlannedForRoot(row.workshopId, rootKey); return; }
    if (row.status !== 'approved') return;
    const fromProof = (row.partsProof || []).map((p) => ({
      name: p.name,
      category: p.oldPart?.category,
      label: p.oldPart?.label || undefined,
      supplier: p.oldPart?.supplier,
      creditBrl: p.oldPart?.creditBrl,
      creditOwner: p.oldPart?.creditOwner,
    }));
    const parts = fromProof.length ? fromProof : (row.budgetItems || [])
      .filter((i) => !/m[aã]o de obra|servi[çc]o|diagn[oó]stico|revis[aã]o/i.test(`${i.category || ''} ${i.item}`))
      .map((i) => ({ name: i.item }));
    if (parts.length) await syncPlannedFromApproval(row.workshopId, rootKey, row.id, parts);
  } catch { /* aprovação não pode falhar por causa da fila */ }
}

function publicBase(req: VercelRequest): string {
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || 'heniza.vercel.app';
  const proto = (req.headers['x-forwarded-proto'] as string) || 'https';
  return `${proto}://${host}`;
}

function escapeHtml(s: string): string {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function maskPlate(plate: string): string {
  const p = String(plate || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (p.length < 7) return p || '—';
  return `${p.slice(0, 3)}••${p.slice(5)}`;
}

function brl(v: number): string {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function fmtDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  } catch { return iso; }
}

const IMG_RE = /^data:image\/(jpeg|png|webp);base64,/;
function cleanPhoto(v: unknown): string | undefined {
  return typeof v === 'string' && IMG_RE.test(v) && v.length < 750_000 ? v : undefined;
}
function sanitizePartsProof(input: unknown) {
  if (!Array.isArray(input)) return undefined;
  return input.slice(0, 8).map((raw: any) => ({
    name: String(raw?.name || 'Peça').slice(0, 120),
    estimatedCost: raw?.estimatedCost != null ? Number(raw.estimatedCost) : undefined,
    proofs: (Array.isArray(raw?.proofs) ? raw.proofs : []).slice(0, 4).map((pr: any) => ({
      kind: ['medicao', 'foto', 'teste'].includes(pr?.kind) ? pr.kind : 'teste',
      measured: pr?.measured ? String(pr.measured).slice(0, 60) : undefined,
      expected: pr?.expected ? String(pr.expected).slice(0, 60) : undefined,
      note: pr?.note ? String(pr.note).slice(0, 400) : undefined,
      photo: cleanPhoto(pr?.photo),
      at: pr?.at ? String(pr.at).slice(0, 40) : undefined,
    })).filter((pr: any) => pr.measured || pr.note || pr.photo),
    replaced: Boolean(raw?.replaced),
    oldPart: raw?.oldPart ? {
      label: String(raw.oldPart.label || '').slice(0, 20),
      photo: cleanPhoto(raw.oldPart.photo),
      destination: ['devolvida', 'casco_fornecedor', 'coletor', 'guardada', 'descartada'].includes(raw.oldPart.destination) ? raw.oldPart.destination : undefined,
      keepUntil: raw.oldPart.keepUntil ? String(raw.oldPart.keepUntil).slice(0, 20) : undefined,
      category: ['casco', 'bateria', 'oleo_filtro_pneu', 'catalisador', 'eletronico', 'sucata', 'descarte'].includes(raw.oldPart.category) ? raw.oldPart.category : undefined,
      supplier: raw.oldPart.supplier ? String(raw.oldPart.supplier).slice(0, 120) : undefined,
      creditBrl: raw.oldPart.creditBrl != null && Number.isFinite(Number(raw.oldPart.creditBrl)) ? Math.max(0, Number(raw.oldPart.creditBrl)) : undefined,
      creditConfirmed: Boolean(raw.oldPart.creditConfirmed),
      creditOwner: ['oficina', 'cliente'].includes(raw.oldPart.creditOwner) ? raw.oldPart.creditOwner : undefined,
      at: raw.oldPart.at ? String(raw.oldPart.at).slice(0, 40) : undefined,
    } : undefined,
  }));
}
function sanitizeCheapChecks(input: unknown) {
  if (!Array.isArray(input)) return undefined;
  return input.slice(0, 8).map((c: any) => ({
    key: String(c?.key || '').slice(0, 40),
    label: String(c?.label || '').slice(0, 100),
    state: ['feito', 'nao_aplica', 'pendente'].includes(c?.state) ? c.state : 'pendente',
  })).filter((c: any) => c.label);
}

function htmlPage(row: ApprovalRequest, base: string): string {
  const cliente = row.kind === 'cliente';
  const pending = row.status === 'pending';
  const items = row.budgetItems || [];
  const total = row.budgetTotal != null ? row.budgetTotal : items.reduce((sum, i) => sum + Number(i.estimatedCost || 0), 0);
  const pecas = items.filter((i) => !/m[aã]o de obra|servi[çc]o/i.test(`${i.category || ''} ${i.item}`));
  const maoObra = items.filter((i) => /m[aã]o de obra|servi[çc]o/i.test(`${i.category || ''} ${i.item}`));
  const list = (arr: typeof items) => arr.map((i) => `<li><span>${escapeHtml(i.item)}</span><b>${brl(Number(i.estimatedCost || 0))}</b></li>`).join('');
  const evidence = (row.evidence || []).filter((e) => /^data:image\/(jpeg|png|webp);base64,/.test(e.dataUrl || '')).slice(0, 4)
    .map((e) => `<figure><img src="${e.dataUrl}" alt="${escapeHtml(e.label || 'Foto do defeito')}"/><figcaption>${escapeHtml(e.label || 'Foto do que foi encontrado')}</figcaption></figure>`).join('');
  const statusLabel: Record<string, string> = { pending: 'Aguardando sua aprovação', approved: 'Aprovado', rejected: 'Não aprovado', expired: 'Link vencido', revoked: 'Link substituído' };
  const waDigits = String(row.contactWhatsapp || '').replace(/\D/g, '');
  const receiptText = encodeURIComponent(`Olá! Aprovei o serviço do ${row.vehicleLabel} (${maskPlate(row.plate)}), total ${brl(total)}. Segue o comprovante do Pix.`);
  const destLabel: Record<string, string> = {
    devolvida: 'peça velha devolvida a você',
    casco_fornecedor: 'casco da peça velha vai para o fornecedor/remanufatura',
    coletor: 'peça velha vai para coletor/reciclador com comprovante',
    guardada: 'peça velha guardada na oficina aguardando coleta',
    descartada: 'peça velha descartada com aceite',
  };
  const catLabel: Record<string, string> = {
    casco: 'casco para remanufatura', bateria: 'bateria (volta para fornecedor/coletor)',
    oleo_filtro_pneu: 'óleo/filtro/pneu (destinação com coletor)', catalisador: 'catalisador',
    eletronico: 'eletrônico/módulo', sucata: 'sucata metálica', descarte: 'descarte correto',
  };
  const cascoCredit = (row.partsProof || [])
    .filter((p) => p.oldPart?.creditBrl && p.oldPart.creditOwner === 'cliente')
    .reduce((sum, p) => sum + Number(p.oldPart?.creditBrl || 0), 0);
  const cascoConfirmed = (row.partsProof || [])
    .filter((p) => p.oldPart?.creditBrl && p.oldPart.creditOwner === 'cliente' && p.oldPart.creditConfirmed)
    .reduce((sum, p) => sum + Number(p.oldPart?.creditBrl || 0), 0);
  const payable = Math.max(0, total - cascoConfirmed);
  const proofSection = (row.partsProof || []).length ? `
    <h2>Prova da peça</h2>
    <p class="muted">Aqui a gente só condena peça com prova. Sem prova, ela aparece como suspeita — confirmar antes de trocar.</p>
    ${(row.partsProof || []).map((part) => {
      const condemned = (part.proofs || []).length > 0;
      const proofs = (part.proofs || []).map((pr) => {
        if (pr.kind === 'medicao') return `<li><span>📏 Medido <b>${escapeHtml(pr.measured || '')}</b> — o certo é <b>${escapeHtml(pr.expected || '')}</b></span></li>`;
        if (pr.kind === 'foto' && pr.photo && IMG_RE.test(pr.photo)) return `<li><span>📷 Foto do dano/desgaste</span></li><figure><img src="${pr.photo}" alt="Foto da peça ${escapeHtml(part.name)}"/><figcaption>${escapeHtml(part.name)} — foto do que foi encontrado</figcaption></figure>`;
        return `<li><span>🔧 Teste feito: ${escapeHtml(pr.note || '')}</span></li>`;
      }).join('');
      const old = part.replaced && part.oldPart ? `
        <p class="muted">Peça velha registrada${part.oldPart.label ? ` · etiqueta <b>${escapeHtml(part.oldPart.label)}</b>` : ''}${part.oldPart.category ? ` · ${escapeHtml(catLabel[part.oldPart.category] || '')}` : ''}${part.oldPart.destination ? ` · ${escapeHtml(destLabel[part.oldPart.destination] || '')}${part.oldPart.destination === 'guardada' && part.oldPart.keepUntil ? ` até ${escapeHtml(part.oldPart.keepUntil.split('-').reverse().join('/'))}` : ''}` : ''}${part.oldPart.creditBrl ? part.oldPart.creditOwner === 'cliente'
          ? ` · crédito do casco ${part.oldPart.creditConfirmed ? 'confirmado e abatido' : 'estimado, a confirmar'}: <b>${brl(Number(part.oldPart.creditBrl))}</b>`
          : ` · casco ficou com a oficina, crédito ${part.oldPart.creditConfirmed ? 'confirmado' : 'estimado'} de ${brl(Number(part.oldPart.creditBrl))} (transparência: esse valor não abateu do seu total)` : ''}</p>
        ${part.oldPart.photo && IMG_RE.test(part.oldPart.photo) ? `<figure><img src="${part.oldPart.photo}" alt="Peça velha removida"/><figcaption>Peça velha que saiu do seu carro</figcaption></figure>` : ''}` : '';
      return `<div class="proof">
        <p style="margin:10px 0 4px"><b>${escapeHtml(part.name)}</b>
        <span class="badge ${condemned ? 'bad' : 'warn'}">${condemned ? 'condenada com prova' : 'suspeita — confirmar antes de trocar'}</span></p>
        ${condemned ? `<ul>${proofs}</ul>` : '<p class="muted" style="margin:2px 0">Ainda sem medição/foto/teste registrado. A oficina confirma no carro antes de trocar — se não confirmar, não troca.</p>'}
        ${old}
      </div>`;
    }).join('')}
    ${(row.cheapChecks || []).some((c) => c.state === 'feito') ? `<p class="muted">Antes de condenar, a oficina descartou: ${escapeHtml((row.cheapChecks || []).filter((c) => c.state === 'feito').map((c) => c.label.toLowerCase()).join(', '))}.</p>` : ''}
  ` : '';
  const pixBlock = cliente && row.status === 'approved' && row.pixKey ? `
    <section class="pix">
      <h2>${row.paymentStatus === 'confirmed' ? 'Pagamento confirmado ✓' : 'Pagar com Pix'}</h2>
      ${row.paymentStatus === 'confirmed'
        ? `<p class="muted">Recebimento confirmado pela oficina em ${fmtDate(row.paymentConfirmedAt || row.updatedAt)}. Obrigado!</p>`
        : `<p class="muted">Valor: <b class="green">${brl(payable)}</b>${cascoConfirmed > 0 ? ` (total ${brl(total)} menos crédito confirmado do casco ${brl(cascoConfirmed)})` : ''}<br/>Chave Pix:</p>
           ${row.pixReceiver ? `<p class="muted">Recebedor: <b>${escapeHtml(row.pixReceiver)}</b> — confere o nome no seu banco antes de confirmar.</p>` : ''}
           <div class="key" id="pixkey">${escapeHtml(row.pixKey)}</div>
           <button type="button" class="ok" onclick="navigator.clipboard.writeText(document.getElementById('pixkey').innerText).then(()=>this.innerText='Chave copiada ✓').catch(()=>this.innerText='Não copiou — segura o dedo na chave para copiar')">Copiar chave Pix</button>
           ${waDigits ? `<a class="btn whats" href="https://wa.me/${waDigits}?text=${receiptText}" target="_blank" rel="noreferrer">Enviar comprovante no WhatsApp</a>` : ''}
           ${row.contactEmail ? `<a class="btn ghost" href="mailto:${escapeHtml(row.contactEmail)}?subject=${encodeURIComponent('Comprovante Pix — ' + row.vehicleLabel)}">Enviar comprovante por e-mail</a>` : ''}
           <p class="muted">Status: <b>aguardando comprovante</b>. Confirmamos assim que o comprovante chegar — a baixa é feita pela oficina, não é automática.</p>`}
    </section>` : '';
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<meta name="robots" content="noindex,nofollow"/>
<title>${cliente ? 'Seu carro na oficina' : 'Aprovação de serviço'} — OficIA</title>
<style>
  *{box-sizing:border-box} body{font-family:system-ui,sans-serif;background:#060907;color:#e8f5ec;margin:0;padding:20px 14px}
  .card{max-width:560px;margin:0 auto;background:#0C130F;border:1px solid #1d2b21;border-radius:18px;padding:22px}
  h1{font-size:20px;margin:0 0 4px} h2{font-size:15px;margin:18px 0 8px;color:#00FF66}
  .muted{color:#9db3a4;font-size:13px;line-height:1.55} .green{color:#00FF66}
  .status{display:inline-block;padding:5px 12px;border-radius:999px;font-size:12px;font-weight:800;background:#12261a;color:#00FF66;border:1px solid #1f4d30}
  .status.rejected,.status.expired{background:#2a1212;color:#fca5a5;border-color:#5b2121}
  ul{list-style:none;padding:0;margin:6px 0} li{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #16241a;font-size:14px}
  .total{font-size:24px;font-weight:900;color:#00FF66;margin:14px 0 4px}
  figure{margin:10px 0} figure img{width:100%;border-radius:12px;border:1px solid #1d2b21} figcaption{font-size:12px;color:#9db3a4;margin-top:4px}
  button,.btn{display:block;width:100%;padding:14px;border:0;border-radius:12px;font-weight:900;cursor:pointer;margin-top:10px;text-align:center;text-decoration:none;font-size:15px}
  .ok{background:#00FF66;color:#04140a} .no{background:transparent;color:#fca5a5;border:1px solid #5b2121}
  .whats{background:#128C4B;color:#fff} .ghost{background:transparent;color:#cfe8d6;border:1px solid #2a4232}
  textarea,input{width:100%;border-radius:10px;border:1px solid #2a4232;background:#08100b;color:#e8f5ec;padding:11px;margin:6px 0;font:inherit}
  .key{word-break:break-all;background:#08100b;border:1px dashed #2a6b40;border-radius:10px;padding:12px;font-weight:700}
  .pix{border-top:1px solid #1d2b21;margin-top:18px;padding-top:4px}
  .proof{border:1px solid #1d2b21;border-radius:12px;padding:6px 14px 12px;margin:10px 0;background:#08100b}
  .badge{display:inline-block;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:800;margin-left:6px;vertical-align:middle}
  .badge.bad{background:#2a1212;color:#fca5a5;border:1px solid #5b2121}
  .badge.warn{background:#2a2110;color:#fcd34d;border:1px solid #6b5216}
</style>
</head>
<body>
<div class="card">
  <p class="muted" style="margin:0">${escapeHtml(row.workshop || 'Oficina parceira OficIA')}</p>
  <h1>${cliente ? 'Seu carro na oficina' : 'Aprovação de serviço'}</h1>
  <p class="muted">${escapeHtml(row.vehicleLabel)} · Placa <b>${escapeHtml(maskPlate(row.plate))}</b>${row.deadlineText ? ` · Prazo: <b>${escapeHtml(row.deadlineText)}</b>` : ''}</p>
  <p><span class="status ${row.status}">${statusLabel[row.status] || row.status}</span></p>
  <h2>O que foi encontrado</h2>
  <p><b>${escapeHtml(row.problemName || 'Serviço do veículo')}</b></p>
  <p class="muted">${escapeHtml((row.diagnosticNotes || '').slice(0, 900))}</p>
  ${evidence}
  ${proofSection}
  ${pecas.length ? `<h2>Peças</h2><ul>${list(pecas)}</ul>` : ''}
  ${maoObra.length ? `<h2>Mão de obra</h2><ul>${list(maoObra)}</ul>` : ''}
  ${!items.length ? '<p class="muted">Sem itens detalhados — fale com a oficina para detalhar.</p>' : ''}
  <div class="total">Total: ${brl(total)}</div>
  ${cascoConfirmed > 0 ? `<p class="muted">Crédito confirmado do casco da peça velha, abatido para você: <b class="green">− ${brl(cascoConfirmed)}</b><br/>A pagar: <b class="green">${brl(payable)}</b></p>` : cascoCredit > 0 ? `<p class="muted">Crédito estimado do casco da peça velha: <b>${brl(cascoCredit)}</b> — ainda a confirmar na entrega ao fornecedor. Só abate do total depois de confirmado, sem promessa antes.</p>` : ''}
  ${pending ? `<form method="POST" action="${base}/api/approval" onsubmit="this.querySelectorAll('button').forEach(b=>b.disabled=true)">
    <input type="hidden" name="token" value="${escapeHtml(row.token)}"/>
    <label class="muted">Seu nome (opcional)</label>
    <input name="decidedBy" placeholder="Como a oficina te conhece" autocomplete="name"/>
    <label class="muted">Recado para a oficina (opcional)</label>
    <textarea name="note" placeholder="Ex.: pode fazer, preciso do carro sexta"></textarea>
    <button class="ok" name="action" value="approve" type="submit">Aprovar serviço</button>
    <button class="no" name="action" value="reject" type="submit">Não aprovar</button>
  </form>` : `<p class="muted">Decisão registrada em ${fmtDate(row.updatedAt)}${row.decidedBy ? ' por ' + escapeHtml(row.decidedBy) : ''}.${row.decisionNote ? ' Recado: ' + escapeHtml(row.decisionNote) : ''}</p>`}
  ${pixBlock}
  <p class="muted" style="margin-top:18px">Este link é só seu e vale até ${fmtDate(row.expiresAt)}. Serviço extra gera um link novo, sem apagar esta aprovação.</p>
</div>
</body></html>`;
}

function invalidPage(message: string): string {
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><meta name="robots" content="noindex,nofollow"/><title>Link do cliente — OficIA</title></head>
<body style="font-family:system-ui,sans-serif;background:#060907;color:#e8f5ec;margin:0;padding:24px">
<div style="max-width:520px;margin:40px auto;background:#0C130F;border:1px solid #1d2b21;border-radius:16px;padding:24px">
<h1 style="font-size:19px">Este link não vale mais</h1>
<p style="color:#9db3a4;line-height:1.6">${escapeHtml(message)}</p>
<p style="color:#9db3a4;line-height:1.6">Peça um link novo para a oficina pelo WhatsApp que te enviou este.</p>
</div></body></html>`;
}

/**
 * Verdade única link × OS: a decisão só é mostrada como registrada se a
 * OS oficial andou junto. Retorna true quando não há OS ligada (link de
 * locadora) ou quando a OS confirmou a mesma decisão.
 */
async function syncDecisionToOs(row: ApprovalRequest): Promise<boolean> {
  if (!row.osId || (row.status !== 'approved' && row.status !== 'rejected')) return true;
  const os = await applyClientDecisionToOs(
    row.workshopId, row.osId, row.status, row.decidedBy || 'cliente', row.decisionNote, row.createdAt
  ).catch(() => null);
  return Boolean(os);
}

function syncErrorPage(token: string, action: string): string {
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><meta name="robots" content="noindex,nofollow"/><title>Link do cliente — OficIA</title></head>
<body style="font-family:system-ui,sans-serif;background:#060907;color:#e8f5ec;margin:0;padding:24px">
<div style="max-width:520px;margin:40px auto;background:#0C130F;border:1px solid #5b2121;border-radius:16px;padding:24px">
<h1 style="font-size:19px">Não conseguimos registrar agora</h1>
<p style="color:#9db3a4;line-height:1.6">Sua decisão <b>não</b> foi confirmada na ordem de serviço da oficina — não considere o serviço aprovado ainda e não pague nada por este link até confirmar.</p>
<p style="color:#9db3a4;line-height:1.6">Toca em tentar de novo. Se continuar, avisa a oficina pelo WhatsApp que te enviou este link.</p>
<form method="POST" action="/api/approval">
<input type="hidden" name="token" value="${escapeHtml(token)}"/>
<button name="action" value="${escapeHtml(action)}" type="submit" style="display:block;width:100%;padding:14px;border:0;border-radius:12px;font-weight:900;cursor:pointer;background:#00FF66;color:#04140a;font-size:15px">Tentar de novo</button>
</form>
</div></body></html>`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  const base = publicBase(req);

  if (req.method === 'GET') {
    if (String(req.query.health || '') === '1') {
      const h = await healthPostgres();
      return res.status(h.ok ? 200 : 503).json({ ok: h.ok, ...h, postgresConfigured: isPostgresEnabled() });
    }

    const token = String(req.query.token || '');
    const id = String(req.query.id || '');
    const list = String(req.query.list || '') === '1';

    if (token) {
      const found = await getByToken(token);
      if (!found || found.linkExpired || found.status === 'revoked') {
        res.status(404).setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.send(invalidPage('O link pode ter vencido ou sido copiado incompleto.'));
      }
      // Verdade única: se o link já foi decidido mas a OS não andou
      // (falha antiga), tenta andar agora; se não andar, a página avisa
      // em vez de mostrar "aprovado" como se estivesse tudo certo.
      const osSynced = await syncDecisionToOs(found);
      // Link público continua; mostra o nome atual da oficina dona.
      const owner = await getWorkshop(found.workshopId).catch(() => null);
      const row = owner ? { ...found, workshop: owner.name } : found;
      res.status(osSynced ? 200 : 503).setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('Cache-Control', 'no-store');
      if (!osSynced) {
        return res.send(syncErrorPage(token, found.status === 'rejected' ? 'reject' : 'approve'));
      }
      return res.send(htmlPage(row, base));
    }

    if (list) {
      const session = await requireWorkshopSession(req, res);
      if (!session) return;
      const role = normalizeRole(session.sector || session.role, session.isAdmin);
      if (!session.platformAdmin && role !== 'gestor' && role !== 'orcamento') {
        return res.status(403).json({ ok: false, error: 'Links e Pix são do Financeiro (ou gestor).' });
      }
      return res.status(200).json({ ok: true, items: await listRecent(session.workshopId, 50), mode: isPostgresEnabled() ? 'postgres' : 'memory' });
    }

    if (id) {
      const session = await requireWorkshopSession(req, res);
      if (!session) return;
      const role = normalizeRole(session.sector || session.role, session.isAdmin);
      if (!session.platformAdmin && role !== 'gestor' && role !== 'orcamento') {
        return res.status(403).json({ ok: false, error: 'Links e Pix são do Financeiro (ou gestor).' });
      }
      const row = await getById(id, session.workshopId);
      if (!row) return res.status(404).json({ ok: false, error: 'not found' });
      return res.status(200).json({ ok: true, item: row });
    }

    return res.status(400).json({ ok: false, error: 'token ou id obrigatório' });
  }

  if (req.method === 'POST') {
    let body: any = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        body = Object.fromEntries(new URLSearchParams(body));
      }
    }
    body = body || {};

    if (body.token && (body.action === 'approve' || body.action === 'reject')) {
      const decision = body.action === 'approve' ? 'approved' : 'rejected';
      const row = await decide(String(body.token), decision, body.note, body.decidedBy, {
        ip: String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || undefined,
        ua: String(req.headers['user-agent'] || '') || undefined,
      });
      if (!row) {
        res.status(404).setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.send(invalidPage('Não encontramos este pedido.'));
      }
      // A OS oficial anda junto ou o cliente vê o erro — nunca uma
      // página de "aprovado" com a OS parada na etapa anterior.
      if (!(await syncDecisionToOs(row))) {
        res.status(503).setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        return res.send(syncErrorPage(String(body.token), String(body.action)));
      }
      await syncReverseOnDecision(row);
      try {
        await publishFeedEvent({
          type: 'approval',
          workshopId: row.workshopId,
          plate: row.plate,
          chassis: row.chassis,
          caseId: row.caseId,
          title: `Aprovação ${row.status}: ${row.plate}`,
          body: row.decisionNote || row.problemName,
          authorName: row.decidedBy,
        });
      } catch {
        /* */
      }
      const owner = await getWorkshop(row.workshopId).catch(() => null);
      res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('Cache-Control', 'no-store');
      return res.send(htmlPage(owner ? { ...row, workshop: owner.name } : row, base));
    }

    if (body.action === 'confirm-payment' || body.action === 'revoke') {
      const session = await requireWorkshopSession(req, res);
      if (!session) return;
      const role = normalizeRole(session.sector || session.role, session.isAdmin);
      if (!session.platformAdmin && role !== 'gestor' && role !== 'orcamento') {
        return res.status(403).json({ ok: false, error: 'Baixa de Pix e revogação de link são do Financeiro (ou gestor).' });
      }
      if (body.action === 'revoke') {
        const ok = await revokeApproval(String(body.id || ''), session.workshopId);
        return res.status(ok ? 200 : 404).json({ ok, error: ok ? undefined : 'Link não encontrado ou já decidido.' });
      }
      try {
        const amount = body.amount != null ? Number(body.amount) : undefined;
        const row = await confirmPayment(String(body.id || ''), session.workshopId, amount);
        if (!row) return res.status(404).json({ ok: false, error: 'not found' });
        if (row.osId) {
          // Baixa do link anda a OS oficial ou falha visível — nunca
          // "Pix confirmado" com a OS ainda aguardando pagamento.
          const os = amount != null
            ? await applyPixConfirmedToOs(session.workshopId, row.osId, amount).catch(() => null)
            : null;
          if (!os) {
            return res.status(503).json({
              ok: false,
              error: 'A baixa não andou a OS (valor menor que o total da OS ou banco indisponível). Confira o valor recebido e tente de novo — a entrega não foi liberada por esta baixa.',
            });
          }
          // Ledger dos 2%: se a OS já estava entregue, a cobrança nasce agora.
          await syncFeeForOs(os);
        }
        return res.status(200).json({ ok: true, item: { ...row, token: '' } });
      } catch (e) {
        const status = e instanceof MoneyStoreUnavailable ? 503 : 400;
        return res.status(status).json({ ok: false, error: e instanceof Error ? e.message : 'Não confirmou.' });
      }
    }

    if (body.action === 'create' || body.create) {
      const session = await requireWorkshopSession(req, res);
      if (!session) return;
      const role = normalizeRole(session.sector || session.role, session.isAdmin);
      if (!session.platformAdmin && role !== 'gestor' && role !== 'orcamento') {
        return res.status(403).json({ ok: false, error: 'Link do cliente é do Financeiro (ou gestor).' });
      }
      // Verdade única: link de cliente nasce da OS do FIN. Itens, total e
      // prova vêm do servidor; Pix/contatos só do cadastro da oficina
      // (edição só do gestor em update-workshop). Corpo não sobrescreve.
      const osId = body.osId ? String(body.osId).slice(0, 80) : undefined;
      const kind = body.kind === 'cliente' ? 'cliente' : 'locadora';
      let os = null as Awaited<ReturnType<typeof getOsFlow>>;
      if (kind === 'cliente' && !osId) {
        return res.status(400).json({ ok: false, error: 'Gere o link a partir da OS na tela do Financeiro — é ela a verdade do orçamento.' });
      }
      if (osId) {
        os = await getOsFlow(session.workshopId, osId);
        if (!os?.budget?.items?.length) {
          return res.status(404).json({ ok: false, error: 'OS não encontrada ou sem orçamento montado.' });
        }
        if (!['orcamento', 'aprovacao'].includes(os.stage)) {
          return res.status(400).json({ ok: false, error: 'Link só na etapa Orçamento/Aprovação.' });
        }
        await revokePendingForOs(session.workshopId, osId);
      }
      if (kind === 'cliente' && !session.workshop.pixKey) {
        return res.status(400).json({ ok: false, error: 'Cadastre a chave Pix da oficina (gestor, em dados da oficina) antes de gerar o link.' });
      }
      const osItems = os?.budget?.items || [];
      const partsProof = os
        ? osItems.filter((i) => i.kind === 'peca').map((i) => ({
            name: i.description, estimatedCost: i.qty * i.unitPrice,
            proofs: (i.proofs || []).map((pr) => ({
              kind: pr.kind, measured: pr.measured, expected: pr.expected,
              note: pr.note, photo: pr.photo, at: pr.at,
            })),
          }))
        : sanitizePartsProof(body.partsProof);
      let row;
      try {
        row = await createApproval({
          workshopId: session.workshopId,
          osId,
          caseId: body.caseId,
          plate: (os?.plate || String(body.plate || 'SEM-PLACA')).toUpperCase(),
          chassis: body.chassis ? String(body.chassis).toUpperCase() : undefined,
          vehicleLabel: os?.vehicle || String(body.vehicleLabel || 'Veículo'),
          workshop: session.workshopName,
          problemName: os?.diagnosis?.problemName || body.problemName,
          diagnosticNotes: body.diagnosticNotes,
          budgetTotal: os ? budgetTotal(os.budget) : (body.budgetTotal != null ? Number(body.budgetTotal) : undefined),
          budgetItems: os
            ? osItems.map((i) => ({
                item: i.description,
                category: i.kind === 'peca' ? 'peça' : i.kind === 'mao_de_obra' ? 'mão de obra' : 'outro',
                estimatedCost: Math.round(i.qty * i.unitPrice * 100) / 100,
              }))
            : (Array.isArray(body.budgetItems) ? body.budgetItems : undefined),
          requesterName: session.name,
          kind,
          pixKey: session.workshop.pixKey,
          pixReceiver: session.workshop.pixReceiver || session.workshopName,
          contactWhatsapp: session.workshop.whatsapp,
          contactEmail: session.workshop.email,
          deadlineText: body.deadlineText ? String(body.deadlineText).slice(0, 120) : undefined,
          evidence: Array.isArray(body.evidence)
            ? body.evidence
                .filter((e: any) => typeof e?.dataUrl === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(e.dataUrl) && e.dataUrl.length < 900_000)
                .slice(0, 4)
                .map((e: any) => ({ label: String(e.label || 'Foto do defeito').slice(0, 80), dataUrl: e.dataUrl }))
            : undefined,
          partsProof,
          cheapChecks: sanitizeCheapChecks(body.cheapChecks),
          version: os?.budget?.version || (body.version != null ? Number(body.version) : 1),
          parentId: body.parentId ? String(body.parentId) : undefined,
          ttlHours: 72,
        });
      } catch (e) {
        const status = e instanceof MoneyStoreUnavailable ? 503 : 500;
        return res.status(status).json({ ok: false, error: e instanceof Error ? e.message : 'Não gerou o link.' });
      }
      if (osId) {
        const attached = await attachApprovalToOs(session.workshopId, osId, row.id).catch(() => null);
        if (!attached) {
          // Link sem OS ligada é verdade paralela: revoga e avisa,
          // em vez de entregar um link que decide sem andar a OS.
          await revokeApproval(row.id, session.workshopId).catch(() => false);
          return res.status(503).json({
            ok: false,
            error: 'O link não ligou na OS e foi cancelado. Tente gerar de novo — nada foi enviado ao cliente.',
          });
        }
      }
      const url = `${base}/api/approval?token=${row.token}`;
      try {
        await publishFeedEvent({
          type: 'approval', workshopId: session.workshopId, plate: row.plate,
          chassis: row.chassis, caseId: row.caseId,
          title: `Aguardando aprovação: ${row.plate}`, body: row.problemName,
          authorName: row.requesterName,
        });
      } catch { /* feed é bônus */ }
      return res.status(200).json({
        ok: true, item: { ...row, token: '' }, url,
        storage: isPostgresEnabled() ? 'postgres' : 'memory',
      });
    }

    if (body.token && body.decision) {
      const decision = body.decision === 'approved' ? 'approved' : 'rejected';
      const row = await decide(String(body.token), decision, body.note, body.decidedBy);
      if (!row) return res.status(404).json({ ok: false, error: 'not found' });
      if (!(await syncDecisionToOs(row))) {
        return res.status(503).json({
          ok: false,
          error: 'Decisão não confirmada na OS da oficina. Tente de novo ou avise a oficina — não considere aprovado ainda.',
        });
      }
      await syncReverseOnDecision(row);
      return res.status(200).json({ ok: true, item: { ...row, token: '' } });
    }

    return res.status(400).json({ ok: false, error: 'ação inválida' });
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
}
