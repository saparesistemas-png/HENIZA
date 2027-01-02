import type { VercelRequest, VercelResponse } from '@vercel/node';
import { APP_SYSTEM_META, SYSTEM_UPDATE_CAMPAIGNS } from './_lib/systemUpdates.js';
import { ocrHandler } from './_lib/ocrHandler.js';
import { requireAiSession } from './_lib/aiGuard.js';
import { closeLearningCase, learningStats, markReturned } from './_lib/learningStore.js';
import { assignReverseSupplier, listReverseItems, registerReverseItem, reverseStats, settleReverseItem, syncPlannedFromApproval } from './_lib/reverseLogisticsStore.js';
import { deleteSupplier, listSuppliers, upsertSupplier } from './_lib/supplierStore.js';
import { saveVideoMeta, videoStats } from './_lib/videoStore.js';
import { SCREEN_LABELS, createOs, createSectorInvite, findShopUser, listOsFlow, listShopUsers, moveOs, normalizeRole, redactOsForRole, redeemSectorInvite, SECTORS, SECTOR_LABELS, upsertShopUser } from './_lib/sectorStore.js';
import { gateMetrics, recordGateEvent } from './_lib/gateEvents.js';
import {
  FeeError, closeFeeCompetence, competenceOf, feeAdminOverview, feeGateSummary,
  feeStatement, getFeeConfig, listFeeAudit, registerFeePayment, reverseFeeForOs,
  syncFeeForOs, updateFeeConfig,
} from './_lib/platformFee.js';
import { revokePendingForOs } from './_lib/approvalStore.js';
import { AI_TIMEOUT_MS, GEMINI_MODELS, getGenAIClient, isQuotaError, withTimeout } from './_lib/gemini.js';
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
  trialAlreadyUsed,
  trialInfo,
  TRIAL_DAYS,
  ensurePlatformSchema,
  updateWorkshop,
  workshopWithCounts,
  type SessionContext,
  type WorkshopInput,
  type WorkshopStatus,
} from './_lib/platformStore.js';
import { ensureSupplierSeed } from './_lib/supplierStore.js';
import { localizaHandler } from './_lib/localizaHandler.js';
import { whatsappHandler } from './_lib/whatsappAssistant.js';
import { anamneseHandler, santeClientePageHandler } from './_lib/anamnese.js';
import { quoteHandler } from './_lib/quoteHandler.js';
import { nhtsaHandler } from './_lib/nhtsaHandler.js';
import { recHandler } from './_lib/recAgent.js';
import { finHandler } from './_lib/finAgent.js';
import { gesHandler } from './_lib/gesAgent.js';
import { pesHandler } from './_lib/pesAgent.js';
import { listLessons, platformKnowledgeStats } from './_lib/platformKnowledgeStore.js';
import { completeLesson, escolaAggregate, listEscolaPractice, listEscolaProgress, recordEscolaPractice, recordQuiz } from './_lib/escolaProgressStore.js';
import { allCourseLessonIds, issueCertificates, listCourses, updateCourse, verifyCertificate } from './_lib/courseCatalog.js';
import { courseFreeIntrosHandler, educaPanelHandler, recordEducaVisit, wishNotifyHandler } from './_lib/courseFreeIntros.js';
import { connectionDecisionHandler, employerDemandHandler, employerModerationHandler, opportunitiesHandler, opportunityTriageHandler, radarSignalHandler } from './_lib/opportunityBank.js';
import { activeEducaCourseIds, educaFinanceHandler } from './_lib/educaFinanceAgent.js';
import { educaPeopleHandler } from './_lib/educaPeople.js';
import { ExamError, PASS_SCORE, cooldownError, cooldownInfo, examAggregate, finalPassed, listAttempts, normalizeAttempts, sectionPassed, startExamSession, submitExamSession, type ExamAttempt, type ExamKind } from './_lib/courseExams.js';
import { getCachedPlate, isValidPlate, logPlateLookup, mapPlacaFipeResponse, normalizePlate, placaFipeErrorMessage, plateUsageThisMonth, saveCachedPlate } from './_lib/plateLookupStore.js';
import { ASSISTANT_OUT_OF_SCOPE, ASSISTANT_SECTORS, assistantKbSummary, findAssistantAnswer, looksLikeSystemQuestion } from './_lib/assistantKb.js';
import { ICON_PNG_BASE64 } from './_lib/iconAssets.js';
import { OG_PNG_BASE64 } from './_lib/ogImage.js';
import {
  ORICIA_LESSON_COUNT,
  ORICIA_NOTEBOOK,
  ORICIA_SOURCES,
  hasCoverage,
  normalizeText,
  oriciaFallbackAnswer,
  oriciaSummary,
  oriciaUnknownAnswer,
  searchOriciaEduca,
  type OriciaHit,
} from './_lib/oriciaEduca.js';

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
  trialDays?: number;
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
    const workshop = await createWorkshop({ ...input.workshop, id: workshopId, trialDays: input.trialDays }, input.status);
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
    if (session.platformAdmin && String(req.query?.fee || '') === '1') {
      // Modelo 2%: visão HENIZA por oficina/competência + configuração.
      try {
        return res.status(200).json({ ok: true, ...(await feeAdminOverview()) });
      } catch (e) {
        return res.status(e instanceof FeeError ? e.status : 500)
          .json({ ok: false, error: e instanceof Error ? e.message : 'Falhou.' });
      }
    }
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
    return res.status(200).json({ ok: true, workshop, trial: trialInfo(workshop) });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const body = parseBody(req);
  const action = String(body.action || '');

  // Teste grátis de 7 dias (Tael, 2026-12-22): cadastro público sem
  // convite, sem cartão e sem cobrança automática. Período gravado
  // no servidor; durante o teste os 2% não são cobrados e depois
  // continua o modelo sem mensalidade. Sem Postgres, falha fechado
  // (teste em memória sumiria e viraria abuso).
  if (action === 'register-trial') {
    if (registerRateLimited(req)) {
      res.setHeader('Retry-After', String(Math.ceil(REGISTER_WINDOW_MS / 1000)));
      return res.status(429).json({ ok: false, error: 'Muitas tentativas de cadastro. Aguarde alguns minutos.' });
    }
    if (String(body.website || '').trim()) {
      return res.status(400).json({ ok: false, error: 'Não deu para cadastrar agora. Tente de novo.' });
    }
    if (!(await ensurePlatformSchema())) {
      return res.status(503).json({ ok: false, error: 'Cadastro do teste indisponível no momento. Tente de novo em alguns minutos ou fale com contato@heniza.com.' });
    }
    const workshopInput = sanitizeWorkshopInput(body.workshop);
    if (workshopInput.error || !workshopInput.value.name) {
      return res.status(400).json({ ok: false, error: workshopInput.error || 'Informe os dados da oficina.' });
    }
    const managerInput = sanitizeManager(body.manager);
    if (!managerInput.manager) {
      return res.status(400).json({ ok: false, error: managerInput.error });
    }
    const w = workshopInput.value;
    // Anti-abuso básico: um teste por oficina/e-mail/documento/WhatsApp.
    // Falha fechado: sem conseguir conferir no banco, não cadastra.
    let used: boolean;
    let usedManagerEmail: boolean;
    try {
      used = await trialAlreadyUsed({
        email: w.email || managerInput.manager.email,
        document: w.document, whatsapp: w.whatsapp,
      });
      usedManagerEmail = await trialAlreadyUsed({ email: managerInput.manager.email });
    } catch {
      return res.status(503).json({ ok: false, error: 'Cadastro do teste indisponível no momento. Tente de novo em alguns minutos ou fale com contato@heniza.com.' });
    }
    if (used || usedManagerEmail) {
      return res.status(409).json({ ok: false, error: 'Esta oficina já usou o teste grátis de 7 dias. Entre com seu login ou fale com contato@heniza.com para continuar no modelo sem mensalidade.' });
    }
    const result = await createWorkshopWithManager({
      workshop: { ...w, email: w.email || managerInput.manager.email } as WorkshopInput,
      manager: managerInput.manager,
      status: 'teste',
      trialDays: TRIAL_DAYS,
    });
    if (result.status === 200 && result.body.workshop) {
      const ws = result.body.workshop as { trialStartedAt?: string; trialEndsAt?: string };
      result.body.trial = trialInfo(ws);
    }
    return res.status(result.status).json(result.body);
  }

  // Cadastro assistido de oficina: exige convite válido (uso único).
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
    // Convite promete o mesmo teste grátis de 7 dias da tela de
    // cadastro: período gravado igual, 2% zerado durante o teste.
    const result = await createWorkshopWithManager({
      workshop: workshopInput.value as WorkshopInput,
      manager: managerInput.manager,
      status: 'teste',
      inviteCode: code,
      trialDays: TRIAL_DAYS,
    });
    if (result.status === 200 && result.body.workshop) {
      const ws = result.body.workshop as { trialStartedAt?: string; trialEndsAt?: string };
      result.body.trial = trialInfo(ws);
    }
    return res.status(result.status).json(result.body);
  }

  const session: SessionContext | null = await requireWorkshopSession(req, res, {
    allowSuspended: true,
  });
  if (!session) return;
  const isGestor =
    session.platformAdmin ||
    normalizeRole(session.sector || session.role, session.isAdmin) === 'gestor';

  // Modelo 2% do OficIA: só a HENIZA configura alíquota/teto/Pix,
  // fecha competência e registra baixa. Oficina nunca altera isso.
  if (action.startsWith('fee-')) {
    if (!session.platformAdmin) {
      return res.status(403).json({ ok: false, error: 'Só a HENIZA administradora mexe no modelo de cobrança.' });
    }
    try {
      if (action === 'fee-config') {
        const config = await updateFeeConfig({
          rateBps: body.rateBps != null ? Number(body.rateBps) : undefined,
          capCents: body.capCents != null ? Number(body.capCents) : undefined,
          pixKey: body.pixKey != null ? String(body.pixKey) : undefined,
          pixReceiver: body.pixReceiver != null ? String(body.pixReceiver) : undefined,
        }, session.email);
        return res.status(200).json({ ok: true, config });
      }
      const workshopId = String(body.workshopId || '').trim().slice(0, 120);
      const competence = String(body.competence || competenceOf(new Date().toISOString())).slice(0, 7);
      if (!workshopId) return res.status(400).json({ ok: false, error: 'Informe a oficina.' });
      if (action === 'fee-close') {
        return res.status(200).json({ ok: true, statement: await closeFeeCompetence(workshopId, competence, session.email) });
      }
      if (action === 'fee-payment') {
        const amountCents = Math.round(Number(body.amount || 0) * 100);
        return res.status(200).json({
          ok: true,
          statement: await registerFeePayment(workshopId, competence, amountCents, session.email),
        });
      }
      if (action === 'fee-statement') {
        return res.status(200).json({
          ok: true,
          statement: await feeStatement(workshopId, competence),
          audit: await listFeeAudit(workshopId, competence),
          config: await getFeeConfig(),
        });
      }
      return res.status(400).json({ ok: false, error: 'Ação de cobrança desconhecida.' });
    } catch (e) {
      return res.status(e instanceof FeeError ? e.status : 500)
        .json({ ok: false, error: e instanceof Error ? e.message : 'Falhou.' });
    }
  }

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

