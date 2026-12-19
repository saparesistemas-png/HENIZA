import { COMPLETE_COURSE, enrichCourse } from './courseCatalog.js';

/**
 * OricIA Fase 1 — caderno EDUCA que responde com fonte.
 *
 * As fontes são as 57 lições do curso OficIA da HENIZA EDUCA e a
 * apostila ilustrada (que é gerada do mesmo conteúdo das lições).
 * A busca é por palavra, no servidor, sem custo novo. A IA só escreve
 * a partir dos trechos entregues e citando [1] [2]; sem cobertura,
 * a resposta é "não sei" — nunca conhecimento genérico disfarçado
 * de fonte. Sem IA, o fallback rotulado "OricIA sem IA" mostra só
 * os trechos encontrados.
 */

export type OriciaSource = {
  id: string;
  kind: 'licao' | 'apostila';
  title: string;
  origin: string;
  section?: string;
  lessonNumber?: number;
};

export type OriciaChunk = {
  id: string;
  sourceId: string;
  title: string;
  origin: string;
  section: string;
  excerpt: string;
};

export type OriciaHit = OriciaChunk & { score: number; matched: string[] };

const course = enrichCourse(COMPLETE_COURSE);

export const ORICIA_NOTEBOOK = {
  id: 'educa-oficia',
  title: 'EDUCA — OficIA',
  description:
    'Caderno da HENIZA EDUCA: responde só com base nas lições do curso OficIA e na apostila, citando a fonte. Sem fonte, diz “não sei”.',
};

function buildSourcesAndChunks(): { sources: OriciaSource[]; chunks: OriciaChunk[] } {
  const sources: OriciaSource[] = [];
  const chunks: OriciaChunk[] = [];
  let lessonNumber = 0;

  for (const mod of course.modules) {
    for (const lesson of mod.lessons) {
      lessonNumber += 1;
      const sourceId = lesson.id;
      const title = `Lição ${lessonNumber} — ${lesson.title}`;
      const origin = `HENIZA EDUCA · Curso OficIA · ${mod.title}`;
      sources.push({
        id: sourceId,
        kind: 'licao',
        title,
        origin,
        section: mod.title,
        lessonNumber,
      });

      const texts: string[] = [
        ...lesson.body,
        ...lesson.checklist.map((c) => `Checklist da lição: ${c}`),
      ];
      const deep = lesson.deep;
      if (deep) {
        texts.push(
          ...deep.symptoms.map(([s, meaning]) => `Sintoma: ${s}. ${meaning}`),
          ...deep.causes.map((c) => `Causa provável: ${c}`),
          `Não troque sem provar: ${deep.dontSwap}`,
          ...deep.tests.map(([test, ok, bad]) => `Teste: ${test}. Se passar: ${ok}. Se falhar: ${bad}`),
          ...deep.mistakes.map((m) => `Erro comum: ${m}`),
          ...deep.safety.map((s) => `Segurança: ${s}`),
          `Caso de bancada: ${deep.caseStudy}`,
          `Resumo da lição: ${deep.summary}`,
          ...deep.glossary.map(([term, def]) => `${term}: ${def}`),
        );
      }
      if (lesson.tip) texts.push(`Dica de bancada: ${lesson.tip}`);
      if (lesson.difficulty) texts.push(`Dificuldade comum: ${lesson.difficulty}`);

      texts
        .map((t) => String(t || '').trim())
        .filter((t) => t.length >= 25)
        .forEach((excerpt, index) => {
          chunks.push({
            id: `${sourceId}#${index + 1}`,
            sourceId,
            title,
            origin,
            section: mod.title,
            excerpt,
          });
        });
    }
  }

  sources.push({
    id: 'apostila-oficia',
    kind: 'apostila',
    title: 'Apostila ilustrada OficIA (PDF)',
    origin: 'HENIZA EDUCA · Apostila do curso OficIA, gerada das mesmas 57 lições',
    section: 'Apostila',
  });

  return { sources, chunks };
}

const built = buildSourcesAndChunks();
export const ORICIA_SOURCES: OriciaSource[] = built.sources;
export const ORICIA_CHUNKS: OriciaChunk[] = built.chunks;
export const ORICIA_LESSON_COUNT = ORICIA_SOURCES.filter((s) => s.kind === 'licao').length;

