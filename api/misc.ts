import type { VercelRequest, VercelResponse } from '@vercel/node';
import { APP_SYSTEM_META, SYSTEM_UPDATE_CAMPAIGNS } from './_lib/systemUpdates.js';
import { ocrHandler } from './_lib/ocrHandler.js';
import { requireAiSession } from './_lib/aiGuard.js';
import { closeLearningCase, learningStats, markReturned } from './_lib/learningStore.js';
import { assignReverseSupplier, listReverseItems, registerReverseItem, reverseStats, settleReverseItem, syncPlannedFromApproval } from './_lib/reverseLogisticsStore.js';
import { deleteSupplier, listSuppliers, upsertSupplier } from './_lib/supplierStore.js';
import { saveVideoMeta, videoStats } from './_lib/videoStore.js';
import { createOs, findShopUser, listOsFlow, listShopUsers, moveOs, normalizeRole, SECTORS, SECTOR_LABELS, upsertShopUser } from './_lib/sectorStore.js';
import { GEMINI_MODELS, getGenAIClient, withTimeout } from './_lib/gemini.js';
import {
  DEFAULT_WORKSHOP_ID,
  WORKSHOP_STATUSES,
  claimInvite,
  createInvite,
  createWorkshop,
  deleteWorkshop,
  generateWorkshopId,
  isReservedEmail,
  listInvites,
  listWorkshopsWithCounts,
  releaseInvite,
  requireWorkshopSession,
  sanitizeWorkshopInput,
  setWorkshopStatus,
  updateWorkshop,
  workshopWithCounts,
  type SessionContext,
  type WorkshopInput,
  type WorkshopStatus,
} from './_lib/platformStore.js';
import { ensureSupplierSeed } from './_lib/supplierStore.js';
import { listLessons, platformKnowledgeStats } from './_lib/platformKnowledgeStore.js';

/**
 * Função única que atende rotas leves (limite de 12 funções do plano Hobby).
 * vercel.json reescreve /api/<rota> -> /api/misc?r=<rota>.
 */
// ---------------------------------------------------------------------------
// Plataforma multi-oficina (/api/platform -> misc?r=platform)
// ---------------------------------------------------------------------------

const registerAttempts = new Map<string, number[]>();
const REGISTER_WINDOW_MS = 15 * 60 * 1000;
const REGISTER_MAX = 20;

function registerRateLimited(req: VercelRequest): boolean {
  const fwd = req.headers['x-forwarded-for'];
  const ip = (Array.isArray(fwd) ? fwd[0] : fwd || '').split(',')[0].trim() || 'unknown';
  const now = Date.now();
  const list = (registerAttempts.get(ip) || []).filter((ts) => now - ts < REGISTER_WINDOW_MS);
  list.push(now);
  registerAttempts.set(ip, list);
  return list.length > REGISTER_MAX;
}

function parseBody(req: VercelRequest): Record<string, unknown> {
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return (req.body || {}) as Record<string, unknown>;
}

type ManagerInput = { name: string; email: string; password: string };

function sanitizeManager(raw: unknown): { manager?: ManagerInput; error?: string } {
  if (!raw || typeof raw !== 'object') return { error: 'Informe os dados do gestor da oficina.' };
  const input = raw as Record<string, unknown>;
  const name = String(input.name || '').trim().slice(0, 120);
  const email = String(input.email || '').trim().toLowerCase().slice(0, 160);
  const password = String(input.password || '');
  if (!name) return { error: 'Informe o nome do gestor da oficina.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Informe um e-mail válido para o gestor (é o login dele).' };
  }
  if (password.length < 8) return { error: 'A senha do gestor deve ter no mínimo 8 caracteres.' };
  if (password.length > 200) return { error: 'Senha muito longa.' };
  return { manager: { name, email, password } };
}

/**
 * Cria oficina + gestor (cadastro por convite ou pela HENIZA).
 * Convite é consumido atomicamente antes; se algo falhar depois,
 * desfaz oficina e devolve o convite.
 */
