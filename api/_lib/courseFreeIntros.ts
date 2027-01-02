import type { VercelRequest, VercelResponse } from '@vercel/node';
import { listCourses, type FreeCourse } from './courseCatalog.js';
import { isCourseRebuilding, REBUILDING_NOTE } from './courseStatus.js';
import { isPostgresEnabled, query } from './pg.js';
import { EDUCA_PRODUCTS } from './educaPrices.js';
import { competencyTagsFor, ensureOpportunitySchema } from './opportunityBank.js';
import { sendEducaEmail, wishAvailableEmail, wishConfirmationEmail } from './educaEmail.js';

/**
 * Introduções gratuitas públicas da HENIZA EDUCA.
 *
 * A página aberta mostra valor real sem entregar o curso inteiro:
 * objetivo, público, pré-requisito, carga calculada do conteúdo,
 * seções, uma amostra da primeira lição e os limites honestos.
 * Preço e venda ficam em /cursos; a introdução não libera o AVA. A lista de
 * espera só guarda e-mail com consentimento explícito para avisar
 * sobre abertura comercial e próximas aulas gratuitas.
 */

/** Títulos dos 47 temas do banco de desejo (mesmos do catálogo). */
const WISH_TITLES: Record<string, string> = {
  'joalheria-ourives': 'Joalheria · Ourives',
  'relojoaria': 'Relojoaria',
  'chaveiro': 'Chaveiro',
  'vidraceiro': 'Vidraceiro',
  'serralheiro': 'Serralheiro',
  'tecnico-celular': 'Técnico de celular',
  'eletroeletronicos': 'Eletroeletrônicos',
  'culinaria-empresarial': 'Culinária empresarial',
  'cuidador-animais': 'Cuidador de animais',
  'cuidador-criancas': 'Cuidador de crianças',
  'cuidador-idosos': 'Cuidador de idosos',
  'funilaria-pintura-autos-caminhoes': 'Funilaria e pintura · autos e caminhões',
  'pedreiro': 'Pedreiro',
  'marceneiro': 'Marceneiro',
  'churrasqueiro': 'Churrasqueiro',
  'eletricista': 'Eletricista',
  'encanador': 'Encanador',
  'ar-condicionado': 'Ar-condicionado',
  'energia-solar': 'Energia solar',
  'estetica-automotiva': 'Estética automotiva',
  'barbeiro': 'Barbeiro',
  'instagram-para-oficina': 'Instagram para oficina',
  'instagram-para-clinica-beleza': 'Instagram para clínica, beleza e estética',
  'instagram-para-loja-comercio': 'Instagram para loja e comércio',
  'tiktok-para-negocios-locais': 'TikTok para negócios locais',
  'tiktok-para-oficina-estetica-automotiva': 'TikTok para oficina e estética automotiva',
  'facebook-para-negocios-locais': 'Facebook para negócios locais',
  'videogame-minecraft': 'Minecraft',
  'videogame-efootball': 'eFootball',
  'videogame-gran-turismo': 'Gran Turismo',
  'youtube-para-negocios': 'YouTube para negócios',
  'edicao-de-video-celular': 'Edição de vídeo no celular',
  'excel-para-trabalho-e-negocios': 'Excel para trabalho e negócios',
  'ingles-para-trabalho-e-viagem': 'Inglês para trabalho e viagem',
  'vendas-e-atendimento-no-whatsapp': 'Vendas e atendimento no WhatsApp',
  'fotografia-com-celular-para-negocios': 'Fotografia com celular para negócios',
  'drone-pilotagem-e-filmagem': 'Drone · pilotagem e filmagem',
  'ia-para-oficios': 'IA para ofícios',
  'robotica-aplicada': 'Robótica aplicada',
  'impressao-3d': 'Impressão 3D',
  'manutencao-veiculos-eletricos': 'Manutenção de veículos elétricos',
  'cuidador-digital': 'Cuidador digital',
  'agro-urbano': 'Agro urbano',
  'casa-inteligente': 'Casa inteligente',
  'baterias-e-armazenamento-de-energia': 'Baterias e armazenamento de energia',
  'reciclagem-eletronica': 'Reciclagem eletrônica',
  'acessibilidade-digital': 'Acessibilidade digital',
};

export type FreeIntroTrail = 'Tech' | 'Cult' | 'Art' | 'SANTÉ';

