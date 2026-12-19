/**
 * PES — agente especialista da Equipe (OficIA).
 * Um campo só (foto/vídeo/áudio/descrição): lê quem está em cada setor
 * e a fila de carros da própria oficina e devolve resumo, cobertura
 * (setor com fila e ninguém para tocar) e sugestões para o gestor
 * Aprovar / Ajustar / Recusar. Nunca convida, reativa, troca setor,
 * reseta senha nem manda mensagem sozinho: a sugestão aprovada é
 * executada pela tela nos endpoints que já existem (/api/users),
 * com o toque do gestor. Números são calculados aqui, do sistema —
 * a IA só redige sobre eles; sem IA, o resumo local sai rotulado
 * "sem IA". E-mail da equipe nunca vai para a IA.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GEMINI_MODELS, extractJson, getGenAIClient, withTimeout } from './gemini.js';
import {
  STAGE_SECTOR, listOsFlow, listShopUsers, normalizeRole,
  type OsFlow, type Role, type ShopUser,
} from './sectorStore.js';
import type { SessionContext } from './platformStore.js';
import {
  PRESENCE_LABELS, listDecisions, listPresence, listProfiles, recordDecision,
  setPresence, todaySaoPaulo, upsertProfile,
  type PesPresence, type PesProfile,
} from './pesRhStore.js';
import { listCourses } from './courseCatalog.js';
import { listEscolaProgress } from './escolaProgressStore.js';

/** LGPD: mascara CPF/CNPJ/e-mail/telefone antes de qualquer IA. */
export function maskSensitive(text: string): string {
  return String(text || '')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[e-mail]')
    .replace(/\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g, '[CNPJ]')
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '[CPF]')
    .replace(/(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)?9?\d{4}[-\s]?\d{4}\b/g, '[telefone]');
}
const initials = (name: string) =>
  name.trim().split(/\s+/).map((w) => w[0]?.toUpperCase()).filter(Boolean).slice(0, 3).join('.') + '.';

const clean = (v: unknown, max = 300) => String(v || '').trim().slice(0, max);
const HOUR = 3600_000;

/** Telas humanas da oficina e os setores/etapas que caem em cada uma. */
export const PES_SCREENS = [
  { id: 'recepcao', label: 'Recepção', agent: 'REC', roles: ['recepcao', 'entrega'] as Role[], inviteSector: 'recepcao' },
  { id: 'oficina', label: 'Oficina', agent: 'OFI', roles: ['triagem', 'diagnostico', 'execucao'] as Role[], inviteSector: 'diagnostico' },
  { id: 'financeiro', label: 'Financeiro', agent: 'FIN', roles: ['orcamento'] as Role[], inviteSector: 'orcamento' },
  { id: 'gestao', label: 'Gestão', agent: 'GES', roles: ['gestor'] as Role[], inviteSector: 'gestor' },
] as const;

export type PesSuggestion = {
  id: string;
  title: string;
  detail: string;
  /** Ação executável só após aprovação do gestor, pela tela, em /api/users. */
  action?:
    | { type: 'invite'; sector: string; screen: string }
    | { type: 'reactivate'; name: string; email: string; sector: string }
    | { type: 'message'; text: string };
};

export type PesTeam = {
  totalAtivos: number;
  totalInativos: number;
  porTela: {
    id: string; label: string; agent: string;
    ativos: number; inativos: number; pessoas: string[];
    presentes: number; presentesNomes: string[];
    ausentes: { name: string; status: string }[]; semRegistro: string[];
    fila: number; travados: number; urgentes: number;
    esperaMediaHoras: number | null;
    /** Carros na fila por pessoa ativa; null quando ninguém cobre a tela. */
    carrosPorPessoa: number | null;
  }[];
  semCobertura: string[];
  cobertura: string;
};

const stageSince = (os: OsFlow): number => {
  const last = os.history[os.history.length - 1];
  const t = Date.parse(last?.at || os.updatedAt || os.createdAt);
  return Number.isFinite(t) ? t : Date.now();
};

const screenOfRole = (role: Role): string =>
  PES_SCREENS.find((s) => (s.roles as readonly Role[]).includes(role))?.id || 'oficina';