async function createWorkshopWithManager(input: {
  workshop: WorkshopInput;
  manager: ManagerInput;
  status: WorkshopStatus;
  inviteCode?: string;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const { manager } = input;
  if (isReservedEmail(manager.email)) {
    return { status: 409, body: { ok: false, error: 'Este e-mail é reservado para a administração HENIZA. Use outro e-mail.' } };
  }
  const existing = await findShopUser(manager.email).catch(() => null);
  if (existing) {
    return { status: 409, body: { ok: false, error: 'Este e-mail já está cadastrado na plataforma. Use outro e-mail ou faça login.' } };
  }

  const workshopId = generateWorkshopId(input.workshop.name);
  let claimedInviteId: string | undefined;
  if (input.inviteCode !== undefined) {
    const claimed = await claimInvite(input.inviteCode, workshopId);
    if (!claimed) {
      return { status: 400, body: { ok: false, error: 'Convite inválido, vencido ou já usado. Peça um novo para a HENIZA.' } };
    }
    claimedInviteId = claimed.id;
  }

  const rollback = async () => {
    await deleteWorkshop(workshopId).catch(() => undefined);
    if (claimedInviteId) await releaseInvite(claimedInviteId, workshopId).catch(() => undefined);
  };

  try {
    const workshop = await createWorkshop({ ...input.workshop, id: workshopId }, input.status);
    const created = await upsertShopUser(
      workshop.id,
      { name: manager.name, email: manager.email, password: manager.password, sector: 'gestor' },
      { minPassword: 8 }
    );
    if (!created.user) {
      await rollback();
      return { status: created.status, body: { ok: false, error: created.error || 'Não deu para criar o gestor.' } };
    }
    // Referências nacionais de fornecedores já nascem com a oficina.
    await ensureSupplierSeed(workshop.id).catch(() => undefined);
    return {
      status: 200,
      body: {
        ok: true,
        workshop,
        user: {
          id: created.user.id,
          name: created.user.name,
          email: created.user.email,
          role: SECTOR_LABELS.gestor,
          sector: 'gestor',
          isAdmin: true,
          workshopId: workshop.id,
          workshopName: workshop.name,
          platformAdmin: false,
        },
      },
    };
  } catch {
    await rollback();
    return { status: 500, body: { ok: false, error: 'Não deu para cadastrar a oficina agora. Tente de novo.' } };
  }
}

async function platformHandler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    const session = await requireWorkshopSession(req, res, { allowSuspended: true });
    if (!session) return;
    if (session.platformAdmin) {
      const knowledge = await platformKnowledgeStats().catch(() => null);
      return res.status(200).json({
        ok: true,
        workshops: await listWorkshopsWithCounts(),
        invites: await listInvites(),
        knowledge,
        stats: knowledge,
      });
    }
    const workshop = await workshopWithCounts(session.workshopId);
    if (!workshop) return res.status(404).json({ ok: false, error: 'Oficina não encontrada.' });
    return res.status(200).json({ ok: true, workshop });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const body = parseBody(req);
  const action = String(body.action || '');

  // Cadastro público de oficina: exige convite válido (uso único).
  if (action === 'register') {
    if (registerRateLimited(req)) {
      res.setHeader('Retry-After', String(Math.ceil(REGISTER_WINDOW_MS / 1000)));
      return res.status(429).json({ ok: false, error: 'Muitas tentativas de cadastro. Aguarde alguns minutos.' });
    }
    const code = String(body.code || '').trim().slice(0, 80);
    if (!code) return res.status(400).json({ ok: false, error: 'Informe o código de convite da HENIZA.' });
    const workshopInput = sanitizeWorkshopInput(body.workshop);
    if (workshopInput.error || !workshopInput.value.name) {
      return res.status(400).json({ ok: false, error: workshopInput.error || 'Informe os dados da oficina.' });
    }
    const managerInput = sanitizeManager(body.manager);
    if (!managerInput.manager) {
      return res.status(400).json({ ok: false, error: managerInput.error });
    }
    const result = await createWorkshopWithManager({
      workshop: workshopInput.value as WorkshopInput,
      manager: managerInput.manager,
      status: 'teste',
      inviteCode: code,
    });
    return res.status(result.status).json(result.body);
  }

  const session: SessionContext | null = await requireWorkshopSession(req, res, {
    allowSuspended: true,
  });
  if (!session) return;
  const isGestor =
    session.platformAdmin ||
    normalizeRole(session.sector || session.role, session.isAdmin) === 'gestor';

  if (action === 'create-invite') {
    if (!session.platformAdmin) {
      return res.status(403).json({ ok: false, error: 'Só a HENIZA cria convites.' });
    }
    const { invite, code } = await createInvite({
      note: body.note ? String(body.note).slice(0, 200) : undefined,
      expiresDays: body.expiresDays != null ? Number(body.expiresDays) : undefined,
      createdBy: session.email,
    });
    // Código em claro só nesta resposta; no banco fica o hash.
    return res.status(200).json({ ok: true, invite: { ...invite, code } });
  }

  if (action === 'create-workshop') {
    if (!session.platformAdmin) {
      return res.status(403).json({ ok: false, error: 'Só a HENIZA cria oficinas direto. Use um convite.' });
    }
    const workshopInput = sanitizeWorkshopInput(body.workshop);
    if (workshopInput.error || !workshopInput.value.name) {
      return res.status(400).json({ ok: false, error: workshopInput.error || 'Informe os dados da oficina.' });
    }
    const managerInput = sanitizeManager(body.manager);
    if (!managerInput.manager) {
      return res.status(400).json({ ok: false, error: managerInput.error });
    }
    const result = await createWorkshopWithManager({
      workshop: workshopInput.value as WorkshopInput,
      manager: managerInput.manager,
      status: 'ativa',
    });
    return res.status(result.status).json(result.body);
  }

  if (action === 'set-status') {
    if (!session.platformAdmin) {
      return res.status(403).json({ ok: false, error: 'Só a HENIZA muda o status das oficinas.' });
    }
    const workshopId = String(body.workshopId || '').trim().slice(0, 120);
    const status = String(body.status || '') as WorkshopStatus;
    if (!workshopId || !WORKSHOP_STATUSES.includes(status)) {
      return res.status(400).json({ ok: false, error: 'Informe a oficina e um status válido (teste, ativa ou suspensa).' });
    }
    if (workshopId === DEFAULT_WORKSHOP_ID && status === 'suspensa') {
      return res.status(400).json({ ok: false, error: 'A oficina principal não pode ser suspensa.' });
    }
    const workshop = await setWorkshopStatus(workshopId, status);
    if (!workshop) return res.status(404).json({ ok: false, error: 'Oficina não encontrada.' });
    return res.status(200).json({ ok: true, workshop });
  }

  if (action === 'update-workshop') {
    if (!isGestor) {
      return res.status(403).json({ ok: false, error: 'Só o gestor edita os dados da oficina.' });
    }
    const rawWorkshop = (body.workshop || {}) as Record<string, unknown>;
    const targetId = String(body.workshopId || rawWorkshop.id || '').trim().slice(0, 120);
    let workshopId = session.workshopId;
    if (targetId && targetId !== session.workshopId) {
      if (!session.platformAdmin) {
        return res.status(403).json({ ok: false, error: 'Você só edita a sua oficina.' });
      }
      workshopId = targetId;
    }
    const patch = sanitizeWorkshopInput(rawWorkshop, { partial: true });
    if (patch.error) return res.status(400).json({ ok: false, error: patch.error });
    const workshop = await updateWorkshop(workshopId, patch.value);
    if (!workshop) return res.status(404).json({ ok: false, error: 'Oficina não encontrada.' });
    return res.status(200).json({ ok: true, workshop });
  }

  return res.status(400).json({ ok: false, error: 'Ação desconhecida.' });
}

