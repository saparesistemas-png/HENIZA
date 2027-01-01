/**
 * Tabela de preços HENIZA EDUCA aprovada pelo Tael em 2026-12-22
 * (análise de mercado em proactivity/educa-precos-2026-12-22).
 * Preço de lançamento no Pix; preço cheio futuro é âncora verdadeira
 * (entra em vigor ao fim do lançamento). SANTÉ tem preço definido
 * mas NÃO está à venda até reconstrução + revisão terminarem.
 * Combo EDUCA completa: 14 cursos prontos (13 novos +
 * OficIA), sem SANTÉ — dito na tela.
 * 2026-12-23: Tael subiu Música e Teoria para R$ 97 (cheio
 * futuro R$ 197, padrão da trilha) e combo Cult para R$ 147
 * (cheio = soma dos lançamentos, R$ 194); EDUCA completa
 * segue R$ 397, cheio recalculado para R$ 820 (soma nova).
 * 2026-12-23: família de instrumentos Cult aprovada pelo Tael —
 * Violão, Cavaquinho, Piano e Viola Caipira a R$ 127 cada (cheio
 * futuro R$ 247). Combo Cult redefinido com coerência: 6 cursos
 * (Música + Teoria + 4 instrumentos) por R$ 347, cheio = soma dos
 * lançamentos (R$ 702). EDUCA completa passa a 14 cursos por
 * R$ 597, cheio = soma dos lançamentos (R$ 1.328).
 */

export type EducaProduct = {
  id: string;
  title: string;
  trail: string;
  courseIds: string[];
  priceCents: number;
  fullPriceCents: number;
  sellable: boolean;
  combo?: boolean;
  note?: string;
};

export const OFICIA_COURSE_ID = 'diagnostico-automotivo-essencial';
export const OFICIA_TECNICA_COURSE_ID = 'mecanica-eletrica-oficia';
export const OFICIA_GESTAO_COURSE_ID = 'gestao-operacao-oficia';

/**
 * OficIA em três opções, promocional (Tael, 2026-12-28): as
 * separadas R$ 97 cada — técnica só para os primeiros 100 alunos
 * dela, gestão sem técnica de R$ 162 por R$ 97 — e a completa
 * promocional R$ 179, regular R$ 259. Sem prazo inventado: Tael
 * não deu data para o promocional acabar. Quem já comprou a
 * completa a R$ 97 mantém tudo, sem perder nada.
 */
export const OFICIA_PRODUCT_IDS = [
  'oficia-mecanica-eletrica', 'oficia-gestao-sem-tecnica', 'turma-fundadora',
] as const;
export const isOficiaProduct = (id: string) =>
  (OFICIA_PRODUCT_IDS as readonly string[]).includes(id);