// ---------------------------------------------------------------------------
// Busca por palavra com peso por raridade (idf), sem custo novo.
// ---------------------------------------------------------------------------

const STOPWORDS = new Set([
  'a', 'o', 'e', 'de', 'da', 'do', 'das', 'dos', 'em', 'no', 'na', 'nos', 'nas',
  'um', 'uma', 'uns', 'umas', 'para', 'pra', 'por', 'com', 'sem', 'que', 'qual',
  'quais', 'como', 'quando', 'onde', 'porque', 'por que', 'se', 'ao', 'aos', 'à',
  'é', 'sao', 'foi', 'ser', 'ter', 'tem', 'meu', 'minha', 'me', 'eu', 'voce',
  'isso', 'esse', 'essa', 'este', 'esta', 'sobre', 'entre', 'mais', 'menos',
  'muito', 'pode', 'devo', 'deve', 'fazer', 'faz', 'carro', 'veiculo',
  'antes', 'depois', 'primeiro', 'primeira', 'ainda', 'tambem', 'ja',
]);

const SYNONYMS: Record<string, string[]> = {
  lin: ['comando', 'central'],
  inteligente: ['inteligente', 'carga'],
  start: ['start-stop', 'partida'],
  stop: ['start-stop'],
  agm: ['agm', 'bateria'],
  efb: ['efb', 'bateria'],
  ibs: ['ibs', 'sensor', 'bateria'],
  dtc: ['codigo', 'falha'],
  scanner: ['scanner', 'codigo'],
  luz: ['luz', 'painel'],
  injecao: ['injecao', 'flex'],
  cambio: ['cambio'],
  freio: ['freio', 'pastilha'],
};

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stem(word: string): string {
  return word.length > 4 && word.endsWith('s') ? word.slice(0, -1) : word;
}

function tokenize(text: string): string[] {
  return normalizeText(text)
    .split(' ')
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w))
    .map(stem)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
}

type IndexedChunk = OriciaChunk & { terms: Map<string, number>; titleTerms: Set<string> };

const indexed: IndexedChunk[] = ORICIA_CHUNKS.map((chunk) => {
  const terms = new Map<string, number>();
  for (const term of tokenize(chunk.excerpt)) {
    terms.set(term, (terms.get(term) || 0) + 1);
  }
  return { ...chunk, terms, titleTerms: new Set(tokenize(chunk.title)) };
});

const documentFrequency = new Map<string, number>();
for (const chunk of indexed) {
  for (const term of chunk.terms.keys()) {
    documentFrequency.set(term, (documentFrequency.get(term) || 0) + 1);
  }
}

function idf(term: string): number {
  const df = documentFrequency.get(term) || 0;
  if (!df) return 0;
  return Math.log(1 + indexed.length / df);
}

export type OriciaSearch = {
  hits: OriciaHit[];
  queryTerms: string[];
  absentTerms: string[];
  coverage: number;
};

