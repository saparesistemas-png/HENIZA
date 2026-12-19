/**
 * Recepção rápida — entrada do carro em ~1 minuto.
 * POST create (login) · GET list/plate (login) · GET ?token= página do cliente · POST accept (token)
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  createReception,
  getReceptionByToken,
  acceptReception,
  listReceptions,
  healthReception,
  maskCpf,
  type Reception,
} from './_lib/receptionStore.js';
import { getWorkshop, requireWorkshopSession } from './_lib/platformStore.js';
import { createOs, normalizeRole } from './_lib/sectorStore.js';
import { isPostgresEnabled } from './_lib/pg.js';

export const config = { maxDuration: 30 };

function publicBase(req: VercelRequest): string {
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || 'tech.heniza.com';
  const proto = (req.headers['x-forwarded-proto'] as string) || 'https';
  return `${proto}://${host}`;
}

function esc(s: string): string {
  return String(s || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function maskPlate(plate: string): string {
  const p = String(plate || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (p.length < 7) return p || '—';
  return `${p.slice(0, 3)}••${p.slice(5)}`;
}

function fmtDate(iso: string): string {
  try { return new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }); }
  catch { return iso; }
}

function pageShell(title: string, inner: string): string {
  return `<!DOCTYPE html>
<html lang="pt-BR"><head>
<meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<meta name="robots" content="noindex,nofollow"/>
<title>${esc(title)} — OficIA</title>
<style>
  *{box-sizing:border-box} body{font-family:system-ui,sans-serif;background:#060907;color:#e8f5ec;margin:0;padding:20px 14px}
  .card{max-width:560px;margin:0 auto;background:#0C130F;border:1px solid #1d2b21;border-radius:18px;padding:22px}
  h1{font-size:20px;margin:0 0 4px} h2{font-size:15px;margin:18px 0 8px;color:#00FF66}
  .muted{color:#9db3a4;font-size:13px;line-height:1.55}
  .status{display:inline-block;padding:5px 12px;border-radius:999px;font-size:12px;font-weight:800;background:#12261a;color:#00FF66;border:1px solid #1f4d30}
  ul{list-style:none;padding:0;margin:6px 0} li{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #16241a;font-size:14px}
  li span:first-child{color:#9db3a4}
  .chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
  .chip{padding:5px 10px;border-radius:999px;border:1px solid #2a4232;background:#08100b;font-size:12px}
  figure{margin:10px 0} figure img{width:100%;border-radius:12px;border:1px solid #1d2b21}
  figcaption{font-size:12px;color:#9db3a4;margin-top:4px}
  button{display:block;width:100%;padding:15px;border:0;border-radius:12px;font-weight:900;cursor:pointer;margin-top:12px;font-size:15px;background:#00FF66;color:#04140a}
  input[type=text]{width:100%;border-radius:10px;border:1px solid #2a4232;background:#08100b;color:#e8f5ec;padding:12px;margin:6px 0;font:inherit}
  label.check{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.5;margin:12px 0}
  label.check input{width:20px;height:20px;margin-top:2px;accent-color:#00FF66}
</style></head><body><div class="card">${inner}</div></body></html>`;
}

function clientPage(row: Reception, base: string): string {
  const expired = Date.parse(row.expiresAt) < Date.now();
  const photos = (row.photos || [])
    .filter((p) => /^data:image\/(jpeg|png|webp);base64,/.test(p.dataUrl || ''))
    .slice(0, 8)
    .map((p) => `<figure><img src="${p.dataUrl}" alt="${esc(p.label)}"/><figcaption>${esc(p.label)} — como o carro entrou</figcaption></figure>`)
    .join('');
  const chips = (arr: string[]) =>
    arr.length ? `<div class="chips">${arr.map((i) => `<span class="chip">${esc(i)}</span>`).join('')}</div>` : '<p class="muted">Nada registrado.</p>';
  const rows: Array<[string, string]> = [
    ['Ordem de serviço', row.osCode],
    ['Entrada registrada', fmtDate(row.createdAt)],
    ['Placa', maskPlate(row.plate)],
    ...(row.odometerKm != null ? [['KM na entrada', `${row.odometerKm.toLocaleString('pt-BR')} km`] as [string, string]] : []),
    ...(row.fuelLevel ? [['Combustível', row.fuelLevel] as [string, string]] : []),
    ['Teste de rua', row.testDriveAuthorized ? 'Autorizado por você' : 'Não autorizado'],
  ];
  const acceptBlock = row.acceptedAt
    ? `<p><span class="status">Entrada confirmada ✓</span></p>
       <p class="muted">Confirmado por ${esc(row.acceptedBy || row.clientName)} em ${fmtDate(row.acceptedAt)}. Guarde este link — é o registro de como o carro entrou.</p>`
    : expired
      ? `<p class="muted">Este link venceu. Peça um novo para a oficina pelo WhatsApp.</p>`
      : `<h2>Confere com o combinado?</h2>
         <form method="POST" action="${base}/api/reception" onsubmit="this.querySelector('button').disabled=true">
           <input type="hidden" name="token" value="${esc(row.token)}"/>
           <input type="hidden" name="action" value="accept"/>
           <label class="muted">Seu nome</label>
           <input type="text" name="acceptedBy" value="${esc(row.clientName)}" autocomplete="name" required/>
           <label class="check"><input type="checkbox" required/><span>Confirmo que deixei o carro nas condições acima (KM, combustível, itens e avarias registrados nas fotos).</span></label>
           <button type="submit">Confirmar entrada do carro</button>
         </form>`;
  return pageShell('Entrada do seu carro', `
    <p class="muted" style="margin:0">${esc(row.workshop || 'Oficina parceira OficIA')}</p>
    <h1>Entrada do seu carro</h1>
    <p class="muted">${esc(row.vehicleLabel || 'Veículo')} · ${esc(row.clientName)}</p>
    <ul>${rows.map(([k, v]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`).join('')}</ul>
    ${row.complaint ? `<h2>O que você relatou</h2><p class="muted">${esc(row.complaint)}</p>` : ''}
    <h2>Itens deixados no carro</h2>${chips(row.itemsLeft)}
    ${row.itemsLeftNote ? `<p class="muted">${esc(row.itemsLeftNote)}</p>` : ''}
    <h2>Estado na entrada</h2>${chips(row.conditionTags)}
    ${row.damageNote ? `<p class="muted">${esc(row.damageNote)}</p>` : ''}
    ${photos ? `<h2>Fotos da entrada</h2>${photos}` : ''}
    ${acceptBlock}
    <p class="muted" style="margin-top:18px">Este link é só seu. Qualquer serviço extra só é feito com a sua aprovação em um link próprio.</p>`);
}

function invalidPage(): string {
  return pageShell('Link da entrada', `
    <h1>Este link não vale mais</h1>
    <p class="muted">O link pode ter vencido ou sido copiado incompleto. Peça um link novo para a oficina pelo WhatsApp que te enviou este.</p>`);
}

export function isValidCpf(value: string): boolean {
  const d = String(value || '').replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const check = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const rest = (sum * 10) % 11;
    return (rest === 10 ? 0 : rest) === Number(d[len]);
  };
  return check(9) && check(10);
}

const cleanList = (v: unknown, max = 20): string[] =>
  Array.isArray(v) ? v.map((i) => String(i).slice(0, 60)).filter(Boolean).slice(0, max) : [];

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  const base = publicBase(req);

  if (req.method === 'GET') {
    if (String(req.query.health || '') === '1') {
      const h = await healthReception();
      return res.status(h.ok ? 200 : 503).json({ ok: h.ok, ...h, postgresConfigured: isPostgresEnabled() });
    }
    const token = String(req.query.token || '');
    if (token) {
      const found = await getReceptionByToken(token);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('Cache-Control', 'no-store');
      if (!found) return res.status(404).send(invalidPage());
      const owner = await getWorkshop(found.workshopId).catch(() => null);
      return res.status(200).send(clientPage(owner ? { ...found, workshop: owner.name } : found, base));
    }
    const session = await requireWorkshopSession(req, res);
    if (!session) return;
    const role = normalizeRole(session.sector || session.role, session.isAdmin);
    if (!session.platformAdmin && !['gestor','recepcao','entrega'].includes(role)) {
      return res.status(403).json({ ok: false, error: 'Cadastro da recepção (e CPF) é da Recepção (ou gestor).' });
    }
    const plate = String(req.query.plate || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    const cpf = String(req.query.cpf || '').replace(/\D/g, '');
    if (cpf && !isValidCpf(cpf)) return res.status(400).json({ ok: false, error: 'CPF inválido — confere os dígitos.' });
    const items = await listReceptions(session.workshopId, 30, plate || undefined, cpf || undefined);
    return res.status(200).json({ ok: true, items, mode: isPostgresEnabled() ? 'postgres' : 'memory' });
  }

  if (req.method === 'POST') {
    let body: any = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); }
      catch { body = Object.fromEntries(new URLSearchParams(body)); }
    }
    body = body || {};

    if (body.action === 'accept' && body.token) {
      const row = await acceptReception(String(body.token), String(body.acceptedBy || 'cliente'), {
        ip: String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || undefined,
        ua: String(req.headers['user-agent'] || '') || undefined,
      });
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('Cache-Control', 'no-store');
      if (!row) return res.status(404).send(invalidPage());
      const owner = await getWorkshop(row.workshopId).catch(() => null);
      return res.status(200).send(clientPage(owner ? { ...row, workshop: owner.name } : row, base));
    }

    if (body.action === 'create') {
      const session = await requireWorkshopSession(req, res);
      if (!session) return;
      const role = normalizeRole(session.sector || session.role, session.isAdmin);
      if (!session.platformAdmin && role !== 'gestor' && role !== 'recepcao') {
        return res.status(403).json({ ok: false, error: 'Entrada de carro é da Recepção (ou gestor).' });
      }
      const plate = String(body.plate || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      if (plate.length < 7) return res.status(400).json({ ok: false, error: 'Informe a placa completa (7 caracteres).' });
      const clientCpf = body.clientCpf ? String(body.clientCpf).replace(/\D/g, '') : '';
      if (clientCpf && !isValidCpf(clientCpf)) return res.status(400).json({ ok: false, error: 'CPF inválido — confere os dígitos ou deixa em branco.' });
      const clientName = String(body.clientName || '').trim().slice(0, 120);
      if (!clientName) return res.status(400).json({ ok: false, error: 'Informe o nome do cliente.' });
      const photos = Array.isArray(body.photos)
        ? body.photos
            .filter((p: any) => typeof p?.dataUrl === 'string'
              && /^data:image\/(jpeg|png|webp);base64,/.test(p.dataUrl)
              && p.dataUrl.length < 750_000)
            .slice(0, 8)
            .map((p: any) => ({
              slot: String(p.slot || 'foto').slice(0, 40),
              label: String(p.label || 'Foto da entrada').slice(0, 80),
              dataUrl: p.dataUrl,
            }))
        : [];
      const row = await createReception({
        workshopId: session.workshopId,
        plate,
        vehicleLabel: String(body.vehicleLabel || 'Veículo').slice(0, 140),
        clientName,
        clientWhatsapp: body.clientWhatsapp ? String(body.clientWhatsapp).replace(/\D/g, '').slice(0, 15) : undefined,
        clientRequestId: body.clientRequestId ? String(body.clientRequestId).slice(0, 80) : undefined,
        clientCpf: clientCpf || undefined,
        odometerKm: body.odometerKm != null && body.odometerKm !== '' ? Number(body.odometerKm) : undefined,
        fuelLevel: body.fuelLevel ? String(body.fuelLevel).slice(0, 30) : undefined,
        complaint: body.complaint ? String(body.complaint).slice(0, 1200) : undefined,
        itemsLeft: cleanList(body.itemsLeft),
        itemsLeftNote: body.itemsLeftNote ? String(body.itemsLeftNote).slice(0, 400) : undefined,
        testDriveAuthorized: Boolean(body.testDriveAuthorized),
        conditionTags: cleanList(body.conditionTags),
        damageNote: body.damageNote ? String(body.damageNote).slice(0, 600) : undefined,
        photos,
        workshop: session.workshopName,
        createdBy: session.name,
      });
      // Verdade única: recepção rápida abre a mesma OS da fila oficial.
      const os = await createOs(session.workshopId, {
        plate, vehicle: row.vehicleLabel, customer: clientName,
        customerPhone: row.clientWhatsapp, symptom: row.complaint || 'Entrada pela recepção rápida',
        entryPhotos: photos.map((p) => p.dataUrl),
        reception: {
          km: row.odometerKm, fuelLevel: row.fuelLevel, itemsLeft: row.itemsLeft,
          itemsLeftNote: row.itemsLeftNote, conditionTags: row.conditionTags,
          damageNote: row.damageNote, testDriveAuthorized: row.testDriveAuthorized,
          receptionId: row.id,
        },
      }, { name: session.name || session.email, sector: role }).catch(() => null);
      const { token, clientCpf: _cpf, ...safe } = row;
      return res.status(200).json({
        ok: true,
        item: { ...safe, osId: os?.id, clientCpfMasked: maskCpf(row.clientCpf), photoCount: row.photos.length },
        url: `${base}/api/reception?token=${row.token}`,
        storage: isPostgresEnabled() ? 'postgres' : 'memory',
      });
    }

    return res.status(400).json({ ok: false, error: 'ação inválida' });
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
}
