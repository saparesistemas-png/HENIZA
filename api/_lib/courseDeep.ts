/**
 * Conteúdo aprofundado das lições da Universidade OficIA.
 * O que falta nas apostilas tradicionais, em quadros curtos de bancada:
 * sintoma do cliente, causas baratas primeiro, teste passo a passo,
 * erros, segurança, ferramentas, caso, prática, resumo e glossário.
 */
import { DEEP_ELETRICA_FREIOS } from './deepEletricaFreios.js';
import { DEEP_SUSPENSAO_PROVA } from './deepSuspensaoProva.js';
import { DEEP_RECEPCAO } from './deepRecepcao.js';
import { DEEP_CURSO_COMPLETO } from './deepCursoCompleto.js';
import { MUSIC_DEEP } from './courseMusicaCult.js';
import { PAINT_DEEP } from './coursePinturaArt.js';
import { PHOTO_DEEP } from './courseFotografiaArt.js';
import { THEORY_DEEP } from './courseTeoriaCult.js';
import { EMBROIDERY_DEEP } from './courseBordadoArt.js';
import { CROCHET_DEEP } from './courseCrocheArt.js';
import { IA_BASIC_DEEP } from './courseIAInicianteTech.js';
import { IA_MID_DEEP } from './courseIAIntermediarioTech.js';
import { IA_ADV_DEEP } from './courseIAAvancadoTech.js';
import { ESTETICA_DEEP } from './courseEsteticaSante.js';
import { VIOLAO_DEEP } from './courseViolaoCult.js';
import { CAVAQUINHO_DEEP } from './courseCavaquinhoCult.js';
import { PIANO_DEEP } from './coursePianoCult.js';
import { VIOLA_DEEP } from './courseViolaCult.js';
import { comercialDeep } from './courseComercial.js';
import { modernaDeep } from './courseEletricaModerna.js';
import { sistemasOperacaoDeep } from './courseSistemasOperacao.js';

export type LessonDeep = {
  symptoms: [string, string][];
  causes: string[];
  dontSwap: string;
  tests: [string, string, string][];
  mistakes: string[];
  safety: string[];
  tools: string[];
  caseStudy: string;
  practice: string;
  practiceMinutes: number;
  summary: string;
  glossary: [string, string][];
};

const ALL: Record<string, LessonDeep> = {
  ...DEEP_ELETRICA_FREIOS,
  ...DEEP_SUSPENSAO_PROVA,
  ...DEEP_RECEPCAO,
  ...DEEP_CURSO_COMPLETO,
  ...MUSIC_DEEP,
  ...PAINT_DEEP,
  ...PHOTO_DEEP,
  ...THEORY_DEEP,
  ...EMBROIDERY_DEEP,
  ...CROCHET_DEEP,
  ...IA_BASIC_DEEP,
  ...IA_MID_DEEP,
  ...IA_ADV_DEEP,
  ...ESTETICA_DEEP,
  ...VIOLAO_DEEP,
  ...CAVAQUINHO_DEEP,
  ...PIANO_DEEP,
  ...VIOLA_DEEP,
  ...comercialDeep,
  ...modernaDeep,
  ...sistemasOperacaoDeep,
};

/** Chaveada pelo id completo da lição (`curso:eletrica-1`). */
export const LESSON_DEEP: Record<string, LessonDeep> = Object.fromEntries(
  Object.entries(ALL).map(([id, deep]) => [`curso:${id}`, deep])
);