export function searchOriciaEduca(question: string, limit = 6): OriciaSearch {
  const rawTerms = [...new Set(tokenize(question))];
  const expanded = new Map<string, string>(); // termo buscado -> termo da pergunta
  for (const term of rawTerms) {
    expanded.set(term, term);
    for (const synonym of SYNONYMS[term] || []) {
      for (const synTerm of tokenize(synonym)) {
        if (!expanded.has(synTerm)) expanded.set(synTerm, term);
      }
    }
  }
  const absentTerms = rawTerms.filter(
    (term) => !documentFrequency.has(term) && !(SYNONYMS[term] || []).some((s) => tokenize(s).some((t) => documentFrequency.has(t))),
  );

  const scored: OriciaHit[] = [];
  for (const chunk of indexed) {
    let score = 0;
    const matchedRaw = new Set<string>();
    for (const [term, rawTerm] of expanded) {
      const count = chunk.terms.get(term);
      if (!count) continue;
      matchedRaw.add(rawTerm);
      score += idf(term) * (1 + Math.log(count));
      if (chunk.titleTerms.has(term)) score += idf(term) * 1.5;
    }
    if (score > 0) {
      // Frase exata da pergunta dentro do trecho vale mais que termos soltos.
      const excerptNorm = ` ${normalizeText(chunk.excerpt)} `;
      const questionWords = normalizeText(question).split(' ').filter(Boolean);
      const substantive = (w: string) => w.length >= 3 && !STOPWORDS.has(w);
      for (let i = 0; i + 1 < questionWords.length; i += 1) {
        if (
          substantive(questionWords[i]) &&
          substantive(questionWords[i + 1]) &&
          excerptNorm.includes(` ${questionWords[i]} ${questionWords[i + 1]} `)
        ) {
          score += 6;
        }
      }
      for (let i = 0; i + 2 < questionWords.length; i += 1) {
        if (
          substantive(questionWords[i]) &&
          substantive(questionWords[i + 2]) &&
          excerptNorm.includes(
            ` ${questionWords[i]} ${questionWords[i + 1]} ${questionWords[i + 2]} `
          )
        ) {
          score += 10;
        }
      }
      scored.push({ ...chunk, score, matched: [...matchedRaw] });
    }
  }
  scored.sort((a, b) => b.score - a.score);

  // Diversifica: no máximo 2 trechos da mesma lição entre os primeiros.
  const hits: OriciaHit[] = [];
  const perSource = new Map<string, number>();
  for (const hit of scored) {
    const used = perSource.get(hit.sourceId) || 0;
    if (used >= 2) continue;
    perSource.set(hit.sourceId, used + 1);
    hits.push(hit);
    if (hits.length >= limit) break;
  }

  const matchedUnion = new Set(hits.flatMap((h) => h.matched));
  const coverage = rawTerms.length ? matchedUnion.size / rawTerms.length : 0;
  return { hits, queryTerms: rawTerms, absentTerms, coverage };
}

/**
 * Cobertura suficiente para tentar responder: algum trecho forte e a
 * maior parte dos termos da pergunta presente nas fontes. Termo
 * substantivo ausente do caderno inteiro (ex.: "cabeçote") derruba a
 * cobertura no fallback sem IA; com IA, ela julga os trechos e pode
 * declarar a parte não coberta.
 */
export function hasCoverage(search: OriciaSearch, strict: boolean): boolean {
  if (!search.hits.length || !search.queryTerms.length) return false;
  if (search.coverage < 0.34) return false;
  if (strict && search.absentTerms.length > 0) return false;
  const top = search.hits[0];
  return top.matched.length >= 2 || search.queryTerms.length === 1 || top.score >= 6;
}

export function oriciaUnknownAnswer(question: string, search: OriciaSearch): string {
  const missing = search.absentTerms.length
    ? ` Nenhuma fonte do caderno fala de: ${search.absentTerms.join(', ')}.`
    : '';
  return (
    `Não sei — nenhuma fonte deste caderno cobre essa pergunta.${missing} ` +
    'Para a OricIA passar a saber, guarde uma fonte sobre o tema: feche um caso assim na oficina e aprove como fonte, ' +
    'ou envie o documento/manual correspondente para o caderno. Eu não completo com conhecimento genérico disfarçado de fonte.'
  );
}

export function oriciaFallbackAnswer(search: OriciaSearch): string {
  const lines = search.hits.slice(0, 4).map(
    (hit, index) => `[${index + 1}] ${hit.excerpt}`,
  );
  return (
    'OricIA sem IA — o motor de respostas está indisponível agora, então mostro só os trechos das fontes, sem fingir resposta:\n\n' +
    lines.join('\n\n')
  );
}

export function oriciaSummary(): { text: string; citations: OriciaHit[] } {
  const sections = course.modules.map((mod, index) => {
    const first = mod.lessons[0];
    return { index, title: mod.title, lessons: mod.lessons.length, firstTitle: first?.title || '' };
  });
  const text =
    `Este caderno sabe o curso OficIA inteiro: ${ORICIA_LESSON_COUNT} lições em ${sections.length} seções, ` +
    'da recepção à entrega, mais a apostila ilustrada gerada das mesmas lições.\n\n' +
    sections
      .map((s) => `• ${s.title} (${s.lessons} lições) — começa em “${s.firstTitle}”.`)
      .join('\n') +
    '\n\nPergunte qualquer tema do curso: a resposta vem só destas fontes, com citação tocável. Sem fonte, a OricIA diz “não sei”.';
  const citations: OriciaHit[] = sections.slice(0, 4).flatMap((s) => {
    const chunk = ORICIA_CHUNKS.find((c) => c.section === s.title);
    return chunk ? [{ ...chunk, score: 0, matched: [] }] : [];
  });
  return { text, citations };
}