const TRAIL_BY_COURSE: Record<string, { trail: FreeIntroTrail; order: number; color: string }> = {
  'diagnostico-automotivo-essencial': { trail: 'Tech', order: 1, color: '#00FF66' },
  'ia-tech-comecando-sem-mito': { trail: 'Tech', order: 2, color: '#00FF66' },
  'ia-tech-do-prompt-ao-projeto': { trail: 'Tech', order: 3, color: '#00FF66' },
  'ia-tech-arquitetura-e-governanca': { trail: 'Tech', order: 4, color: '#00FF66' },
  'musica-cult-da-ideia-ao-lancamento': { trail: 'Cult', order: 5, color: '#E879F9' },
  'teoria-musical-cult-do-som-ao-arranjo': { trail: 'Cult', order: 6, color: '#E879F9' },
  'violao-cult-da-madeira-ao-som': { trail: 'Cult', order: 7, color: '#E879F9' },
  'cavaquinho-cult-da-madeira-a-roda': { trail: 'Cult', order: 8, color: '#E879F9' },
  'piano-cult-da-madeira-ao-som': { trail: 'Cult', order: 9, color: '#E879F9' },
  'viola-caipira-cult-da-madeira-ao-som': { trail: 'Cult', order: 10, color: '#E879F9' },
  'pintura-art-do-olhar-a-obra': { trail: 'Art', order: 11, color: '#FB923C' },
  'fotografia-art-do-olhar-ao-portfolio': { trail: 'Art', order: 12, color: '#FB923C' },
  'bordado-art-do-risco-a-peca': { trail: 'Art', order: 13, color: '#FB923C' },
  'croche-art-do-fio-a-peca': { trail: 'Art', order: 14, color: '#FB923C' },
  'gestao-clinicas-estetica-sante-do-portao-ao-lixo': { trail: 'SANTÉ', order: 15, color: '#2DD4BF' },
};

const NOT_THIS_COURSE: Record<string, string[]> = {
  'diagnostico-automotivo-essencial': [
    'Não é formação completa de mecânico nem diploma técnico.',
    'Não substitui manual do fabricante, ferramenta adequada ou experiência supervisionada.',
    'Não promete emprego, renda ou aprovação automática: certificado só após lições e provas do curso completo.',
  ],
  'ia-tech-comecando-sem-mito': [
    'Não é diploma, graduação ou reconhecimento do MEC.',
    'Não promete emprego, renda ou domínio profissional de IA em um curso inicial.',
    'Não ensina a expor dado pessoal, senha ou segredo em ferramenta de IA.',
  ],
  'ia-tech-do-prompt-ao-projeto': [
    'Não é diploma nem formação completa de desenvolvedor.',
    'Não autoriza colocar segredo, dado de cliente ou chave de API em prompt ou automação.',
    'Não promete produto pronto sem teste, avaliação e responsabilidade de quem constrói.',
  ],
  'ia-tech-arquitetura-e-governanca': [
    'Não é diploma, certificação de fornecedor ou reconhecimento do MEC.',
    'Não substitui revisão de segurança, privacidade e risco do sistema real.',
    'Não ensina ataque: segurança e red team entram de forma defensiva.',
  ],
  'musica-cult-da-ideia-ao-lancamento': [
    'Não promete sucesso, audiência, renda ou lançamento aceito em plataforma.',
    'Não substitui prática de ouvido, instrumento, voz e revisão da obra.',
    'Não autoriza usar obra, voz ou imagem de outra pessoa sem direito e consentimento.',
  ],
  'teoria-musical-cult-do-som-ao-arranjo': [
    'Não é conservatório, diploma ou formação completa de músico.',
    'Não substitui cantar, tocar, ouvir e praticar com regularidade.',
    'Não transforma teoria decorada em arranjo sem aplicação no som.',
  ],
  'violao-cult-da-madeira-ao-som': [
    'Não é conservatório, diploma ou promessa de tocar profissionalmente sem prática.',
    'Não substitui luthier em regulagem, traste, braço empenado ou dano estrutural.',
    'O laboratório confere afinação e acorde nota a nota no aparelho; não separa acorde cheio como um professor ouvindo.',
  ],
  'cavaquinho-cult-da-madeira-a-roda': [
    'Não é conservatório, diploma ou promessa de entrar em roda profissional sem prática.',
    'Não substitui luthier em regulagem, traste, braço empenado ou dano estrutural.',
    'O laboratório confere afinação e acorde nota a nota no aparelho; palhetada se mede com metrônomo e gravação, não por mágica.',
  ],
  'piano-cult-da-madeira-ao-som': [
    'Não é conservatório, diploma ou formação completa de pianista.',
    'Não ensina a afinar ou regular piano acústico sozinho: isso é trabalho de técnico.',
    'O microfone é monofônico: acorde cheio se confere nota a nota ou pelo teclado tocável na tela.',
  ],
  'viola-caipira-cult-da-madeira-ao-som': [
    'Não é conservatório, diploma ou promessa de tocar moda profissionalmente sem prática.',
    'Afinação tem variante regional: o curso nomeia o desenho par a par que adota em cada afinação.',
    'Não substitui luthier em regulagem ou dano estrutural; o laboratório confere corda a corda no aparelho.',
  ],
  'pintura-art-do-olhar-a-obra': [
    'Não é diploma de artes nem promessa de venda ou exposição.',
    'Não substitui prática de desenho, observação e segurança com materiais.',
    'Não autoriza retratar ou vender imagem de pessoa sem consentimento quando ele for necessário.',
  ],
  'fotografia-art-do-olhar-ao-portfolio': [
    'Não é diploma nem promessa de cliente, emprego ou renda.',
    'Não substitui consentimento, ética documental e conferência de direitos de imagem.',
    'Não ensina edição enganosa para vender produto ou serviço diferente do real.',
  ],
  'bordado-art-do-risco-a-peca': [
    'Não é diploma nem promessa de encomenda ou renda.',
    'Não substitui prática manual, teste de material e acabamento conferido.',
    'Não autoriza copiar desenho protegido para vender como se fosse original.',
  ],
  'croche-art-do-fio-a-peca': [
    'Não é diploma nem promessa de encomenda ou renda.',
    'Não substitui prática, contagem, prova de tamanho e segurança da peça.',
    'Não autoriza vender receita ou desenho protegido como criação própria.',
  ],
  'gestao-clinicas-estetica-sante-do-portao-ao-lixo': [
    'Não habilita procedimento estético e não substitui responsável técnico, conselho profissional ou licença.',
    'Não é parecer médico, jurídico, contábil ou sanitário.',
    'Não está à venda nesta página: ainda falta revisora ou revisor real nomeado por área.',
  ],
};