/**
 * Universidade OficIA — AVA fora do OficIA (universidade.heniza.com).
 * Login é o mesmo usuário da oficina (e-mail/senha), sessão própria
 * do AVA no navegador dele. requireWorkshopSession recusa oficina
 * suspensa e usuário desativado; teste e ativa entram.
 * GET: lições + trilhas + progresso do aluno e certificado do curso
 * (só após prova final aprovada; seção aprovada não gera certificado).
 * POST: concluir lição e responder quiz (correção no servidor).
 */
/** Versão/data da prova final aprovada mais recente, por curso,
 *  para congelar no certificado na emissão (legada = versão null). */
/** Cursos cuja prática mínima conferida está completa no servidor
 *  (P0 Santé: condiciona o certificado novo, sem revogar o emitido). */
function practiceCompleteSet(
  courses: { id: string; practiceArtifacts?: { id: string }[] }[],
  practice: { courseId: string; artifactId: string }[]
): Set<string> {
  const done = new Set(practice.map((x) => `${x.courseId}:${x.artifactId}`));
  return new Set(courses
    .filter((c) => (c.practiceArtifacts || []).every((a) => done.has(`${c.id}:${a.id}`)))
    .map((c) => c.id));
}

function certificateExamInfo(attempts: ExamAttempt[]) {
  const info: Record<string, { examVersion: string | null; finalPassedAt: string }> = {};
  for (const a of attempts) {
    if (a.kind !== 'final' || !a.passed) continue;
    if (!info[a.courseId] || a.createdAt > info[a.courseId].finalPassedAt) {
      info[a.courseId] = { examVersion: a.examVersion ?? null, finalPassedAt: a.createdAt };
    }
  }
  return info;
}

