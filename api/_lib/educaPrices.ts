/**
 * Tabela de preços HENIZA EDUCA aprovada pelo Tael em 2026-12-22
 * (análise de mercado em proactivity/educa-precos-2026-12-22).
 * Preço de lançamento no Pix; preço cheio futuro é âncora verdadeira
 * (entra em vigor ao fim do lançamento). SANTÉ tem preço definido
 * mas NÃO está à venda até reconstrução + revisão terminarem.
 * Combo EDUCA completa: 10 cursos prontos (9 novos +
 * OficIA), sem SANTÉ — dito na tela.
 * 2026-12-23: Tael subiu Música e Teoria para R$ 97 (cheio
 * futuro R$ 197, padrão da trilha) e combo Cult para R$ 147
 * (cheio = soma dos lançamentos, R$ 194); EDUCA completa
 * segue R$ 397, cheio recalculado para R$ 820 (soma nova).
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

export const EDUCA_PRODUCTS: EducaProduct[] = [
  { id: 'turma-fundadora', title: 'OficIA — da recepção à entrega', trail: 'Tech',
    courseIds: [OFICIA_COURSE_ID], priceCents: 9700, fullPriceCents: 9700, sellable: true },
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
  { id: 'combo-trilha-cult', title: 'Combo Trilha Cult (Música + Teoria Musical)', trail: 'Cult',
    courseIds: ['musica-cult-da-ideia-ao-lancamento', 'teoria-musical-cult-do-som-ao-arranjo'],
    priceCents: 14700, fullPriceCents: 19400, sellable: true, combo: true },
  { id: 'combo-trilha-art', title: 'Combo Trilha Art (Pintura, Fotografia, Bordado e Crochê)', trail: 'Art',
    courseIds: ['pintura-art-do-olhar-a-obra', 'fotografia-art-do-olhar-ao-portfolio',
      'bordado-art-do-risco-a-peca', 'croche-art-do-fio-a-peca'],
    priceCents: 16700, fullPriceCents: 23800, sellable: true, combo: true },
  { id: 'combo-educa-completa', title: 'EDUCA completa (10 cursos)', trail: 'EDUCA',
    courseIds: [OFICIA_COURSE_ID, 'ia-tech-comecando-sem-mito', 'ia-tech-do-prompt-ao-projeto',
      'ia-tech-arquitetura-e-governanca', 'musica-cult-da-ideia-ao-lancamento',
      'teoria-musical-cult-do-som-ao-arranjo', 'pintura-art-do-olhar-a-obra',
      'fotografia-art-do-olhar-ao-portfolio', 'bordado-art-do-risco-a-peca',
      'croche-art-do-fio-a-peca'],
    priceCents: 39700, fullPriceCents: 82000, sellable: true, combo: true,
    note: 'Inclui o curso OficIA — da recepção à entrega e os 9 cursos prontos. Não inclui o curso SANTÉ, ainda em reconstrução e revisão.' },
];

export function findEducaProduct(id: string): EducaProduct | null {
  return EDUCA_PRODUCTS.find((p) => p.id === id) || null;
}

export const formatBRL = (cents: number) =>
  `R$ ${(cents / 100).toFixed(2).replace('.', ',')}`;