export type CourseFreeIntro = {
  id: string;
  slug: string;
  trail: FreeIntroTrail;
  color: string;
  title: string;
  subtitle?: string;
  system: string;
  objective: string;
  audience: string;
  prerequisite: string;
  onlineHours: number;
  practiceHours: number;
  sections: number;
  lessons: number;
  sectionTitles: string[];
  sample: {
    sectionTitle: string;
    lessonTitle: string;
    paragraphs: string[];
    checklist: string[];
  };
  notThisCourse: string[];
  reviewNote?: string;
  /** Curso ainda não reconstruído ao padrão (Onda 0): selo honesto. */
  rebuilding: boolean;
  rebuildingNote?: string;
  statusLabel: string;
  waitlistLabel: string;
};

const roundHour = (value: number | undefined) => Math.round((value || 0) * 10) / 10;

export function courseFreeIntro(course: FreeCourse): CourseFreeIntro | null {
  const meta = TRAIL_BY_COURSE[course.id];
  if (!meta || !course.published) return null;
  const firstSection = course.modules[0];
  const firstLesson = firstSection?.lessons[0];
  if (!firstSection || !firstLesson) return null;
  const isSante = course.id === 'gestao-clinicas-estetica-sante-do-portao-ao-lixo';
  const rebuilding = isCourseRebuilding(course.id);
  return {
    id: course.id,
    slug: course.id,
    trail: meta.trail,
    color: meta.color,
    title: course.title,
    subtitle: course.subtitle,
    system: course.system,
    objective: course.objective,
    audience: course.audience,
    prerequisite: course.prerequisite,
    onlineHours: roundHour(course.hours),
    practiceHours: roundHour(course.recommendedPracticeHours),
    sections: course.modules.length,
    lessons: course.modules.reduce((sum, module) => sum + module.lessons.length, 0),
    sectionTitles: course.modules.map((module) => module.title),
    sample: {
      sectionTitle: firstSection.title,
      lessonTitle: firstLesson.title,
      // Amostra de verdade, mas só o começo da primeira lição:
      // mostra o método sem entregar o curso inteiro.
      paragraphs: firstLesson.body.slice(0, 2),
      checklist: firstLesson.checklist.slice(0, 4),
    },
    notThisCourse: NOT_THIS_COURSE[course.id] || [
      'Curso livre de aperfeiçoamento: não é diploma nem reconhecimento do MEC.',
      'A introdução gratuita não emite certificado.',
    ],
    reviewNote: course.reviewNote,
    rebuilding,
    rebuildingNote: rebuilding ? REBUILDING_NOTE : undefined,
    statusLabel: isSante
      ? 'Em reconstrução · introdução gratuita · curso em revisão, sem venda'
      : 'Introdução gratuita · curso completo à venda no Pix',
    waitlistLabel: isSante
      ? 'Entrar na lista para saber quando a reconstrução terminar'
      : 'Entrar na lista de novidades e próximas aulas gratuitas',
  };
}

export async function listCourseFreeIntros(): Promise<CourseFreeIntro[]> {
  const courses = await listCourses(false);
  return courses
    .map(courseFreeIntro)
    .filter((intro): intro is CourseFreeIntro => Boolean(intro))
    .sort((a, b) => (TRAIL_BY_COURSE[a.id]?.order || 99) - (TRAIL_BY_COURSE[b.id]?.order || 99));
}

declare global {
  // eslint-disable-next-line no-var
  var __henizaEducaWaitlistSchema: boolean | undefined;
}

async function ensureWaitlistSchema(): Promise<boolean> {
  if (!isPostgresEnabled()) return false;
  if (global.__henizaEducaWaitlistSchema) return true;
  // Fase 1: o desejo evolui para o Banco Integrado de Oportunidades
  // na mesma tabela (migração aditiva, sem duplicar banco).
  await ensureOpportunitySchema();
  const result = await query(`
    CREATE TABLE IF NOT EXISTS heniza_educa_waitlist (
      email TEXT NOT NULL,
      course_id TEXT NOT NULL,
      consent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      source TEXT NOT NULL DEFAULT 'introducao-gratuita',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (email, course_id)
    );
    CREATE INDEX IF NOT EXISTS heniza_educa_waitlist_course_idx
      ON heniza_educa_waitlist (course_id, created_at DESC);
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT '';
    ALTER TABLE heniza_educa_waitlist ADD COLUMN IF NOT EXISTS whatsapp TEXT NOT NULL DEFAULT '';
    CREATE TABLE IF NOT EXISTS heniza_educa_wish_launches (
      course_id TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT '',
      launched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      launched_by TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS heniza_educa_wish_notifications (
      course_id TEXT NOT NULL,
      email TEXT NOT NULL,
      channel TEXT NOT NULL,
      status TEXT NOT NULL,
      sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      sent_by TEXT NOT NULL DEFAULT '',
      PRIMARY KEY (course_id, email, channel)
    );
  `);
  if (result) global.__henizaEducaWaitlistSchema = true;
  return Boolean(result);
}

