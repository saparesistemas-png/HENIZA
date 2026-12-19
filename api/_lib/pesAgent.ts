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

export function computePesTeam(users: ShopUser[], items: OsFlow[], now = Date.now()): PesTeam {
  const ativos = items.filter((o) => o.stage !== 'entregue' && o.status !== 'entregue');
  const porTela = PES_SCREENS.map((screen) => {
    const people = users.filter((u) => screenOfRole(u.sector) === screen.id);
    const activePeople = people.filter((u) => u.active);
    const cars = ativos.filter((o) => screenOfRole(STAGE_SECTOR[o.stage]) === screen.id);
    const tempos = cars.map((o) => Math.max(0, (now - stageSince(o)) / HOUR));
    return {
      id: screen.id, label: screen.label, agent: screen.agent,
      ativos: activePeople.length,
      inativos: people.length - activePeople.length,
      pessoas: activePeople.map((u) => u.name),
      fila: cars.length,
      travados: cars.filter((o) => o.status === 'travado').length,
      urgentes: cars.filter((o) => o.priority === 'alta' || o.priority === 'urgente').length,
      esperaMediaHoras: tempos.length
        ? Math.round((tempos.reduce((a, b) => a + b, 0) / tempos.length) * 10) / 10
        : null,
      carrosPorPessoa: activePeople.length
        ? Math.round((cars.length / activePeople.length) * 10) / 10
        : null,
    };
  });
  const semCobertura = porTela
    .filter((t) => t.id !== 'gestao' && t.fila > 0 && t.ativos === 0)
    .map((t) => t.label);
  const cobertura = semCobertura.length
    ? `Sem cobertura: ${semCobertura.join(', ')} tem carro na fila e nenhuma pessoa ativa com login nesse setor. ` +
      'Quem está tocando é o gestor ou ninguém — convidar alguém resolve na raiz.'
    : porTela.every((t) => t.fila === 0)
      ? 'Nenhum carro na fila agora; cobertura se mede quando o pátio encher.'
      : 'Todo setor com carro na fila tem pelo menos uma pessoa ativa com login.';
  return {
    totalAtivos: users.filter((u) => u.active).length,
    totalInativos: users.filter((u) => !u.active).length,
    porTela, semCobertura, cobertura,
  };
}

export function pesSuggestions(users: ShopUser[], team: PesTeam): PesSuggestion[] {
  const out: PesSuggestion[] = [];
  for (const tela of team.porTela) {
    if (tela.id === 'gestao') continue;
    const screen = PES_SCREENS.find((s) => s.id === tela.id)!;
    if (tela.fila > 0 && tela.ativos === 0) {
      out.push({
        id: `convidar-${tela.id}`,
        title: `Convidar uma pessoa para a tela ${tela.label}`,
        detail: `${tela.fila} carro(s) na fila da ${tela.label} e nenhuma pessoa ativa com login nesse setor. ` +
          'Aprovar gera o código de convite de uso único aqui na tela — você copia e manda para a pessoa.',
        action: { type: 'invite', sector: screen.inviteSector, screen: tela.label },
      });
    } else if (tela.carrosPorPessoa != null && tela.carrosPorPessoa >= 3) {
      out.push({
        id: `escala-${tela.id}`,
        title: `Reforçar a escala da ${tela.label}`,
        detail: `${tela.fila} carro(s) para ${tela.ativos} pessoa(s) ativa(s) — ${tela.carrosPorPessoa} por pessoa` +
          (tela.esperaMediaHoras != null ? `, espera média de ${tela.esperaMediaHoras}h na etapa.` : '.') +
          ' Aprovar deixa a mensagem pronta para você copiar e chamar reforço; nada é enviado sozinho.',
        action: {
          type: 'message',
          text: `Pessoal, a ${tela.label} está com ${tela.fila} carros na fila para ${tela.ativos} pessoa(s). ` +
            'Quem puder reforçar esse setor hoje, me chama aqui. Obrigado!',
        },
      });
    }
  }
  const inativo = users.find((u) => !u.active);
  if (inativo && out.length < 4) {
    out.push({
      id: `reativar-${inativo.id}`,
      title: `Reativar o login de ${inativo.name}`,
      detail: `${inativo.name} está desativado(a) e não entra no sistema. ` +
        'Se voltou para a equipe, aprovar reativa o acesso na hora — a pessoa entra com a senha que já tinha.',
      action: { type: 'reactivate', name: inativo.name, email: inativo.email, sector: inativo.sector },
    });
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
    `${t.label}: ${t.ativos} pessoa(s) ativa(s)${t.pessoas.length ? ` (${t.pessoas.join(', ')})` : ''}, ${t.fila} carro(s) na fila`);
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

  if (body.action === 'decision') {
    // Decisão sobre sugestão de equipe não tem carro para registrar;
    // quem executa é a tela, nos endpoints existentes, após o toque.
    return res.status(200).json({ ok: true, recorded: false });
  }

  const [users, items] = await Promise.all([
    listShopUsers(session.workshopId),
    listOsFlow(session.workshopId),
  ]);
  const team = computePesTeam(users, items);
  const suggestions = pesSuggestions(users, team);
  const base = { summary: fallbackSummary(team), coverage: team.cobertura };
  const text = clean(body.text, 2000);
  const adjustment = clean(body.adjustment, 500);
  const prompt = [
    'Você é o PES, agente especialista da Equipe de uma oficina. Responda ao gestor em linguagem de dono, curto e direto.',
    'Use SOMENTE os dados de equipe e fila calculados abaixo — NUNCA invente pessoa, número, escala ou prazo. Sem dado, diga "ainda sem dados".',
    'Você não executa nada: não convida, não reativa, não troca setor e não manda mensagem. Devolve resumo e cobertura para o gestor Aprovar/Ajustar/Recusar as sugestões.',
    adjustment ? `Ajuste pedido pelo gestor sobre a versão anterior: "${adjustment}"` : '',
    text ? `O gestor perguntou/mandou: "${text}"` : 'O gestor pediu o resumo da equipe.',
    `Equipe e fila reais do sistema (sem e-mails): ${JSON.stringify(team)}`,
    `Sugestões já calculadas (não invente outras ações): ${JSON.stringify(suggestions.map((s) => s.title))}`,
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
