/**
 * Verdade pública dos cursos EDUCA (Onda 0 da reconstrução, 2026-12-22).
 *
 * Tael julgou os 10 cursos não-OficIA abaixo do padrão e ordenou
 * "não mostre funções que ainda não funcionam". Enquanto a onda de
 * reconstrução de cada curso não entra e é verificada, ele aparece
 * nas superfícies públicas como "em reconstrução": introdução
 * gratuita continua funcionando, aluno já matriculado mantém acesso
 * integral no AVA, e nenhuma tela promete padrão que o curso ainda
 * não tem. OficIA/Turma Fundadora não estão nesta lista.
 *
 * Fonte única: API (introduções) e front (EducaHome, filhas, AVA)
 * importam daqui. Quando um curso for reconstruído e verificado,
 * retire o id desta lista no mesmo commit que publica a onda dele.
 */

export const REBUILDING_COURSE_IDS: ReadonlySet<string> = new Set([
  'ia-tech-comecando-sem-mito',
  'ia-tech-do-prompt-ao-projeto',
  'ia-tech-arquitetura-e-governanca',
  'musica-cult-da-ideia-ao-lancamento',
  'teoria-musical-cult-do-som-ao-arranjo',
  'pintura-art-do-olhar-a-obra',
  'fotografia-art-do-olhar-ao-portfolio',
  'bordado-art-do-risco-a-peca',
  'croche-art-do-fio-a-peca',
  'gestao-clinicas-estetica-sante-do-portao-ao-lixo',
]);

export const isCourseRebuilding = (courseId: string): boolean =>
  REBUILDING_COURSE_IDS.has(courseId);

export const REBUILDING_LABEL = 'Em reconstrução';
export const REBUILDING_NOTE =
  'Este curso está em reconstrução para o padrão HENIZA EDUCA (cena 3D animada, '
  + 'esquemático interativo, apostila desenhada seção a seção e didática aprofundada). '
  + 'A introdução gratuita abaixo é real e continua aberta; quem já tem acesso mantém '
  + 'o curso integral no AVA. Não prometemos o padrão novo antes de ele estar no ar.';