export function computePesTeam(
  users: ShopUser[], items: OsFlow[], now = Date.now(), presence: PesPresence[] = []
): PesTeam {
  const presenceByUser = new Map(presence.map((p) => [p.userId, p]));
  const ativos = items.filter((o) => o.stage !== 'entregue' && o.status !== 'entregue');
  const porTela = PES_SCREENS.map((screen) => {
    const people = users.filter((u) => screenOfRole(u.sector) === screen.id);
    const activePeople = people.filter((u) => u.active);
    // Cobertura real = presente registrado hoje. Login ativo de quem
    // está de férias/folga/atestado/falta não cobre setor nenhum.
    const presentPeople = activePeople.filter((u) => presenceByUser.get(u.id)?.status === 'presente');
    const absentPeople = activePeople
      .map((u) => ({ u, p: presenceByUser.get(u.id) }))
      .filter((x) => x.p && x.p.status !== 'presente');
    const unrecorded = activePeople.filter((u) => !presenceByUser.has(u.id));
    const cars = ativos.filter((o) => screenOfRole(STAGE_SECTOR[o.stage]) === screen.id);
    const tempos = cars.map((o) => Math.max(0, (now - stageSince(o)) / HOUR));
    return {
      id: screen.id, label: screen.label, agent: screen.agent,
      ativos: activePeople.length,
      inativos: people.length - activePeople.length,
      pessoas: presentPeople.map((u) => u.name),
      presentes: presentPeople.length,
      presentesNomes: presentPeople.map((u) => u.name),
      ausentes: absentPeople.map((x) => ({ name: x.u.name, status: PRESENCE_LABELS[x.p!.status] })),
      semRegistro: unrecorded.map((u) => u.name),
      fila: cars.length,
      travados: cars.filter((o) => o.status === 'travado').length,
      urgentes: cars.filter((o) => o.priority === 'alta' || o.priority === 'urgente').length,
      esperaMediaHoras: tempos.length
        ? Math.round((tempos.reduce((a, b) => a + b, 0) / tempos.length) * 10) / 10
        : null,
      carrosPorPessoa: presentPeople.length
        ? Math.round((cars.length / presentPeople.length) * 10) / 10
        : null,
    };
  });
  const semCobertura = porTela
    .filter((t) => t.id !== 'gestao' && t.fila > 0 && t.presentes === 0)
    .map((t) => t.label);
  const cobertura = semCobertura.length
    ? `Sem cobertura real: ${semCobertura.join(', ')} tem carro na fila e ninguém presente registrado hoje nesse setor` +
      porTela.filter((t) => semCobertura.includes(t.label)).map((t) =>
        t.ausentes.length ? ` (${t.label}: ${t.ausentes.map((a) => `${a.name} — ${a.status}`).join(', ')})`
          : t.semRegistro.length ? ` (${t.label}: presença de ${t.semRegistro.join(', ')} não registrada)` : ''
      ).join('') +
      '. Login ativo de quem está ausente não cobre a fila.'
    : porTela.every((t) => t.fila === 0)
      ? 'Nenhum carro na fila agora; cobertura se mede quando o pátio encher.'
      : 'Todo setor com carro na fila tem pelo menos uma pessoa presente registrada hoje.';
  return {
    totalAtivos: users.filter((u) => u.active).length,
    totalInativos: users.filter((u) => !u.active).length,
    porTela, semCobertura, cobertura,
  };
}

