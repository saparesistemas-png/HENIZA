/**
 * Prova sem gastar do Pix dos revisores (20% das vendas):
 * simula ponta a ponta venda confirmada -> devido de 20% ->
 * relatório (totais) -> Pix marcado pago -> estorno revertendo,
 * usando as mesmas funções puras do servidor. Nenhum dinheiro,
 * nenhum banco, nenhum Asaas: só a regra conferida.
 *
 * Rodar: npx tsx scripts/test-reviewer-payouts.ts
 */
import assert from 'node:assert';
import {
  computeReviewerPayouts, maskPixKey, normalizePixKey,
  payoutTotals, payoutTransition,
} from '../api/_lib/reviewerPayouts.js';

const revisor = [{ itemId: 'oficia-tecnica', reviewerEmail: 'mecanico@exemplo.com' }];

// 1) Venda da técnica a R$ 97 confirmada -> devido de R$ 19,40.
const vendaTecnica = computeReviewerPayouts({
  productId: 'oficia-mecanica-eletrica',
  courseIds: ['mecanica-eletrica-oficia'],
  paidCents: 9700,
  publishedReviews: revisor,
});
assert.equal(vendaTecnica.length, 1);
assert.equal(vendaTecnica[0].amountCents, 1940);
assert.equal(vendaTecnica[0].percent, 20);

// 2) Relatório: devido aparece nos totais; marcar pago move o valor.
type Row = { status: string; amountCents: number; paidAmountCents: number | null };
const livro: Row[] = vendaTecnica.map((d) => ({
  status: 'devido', amountCents: d.amountCents, paidAmountCents: null,
}));
assert.equal(payoutTotals(livro).devidoCents, 1940);
assert.equal(payoutTransition(livro[0].status, 'pagar'), 'pago');
livro[0].status = 'pago';
livro[0].paidAmountCents = 1940;
assert.equal(payoutTotals(livro).devidoCents, 0);
assert.equal(payoutTotals(livro).pagoCents, 1940);

// 3) Estorno/chargeback depois de pago -> revertido, registrado.
assert.equal(payoutTransition(livro[0].status, 'estornar'), 'revertido');
livro[0].status = 'revertido';
assert.equal(payoutTotals(livro).revertidoCents, 1940);
// Estorno antes de pagar -> cancelado. Pago não cancela à mão.
assert.equal(payoutTransition('devido', 'estornar'), 'cancelado');
assert.equal(payoutTransition('pago', 'cancelar'), null);
assert.equal(payoutTransition('cancelado', 'pagar'), null);

// 4) Completa R$ 179 (técnica + gestão): 20% só da parte da técnica
//    (97/194 do pago = R$ 89,50 -> devido R$ 17,90).
const vendaCompleta = computeReviewerPayouts({
  productId: 'turma-fundadora',
  courseIds: ['diagnostico-automotivo-essencial'],
  paidCents: 17900,
  publishedReviews: revisor,
});
assert.equal(vendaCompleta[0].baseCents, 8950);
assert.equal(vendaCompleta[0].amountCents, 1790);

// 5) Combo EDUCA completa R$ 597: proporcional, nunca 20% do combo.
const vendaCombo = computeReviewerPayouts({
  productId: 'combo-educa-completa',
  courseIds: ['diagnostico-automotivo-essencial'],
  paidCents: 59700,
  publishedReviews: revisor,
});
assert.ok(vendaCombo[0].amountCents > 0);
assert.ok(vendaCombo[0].amountCents < 1940);

// 6) Bolsa parcial paga menos -> devido menor. Bolsa integral
//    (R$ 0) não gera devido: não houve venda.
const bolsaParcial = computeReviewerPayouts({
  productId: 'oficia-mecanica-eletrica',
  courseIds: ['mecanica-eletrica-oficia'],
  paidCents: 4850, publishedReviews: revisor,
});
assert.equal(bolsaParcial[0].amountCents, 970);
assert.equal(computeReviewerPayouts({
  productId: 'oficia-mecanica-eletrica',
  courseIds: ['mecanica-eletrica-oficia'],
  paidCents: 0, publishedReviews: revisor,
}).length, 0);

// 7) Sem crédito publicado, nada nasce. Curso de outro revisor
//    (gestão) não gera devido do mecânico.
assert.equal(computeReviewerPayouts({
  productId: 'oficia-mecanica-eletrica',
  courseIds: ['mecanica-eletrica-oficia'],
  paidCents: 9700, publishedReviews: [],
}).length, 0);
assert.equal(computeReviewerPayouts({
  productId: 'oficia-gestao-sem-tecnica',
  courseIds: ['gestao-operacao-oficia'],
  paidCents: 9700, publishedReviews: revisor,
}).length, 0);

// 8) Dois revisores publicados no mesmo item dividem os 20%.
const dois = computeReviewerPayouts({
  productId: 'oficia-mecanica-eletrica',
  courseIds: ['mecanica-eletrica-oficia'],
  paidCents: 9700,
  publishedReviews: [
    { itemId: 'oficia-tecnica', reviewerEmail: 'a@exemplo.com' },
    { itemId: 'oficia-tecnica', reviewerEmail: 'b@exemplo.com' },
  ],
});
assert.equal(dois.length, 2);
assert.equal(dois.reduce((s, d) => s + d.amountCents, 0), 1940);

// 9) Item sem produto à venda ainda (fiscal) não gera devido.
assert.equal(computeReviewerPayouts({
  productId: 'turma-fundadora',
  courseIds: ['diagnostico-automotivo-essencial'],
  paidCents: 17900,
  publishedReviews: [{ itemId: 'fiscal-curso', reviewerEmail: 'contador@exemplo.com' }],
}).length, 0);

// 10) Chave Pix: valida, normaliza e mascara (nunca exibe inteira).
const cpf = normalizePixKey('529.982.247-25', 'cpf');
assert.ok(cpf.ok && cpf.key === '52998224725');
assert.equal(maskPixKey('52998224725', 'cpf'), '•••.•••.•••-25');
assert.ok(!normalizePixKey('111.111.111-11', 'cpf').ok);
const email = normalizePixKey('Revisor@Exemplo.com', 'email');
assert.ok(email.ok && email.key === 'revisor@exemplo.com');
assert.equal(maskPixKey('revisor@exemplo.com', 'email'), 're•••@exemplo.com');
const tel = normalizePixKey('(12) 99999-0000', 'telefone');
assert.ok(tel.ok && tel.key === '+5512999990000');
assert.ok(!normalizePixKey('123', 'telefone').ok);
assert.ok(normalizePixKey('123e4567-e89b-12d3-a456-426614174000', 'aleatoria').ok);
assert.ok(!normalizePixKey('chave-qualquer', 'aleatoria').ok);
assert.ok(!normalizePixKey('', 'cpf').ok);

console.log('pix revisores: venda -> 20% -> relatório -> pago -> estorno OK (10 cenários simulados, sem gastar)');