const waitlistAttempts = new Map<string, number[]>();
const WAITLIST_WINDOW_MS = 15 * 60 * 1000;
const WAITLIST_MAX = 10;

function waitlistRateLimited(req: VercelRequest): boolean {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded || '')
    .split(',')[0]
    .trim() || 'unknown';
  const now = Date.now();
  const recent = (waitlistAttempts.get(ip) || []).filter((time) => now - time < WAITLIST_WINDOW_MS);
  recent.push(now);
  waitlistAttempts.set(ip, recent);
  return recent.length > WAITLIST_MAX;
}

function parseBody(req: VercelRequest): Record<string, unknown> {
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return (req.body || {}) as Record<string, unknown>;
}

export async function courseFreeIntrosHandler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const intros = await listCourseFreeIntros();
    const slug = String(req.query?.slug || '').trim().toLowerCase();
    if (slug) {
      const intro = intros.find((item) => item.slug === slug);
      if (!intro) {
        return res.status(404).json({ ok: false, error: 'Introdução gratuita não encontrada.' });
      }
      return res.status(200).json({ ok: true, intro });
    }
    return res.status(200).json({ ok: true, intros });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  if (waitlistRateLimited(req)) {
    return res.status(429).json({
      ok: false,
      error: 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.',
    });
  }

  const body = parseBody(req);
  // Campo invisível para robô: se vier preenchido, não grava nada.
  if (String(body.website || '').trim()) {
    return res.status(200).json({ ok: true, message: 'Você entrou na lista.' });
  }

  const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
  const name = String(body.name || '').trim().slice(0, 120);
  const whatsapp = String(body.whatsapp || '').replace(/[^\d+]/g, '').slice(0, 20);
  const isWish = body.source === 'catalogo-desejo';
  const courseId = String(body.courseId || '').trim().slice(0, 120);
  const consent = body.consent === true;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, error: 'Informe um e-mail válido.' });
  }
  if (!consent) {
    return res.status(400).json({
      ok: false,
      error: 'Marque a autorização para a HENIZA EDUCA avisar você.',
    });
  }

  // Lista de espera do curso fiscal (utilidade pública da Holding):
  // ainda não é curso do catálogo, mas usa o mesmo cadastro com
  // consentimento, guardando segmento e intenção declarada na origem.
  const isFiscalWaitlist = courseId === 'fiscal-tributario-reforma';
  const segment = ['oficina-autopecas', 'comercio', 'clinica-servico', 'outro'].includes(String(body.segment || ''))
    ? String(body.segment) : 'outro';
  const intent = ['sim', 'talvez', 'nao'].includes(String(body.intent || ''))
    ? String(body.intent) : 'talvez';
  if (isWish && (!name || whatsapp.replace(/\D/g, '').length < 10)) {
    return res.status(400).json({ ok: false, error: 'Informe nome e WhatsApp com DDD para o banco de desejo.' });
  }
  const intros = await listCourseFreeIntros();
  const intro = intros.find((item) => item.id === courseId);
  const product = EDUCA_PRODUCTS.find((p) => p.id === courseId || p.courseIds.includes(courseId));
  const extraWish = ['gestao-financeira-pessoal-familiar','gestao-financeira-empresarial','infantil-4-6',
    // Novos ofícios: só banco de desejo, sem venda (pedido do Tael, 2027-01-01).
    'joalheria-ourives','relojoaria','chaveiro','vidraceiro','serralheiro','tecnico-celular',
    'eletroeletronicos','culinaria-empresarial','cuidador-animais','cuidador-criancas','cuidador-idosos',
    'funilaria-pintura-autos-caminhoes','pedreiro','marceneiro','churrasqueiro','eletricista','encanador',
    'ar-condicionado','energia-solar','estetica-automotiva','barbeiro',
    // Redes sociais para negócios por nicho e videogames por jogo: só desejo, sem venda.
    'instagram-para-oficina','instagram-para-clinica-beleza','instagram-para-loja-comercio',
    'tiktok-para-negocios-locais','tiktok-para-oficina-estetica-automotiva','facebook-para-negocios-locais',
    'videogame-minecraft','videogame-efootball','videogame-gran-turismo',
    'youtube-para-negocios','edicao-de-video-celular','excel-para-trabalho-e-negocios',
    'ingles-para-trabalho-e-viagem','vendas-e-atendimento-no-whatsapp',
    'fotografia-com-celular-para-negocios','drone-pilotagem-e-filmagem',
    'ia-para-oficios','robotica-aplicada','impressao-3d','manutencao-veiculos-eletricos',
    'cuidador-digital','agro-urbano','casa-inteligente','baterias-e-armazenamento-de-energia',
    'reciclagem-eletronica','acessibilidade-digital'].includes(courseId);
  if (!intro && !isFiscalWaitlist && !(isWish && (product || extraWish))) {
    return res.status(404).json({ ok: false, error: 'Curso não encontrado.' });
  }

  if (!(await ensureWaitlistSchema())) {
    return res.status(503).json({
      ok: false,
      error: 'A lista está temporariamente indisponível. Nada foi gravado; tente novamente depois.',
    });
  }

  const saved = await query(
    `INSERT INTO heniza_educa_waitlist
       (email, course_id, consent_at, source, name, whatsapp,
        record_type, country, language, stage, competency_tags)
     VALUES ($1, $2, NOW(), $3, $4, $5, 'learning_desire', 'BR', 'pt-BR', 'signal', $6)
     ON CONFLICT (email, course_id) DO UPDATE
       SET consent_at = NOW(), source = EXCLUDED.source, updated_at = NOW(),
           name = EXCLUDED.name, whatsapp = EXCLUDED.whatsapp,
           competency_tags = CASE WHEN heniza_educa_waitlist.competency_tags = ''
             THEN EXCLUDED.competency_tags ELSE heniza_educa_waitlist.competency_tags END
     RETURNING email, course_id`,
    [email, courseId, isFiscalWaitlist ? `utilidade-publica-reforma:${segment}:${intent}` : isWish ? 'catalogo-desejo' : 'introducao-gratuita', name, whatsapp, competencyTagsFor(courseId).join(', ')],
  );
  if (!saved?.rows[0]) {
    return res.status(503).json({
      ok: false,
      error: 'Não deu para gravar agora. Nada foi confirmado; tente novamente depois.',
    });
  }

  // Quem vota recebe confirmação na hora (pedido do Tael, 2027-01-02):
  // e-mail automático via Resend com o tema votado, sem promessa de
  // curso/venda. WhatsApp automático não existe hoje (sem token
  // permanente/template oficial), então não é prometido: o número
  // fica guardado para contato sobre o tema. Se o e-mail falhar, o
  // voto continua gravado e a tela diz isso com honestidade.
  let emailed = false;
  let wishTitle = '';
  if (isWish) {
    wishTitle = (WISH_TITLES[courseId] || product?.title || intro?.title
      || String(body.wishTitle || '').trim().slice(0, 160)
      || courseId.replace(/-/g, ' ')).trim();
    const mail = wishConfirmationEmail(name, wishTitle);
    emailed = await sendEducaEmail({ email, subject: mail.subject, text: mail.text });
  }
  const firstName = name.trim().split(/\s+/)[0] || '';

  return res.status(200).json({
    ok: true,
    emailed,
    message: isWish
      ? emailed
        ? `Pronto${firstName ? `, ${firstName}` : ''}! Seu voto em “${wishTitle}” foi guardado no banco de desejo e enviamos a confirmação para ${email}. Confira a caixa de entrada e o spam. Isso não é matrícula nem compra: voto não vira curso sozinho — só com demanda de verdade, revisão de profissional da área e decisão da HENIZA. Se abrir, avisamos por e-mail.`
        : `Pronto${firstName ? `, ${firstName}` : ''}! Seu voto em “${wishTitle}” foi guardado no banco de desejo. A confirmação por e-mail não saiu agora, mas o voto está gravado — não precisa votar de novo. Isso não é matrícula nem compra: voto não vira curso sozinho. Se abrir, avisamos por e-mail.`
      : isFiscalWaitlist
      ? 'Você entrou na lista. Avisaremos quando o curso fiscal abrir; nada está à venda agora.'
      : intro?.trail === 'SANTÉ'
      ? 'Você entrou na lista. Avisaremos quando a revisão real terminar; nada está à venda agora.'
      : 'Você entrou na lista. Avisaremos sobre a abertura comercial e as próximas aulas gratuitas.',
  });
}