export const EDUCA_PRODUCTS: EducaProduct[] = [
  { id: 'oficia-mecanica-eletrica',
    title: 'OficIA | Mecânica - Elétrica & Tecnologias aplicadas', trail: 'Tech',
    courseIds: [OFICIA_TECNICA_COURSE_ID], priceCents: 9700, fullPriceCents: 9700,
    sellable: true,
    note: 'Só a parte técnica: diagnóstico, elétrica, scanner, freios, suspensão, motor e câmbio — sem recepção, finanças e gestão. R$ 97 só para os primeiros 100 alunos desta opção.' },
  { id: 'oficia-gestao-sem-tecnica',
    title: 'OficIA | Gestão & Operação — sem a parte técnica', trail: 'Tech',
    courseIds: [OFICIA_GESTAO_COURSE_ID], priceCents: 9700, fullPriceCents: 16200,
    sellable: true,
    note: 'Recepção, aprovação do cliente, execução, entrega, vídeo, finanças, gestão e comercial — sem mecânica e elétrica. Promocional: de R$ 162 por R$ 97.' },
  { id: 'turma-fundadora', title: 'OficIA | Gestão & Operação', trail: 'Tech',
    courseIds: [OFICIA_COURSE_ID], priceCents: 17900, fullPriceCents: 25900, sellable: true,
    note: 'Curso completo, da recepção à entrega: técnica + recepção, finanças e gestão. Promocional: de R$ 259 por R$ 179 — menos que as duas separadas (97 + 97).' },
  { id: 'ia-tech-comecando-sem-mito', title: 'IA Tech — começando sem mito', trail: 'Tech',
    courseIds: ['ia-tech-comecando-sem-mito'], priceCents: 6700, fullPriceCents: 12700, sellable: true },
  { id: 'ia-tech-do-prompt-ao-projeto', title: 'IA Tech — do prompt ao projeto', trail: 'Tech',
    courseIds: ['ia-tech-do-prompt-ao-projeto'], priceCents: 9700, fullPriceCents: 19700, sellable: true },
  { id: 'ia-tech-arquitetura-e-governanca', title: 'IA Tech — arquitetura e governança', trail: 'Tech',
    courseIds: ['ia-tech-arquitetura-e-governanca'], priceCents: 12700, fullPriceCents: 24700, sellable: true },
  { id: 'musica-cult-da-ideia-ao-lancamento', title: 'Música Cult — da ideia ao lançamento', trail: 'Cult',
    courseIds: ['musica-cult-da-ideia-ao-lancamento'], priceCents: 9700, fullPriceCents: 19700, sellable: true },
  { id: 'teoria-musical-cult-do-som-ao-arranjo', title: 'Teoria Musical Cult — do som ao arranjo', trail: 'Cult',
    courseIds: ['teoria-musical-cult-do-som-ao-arranjo'], priceCents: 9700, fullPriceCents: 19700, sellable: true },
  { id: 'violao-cult-da-madeira-ao-som', title: 'Violão Cult — da madeira ao som', trail: 'Cult',
    courseIds: ['violao-cult-da-madeira-ao-som'], priceCents: 12700, fullPriceCents: 24700, sellable: true },
  { id: 'cavaquinho-cult-da-madeira-a-roda', title: 'Cavaquinho Cult — da madeira à roda', trail: 'Cult',
    courseIds: ['cavaquinho-cult-da-madeira-a-roda'], priceCents: 12700, fullPriceCents: 24700, sellable: true },
  { id: 'piano-cult-da-madeira-ao-som', title: 'Piano Cult — da madeira ao som', trail: 'Cult',
    courseIds: ['piano-cult-da-madeira-ao-som'], priceCents: 12700, fullPriceCents: 24700, sellable: true },
  { id: 'viola-caipira-cult-da-madeira-ao-som', title: 'Viola Caipira Cult — da madeira ao som', trail: 'Cult',
    courseIds: ['viola-caipira-cult-da-madeira-ao-som'], priceCents: 12700, fullPriceCents: 24700, sellable: true },
  { id: 'pintura-art-do-olhar-a-obra', title: 'Pintura Art — do olhar à obra', trail: 'Art',
    courseIds: ['pintura-art-do-olhar-a-obra'], priceCents: 6700, fullPriceCents: 12700, sellable: true },
  { id: 'fotografia-art-do-olhar-ao-portfolio', title: 'Fotografia Art — do olhar ao portfólio', trail: 'Art',
    courseIds: ['fotografia-art-do-olhar-ao-portfolio'], priceCents: 7700, fullPriceCents: 14700, sellable: true },
  { id: 'bordado-art-do-risco-a-peca', title: 'Bordado Art — do risco à peça', trail: 'Art',
    courseIds: ['bordado-art-do-risco-a-peca'], priceCents: 4700, fullPriceCents: 9700, sellable: true },
  { id: 'croche-art-do-fio-a-peca', title: 'Crochê Art — do fio à peça', trail: 'Art',
    courseIds: ['croche-art-do-fio-a-peca'], priceCents: 4700, fullPriceCents: 9700, sellable: true },
  { id: 'gestao-clinicas-estetica-sante-do-portao-ao-lixo',
    title: 'SANTÉ — Gestão para Clínicas de Estética', trail: 'SANTÉ',
    courseIds: ['gestao-clinicas-estetica-sante-do-portao-ao-lixo'],
    priceCents: 14700, fullPriceCents: 29700, sellable: false,
    note: 'Em reconstrução e revisão — venda abre quando estiver pronto.' },
  { id: 'combo-trilha-ia', title: 'Combo Trilha IA Tech completa (3 cursos)', trail: 'Tech',
    courseIds: ['ia-tech-comecando-sem-mito', 'ia-tech-do-prompt-ao-projeto',
      'ia-tech-arquitetura-e-governanca'],
    priceCents: 19700, fullPriceCents: 29100, sellable: true, combo: true },
  { id: 'combo-trilha-cult', title: 'Combo Trilha Cult (6 cursos: Música, Teoria, Violão, Cavaquinho, Piano e Viola)', trail: 'Cult',
    courseIds: ['musica-cult-da-ideia-ao-lancamento', 'teoria-musical-cult-do-som-ao-arranjo',
      'violao-cult-da-madeira-ao-som', 'cavaquinho-cult-da-madeira-a-roda',
      'piano-cult-da-madeira-ao-som', 'viola-caipira-cult-da-madeira-ao-som'],
    priceCents: 34700, fullPriceCents: 70200, sellable: true, combo: true,
    note: 'Música e Teoria mais a família de instrumentos da madeira ao som: violão, cavaquinho, piano e viola caipira, todos com laboratório que escuta.' },
  { id: 'combo-trilha-art', title: 'Combo Trilha Art (Pintura, Fotografia, Bordado e Crochê)', trail: 'Art',
    courseIds: ['pintura-art-do-olhar-a-obra', 'fotografia-art-do-olhar-ao-portfolio',
      'bordado-art-do-risco-a-peca', 'croche-art-do-fio-a-peca'],
    priceCents: 16700, fullPriceCents: 23800, sellable: true, combo: true },
  { id: 'combo-educa-completa', title: 'EDUCA completa (14 cursos)', trail: 'EDUCA',
    courseIds: [OFICIA_COURSE_ID, 'ia-tech-comecando-sem-mito', 'ia-tech-do-prompt-ao-projeto',
      'ia-tech-arquitetura-e-governanca', 'musica-cult-da-ideia-ao-lancamento',
      'teoria-musical-cult-do-som-ao-arranjo', 'violao-cult-da-madeira-ao-som',
      'cavaquinho-cult-da-madeira-a-roda', 'piano-cult-da-madeira-ao-som',
      'viola-caipira-cult-da-madeira-ao-som', 'pintura-art-do-olhar-a-obra',
      'fotografia-art-do-olhar-ao-portfolio', 'bordado-art-do-risco-a-peca',
      'croche-art-do-fio-a-peca'],
    priceCents: 59700, fullPriceCents: 132800, sellable: false, combo: true,
    note: 'Venda retirada por decisão do Tael em 2027-01-01. Registro mantido só para histórico de quem já comprou; não aparece no catálogo nem aceita nova compra.' },
];

export function findEducaProduct(id: string): EducaProduct | null {
  return EDUCA_PRODUCTS.find((p) => p.id === id) || null;
}

export const formatBRL = (cents: number) =>
  `R$ ${(cents / 100).toFixed(2).replace('.', ',')}`;