export function pesSuggestions(users: ShopUser[], team: PesTeam, profiles: PesProfile[] = []): PesSuggestion[] {
  const out: PesSuggestion[] = [];
  for (const tela of team.porTela) {
    if (tela.id === 'gestao') continue;
    const screen = PES_SCREENS.find((s) => s.id === tela.id)!;
    if (tela.fila > 0 && tela.presentes === 0 && tela.ativos > 0 && tela.ausentes.length === 0) {
      out.push({
        id: `presenca-${tela.id}`,
        title: `Registrar a presença de hoje na ${tela.label}`,
        detail: `${tela.fila} carro(s) na fila e presença de ${tela.semRegistro.join(', ') || 'ninguém'} sem registro hoje. ` +
          'Sem presença registrada o PES não afirma cobertura — marca presente/folga/férias/atestado/falta na tela Equipe.',
      });
    } else if (tela.fila > 0 && tela.presentes === 0) {
      out.push({
        id: `convidar-${tela.id}`,
        title: `Convidar uma pessoa para a tela ${tela.label}`,
        detail: `${tela.fila} carro(s) na fila da ${tela.label} e ninguém presente hoje nesse setor` +
          (tela.ausentes.length ? ` (${tela.ausentes.map((a) => `${a.name} — ${a.status}`).join(', ')})` : '') + '. ' +
          'Aprovar gera o código de convite de uso único aqui na tela — você copia e manda para a pessoa.',
        action: { type: 'invite', sector: screen.inviteSector, screen: tela.label },
      });
    } else if (tela.carrosPorPessoa != null && tela.carrosPorPessoa >= 3) {
      out.push({
        id: `escala-${tela.id}`,
        title: `Reforçar a escala da ${tela.label}`,
        detail: `${tela.fila} carro(s) para ${tela.presentes} pessoa(s) presente(s) — ${tela.carrosPorPessoa} por pessoa` +
          (tela.esperaMediaHoras != null ? `, espera média de ${tela.esperaMediaHoras}h na etapa.` : '.') +
          ' Aprovar deixa a mensagem pronta para você copiar e chamar reforço; nada é enviado sozinho.',
        action: {
          type: 'message',
          text: `Pessoal, a ${tela.label} está com ${tela.fila} carros na fila para ${tela.presentes} pessoa(s) presente(s). ` +
            'Quem está presente hoje e puder reforçar esse setor dentro do seu horário, me chama aqui. Obrigado!',
        },
      });
    }
  }
  // Reativação nunca cega: só sugere com contexto de desligamento
  // registrado na ficha e sem justa causa. Sem registro, pede conferência.
  const profileByUser = new Map(profiles.map((p) => [p.userId, p]));
  const inativo = users.find((u) => !u.active);
  if (inativo && out.length < 4) {
    const prof = profileByUser.get(inativo.id);
    const motivo = (prof?.desligadoMotivo || '').toLowerCase();
    if (prof?.desligadoEm && motivo && !motivo.includes('justa causa')) {
      out.push({
        id: `reativar-${inativo.id}`,
        title: `Reativar o login de ${inativo.name}`,
        detail: `${inativo.name} foi desativado(a) em ${prof.desligadoEm} (${prof.desligadoMotivo}). ` +
          'Se voltou para a equipe, aprovar reativa o acesso — a sessão antiga continua revogada e a pessoa entra com a senha dela.',
        action: { type: 'reactivate', name: inativo.name, email: inativo.email, sector: inativo.sector },
      });
    } else if (!motivo.includes('justa causa')) {
      out.push({
        id: `conferir-reativacao-${inativo.id}`,
        title: `Conferir antes de reativar ${inativo.name}`,
        detail: `${inativo.name} está desativado(a) sem data/motivo de desligamento na ficha. ` +
          'O PES não sugere reativar sem contexto — registra o desligamento na ficha da pessoa e decide você.',
      });
    }
  }
  if (team.totalAtivos <= 1 && out.length < 4) {
    out.push({
      id: 'primeira-equipe',
      title: 'Convidar a primeira pessoa da equipe',
      detail: 'Hoje só o gestor tem login. Com login próprio, cada pessoa cai direto na tela do setor dela ' +
        'e o histórico do carro registra quem fez o quê. Aprovar gera o convite da Recepção.',
      action: { type: 'invite', sector: 'recepcao', screen: 'Recepção' },
    });
  }
  if (!out.length) {
    out.push({
      id: 'treinamento',
      title: 'Treinar a equipe na HENIZA EDUCA',
      detail: 'Cobertura em dia. O próximo ganho é gente boa: o curso OficIA — da recepção à entrega ' +
        'está em educa.heniza.com, com o mesmo login da oficina.',
    });
  }
  return out.slice(0, 4);
}

function fallbackSummary(team: PesTeam): string {
  if (!team.totalAtivos && !team.totalInativos) {
    return 'Ainda sem equipe cadastrada: nenhum login além do seu. ' +
      'Convida a primeira pessoa aqui embaixo e cada um passa a cair na tela do setor dele.';
  }
  const partes = team.porTela.map((t) =>
    `${t.label}: ${t.presentes} presente(s)${t.presentesNomes.length ? ` (${t.presentesNomes.join(', ')})` : ''}` +
    `${t.ausentes.length ? `, ausente(s): ${t.ausentes.map((a) => `${a.name} (${a.status})`).join(', ')}` : ''}` +
    `${t.semRegistro.length ? `, sem registro: ${t.semRegistro.join(', ')}` : ''}, ${t.fila} carro(s) na fila`);
  return `Equipe agora — ${team.totalAtivos} login(s) ativo(s)` +
    (team.totalInativos ? `, ${team.totalInativos} desativado(s)` : '') +
    `. ${partes.join('; ')}.`;
}