async function escolaHandler(req: VercelRequest, res: VercelResponse) {
  const session = await requireWorkshopSession(req, res, { allowEducaStudent: true });
  if (!session) return;
  // Aluno EDUCA vê só os cursos comprados (avulso, combo ou várias
  // matrículas); sem lista, vale o curso único legado.
  // Fecho (Tael, 2027-01-01): cada curso tem seu login/matrícula.
  // Login de oficina NÃO abre curso nenhum sozinho: só matrícula
  // ativa do e-mail (ou administradora) libera. Sem matrícula, lista vazia.
  const enrolledIds = session.platformAdmin ? []
    : await activeEducaCourseIds(session.email).catch(() => [] as string[]);
  const educaIdsBase = session.platformAdmin ? null
    : [...new Set([...(session.educaCourseIds || []),
        ...(session.educaCourseId ? [session.educaCourseId] : []), ...enrolledIds])];
  // Quem tem o curso completo também entra nas trilhas só técnica e
  // só gestão (mesmas lições, certificado próprio de cada uma). Quem
  // comprou técnica (R$ 97) + gestão (R$ 97) pagou mais que os
  // R$ 179 promocionais do completo: entra também no completo.
  const educaIds = (() => {
    if (!educaIdsBase) return educaIdsBase;
    const ids = new Set(educaIdsBase);
    if (ids.has('diagnostico-automotivo-essencial')) {
      ids.add('mecanica-eletrica-oficia');
      ids.add('gestao-operacao-oficia');
    }
    if (ids.has('mecanica-eletrica-oficia') && ids.has('gestao-operacao-oficia')) {
      ids.add('diagnostico-automotivo-essencial');
    }
    return [...ids];
  })();
  const educaAllowed = (id: string) => session.platformAdmin || Boolean(educaIds?.includes(id));

  if (req.method === 'POST') {
    const body = parseBody(req);
    const action = String(body.action || '');
    if (action === 'admin-update-course') {
      if (!session.platformAdmin) return res.status(403).json({ ok: false, error: 'Só a HENIZA administradora gerencia cursos.' });
      const course = await updateCourse(String(body.courseId || ''), body.patch || {});
      if (!course) return res.status(404).json({ ok: false, error: 'Curso não encontrado.' });
      return res.status(200).json({ ok: true, course, courses: await listCourses(true) });
    }
    const lessonId = String(body.lessonId || '').trim().slice(0, 120);
    // --- Avaliações: seção (nota ≥60 avança) e final (libera certificado) ---
    if (action === 'exam-start' || action === 'exam-submit') {
      const courseId = String(body.courseId || '').slice(0, 80);
      if (!educaAllowed(courseId)) {
        return res.status(403).json({ ok: false, error: 'Seu acesso não inclui este curso. Veja os cursos abertos em educa.heniza.com/cursos.' });
      }
      const kind: ExamKind = body.kind === 'final' ? 'final' : 'section';
      const sectionIndex = kind === 'final' ? 0 : Math.max(0, Math.min(20, Number(body.sectionIndex) || 0));
      const courses = await listCourses(session.platformAdmin);
      const course = courses.find((c) => c.id === courseId);
      if (!course) return res.status(404).json({ ok: false, error: 'Curso não encontrado.' });
      const progress = await listEscolaProgress(session.email);
      const done = new Set(progress.filter((p) => p.completedAt).map((p) => p.lessonId));
      const attempts = await listAttempts(session.email);
      if (kind === 'section') {
        const mod = course.modules[sectionIndex];
        if (!mod) return res.status(404).json({ ok: false, error: 'Seção não encontrada.' });
        if (sectionIndex > 0 && !sectionPassed(attempts, courseId, sectionIndex - 1)) {
          return res.status(403).json({ ok: false, error: `Seção bloqueada: aprove na avaliação anterior (nota mínima ${PASS_SCORE}) para avançar.` });
        }
        if (!mod.lessons.every((l) => done.has(l.id))) {
          return res.status(403).json({ ok: false, error: 'Conclua todas as aulas desta seção antes da avaliação.' });
        }
      } else {
        const allDone = course.modules.every((m) => m.lessons.every((l) => done.has(l.id)));
        const sectionsOk = course.modules.every((_, i) => sectionPassed(attempts, courseId, i));
        if (!allDone || !sectionsOk) {
          return res.status(403).json({ ok: false, error: 'Prova final liberada após concluir as aulas e aprovar em todas as seções (nota mínima 60).' });
        }
      }
      // Espera de 10 min após 2 reprovações seguidas, contada da
      // última reprovação e conferida ao começar E ao enviar.
      const cool = cooldownInfo(attempts, courseId, kind, sectionIndex);
      if (cool) {
        const err = cooldownError(cool);
        return res.status(err.status).json({ ok: false, error: err.message,
          retryAfterSeconds: err.retryAfterSeconds });
      }
      try {
        if (action === 'exam-start') {
          const started = await startExamSession(session.email, session.workshopId, courseId, kind, sectionIndex);
          return res.status(200).json({ ok: true, ...started });
        }
        // Seed legada não corrige mais nada: sem sessão do servidor,
        // sem nota. Cliente antigo em cache precisa começar de novo.
        if ('seed' in body || !body.sessionId) {
          return res.status(409).json({ ok: false,
            error: 'Esta prova foi aberta na versão antiga. Comece a avaliação de novo para responder com segurança.' });
        }
        const grade = await submitExamSession(session.email, session.workshopId, {
          sessionId: String(body.sessionId || ''), courseId, kind, sectionIndex,
          answers: body.answers,
        });
        const lessonTitle = new Map(course.modules.flatMap((m) => m.lessons.map((l) => [l.id, l.title])));
        const review = [...new Map(grade.review.map((r) => [r.lessonId, r])).values()]
          .map((r) => ({ lessonId: r.lessonId, title: lessonTitle.get(r.lessonId) || 'Lição do curso',
            ...(grade.passed && r.explanation ? { explanation: r.explanation } : {}) }));
        const allAttempts = await listAttempts(session.email);
        const finalSet = new Set(courses.filter((c) => finalPassed(allAttempts, c.id)).map((c) => c.id));
        return res.status(200).json({ ok: true, score: grade.score, passed: grade.passed,
          correct: grade.correct, total: grade.total, review, attempt: grade.attempt,
          examAttempts: normalizeAttempts(allAttempts),
          courseCertificates: await issueCertificates(session.email, session.name, session.workshopId, progress, finalSet, certificateExamInfo(allAttempts), practiceCompleteSet(courses, await listEscolaPractice(session.email))),
          message: grade.passed
            ? (kind === 'final' ? `Aprovado na prova final com nota ${grade.score}. Certificado HENIZA EDUCA liberado para imprimir.`
               : `Aprovado com nota ${grade.score}. Próxima seção liberada.`)
            : grade.redLineFailed
              ? `Nota ${grade.score}, mas houve erro em questão de linha vermelha de segurança: segurança não compensa com acerto em outro tema. Revise as lições indicadas e tente de novo com questões sorteadas.`
              : `Nota ${grade.score} — abaixo do mínimo ${PASS_SCORE}. Revise as lições indicadas e tente de novo.` });
      } catch (err) {
        if (err instanceof ExamError) {
          return res.status(err.status).json({ ok: false, error: err.message,
            ...(err.retryAfterSeconds ? { retryAfterSeconds: err.retryAfterSeconds } : {}) });
        }
        throw err;
      }
    }
    if (action === 'practice') {
      if (!educaAllowed(String(body.courseId || ''))) {
        return res.status(403).json({ ok: false, error: 'Seu acesso não inclui este curso. Veja os cursos abertos em educa.heniza.com/cursos.' });
      }
      const courses = await listCourses(session.platformAdmin);
      const course = courses.find((c) => c.id === String(body.courseId || ''));
      const artifact = course?.practiceArtifacts?.find((a) => a.id === String(body.artifactId || ''));
      if (!course || !artifact) {
        return res.status(404).json({ ok: false, error: 'Artefato de prática não encontrado neste curso.' });
      }
      const saved = await recordEscolaPractice(session.email, session.workshopId, course.id,
        artifact.id, String(body.evidence || ''),
        Array.isArray(body.rubric) ? body.rubric.map(Boolean) : []);
      if (!saved) {
        return res.status(400).json({ ok: false,
          error: 'Evidência curta ou rubrica incompleta: escreva pelo menos 40 caracteres e confira os três itens, sem dado de cliente real.' });
      }
      const practice = await listEscolaPractice(session.email);
      const progress = await listEscolaProgress(session.email);
      const attempts = await listAttempts(session.email);
      const finalSet = new Set(courses.filter((c) => finalPassed(attempts, c.id)).map((c) => c.id));
      const complete = practiceCompleteSet(courses, practice).has(course.id);
      return res.status(200).json({ ok: true, practice,
        courseCertificates: await issueCertificates(session.email, session.name, session.workshopId,
          progress, finalSet, certificateExamInfo(attempts), practiceCompleteSet(courses, practice)),
        message: complete
          ? 'Prática mínima completa e registrada no servidor. Com aulas e provas aprovadas, o certificado é liberado.'
          : 'Artefato registrado no servidor. Continue os demais artefatos da prática mínima.' });
    }
    if (!lessonId || (action !== 'complete' && action !== 'quiz')) {
      return res.status(400).json({ ok: false, error: 'Informe a lição e a ação (complete ou quiz).' });
    }
    if (!session.platformAdmin && action === 'complete') {
      const enrolled = (await listCourses(false)).filter((c) => educaIds.includes(c.id));
      if (!enrolled.some((c) => c.modules.some((m) => m.lessons.some((l) => l.id === lessonId)))) {
        return res.status(403).json({ ok: false, error: 'Seu acesso não inclui este curso. Veja os cursos abertos em educa.heniza.com/cursos.' });
      }
    }
    if (action === 'complete' && allCourseLessonIds().has(lessonId)) {
      // Trava de avanço: aula de seção seguinte só após nota ≥60 na anterior.
      const courses = await listCourses(session.platformAdmin);
      const attempts = await listAttempts(session.email);
      for (const course of courses) {
        const idx = course.modules.findIndex((m) => m.lessons.some((l) => l.id === lessonId));
        if (idx > 0 && !sectionPassed(attempts, course.id, idx - 1)) {
          return res.status(403).json({ ok: false,
            error: `Seção bloqueada: faça a avaliação da seção anterior e tire pelo menos ${PASS_SCORE} para avançar.` });
        }
        if (idx >= 0) break;
      }
      await completeLesson(session.email, session.workshopId, lessonId);
      const progress = await listEscolaProgress(session.email);
      const finalSet = new Set(courses.filter((c) => finalPassed(attempts, c.id)).map((c) => c.id));
      return res.status(200).json({ ok: true, progress,
        courseCertificates: await issueCertificates(session.email, session.name, session.workshopId, progress, finalSet, certificateExamInfo(attempts), practiceCompleteSet(courses, await listEscolaPractice(session.email))) });
    }
    // Só lição real da base pode ser concluída/respondida.
    const { lessons } = await listLessons({});
    const lesson = lessons.find((l) => l.id === lessonId);
    if (!lesson) {
      return res.status(404).json({ ok: false, error: 'Lição não encontrada na base atual.' });
    }
    if (action === 'complete') {
      const item = await completeLesson(session.email, session.workshopId, lessonId);
      const progress = await listEscolaProgress(session.email);
      return res.status(200).json({
        ok: true,
        item,
        progress,
      });
    }
    // Quiz: "qual causa mais se confirmou?" — gabarito fica no servidor.
    const answer = String(body.answer || '').trim().slice(0, 200);
    if (!answer) return res.status(400).json({ ok: false, error: 'Escolha uma resposta.' });
    const correct = answer === lesson.cause;
    const item = await recordQuiz(session.email, session.workshopId, lessonId, correct);
    return res.status(200).json({
      ok: true,
      correct,
      correctAnswer: lesson.cause,
      explanation: correct
        ? `Isso mesmo: em ${lesson.cases} casos reais anonimizados, a causa que mais se confirmou foi "${lesson.cause}".`
        : `Não foi essa. Em ${lesson.cases} casos reais anonimizados, a causa que mais se confirmou foi "${lesson.cause}". Por isso: prove antes de trocar.`,
      item,
      progress: await listEscolaProgress(session.email),
    });
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  const caseLessons = session.workshopId === 'educa-alunos'
    ? { lessons: [], tracks: undefined }
    : await listLessons({
        q: String(req.query?.q || ''),
        system: String(req.query?.system || ''),
      });
  const { lessons, tracks } = caseLessons;
  const progress = await listEscolaProgress(session.email);
  const knowledge = session.platformAdmin
    ? await platformKnowledgeStats().catch(() => null)
    : undefined;
  const allCourses = await listCourses(session.platformAdmin);
  const courses = session.platformAdmin ? allCourses : allCourses.filter((c) => educaIds?.includes(c.id));
  const examAttempts = normalizeAttempts(await listAttempts(session.email));
  const practice = await listEscolaPractice(session.email);
  const finalSet = new Set(courses.filter((c) => finalPassed(examAttempts, c.id)).map((c) => c.id));
  const isGestor = normalizeRole(session.sector || session.role, session.isAdmin) === 'gestor';
  return res.status(200).json({
    ok: true,
    courses,
    examAttempts,
    practice,
    passScore: PASS_SCORE,
    courseCertificates: await issueCertificates(session.email, session.name, session.workshopId, progress, finalSet, certificateExamInfo(examAttempts), practiceCompleteSet(courses, practice)),
    courseNote: 'Curso livre de aperfeiçoamento em método e processo de oficina, da recepção à entrega: 16,7h de conteúdo online, carga registrada no certificado após prova final aprovada (nota mínima 60) + até 28,9h de prática guiada evidenciada e autoavaliada à parte, não supervisionada. Não é formação completa de mecânico, diploma técnico nem reconhecimento do MEC.',
    ...((isGestor || session.platformAdmin)
      ? { aggregate: { ...(await escolaAggregate(session.platformAdmin ? null : session.workshopId)),
          exams: await examAggregate(session.platformAdmin ? null : session.workshopId) } } : {}),
    lessons,
    tracks,
    student: {
      name: session.name,
      email: session.email,
      sector: session.sector || session.role,
      workshopName: session.workshopName,
      workshopStatus: session.workshop.status,
      platformAdmin: session.platformAdmin,
    },
    progress,
    // Sem casos reais suficientes a lista vem vazia — nada é inventado.
    note: lessons.length
      ? 'Lições de casos reais anonimizados da rede OficIA (mínimo de 3 casos parecidos por lição).'
      : 'Ainda não há casos anonimizados suficientes para lições. Feche casos na oficina para a base aprender.',
    ...(session.platformAdmin ? { knowledge, stats: knowledge } : {}),
  });
}


// ---------------------------------------------------------------------------
// Assistente OficIA (/api/assistant -> misc?r=assistant): dúvida do sistema.
// Base local curada primeiro; Gemini grátis só para pergunta aberta do
// sistema, fundamentado na base e com trava de escopo. Só logado.
// ---------------------------------------------------------------------------
async function assistantHandler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  // Aluno pagante EDUCA vê o botão no AVA: papel dele entra aqui
  // (matrícula ativa conferida no servidor), senão era 403 na cara.
  const session = await requireAiSession(req, res, 40, { allowEducaStudent: true });
  if (!session) return;
  const body = parseBody(req);
  const rawQuestion = String(body.question || '').trim().slice(0, 600);
  if (rawQuestion.length < 2) {
    return res.status(400).json({ ok: false, error: 'Escreva a dúvida do sistema.' });
  }
  // Nunca mandar placa/CPF/e-mail para o motor: mascara antes de tudo.
  const question = rawQuestion
    .replace(/\b[A-Za-z]{3}-?\d[A-Za-z0-9]\d{2}\b/g, '[placa]')
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '[cpf]')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[e-mail]');
  const viewSector = (ASSISTANT_SECTORS as readonly string[]).includes(String(body.viewSector || ''))
    ? String(body.viewSector)
    : normalizeRole(session.sector || session.role, session.isAdmin);
  const role = session.platformAdmin ? 'plataforma (HENIZA administradora)'
    : session.workshopId === 'educa-alunos' ? 'aluno EDUCA (curso livre)'
    : normalizeRole(session.sector || session.role, session.isAdmin);

  const local = findAssistantAnswer(question);
  if (local) {
    void recordGateEvent(session.workshopId, 'assistant_answered', { meta: { source: 'base-oficial' } });
    return res.status(200).json({ ok: true, answer: local.answer, shortcut: local.shortcut || null, source: 'base-oficial' });
  }
  if (!looksLikeSystemQuestion(question)) {
    return res.status(200).json({ ok: true, answer: ASSISTANT_OUT_OF_SCOPE, shortcut: null, source: 'escopo' });
  }

  const ai = getGenAIClient();
  if (!ai) {
    return res.status(200).json({
      ok: true,
      answer: 'Não achei essa dúvida na base oficial e o motor de respostas está indisponível agora. Tente uma das perguntas rápidas ou reformule com o nome da tela/setor (ex.: "link do cliente", "prova da peça").',
      shortcut: null,
      source: 'fallback',
    });
  }
  const prompt =
    'Você é o Assistente OficIA, o assistente oficial que tira dúvidas de USO do sistema OficIA e da HENIZA EDUCA. ' +
    'Responda em português, linguagem de oficina, curto e em passo a passo dizendo onde clicar. ' +
    'Use SOMENTE a base oficial abaixo; se a dúvida não estiver nela, diga que não sabe e sugira a pergunta rápida mais próxima — nunca invente função, tela, botão, preço ou prazo. ' +
    'Você não executa ação, não aprova orçamento, não acessa dados de oficina/cliente/placa/CPF e não faz diagnóstico de carro (isso é na tela de Diagnóstico). ' +
    'Se a pergunta fugir do uso do sistema, recuse em uma frase e volte ao balcão. ' +
    `Quem pergunta: papel ${role}, tela/setor atual ${viewSector}. ` +
    `Base oficial:\n${assistantKbSummary()}\n\nDúvida: ${question}`;
  let text = '';
  for (const model of GEMINI_MODELS) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({ model, contents: prompt }),
        AI_TIMEOUT_MS
      );
      text = response.text?.trim() || '';
      if (text) break;
    } catch (err) {
      console.error('[assistant] model', model, err instanceof Error ? err.message : err);
      void recordGateEvent(session.workshopId, isQuotaError(err) ? 'ai_quota' : 'ai_failure', { meta: { where: 'assistant' } });
      if (isQuotaError(err)) break;
    }
  }
  if (!text) {
    void recordGateEvent(session.workshopId, 'assistant_fallback');
    return res.status(200).json({
      ok: true,
      answer: 'Não consegui responder agora. Tente uma das perguntas rápidas — elas saem direto da base oficial do sistema.',
      shortcut: null,
      source: 'fallback',
    });
  }
  return res.status(200).json({ ok: true, answer: text.slice(0, 2500), shortcut: null, source: 'gemini-base-oficial' });
}