async function escolaHandler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  const session = await requireWorkshopSession(req, res);
  if (!session) return;
  const { lessons, tracks } = await listLessons({
    q: String(req.query?.q || ''),
    system: String(req.query?.system || ''),
  });
  const knowledge = session.platformAdmin
    ? await platformKnowledgeStats().catch(() => null)
    : undefined;
  return res.status(200).json({
    ok: true,
    lessons,
    tracks,
    // Sem casos reais suficientes a lista vem vazia — nada é inventado.
    note: lessons.length
      ? 'Lições de casos reais anonimizados da rede OficIA (mínimo de 3 casos parecidos por lição).'
      : 'Ainda não há casos anonimizados suficientes para lições. Feche casos na oficina para a base aprender.',
    ...(session.platformAdmin ? { knowledge, stats: knowledge } : {}),
  });
}


export default async function handler(req: VercelRequest, res: VercelResponse) {
  const r = String(req.query?.r || '');


  if (r === 'platform') {
    return platformHandler(req, res);
  }

  if (r === 'escola') {
    return escolaHandler(req, res);
  }

  if (r === 'ocr') {
    // OCR consome IA: exige sessão (oficina suspensa é recusada).
    if (!(await requireAiSession(req, res, 60))) return;
    return ocrHandler(req, res);
  }

  if (r === 'vehicle-lookup') {
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }
    const plate = String(req.query?.plate || '').replace(/[^a-z0-9]/gi, '').toUpperCase();
    const valid = /^[A-Z]{3}[0-9]{4}$/.test(plate) || /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(plate);
    if (!valid) return res.status(400).json({ ok: false, error: 'Informe uma placa brasileira válida.' });

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const upstream = await fetch(`https://veiculos.genesisinnovation.io/api/v1/veiculos/${encodeURIComponent(plate)}`, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!upstream.ok) {
        return res.status(upstream.status === 429 ? 429 : 502).json({
          ok: false,
          error: upstream.status === 429
            ? 'Limite temporário da consulta gratuita atingido. Tente novamente mais tarde.'
            : 'A fonte gratuita de consulta veicular está indisponível no momento.',
        });
      }
      const payload = await upstream.json();
      const vehicle = payload?.veiculo || {};
      const found = Boolean(vehicle.marca || vehicle.modelo || vehicle.ano_modelo);
      return res.status(200).json({
        ok: true,
        found,
        data: {
          plate: payload?.placa?.placa || plate,
          plateFormat: payload?.placa?.formato || null,
          make: vehicle.marca || null,
          model: vehicle.modelo || null,
          version: vehicle.versao || null,
          modelYear: vehicle.ano_modelo ?? null,
          manufacturingYear: vehicle.ano_fabricacao ?? null,
          color: vehicle.cor || null,
          fuel: vehicle.combustivel || null,
          lastAuctionOdometerKm: vehicle.km_ultimo_leilao ?? null,
          fipe: payload?.fipe ?? null,
          recalls: Array.isArray(payload?.recalls) ? payload.recalls : [],
          publicAuctionAppearances: payload?.leiloes?.total ?? 0,
          sources: Array.isArray(payload?.fontes) ? payload.fontes : [],
        },
        note: found
          ? 'Dados encontrados em fontes públicas relacionadas ao histórico veicular. Confirme os dados no documento do veículo.'
          : (Array.isArray(payload?.nao_sabemos) ? payload.nao_sabemos.join(' ') : '') ||
            'A placa não foi localizada na base pública consultada. Informe marca, modelo e ano manualmente ou use o chassi quando disponível.',
        privacy: 'A consulta retorna somente dados do veículo; não consulta proprietário, CPF ou endereço.',
        source: 'Genesis Veículos — base pública de leilões, FIPE e recall',
        sourceUrl: 'https://veiculos.genesisinnovation.io/api',
      });
    } catch (error) {
      const timedOut = error instanceof Error && error.name === 'AbortError';
      return res.status(502).json({
        ok: false,
        error: timedOut ? 'A consulta demorou além do limite. Tente novamente.' : 'Não foi possível consultar a fonte veicular agora.',
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  if (r === 'health') {
    return res.status(200).json({
      status: 'ok',
      service: 'HENIZA OficIA',
      aiKeyConfigured: Boolean(process.env.GEMINI_API_KEY),
      aiStatus: process.env.GEMINI_API_KEY ? 'configured-unverified' : 'not-configured',
      model: 'gemini-3.5-flash-lite',
    });
  }

  if (r === 'system-status') {
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }
    const hasGemini = Boolean(process.env.GEMINI_API_KEY);
    const hasOlp = Boolean(process.env.OPEN_LABOR_API_KEY);
    return res.status(200).json({
      ok: true,
      app: APP_SYSTEM_META,
      health: { geminiKeyConfigured: hasGemini, openLabor: hasOlp, timestamp: new Date().toISOString() },
      capabilities: {
        liveObd: true,
        faultEngine: true,
        preventiveMaintenance: true,
        systemUpdates: true,
        temperatureSensors: true,
        networkSearch: true,
      },
      systemUpdateCatalogSize: SYSTEM_UPDATE_CAMPAIGNS.length,
      updateGuidance: {
        app: 'PWA: feche e reabra a aba ou use “Atualizar app” no módulo para limpar cache.',
        vehicle:
          'Atualização de centrais exige scanner/OEM, tensão estável e campanha oficial — o OficIA só orienta.',
      },
    });
  }

  if (r === 'learning') {
    // Memória DA oficina da sessão: só com login, sem dado de cliente.
    const session = await requireAiSession(req, res, 240);
    if (!session) return;
    if (req.method === 'GET') {
      return res.status(200).json({ ok: true, data: await learningStats(session.workshopId) });
    }
    if (req.method === 'POST') {
      const body = (req.body || {}) as Record<string, unknown>;
      if (body.action === 'return') {
        const ok = await markReturned(session.workshopId, String(body.id || ''), Boolean(body.returned));
        return res.status(ok ? 200 : 404).json({ ok, error: ok ? undefined : 'Caso não encontrado.' });
      }
      const saved = await closeLearningCase(session.workshopId, body);
      if (!saved) return res.status(400).json({ ok: false, error: 'Informe o que era de verdade (causa real).' });
      return res.status(200).json({ ok: true, data: saved, stats: await learningStats(session.workshopId) });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  if (r === 'reverse-logistics') {
    // Fila de peças usadas da oficina: só com login, etiqueta PV por oficina.
    const session = await requireAiSession(req, res, 240);
    if (!session) return;
    const wid = session.workshopId;
    if (req.method === 'GET') {
      return res.status(200).json({ ok: true, items: await listReverseItems(wid), stats: await reverseStats(wid) });
    }
    if (req.method === 'POST') {
      const body = (req.body || {}) as Record<string, unknown>;
      if (body.action === 'planned') {
        // Oficina aprovou internamente: gera entrada prevista por peça aprovada.
        const rootKey = String(body.rootKey || body.caseId || '').slice(0, 120);
        const parts = Array.isArray(body.parts) ? body.parts : [];
        if (!rootKey || !parts.length) return res.status(400).json({ ok: false, error: 'Informe a OS/caso e as peças aprovadas.' });
        const items = await syncPlannedFromApproval(wid, rootKey, String(body.approvalId || rootKey), parts as any);
        return res.status(200).json({ ok: true, items, stats: await reverseStats(wid) });
      }
      if (body.action === 'assign') {
        const item = await assignReverseSupplier(wid, body);
        if (!item) return res.status(404).json({ ok: false, error: 'Peça não encontrada na fila.' });
        return res.status(200).json({ ok: true, item, stats: await reverseStats(wid) });
      }
      if (body.action === 'settle') {
        const item = await settleReverseItem(wid, body);
        if (!item) return res.status(404).json({ ok: false, error: 'Peça não encontrada na fila.' });
        return res.status(200).json({ ok: true, item, stats: await reverseStats(wid) });
      }
      const item = await registerReverseItem(wid, body);
      if (!item) return res.status(400).json({ ok: false, error: 'Informe etiqueta e nome da peça velha.' });
      return res.status(200).json({ ok: true, item, stats: await reverseStats(wid) });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  if (r === 'suppliers') {
    // Fornecedores da oficina (referências próprias, sem compartilhar edição).
    const session = await requireAiSession(req, res, 240);
    if (!session) return;
    const wid = session.workshopId;
    if (req.method === 'GET') {
      const kind = String(req.query?.kind || '');
      return res.status(200).json({ ok: true, items: await listSuppliers(wid, kind === 'reverse' || kind === 'parts' ? kind : undefined) });
    }
    if (req.method === 'POST') {
      const body = (req.body || {}) as Record<string, unknown>;
      if (body.action === 'delete') {
        const ok = await deleteSupplier(wid, String(body.id || ''));
        return res.status(ok ? 200 : 404).json({ ok, error: ok ? undefined : 'Fornecedor não encontrado.' });
      }
      const item = await upsertSupplier(wid, body);
      if (!item) return res.status(400).json({ ok: false, error: 'Informe o nome do fornecedor.' });
      return res.status(200).json({ ok: true, item, items: await listSuppliers(wid, item.kind) });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  if (r === 'video') {
    // Modo vídeo: lapida roteiro (Gemini opcional) e guarda só metadados.
    const session = await requireAiSession(req, res, 240);
    if (!session) return;
    if (req.method === 'GET') {
      return res.status(200).json({ ok: true, stats: await videoStats(session.workshopId) });
    }
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }
    const body = (req.body || {}) as Record<string, unknown>;
    if (body.action === 'save') {
      const item = await saveVideoMeta(session.workshopId, body);
      if (!item) return res.status(400).json({ ok: false, error: 'Informe título e roteiro.' });
      return res.status(200).json({ ok: true, item, stats: await videoStats(session.workshopId) });
    }
    if (body.action === 'script') {
      const baseLines = Array.isArray(body.lines) ? body.lines.map((l) => String(l).slice(0, 300)).slice(0, 10) : [];
      if (!baseLines.length) return res.status(400).json({ ok: false, error: 'Sem roteiro base.' });
      const ai = getGenAIClient();
      if (!ai) return res.status(200).json({ ok: false, lines: baseLines, mode: 'local' });
      const tone = String(body.tone || 'direto');
      const prompt = `Você lapida roteiro de vídeo curto de oficina mecânica brasileira (30-60s), tom ${tone}, frases curtas de bancada, sem cara de texto de IA.
Reescreva as falas abaixo mantendo TODOS os fatos e números exatamente, sem inventar dado, sem placa, sem nome de cliente.
Responda só JSON: {"lines":["fala 1","fala 2"]}
Falas:
${baseLines.map((l, i) => `${i + 1}. ${l}`).join('\n')}`;
      for (const model of GEMINI_MODELS) {
        try {
          const response = await withTimeout(ai.models.generateContent({ model, contents: [{ role: 'user', parts: [{ text: prompt }] }] }), 20000);
          const text = (response as any)?.text || (response as any)?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join('') || '';
          const match = text.match(/\{[\s\S]*\}/);
          const parsed = match ? JSON.parse(match[0]) : null;
          const lines = Array.isArray(parsed?.lines) ? parsed.lines.map((l: unknown) => String(l).slice(0, 300)).filter(Boolean).slice(0, 10) : [];
          // Segurança: se a lapidação citar placa completa, descarta e fica o local.
          if (lines.length && !lines.join(' ').match(/\b[A-Z]{3}[0-9][A-Z0-9][0-9]{2}\b/)) {
            return res.status(200).json({ ok: true, lines, mode: 'gemini' });
          }
        } catch { /* tenta próximo modelo / cai no local */ }
      }
      return res.status(200).json({ ok: false, lines: baseLines, mode: 'local' });
    }
    return res.status(400).json({ ok: false, error: 'Ação desconhecida.' });
  }

  if (r === 'sectors' || r === 'users') {
    // Pátio por setores + equipe: só com login; movimentar é do setor dono ou gestor.
    const session = await requireAiSession(req, res, 600);
    if (!session) return;
    const wid = session.workshopId;
    const actor = { name: session.name || session.email, sector: normalizeRole(session.sector || session.role, session.isAdmin) };
    if (r === 'users') {
      if (actor.sector !== 'gestor') return res.status(403).json({ ok: false, error: 'Só o gestor cadastra a equipe.' });
      if (req.method === 'GET') return res.status(200).json({ ok: true, items: await listShopUsers(wid) });
      if (req.method === 'POST') {
        const body = (req.body || {}) as Record<string, unknown>;
        const result = await upsertShopUser(wid, body);
        if (!result.user) {
          return res.status(result.status).json({ ok: false, error: result.error || 'Informe nome, e-mail válido e senha com 6+ caracteres (usuário novo).' });
        }
        return res.status(200).json({ ok: true, item: result.user, items: await listShopUsers(wid) });
      }
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }
    if (req.method === 'GET') {
      return res.status(200).json({ ok: true, sectors: SECTORS, labels: SECTOR_LABELS, actor, items: await listOsFlow(wid) });
    }
    if (req.method === 'POST') {
      const body = (req.body || {}) as Record<string, unknown>;
      if (body.action === 'create') {
        if (actor.sector !== 'gestor' && actor.sector !== 'recepcao') {
          return res.status(403).json({ ok: false, error: 'Carro novo entra pela Recepção (ou gestor).' });
        }
        const item = await createOs(wid, body, actor);
        if (!item) return res.status(400).json({ ok: false, error: 'Informe a placa do carro.' });
        return res.status(200).json({ ok: true, item, items: await listOsFlow(wid) });
      }
      const result = await moveOs(wid, body, actor);
      if (!result.os) return res.status(result.status).json({ ok: false, error: result.error });
      return res.status(200).json({ ok: true, item: result.os, items: await listOsFlow(wid) });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  if (r === 'budgets' || r === 'history' || r === 'stock') {
    if (req.method !== 'POST') {
      return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }
    const session = await requireWorkshopSession(req, res);
    if (!session) return;
    return res.status(200).json({ ok: true });
  }

  return res.status(404).json({ ok: false, error: 'Not found' });
}