function mediaParts(body: Record<string, unknown>): any[] {
  const parts: any[] = [];
  for (const key of ['image', 'audio', 'video']) {
    const media = body[key];
    if (typeof media !== 'string' || media.indexOf('data:') !== 0) continue;
    const m = media.match(/^data:((?:image|audio|video)\/[\w.+-]+);base64,(.+)$/);
    if (m && m[2].length <= 4_100_000) parts.push({ inlineData: { mimeType: m[1], data: m[2] } });
  }
  return parts;
}

async function askGemini(prompt: string, parts: any[]): Promise<Record<string, unknown> | null> {
  const ai = getGenAIClient();
  if (!ai) return null;
  for (const model of GEMINI_MODELS) {
    try {
      const response: any = await withTimeout(
        ai.models.generateContent({
          model,
          contents: [{ role: 'user', parts: [{ text: prompt }, ...parts] }],
          config: { responseMimeType: 'application/json', temperature: 0.2 },
        }),
        25_000
      );
      const text = response.text ||
        response.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') || '';
      const parsed = text ? extractJson(text) : null;
      if (parsed) return parsed;
    } catch (err: any) {
      console.error('[pes] model', model, err?.message || err);
    }
  }
  return null;
}

export async function pesHandler(req: VercelRequest, res: VercelResponse, session: SessionContext) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  const role = normalizeRole(session.sector || session.role, session.isAdmin);
  if (role !== 'gestor') {
    return res.status(403).json({ ok: false, error: 'O PES é o agente da Equipe. Seu login é de outro setor.' });
  }
  const body = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}) as Record<string, unknown>;

  const wid = session.workshopId;
  const actorEmail = session.email;

  if (body.action === 'decision') {
    // Trilha de decisão: sugestão, decisão, quem, quando e resultado
    // ficam registrados para o gestor consultar. Nada de "aprende".
    const sug = (body.suggestion || {}) as Record<string, unknown>;
    const decision = await recordDecision(wid, {
      suggestionId: clean(sug.id, 80), title: clean(sug.title, 200),
      decision: clean(body.decision, 20), result: clean(body.result, 300),
    }, actorEmail);
    return res.status(200).json({ ok: true, recorded: true, decision });
  }

  const [users, items, presence, profiles] = await Promise.all([
    listShopUsers(wid),
    listOsFlow(wid),
    listPresence(wid),
    listProfiles(wid),
  ]);
  const personOf = (userId: unknown) => users.find((u) => u.id === clean(userId, 80));

  if (body.action === 'state') {
    const courses = await listCourses().catch(() => []);
    const courseOptions = courses.map((c) => ({ id: c.id, title: c.title }));
    const people = await Promise.all(users.map(async (u) => {
      const prof = profiles.find((x) => x.userId === u.id);
      const course = courses.find((c) => c.id === prof?.cursoExigidoId);
      let progressoPct: number | null = null;
      let certificado = false;
      if (course) {
        const lessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
        const progress = await listEscolaProgress(u.email).catch(() => []);
        const done = new Set(progress.filter((x) => x.completedAt).map((x) => x.lessonId));
        progressoPct = lessonIds.length
          ? Math.round((lessonIds.filter((id) => done.has(id)).length / lessonIds.length) * 100)
          : 0;
        const certs = (global as Record<string, unknown>).__henizaCourseCerts as
          { email: string; courseId: string }[] | undefined;
        certificado = Boolean(certs?.some((c) => c.email === u.email && c.courseId === course.id));
        if (!certificado) {
          try {
            const { query } = await import('./pg.js');
            const r = await query(
              'SELECT 1 FROM heniza_course_certificates WHERE email=$1 AND course_id=$2 LIMIT 1',
              [u.email, course.id]
            );
            certificado = Boolean(r?.rows[0]);
          } catch { /* tabela ainda não existe: sem certificado */ }
        }
      }
      return {
        userId: u.id, cursoExigidoId: prof?.cursoExigidoId || '',
        cursoTitulo: course?.title || '', progressoPct, certificado,
      };
    }));
    return res.status(200).json({
      ok: true, today: todaySaoPaulo(), presence, profiles,
      decisions: await listDecisions(wid), courses: courseOptions, people,
    });
  }

  if (body.action === 'set-presence') {
    const person = personOf(body.userId);
    if (!person) return res.status(404).json({ ok: false, error: 'Pessoa não encontrada nesta oficina.' });
    const result = await setPresence(wid, {
      userId: person.id, email: person.email, status: clean(body.status, 20),
      from: clean(body.from, 10), to: clean(body.to, 10),
    }, actorEmail);
    if (!result.presence) return res.status(result.status).json({ ok: false, error: result.error });
    return res.status(200).json({ ok: true, presence: await listPresence(wid) });
  }

  if (body.action === 'save-profile') {
    const person = personOf(body.userId);
    if (!person) return res.status(404).json({ ok: false, error: 'Pessoa não encontrada nesta oficina.' });
    const result = await upsertProfile(wid, { ...body, userId: person.id, email: person.email }, actorEmail);
    if (!result.profile) return res.status(result.status).json({ ok: false, error: result.error });
    return res.status(200).json({ ok: true, profiles: await listProfiles(wid) });
  }

  const team = computePesTeam(users, items, Date.now(), presence);
  const suggestions = pesSuggestions(users, team, profiles);
  const base = { summary: fallbackSummary(team), coverage: team.cobertura };
  // LGPD: texto do gestor mascarado; equipe vai à IA só com iniciais.
  const text = maskSensitive(clean(body.text, 2000));
  const adjustment = maskSensitive(clean(body.adjustment, 500));
  if (adjustment) {
    await recordDecision(wid, {
      suggestionId: 'ajuste', title: 'Ajuste pedido pelo gestor',
      decision: 'adjusted', result: adjustment.slice(0, 300),
    }, actorEmail).catch(() => null);
  }
  const teamForAi = {
    ...team,
    porTela: team.porTela.map((t) => ({
      ...t,
      pessoas: t.pessoas.map(initials),
      presentesNomes: t.presentesNomes.map(initials),
      ausentes: t.ausentes.map((a) => ({ name: initials(a.name), status: a.status })),
      semRegistro: t.semRegistro.map(initials),
    })),
    cobertura: users.reduce((acc, u) => acc.split(u.name).join(initials(u.name)), team.cobertura),
  };
  const prompt = [
    'Você é o PES, agente especialista da Equipe de uma oficina. Responda ao gestor em linguagem de dono, curto e direto.',
    'Use SOMENTE os dados de equipe e fila calculados abaixo — NUNCA invente pessoa, número, escala ou prazo. Sem dado, diga "ainda sem dados".',
    'Você não executa nada: não convida, não reativa, não troca setor e não manda mensagem. Devolve resumo e cobertura para o gestor Aprovar/Ajustar/Recusar as sugestões.',
    'Cobertura só conta quem está PRESENTE registrado hoje. Nunca sugira chamar quem está de férias, atestado ou folga; ausência é categoria, sem detalhe de saúde. Nomes vão só com iniciais por LGPD — não tente identificar ninguém.',
    adjustment ? `Ajuste pedido pelo gestor sobre a versão anterior: "${adjustment}"` : '',
    text ? `O gestor perguntou/mandou: "${text}"` : 'O gestor pediu o resumo da equipe.',
    `Equipe e fila reais do sistema (iniciais, sem e-mails): ${JSON.stringify(teamForAi)}`,
    `Sugestões já calculadas (não invente outras ações): ${JSON.stringify(suggestions.map((s) => maskSensitive(users.reduce((acc, u) => acc.split(u.name).join(initials(u.name)), s.title))))}`,
    'Retorne SOMENTE JSON: {"summary":"resumo curto respondendo ao gestor","coverage":"cobertura por setor com a evidência dos números"}',
  ].filter(Boolean).join('\n');

  const parsed = await askGemini(prompt, mediaParts(body));
  if (!parsed) {
    return res.status(200).json({
      ok: true, ai: false,
      source: 'PES sem IA — resumo calculado dos dados do sistema',
      draft: { ...base, suggestions }, team,
    });
  }
  return res.status(200).json({
    ok: true, ai: true, source: 'PES — rascunho para aprovar',
    draft: {
      summary: clean(parsed.summary, 900) || base.summary,
      coverage: clean(parsed.coverage, 600) || base.coverage,
      suggestions,
    },
    team,
  });
}