// ---------------------------------------------------------------------------
// OricIA Fase 1 (/api/oricia -> misc?r=oricia): caderno EDUCA que
// responde só com fonte citada. Busca nas 57 lições + apostila no
// servidor; a IA só escreve a partir dos trechos entregues, citando
// [1] [2], e a citação é conferida antes de responder. Sem cobertura:
// "não sei" dizendo o que guardar. Sem IA: fallback rotulado
// "OricIA sem IA" só com os trechos. Só logado, custo novo zero.
// ---------------------------------------------------------------------------
const oriciaCache = new Map<string, { answer: string; citations: OriciaHit[]; mode: string }>();

function oriciaCitationPayload(hits: OriciaHit[]) {
  return hits.map((hit, index) => ({
    n: index + 1,
    id: hit.id,
    sourceId: hit.sourceId,
    title: hit.title,
    origin: hit.origin,
    section: hit.section,
    excerpt: hit.excerpt,
  }));
}

async function oriciaHandler(req: VercelRequest, res: VercelResponse) {
  const session = await requireAiSession(req, res, 60);
  if (!session) return;

  if (req.method === 'GET') {
    const summary = oriciaSummary();
    return res.status(200).json({
      ok: true,
      notebook: {
        ...ORICIA_NOTEBOOK,
        lessonCount: ORICIA_LESSON_COUNT,
        sourceCount: ORICIA_SOURCES.length,
      },
      sources: ORICIA_SOURCES,
      summary: { text: summary.text, citations: oriciaCitationPayload(summary.citations) },
    });
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const body = parseBody(req);
  const rawQuestion = String(body.question || '').trim().slice(0, 600);
  if (rawQuestion.length < 2) {
    return res.status(400).json({ ok: false, error: 'Escreva a pergunta para a OricIA.' });
  }
  // Nunca mandar placa/CPF/e-mail para o motor.
  const question = rawQuestion
    .replace(/\b[A-Za-z]{3}-?\d[A-Za-z0-9]\d{2}\b/g, '[placa]')
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '[cpf]')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[e-mail]');

  const cacheKey = normalizeText(question);
  const cached = oriciaCache.get(cacheKey);
  if (cached) {
    return res.status(200).json({
      ok: true,
      answer: cached.answer,
      mode: cached.mode,
      cached: true,
      citations: oriciaCitationPayload(cached.citations),
    });
  }

  const search = searchOriciaEduca(question);
  if (!hasCoverage(search, false)) {
    return res.status(200).json({
      ok: true,
      answer: oriciaUnknownAnswer(question, search),
      mode: 'nao-sei',
      citations: [],
    });
  }

  const hits = search.hits;
  const ai = getGenAIClient();
  let answer = '';
  let mode = 'sem-ia';

  if (ai) {
    const excerpts = hits
      .map((hit, index) => `[${index + 1}] (${hit.title} · ${hit.origin})\n${hit.excerpt}`)
      .join('\n\n');
    const prompt =
      'Você é a OricIA, a memória com fonte da HENIZA. Responda em português, linguagem de oficina, curto e direto. ' +
      'Use SOMENTE os trechos numerados abaixo. Toda afirmação precisa terminar com a citação do trecho que a sustenta, no formato [1], [2]. ' +
      'Nunca invente número, torque, medida, prazo ou procedimento que não esteja nos trechos. ' +
      'Se os trechos não cobrirem a pergunta, responda exatamente começando com "Não sei —" e diga o que guardar como fonte para passar a saber. ' +
      'Se cobrirem só parte, responda a parte coberta com citação e declare a parte que as fontes não cobrem. ' +
      'Você aconselha, não executa: nada de aprovar orçamento, cobrar ou enviar mensagem.\n\n' +
      `Trechos das fontes do caderno EDUCA:\n${excerpts}\n\nPergunta: ${question}`;
    for (const model of GEMINI_MODELS) {
      try {
        const response = await withTimeout(
          ai.models.generateContent({ model, contents: prompt }),
          30_000
        );
        const text = response.text?.trim() || '';
        if (text) {
          answer = text;
          break;
        }
      } catch (err) {
        console.error('[oricia] model', model, err instanceof Error ? err.message : err);
      }
    }
    if (answer) {
      const cited = [...answer.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]));
      const validCitations = cited.length > 0 && cited.every((n) => n >= 1 && n <= hits.length);
      if (/^n[ãa]o sei/i.test(answer)) {
        mode = 'nao-sei';
        answer = answer.slice(0, 2500);
        return res.status(200).json({ ok: true, answer, mode, citations: [] });
      }
      if (validCitations) {
        mode = 'ia-com-fonte';
      } else {
        // Citação errada é pior que "não sei": descarta e cai no fallback.
        answer = '';
      }
    }
  }

  if (!answer) {
    if (!hasCoverage(search, true)) {
      return res.status(200).json({
        ok: true,
        answer: oriciaUnknownAnswer(question, search),
        mode: 'nao-sei',
        citations: [],
      });
    }
    answer = oriciaFallbackAnswer(search);
    mode = 'sem-ia';
  }

  const finalAnswer = answer.slice(0, 3500);
  const finalHits = mode === 'sem-ia' ? hits.slice(0, 4) : hits;
  if (oriciaCache.size > 200) oriciaCache.clear();
  oriciaCache.set(cacheKey, { answer: finalAnswer, citations: finalHits, mode });
  return res.status(200).json({
    ok: true,
    answer: finalAnswer,
    mode,
    citations: oriciaCitationPayload(finalHits),
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const r = String(req.query?.r || '');

  if (r === 'icon') {
    // PNG real do icone padrao HENIZA. O Android/Chrome nao usa icone SVG
    // do manifest para o atalho instalado; sem PNG ele gera um H simples.
    const name = String(req.query?.name || 'icon512');
    const b64 = ICON_PNG_BASE64[name] || ICON_PNG_BASE64.icon512;
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return res.status(200).send(Buffer.from(b64, 'base64'));
  }


  if (r === 'og') {
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.status(200).send(Buffer.from(OG_PNG_BASE64, 'base64'));
  }

  if (r === 'localiza') {
    return localizaHandler(req, res);
  }

  if (r === 'quotes') return quoteHandler(req, res);

  if (r === 'nhtsa') return nhtsaHandler(req, res);

  if (r === 'platform') {
    return platformHandler(req, res);
  }

  if (r === 'whatsapp') {
    return whatsappHandler(req, res);
  }

  if (r === 'anamnese') {
    return anamneseHandler(req, res);
  }

  if (r === 'sante-page') {
    return santeClientePageHandler(req, res);
  }

  if (r === 'assistant') {
    return assistantHandler(req, res);
  }

  if (r === 'oricia') {
    return oriciaHandler(req, res);
  }

  if (r === 'certificado') {
    const cert = await verifyCertificate(String(req.query?.code || ''));
    if (!cert) return res.status(404).json({ ok: false, error: 'Certificado não encontrado. Confira o código.' });
    return res.status(200).json({ ok: true, certificate: cert,
      note: 'Curso livre de aperfeiçoamento — certificado de conclusão online, não é diploma técnico.' });
  }

  if (r === 'course-intros') {
    // Painel único da EDUCA: visita é contagem agregada pública;
    // painel (cadastrados/inscritos/matriculados/visitas) só com
    // sessão platformAdmin, igual ao agente financeiro.
    const panelAction = String(req.query?.action || '');
    if (panelAction === 'client-error') {
      // Erro exato da tela no aparelho (sem dado pessoal): fica no
      // log da função para diagnóstico, em vez de tela genérica.
      const body = parseBody(req);
      console.error('[HENIZA client-error]',
        String(body.message || '').slice(0, 500),
        '| path:', String(body.path || '').slice(0, 200),
        '| ua:', String(req.headers['user-agent'] || '').slice(0, 200));
      return res.status(200).json({ ok: true });
    }
    if (panelAction === 'visit') return recordEducaVisit(req, res);
    // Portal empresarial: cadastro da demanda é público, mas a demanda
    // nasce privada e pendente — sem vaga pública nem listagem.
    if (panelAction === 'employer-demand') return employerDemandHandler(req, res);
    // Radar: sinal público grava privado no mesmo banco único.
    if (panelAction === 'radar-signal') return radarSignalHandler(req, res);
    if (panelAction === 'panel' || panelAction === 'opportunities' || panelAction === 'opportunity-triage' || panelAction === 'employer-moderation' || panelAction === 'connection-decision' || panelAction === 'wish-launch-notify' || panelAction === 'wish-whatsapp-sent') {
      const session = await requireWorkshopSession(req, res);
      if (!session) return;
      if (!session.platformAdmin) {
        return res.status(403).json({ ok: false, error: 'Painel só para a HENIZA administradora.' });
      }
      // Banco Integrado de Oportunidades (Fase 1): mesma função e
      // mesmo banco do desejo, sem custo nem infraestrutura nova.
      if (panelAction === 'opportunities') return opportunitiesHandler(req, res);
      if (panelAction === 'opportunity-triage') return opportunityTriageHandler(req, res, session.email);
      if (panelAction === 'employer-moderation') return employerModerationHandler(req, res, session.email);
      if (panelAction === 'connection-decision') return connectionDecisionHandler(req, res, session.email);
      if (panelAction === 'wish-launch-notify' || panelAction === 'wish-whatsapp-sent') {
        return wishNotifyHandler(req, res, session.email, panelAction);
      }
      return educaPanelHandler(req, res);
    }
    return courseFreeIntrosHandler(req, res);
  }

  if (r === 'educa-finance') {
    // Agente financeiro do curso OficIA: submit/redeem/login são
    // públicos (com limite de ritmo); fila/conferência só com sessão
    // platformAdmin válida, resolvida aqui e passada como e-mail.
    const body = parseBody(req);
    const action = String(body.action || '');
    let adminEmail: string | null = null;
    if (action === 'queue' || action === 'approve' || action === 'reject' ||
        action === 'bank-pair-activate' || action === 'bank-pair-revoke' ||
        action === 'scholarship-create' || action === 'scholarship-cancel' ||
        action === 'feedback-resolve') {
      const session = await requireWorkshopSession(req, res);
      if (!session) return;
      if (!session.platformAdmin) {
        return res.status(403).json({ ok: false, error: 'Só a HENIZA administradora confere comprovantes.' });
      }
      adminEmail = session.email;
    }
    return educaFinanceHandler(req, res, adminEmail);
  }

  if (r === 'escola') {
    return escolaHandler(req, res);
  }

  if (r === 'educa-people') {
    return educaPeopleHandler(req, res);
  }

  if (r === 'ocr') {
    // OCR consome IA: exige sessão (oficina suspensa é recusada).
    if (!(await requireAiSession(req, res, 60))) return;
    return ocrHandler(req, res);
  }

  if (r === 'vehicle-lookup') {
    // Consulta por placa (Placa & FIPE): só logado, cache por oficina,
    // chave só no servidor. Sem chave, degrada com mensagem clara.
    const session = await requireAiSession(req, res, 60);
    if (!session) return;
    const role = normalizeRole(session.sector || session.role, session.isAdmin);
    if (!['recepcao', 'triagem', 'diagnostico', 'gestor'].includes(role)) {
      return res.status(403).json({ ok: false, error: 'Consulta por placa é da Recepção, Triagem ou Diagnóstico.' });
    }
    if (req.method === 'GET' && String(req.query?.status || '') === '1') {
      // Regra de Tael (2026-12-22): função que não funciona não aparece.
      // A tela só mostra o botão de consulta com a chave ativa no servidor.
      return res.status(200).json({ ok: true, configured: Boolean(process.env.PLACAEFIPE_API_KEY) });
    }
    if (req.method === 'GET' && String(req.query?.usage || '') === '1') {
      if (role !== 'gestor' && !session.platformAdmin) {
        return res.status(403).json({ ok: false, error: 'Uso do mês é do gestor.' });
      }
      const usage = await plateUsageThisMonth(session.platformAdmin ? undefined : session.workshopId);
      return res.status(200).json({ ok: true, usage, configured: Boolean(process.env.PLACAEFIPE_API_KEY) });
    }
    if (req.method !== 'GET' && req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }
    const body = req.method === 'POST' ? parseBody(req) : {};
    const plate = normalizePlate(body.plate ?? req.query?.plate);
    if (!isValidPlate(plate)) {
      return res.status(400).json({ ok: false, error: 'Informe uma placa brasileira válida (7 caracteres).' });
    }
    const refresh = body.refresh === true || String(req.query?.refresh || '') === '1';
    const wid = session.workshopId;

    if (!refresh) {
      const cached = await getCachedPlate(wid, plate).catch(() => null);
      if (cached) {
        await logPlateLookup(wid, session.email, 'cache', true).catch(() => undefined);
        return res.status(200).json({
          ok: true,
          found: true,
          cached: true,
          consultedAt: cached.consultedAt,
          data: cached.data,
          note: 'Dados do cadastro da oficina (placa já consultada) — não gastou consulta. Confere e edita se precisar.',
          source: 'Cadastro da oficina',
        });
      }
    }

    const apiKey = process.env.PLACAEFIPE_API_KEY || '';
    if (!apiKey) {
      await logPlateLookup(wid, session.email, 'sem-chave', false).catch(() => undefined);
      return res.status(503).json({
        ok: false,
        configured: false,
        error: 'Consulta por placa ainda não ativada. Preenche marca, modelo e ano na mão por enquanto.',
      });
    }
    const testMode = apiKey.startsWith('pf_test_');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const upstream = await fetch(
        `https://api.placaefipe.com.br/v1/placas/${encodeURIComponent(plate)}?tipo=basica`,
        { headers: { Accept: 'application/json', Authorization: `Bearer ${apiKey}` }, signal: controller.signal }
      );
      const payload: any = await upstream.json().catch(() => null);
      if (!upstream.ok || payload?.erro) {
        const code = String(payload?.erro?.codigo || 'indisponivel');
        const mapped = placaFipeErrorMessage(code);
        await logPlateLookup(wid, session.email, code, false).catch(() => undefined);
        return res.status(mapped.status).json({ ok: false, code, error: mapped.error });
      }
      const data = mapPlacaFipeResponse(payload, plate);
      if (!data) {
        await logPlateLookup(wid, session.email, 'sem-dados', false).catch(() => undefined);
        return res.status(404).json({ ok: false, error: 'A consulta não trouxe marca/modelo dessa placa. Preenche na mão.' });
      }
      // Exemplo de chave de teste não vira cadastro de verdade.
      const saved = testMode ? null : await saveCachedPlate(wid, data).catch(() => null);
      await logPlateLookup(wid, session.email, testMode ? 'teste' : 'consulta', false).catch(() => undefined);
      return res.status(200).json({
        ok: true,
        found: true,
        cached: false,
        testMode,
        consultedAt: saved?.consultedAt || new Date().toISOString(),
        data,
        note: testMode
          ? 'Modo teste: dados de exemplo da chave de teste, não é esse carro. Ative a chave de produção para consultar de verdade.'
          : 'Dados da consulta por placa. Confere no carro/documento e edita se precisar.',
        privacy: 'Só dados do veículo; não consulta dono, CPF ou endereço.',
        source: testMode ? 'Placa & FIPE (teste)' : 'Consulta por placa',
      });
    } catch (error) {
      const timedOut = error instanceof Error && error.name === 'AbortError';
      await logPlateLookup(wid, session.email, timedOut ? 'timeout' : 'indisponivel', false).catch(() => undefined);
      return res.status(502).json({
        ok: false,
        error: timedOut ? 'A consulta demorou além do limite. Tenta de novo.' : 'Não foi possível consultar a placa agora. Preenche na mão.',
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  if (r === 'health') {
    // Público e mínimo: modelo, cota e chaves não vão para a rua.
    return res.status(200).json({ status: 'ok', service: 'HENIZA' });
  }

  if (r === 'system-status') {
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }
    return res.status(200).json({
      ok: true,
      app: { name: APP_SYSTEM_META.name, version: APP_SYSTEM_META.version },
      health: { timestamp: new Date().toISOString() },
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
    const session = await requireAiSession(req, res, 240);
    if (!session) return;
    const role = normalizeRole(session.sector || session.role, session.isAdmin);
    if (!session.platformAdmin && !['gestor','orcamento','diagnostico','execucao'].includes(role)) {
      return res.status(403).json({ ok: false, error: 'Logística reversa é da Oficina ou do Financeiro (ou gestor).' });
    }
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
    const session = await requireAiSession(req, res, 240);
    if (!session) return;
    const role = normalizeRole(session.sector || session.role, session.isAdmin);
    if (req.method === 'POST' && !session.platformAdmin && role !== 'gestor' && role !== 'orcamento') {
      return res.status(403).json({ ok: false, error: 'Cadastro de fornecedor é do Financeiro (ou gestor).' });
    }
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

  if (r === 'rec') {
    // REC, agente da Recepção: login obrigatório + limite de IA por usuário.
    const session = await requireAiSession(req, res, 30);
    if (!session) return;
    return recHandler(req, res, session);
  }

  if (r === 'fin') {
    // FIN, agente do Financeiro: login obrigatório + limite de IA por usuário.
    const session = await requireAiSession(req, res, 30);
    if (!session) return;
    return finHandler(req, res, session);
  }

  if (r === 'ges') {
    // GES, agente da Gestão: login obrigatório + limite de IA por usuário.
    const session = await requireAiSession(req, res, 30);
    if (!session) return;
    return gesHandler(req, res, session);
  }

  if (r === 'pes') {
    // PES, agente da Equipe: login obrigatório + limite de IA por usuário.
    const session = await requireAiSession(req, res, 30);
    if (!session) return;
    return pesHandler(req, res, session);
  }

  if (r === 'sectors' || r === 'users') {
    // Resgate de convite por setor: público com código de uso único
    // (rate limit igual ao cadastro de oficina).
    if (r === 'sectors' && req.method === 'POST') {
      const peek = parseBody(req);
      if (String(peek.action || '') === 'redeem-invite') {
        if (registerRateLimited(req)) {
          res.setHeader('Retry-After', String(Math.ceil(REGISTER_WINDOW_MS / 1000)));
          return res.status(429).json({ ok: false, error: 'Muitas tentativas. Aguarde alguns minutos.' });
        }
        const result = await redeemSectorInvite(peek);
        if (!result.user) return res.status(result.status).json({ ok: false, error: result.error });
        return res.status(200).json({
          ok: true,
          user: { ...result.user, screen: SCREEN_LABELS[result.user.sector] || result.user.sector },
        });
      }
    }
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
        if (String(body.action || '') === 'create-sector-invite') {
          // Convite de Gestão cria outro gestor: confirmação reforçada
          // do gestor atual (quem gerou já fica em created_by).
          if (normalizeRole(body.sector) === 'gestor' && body.confirmGestor !== true) {
            return res.status(400).json({ ok: false, error: 'Convite de Gestão cria outro gestor com acesso total. Confirme para gerar.' });
          }
          const invite = await createSectorInvite(wid, body.sector, session.email);
          if (!invite) return res.status(400).json({ ok: false, error: 'Setor inválido para convite.' });
          return res.status(200).json({
            ok: true,
            invite: { ...invite, screen: SCREEN_LABELS[invite.sector] || invite.sector },
          });
        }
        if (normalizeRole(body.sector) === 'gestor' && body.confirmGestor !== true) {
          const existingUser = await findShopUser(String(body.email || '')).catch(() => null);
          if (!existingUser || existingUser.sector !== 'gestor') {
            return res.status(400).json({ ok: false, error: 'Dar acesso de Gestor é dar a chave da oficina. Confirme para salvar.' });
          }
        }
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
      if (String(req.query?.gate || '') === '1') {
        if (actor.sector !== 'gestor' && !session.platformAdmin) {
          return res.status(403).json({ ok: false, error: 'Métricas do gate são do gestor.' });
        }
        const metrics = await gateMetrics(wid, 30);
        const fee = await feeGateSummary(wid).catch(() => null);
        return res.status(200).json({ ok: true, metrics: { ...metrics, fee } });
      }
      if (String(req.query?.fee || '') === '1') {
        // Extrato dos 2%: gestor e Financeiro veem; ninguém altera.
        if (!session.platformAdmin && actor.sector !== 'gestor' && actor.sector !== 'orcamento') {
          return res.status(403).json({ ok: false, error: 'Extrato da HENIZA é do gestor e do Financeiro.' });
        }
        try {
          // Backfill idempotente: OS entregue/paga/aprovada entra no ledger.
          for (const os of await listOsFlow(wid)) {
            if (os.stage === 'entregue' || os.returnInfo) await syncFeeForOs(os);
          }
          const competence = String(req.query?.competence || competenceOf(new Date().toISOString())).slice(0, 7);
          return res.status(200).json({
            ok: true,
            statement: await feeStatement(wid, competence),
            audit: await listFeeAudit(wid, competence),
          });
        } catch (e) {
          return res.status(e instanceof FeeError ? e.status : 500)
            .json({ ok: false, error: e instanceof Error ? e.message : 'Falhou.' });
        }
      }
      const items = (await listOsFlow(wid)).map((os) => redactOsForRole(os, actor.sector));
      return res.status(200).json({ ok: true, sectors: SECTORS, labels: SECTOR_LABELS, actor, items });
    }
    if (req.method === 'POST') {
      const body = (req.body || {}) as Record<string, unknown>;
      if (body.action === 'create') {
        if (actor.sector !== 'gestor' && actor.sector !== 'recepcao') {
          return res.status(403).json({ ok: false, error: 'Carro novo entra pela Recepção (ou gestor).' });
        }
        const item = await createOs(wid, body, actor);
        if (!item) return res.status(400).json({ ok: false, error: 'Informe a placa do carro.' });
        const items = (await listOsFlow(wid)).map((os) => redactOsForRole(os, actor.sector));
        return res.status(200).json({ ok: true, item: redactOsForRole(item, actor.sector), items });
      }
      const result = await moveOs(wid, body, actor);
      if (!result.os) return res.status(result.status).json({ ok: false, error: result.error });
      // Ledger dos 2%: entrega/pagamento/retorno sincronizam a cobrança.
      // Dinheiro falha fechado — se o ledger não gravar, a tela sabe.
      try {
        if (body.action === 'delete') {
          await reverseFeeForOs(wid, result.os.id, 'OS apagada pelo gestor');
        } else if (['deliver', 'next', 'payment-recorded', 'return-recorded'].includes(String(body.action))) {
          await syncFeeForOs(result.os);
        }
      } catch (e) {
        return res.status(e instanceof FeeError ? e.status : 503).json({
          ok: false,
          error: 'A OS andou, mas o extrato dos 2% não gravou. Não feche o mês sem conferir — tenta de novo.',
        });
      }
      // Nova versão durante aprovação revoga o link que o cliente viu.
      if (body.action === 'budget-save' && result.os.budget && !result.os.budget.approvalId
          && result.os.budget.status === 'aguardando_cliente') {
        await revokePendingForOs(wid, result.os.id).catch(() => 0);
      }
      const items = (await listOsFlow(wid)).map((os) => redactOsForRole(os, actor.sector));
      return res.status(200).json({ ok: true, item: redactOsForRole(result.os, actor.sector), items });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  // budgets/history/stock eram endpoints fantasma (ok:true sem gravar
  // nada): removidos. Orçamento/histórico verdadeiros vivem na OS
  // (/api/sectors); estoque não existe como função — não se promete.
  return res.status(404).json({ ok: false, error: 'Not found' });
}