/**
 * Marcar tema do banco de desejo como disponível e avisar votantes
 * (pedido do Tael, 2027-01-02). Só administradora chega aqui
 * (api/misc.ts). E-mail automático uma única vez por votante/tema,
 * só para quem votou com consentimento; registro de cada envio no
 * mesmo banco. WhatsApp é manual: o painel abre a conversa e este
 * endpoint só registra que foi aberta — automático oficial exigiria
 * token permanente/template aprovado, que não existem hoje.
 */
export async function wishNotifyHandler(
  req: VercelRequest,
  res: VercelResponse,
  adminEmail: string,
  action: string,
) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  const body = parseBody(req);
  const courseId = String(body.courseId || '').trim().slice(0, 120);
  if (!courseId) return res.status(400).json({ ok: false, error: 'Informe o tema.' });
  if (!(await ensureWaitlistSchema())) {
    return res.status(503).json({ ok: false, error: 'Banco temporariamente indisponível. Nada foi enviado.' });
  }
  const title = WISH_TITLES[courseId]
    || EDUCA_PRODUCTS.find((p) => p.id === courseId)?.title
    || String(body.title || '').trim().slice(0, 160)
    || courseId.replace(/-/g, ' ');

  if (action === 'wish-whatsapp-sent') {
    const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
    const voter = await query(
      `SELECT 1 FROM heniza_educa_waitlist w
       JOIN heniza_educa_wish_launches l ON l.course_id = w.course_id
       WHERE w.course_id = $1 AND w.email = $2 AND w.source = 'catalogo-desejo'`,
      [courseId, email],
    );
    if (!voter?.rows[0]) {
      return res.status(404).json({ ok: false, error: 'Votante ou tema disponível não encontrado. Nada registrado.' });
    }
    await query(
      `INSERT INTO heniza_educa_wish_notifications (course_id, email, channel, status, sent_by)
       VALUES ($1, $2, 'whatsapp_manual', 'opened', $3)
       ON CONFLICT (course_id, email, channel) DO UPDATE
         SET status = 'opened', sent_at = NOW(), sent_by = EXCLUDED.sent_by`,
      [courseId, email, adminEmail.slice(0, 160)],
    );
    return res.status(200).json({ ok: true, message: 'WhatsApp manual registrado como aberto.' });
  }

  // wish-launch-notify: marca disponível e avisa quem ainda não foi avisado.
  const voters = await query(
    `SELECT w.email, w.name,
            EXISTS (SELECT 1 FROM heniza_educa_wish_notifications n
                    WHERE n.course_id = w.course_id AND n.email = w.email
                      AND n.channel = 'email' AND n.status = 'sent') AS already
     FROM heniza_educa_waitlist w
     WHERE w.course_id = $1 AND w.source = 'catalogo-desejo'
     ORDER BY w.created_at`,
    [courseId],
  );
  if (!voters?.rows.length) {
    return res.status(404).json({ ok: false, error: 'Nenhum votante neste tema. Nada foi marcado nem enviado.' });
  }
  await query(
    `INSERT INTO heniza_educa_wish_launches (course_id, title, launched_by)
     VALUES ($1, $2, $3)
     ON CONFLICT (course_id) DO UPDATE SET title = EXCLUDED.title`,
    [courseId, title, adminEmail.slice(0, 160)],
  );
  let sent = 0;
  let skipped = 0;
  let failed = 0;
  for (const voter of voters.rows) {
    const email = String(voter.email);
    if (voter.already) { skipped += 1; continue; }
    const mail = wishAvailableEmail(String(voter.name || ''), title);
    const ok = await sendEducaEmail({ email, subject: mail.subject, text: mail.text });
    await query(
      `INSERT INTO heniza_educa_wish_notifications (course_id, email, channel, status, sent_by)
       VALUES ($1, $2, 'email', $3, $4)
       ON CONFLICT (course_id, email, channel) DO UPDATE
         SET status = EXCLUDED.status, sent_at = NOW(), sent_by = EXCLUDED.sent_by`,
      [courseId, email, ok ? 'sent' : 'failed', adminEmail.slice(0, 160)],
    );
    if (ok) sent += 1; else failed += 1;
  }
  return res.status(200).json({
    ok: true,
    courseId,
    title,
    voters: voters.rows.length,
    sent,
    skipped,
    failed,
    message: `“${title}” marcado como disponível. E-mail automático: ${sent} enviado(s)`
      + (skipped ? `, ${skipped} já tinha(m) sido avisado(s) e não recebeu(ram) de novo` : '')
      + (failed ? `, ${failed} falhou(aram) — toque de novo para tentar só quem faltou` : '')
      + '. WhatsApp fica manual no painel, um votante por vez.',
  });
}

