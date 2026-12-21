import type { VercelRequest, VercelResponse } from '@vercel/node';
import { listCourses, type FreeCourse } from './courseCatalog.js';
import { isPostgresEnabled, query } from './pg.js';

/**
 * Introduções gratuitas públicas da HENIZA EDUCA.
 *
 * A página aberta mostra valor real sem entregar o curso inteiro:
 * objetivo, público, pré-requisito, carga calculada do conteúdo,
 * seções, uma amostra da primeira lição e os limites honestos.
 * Não publica preço, não vende e não libera o AVA. A lista de
 * espera só guarda e-mail com consentimento explícito para avisar
 * sobre abertura comercial e próximas aulas gratuitas.
 */

export type FreeIntroTrail = 'Tech' | 'Cult' | 'Art' | 'Santé';

const TRAIL_BY_COURSE: Record<string, { trail: FreeIntroTrail; order: number; color: string }> = {
  'diagnostico-automotivo-essencial': { trail: 'Tech', order: 1, color: '#00FF66' },
  'ia-tech-comecando-sem-mito': { trail: 'Tech', order: 2, color: '#00FF66' },
  'ia-tech-do-prompt-ao-projeto': { trail: 'Tech', order: 3, color: '#00FF66' },
  'ia-tech-arquitetura-e-governanca': { trail: 'Tech', order: 4, color: '#00FF66' },
  'musica-cult-da-ideia-ao-lancamento': { trail: 'Cult', order: 5, color: '#E879F9' },
  'teoria-musical-cult-do-som-ao-arranjo': { trail: 'Cult', order: 6, color: '#E879F9' },
  'pintura-art-do-olhar-a-obra': { trail: 'Art', order: 7, color: '#FB923C' },
  'fotografia-art-do-olhar-ao-portfolio': { trail: 'Art', order: 8, color: '#FB923C' },
  'bordado-art-do-risco-a-peca': { trail: 'Art', order: 9, color: '#FB923C' },
  'croche-art-do-fio-a-peca': { trail: 'Art', order: 10, color: '#FB923C' },
  'gestao-clinicas-estetica-sante-do-portao-ao-lixo': { trail: 'Santé', order: 11, color: '#2DD4BF' },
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
    statusLabel: isSante
      ? 'Introdução gratuita · curso em revisão, sem venda'
      : 'Introdução gratuita · sem login',
    waitlistLabel: isSante
      ? 'Entrar na lista para saber quando a revisão real terminar'
      : 'Entrar na lista da abertura comercial e das próximas aulas gratuitas',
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
  const courseId = String(body.courseId || '').trim().slice(0, 120);
  const consent = body.consent === true;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, error: 'Informe um e-mail válido.' });
  }
  if (!consent) {
    return res.status(400).json({
      ok: false,
      error: 'Marque a autorização para a HENIZA EDUCA avisar você por e-mail.',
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
  const intros = await listCourseFreeIntros();
  const intro = intros.find((item) => item.id === courseId);
  if (!intro && !isFiscalWaitlist) {
    return res.status(404).json({ ok: false, error: 'Curso não encontrado.' });
  }

  if (!(await ensureWaitlistSchema())) {
    return res.status(503).json({
      ok: false,
      error: 'A lista está temporariamente indisponível. Nada foi gravado; tente novamente depois.',
    });
  }

  const saved = await query(
    `INSERT INTO heniza_educa_waitlist (email, course_id, consent_at, source)
     VALUES ($1, $2, NOW(), $3)
     ON CONFLICT (email, course_id) DO UPDATE
       SET consent_at = NOW(), source = EXCLUDED.source, updated_at = NOW()
     RETURNING email, course_id`,
    [email, courseId, isFiscalWaitlist ? `utilidade-publica-reforma:${segment}:${intent}` : 'introducao-gratuita'],
  );
  if (!saved?.rows[0]) {
    return res.status(503).json({
      ok: false,
      error: 'Não deu para gravar agora. Nada foi confirmado; tente novamente depois.',
    });
  }

  return res.status(200).json({
    ok: true,
    message: isFiscalWaitlist
      ? 'Você entrou na lista. Avisaremos quando o curso fiscal abrir; nada está à venda agora.'
      : intro?.trail === 'Santé'
      ? 'Você entrou na lista. Avisaremos quando a revisão real terminar; nada está à venda agora.'
      : 'Você entrou na lista. Avisaremos sobre a abertura comercial e as próximas aulas gratuitas.',
  });
}