/**
 * Painel único da EDUCA (pedido do Tael, 2026-12-20): cadastrados
 * nas introduções gratuitas, inscritos e matriculados por curso e
 * visitas à plataforma, num lugar só, só para a administradora.
 *
 * Visita é contagem agregada por dia e página: não guarda IP,
 * cookie, aparelho nem pessoa (LGPD, sem rastreamento invasivo).
 * Conta a partir da publicação do painel; antes disso não há
 * número e o painel diz isso com honestidade.
 * Inscrito = entrou na lista de espera do curso (consentimento).
 * Matriculado = acesso liberado (matrícula aprovada/bolsa).
 */

const VISIT_BUCKETS = ['educa-home', 'introducoes', 'turma-fundadora', 'cursos', 'professores', 'utilidade-publica', 'holding', 'outro'] as const;

declare global {
  // eslint-disable-next-line no-var
  var __henizaEducaVisitsSchema: boolean | undefined;
}

async function ensureVisitsSchema(): Promise<boolean> {
  if (!isPostgresEnabled()) return false;
  if (global.__henizaEducaVisitsSchema) return true;
  const result = await query(`
    CREATE TABLE IF NOT EXISTS heniza_educa_visits (
      day DATE NOT NULL,
      bucket TEXT NOT NULL,
      visits BIGINT NOT NULL DEFAULT 0,
      PRIMARY KEY (day, bucket)
    );
  `);
  if (result) global.__henizaEducaVisitsSchema = true;
  return Boolean(result);
}

const visitAttempts = new Map<string, number[]>();

export async function recordEducaVisit(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  const forwarded = req.headers['x-forwarded-for'];
  const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded || '').split(',')[0].trim() || 'unknown';
  const now = Date.now();
  const recent = (visitAttempts.get(ip) || []).filter((t) => now - t < 15 * 60 * 1000);
  recent.push(now);
  visitAttempts.set(ip, recent);
  if (recent.length > 60) return res.status(200).json({ ok: true });
  const body = parseBody(req);
  const bucket = (VISIT_BUCKETS as readonly string[]).includes(String(body.bucket || ''))
    ? String(body.bucket) : 'outro';
  if (await ensureVisitsSchema()) {
    await query(
      `INSERT INTO heniza_educa_visits (day, bucket, visits)
       VALUES ((NOW() AT TIME ZONE 'America/Sao_Paulo')::date, $1, 1)
       ON CONFLICT (day, bucket) DO UPDATE SET visits = heniza_educa_visits.visits + 1`,
      [bucket],
    );
  }
  return res.status(200).json({ ok: true });
}

export async function educaPanelHandler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  if (!(await ensureWaitlistSchema()) || !(await ensureVisitsSchema())) {
    return res.status(503).json({ ok: false, error: 'Painel temporariamente indisponível.' });
  }
  const intros = await listCourseFreeIntros();
  const titles = new Map(intros.map((i) => [i.id, i.title]));
  titles.set('fiscal-tributario-reforma', 'Fiscal e Tributário — Reforma (em desenho)');
  for (const p of EDUCA_PRODUCTS) { titles.set(p.id, p.title); for (const id of p.courseIds) if (!titles.has(id)) titles.set(id, p.title); }
  titles.set('gestao-financeira-pessoal-familiar', 'Gestão Financeira Pessoal e Familiar');
  titles.set('gestao-financeira-empresarial', 'Gestão Financeira Empresarial');
  titles.set('infantil-4-6', 'Infantil 4 a 6 anos');
  for (const [id, title] of Object.entries(WISH_TITLES)) titles.set(id, title);

  const waitlist = await query(
    `SELECT email, course_id, source, created_at, name, whatsapp FROM heniza_educa_waitlist
     WHERE record_type = 'learning_desire'
     ORDER BY created_at DESC LIMIT 200`,
  );
  const inscritos = await query(
    `SELECT course_id, COUNT(*)::int AS n FROM heniza_educa_waitlist GROUP BY course_id`,
  );
  const people = await query(
    `SELECT COUNT(DISTINCT email)::int AS n FROM heniza_educa_waitlist`,
  );
  // Votações do banco de desejo (pedido do Tael, 2027-01-02): só
  // voto do catálogo, no mesmo banco único, contado por tema com
  // total, pessoas, hoje/7 dias e recentes (quem, tema, data).
  const wishByTheme = await query(
    `SELECT w.course_id, COUNT(*)::int AS votes,
            COUNT(DISTINCT w.email)::int AS people,
            MAX(w.created_at) AS last_at,
            MAX(l.launched_at) AS launched_at,
            COUNT(DISTINCT n.email) FILTER (WHERE n.channel = 'email' AND n.status = 'sent')::int AS email_notified,
            COUNT(DISTINCT n.email) FILTER (WHERE n.channel = 'email' AND n.status = 'failed')::int AS email_failed,
            COUNT(DISTINCT n.email) FILTER (WHERE n.channel = 'whatsapp_manual')::int AS whatsapp_opened
     FROM heniza_educa_waitlist w
     LEFT JOIN heniza_educa_wish_launches l ON l.course_id = w.course_id
     LEFT JOIN heniza_educa_wish_notifications n
       ON n.course_id = w.course_id AND n.email = w.email
     WHERE w.source = 'catalogo-desejo'
     GROUP BY w.course_id
     ORDER BY votes DESC, last_at DESC`,
  );
  const wishTotals = await query(
    `SELECT COUNT(*)::int AS votes,
            COUNT(DISTINCT email)::int AS people,
            COUNT(DISTINCT course_id)::int AS themes,
            COUNT(*) FILTER (WHERE created_at >= (NOW() AT TIME ZONE 'America/Sao_Paulo')::date)::int AS today,
            COUNT(*) FILTER (WHERE created_at >= (NOW() AT TIME ZONE 'America/Sao_Paulo')::date - 6)::int AS last7
     FROM heniza_educa_waitlist
     WHERE source = 'catalogo-desejo'`,
  );
  const wishRecent = await query(
    `SELECT w.email, w.course_id, w.created_at, w.name, w.whatsapp,
            EXISTS (SELECT 1 FROM heniza_educa_wish_launches l WHERE l.course_id = w.course_id) AS launched,
            EXISTS (SELECT 1 FROM heniza_educa_wish_notifications n
                    WHERE n.course_id = w.course_id AND n.email = w.email
                      AND n.channel = 'email' AND n.status = 'sent') AS email_notified,
            EXISTS (SELECT 1 FROM heniza_educa_wish_notifications n
                    WHERE n.course_id = w.course_id AND n.email = w.email
                      AND n.channel = 'whatsapp_manual') AS whatsapp_opened
     FROM heniza_educa_waitlist w
     WHERE w.source = 'catalogo-desejo'
     ORDER BY w.created_at DESC LIMIT 500`,
  );
  // Matrículas vivem na tabela do agente financeiro; se ela ainda
  // não existir, matriculados é zero, sem quebrar o painel.
  const hasEnrollments = await query(
    `SELECT to_regclass('public.heniza_educa_enrollments') IS NOT NULL AS ok`,
  );
  const matriculados = hasEnrollments?.rows[0]?.ok
    ? await query(
        `SELECT course_id, COUNT(*)::int AS n FROM heniza_educa_enrollments
         WHERE status = 'approved' GROUP BY course_id`,
      )
    : null;
  const visits = await query(
    `SELECT
       COALESCE(SUM(visits),0)::int AS total,
       COALESCE(SUM(visits) FILTER (WHERE day = (NOW() AT TIME ZONE 'America/Sao_Paulo')::date),0)::int AS today,
       COALESCE(SUM(visits) FILTER (WHERE day >= (NOW() AT TIME ZONE 'America/Sao_Paulo')::date - 6),0)::int AS last7
     FROM heniza_educa_visits`,
  );
  const visitsByBucket = await query(
    `SELECT bucket, SUM(visits)::int AS n FROM heniza_educa_visits GROUP BY bucket ORDER BY n DESC`,
  );
  const visitsByDay = await query(
    `SELECT day::text AS day, SUM(visits)::int AS n FROM heniza_educa_visits
     WHERE day >= (NOW() AT TIME ZONE 'America/Sao_Paulo')::date - 6
     GROUP BY day ORDER BY day`,
  );

  const inscritosBy = new Map((inscritos?.rows || []).map((r) => [String(r.course_id), Number(r.n)]));
  const matriculadosBy = new Map((matriculados?.rows || []).map((r) => [String(r.course_id), Number(r.n)]));
  const courseIds = [...new Set([...titles.keys(), ...inscritosBy.keys(), ...matriculadosBy.keys()])];
  const byCourse = courseIds.map((id) => ({
    courseId: id,
    title: titles.get(id) || id,
    inscritos: inscritosBy.get(id) || 0,
    matriculados: matriculadosBy.get(id) || 0,
  })).sort((a, b) => b.inscritos - a.inscritos || b.matriculados - a.matriculados);

  return res.status(200).json({
    ok: true,
    panel: {
      people: Number(people?.rows[0]?.n || 0),
      inscritosTotal: byCourse.reduce((s, c) => s + c.inscritos, 0),
      matriculadosTotal: byCourse.reduce((s, c) => s + c.matriculados, 0),
      visits: {
        total: Number(visits?.rows[0]?.total || 0),
        today: Number(visits?.rows[0]?.today || 0),
        last7: Number(visits?.rows[0]?.last7 || 0),
        byBucket: (visitsByBucket?.rows || []).map((r) => ({ bucket: String(r.bucket), visits: Number(r.n) })),
        byDay: (visitsByDay?.rows || []).map((r) => ({ day: String(r.day), visits: Number(r.n) })),
      },
      byCourse,
      wishVotes: {
        totalVotes: Number(wishTotals?.rows[0]?.votes || 0),
        totalPeople: Number(wishTotals?.rows[0]?.people || 0),
        themesWithVotes: Number(wishTotals?.rows[0]?.themes || 0),
        votesToday: Number(wishTotals?.rows[0]?.today || 0),
        votesLast7: Number(wishTotals?.rows[0]?.last7 || 0),
        byTheme: (wishByTheme?.rows || []).map((r) => ({
          courseId: String(r.course_id),
          title: titles.get(String(r.course_id)) || String(r.course_id).replace(/-/g, ' '),
          votes: Number(r.votes || 0),
          people: Number(r.people || 0),
          lastAt: r.last_at ? new Date(r.last_at as string).toISOString() : '',
          launched: Boolean(r.launched_at),
          launchedAt: r.launched_at ? new Date(r.launched_at as string).toISOString() : '',
          emailNotified: Number(r.email_notified || 0),
          emailFailed: Number(r.email_failed || 0),
          whatsappOpened: Number(r.whatsapp_opened || 0),
        })),
        recent: (wishRecent?.rows || []).slice(0, 50).map((r) => ({
          name: String(r.name || ''),
          email: String(r.email),
          whatsapp: String(r.whatsapp || ''),
          courseId: String(r.course_id),
          courseTitle: titles.get(String(r.course_id)) || String(r.course_id).replace(/-/g, ' '),
          createdAt: r.created_at ? new Date(r.created_at as string).toISOString() : '',
          launched: Boolean(r.launched),
          emailNotified: Boolean(r.email_notified),
          whatsappOpened: Boolean(r.whatsapp_opened),
        })),
        voters: (wishRecent?.rows || []).map((r) => ({
          name: String(r.name || ''),
          email: String(r.email),
          whatsapp: String(r.whatsapp || ''),
          courseId: String(r.course_id),
          courseTitle: titles.get(String(r.course_id)) || String(r.course_id).replace(/-/g, ' '),
          createdAt: r.created_at ? new Date(r.created_at as string).toISOString() : '',
          launched: Boolean(r.launched),
          emailNotified: Boolean(r.email_notified),
          whatsappOpened: Boolean(r.whatsapp_opened),
        })),
      },
      waitlist: (waitlist?.rows || []).map((r) => ({
        name: String(r.name || ''),
        whatsapp: String(r.whatsapp || ''),
        email: String(r.email),
        courseId: String(r.course_id),
        courseTitle: titles.get(String(r.course_id)) || String(r.course_id),
        source: String(r.source || ''),
        createdAt: r.created_at ? new Date(r.created_at as string).toISOString() : '',
      })),
    },
  });
}
