import assert from 'node:assert';
import { hotmartDecision } from '../api/_lib/educaFinanceAgent.js';

const base = (event: string, patch: Record<string, unknown> = {}) => ({
  id: 'evt-teste', version: '2.0.0', event,
  data: {
    product: { id: 9380267, name: 'OficIA — da recepção à entrega' },
    buyer: { name: 'Compradora Teste', email: 'compradora@exemplo.com' },
    purchase: {
      transaction: 'HP00000000000001', status: 'APPROVED',
      price: { value: 127.0, currency_value: 'BRL' },
      payment: { type: 'PIX' },
    },
    ...patch,
  },
});

assert.equal(hotmartDecision(base('PURCHASE_APPROVED')).kind, 'release');
assert.equal(hotmartDecision(base('PURCHASE_COMPLETE')).kind, 'release');
assert.equal(hotmartDecision(base('PURCHASE_REFUNDED')).status, 'refunded');
assert.equal(hotmartDecision(base('PURCHASE_CHARGEBACK')).status, 'chargeback');
assert.equal(hotmartDecision(base('PURCHASE_CANCELED')).status, 'cancelled');
assert.equal(hotmartDecision(base('PURCHASE_BILLET_PRINTED')).kind, 'ignore');
assert.equal(hotmartDecision(base('PURCHASE_DELAYED')).kind, 'ignore');
assert.equal(hotmartDecision(base('EVENTO_NOVO')).kind, 'queue');
assert.equal(hotmartDecision(base('PURCHASE_APPROVED', {
  product: { id: 111 },
})).kind, 'queue');
assert.equal(hotmartDecision(base('PURCHASE_APPROVED', {
  buyer: { name: 'X', email: 'sem-arroba' },
})).kind, 'queue');
assert.equal(hotmartDecision(base('PURCHASE_APPROVED', {
  purchase: { transaction: 'HP1', price: { value: 97, currency_value: 'BRL' } },
})).kind, 'queue');
assert.equal(hotmartDecision(base('PURCHASE_APPROVED', {
  purchase: { transaction: '', price: { value: 127, currency_value: 'BRL' } },
})).kind, 'queue');
const ok = hotmartDecision(base('PURCHASE_APPROVED'));
assert.equal(ok.email, 'compradora@exemplo.com');
assert.equal(ok.amountCents, 12700);
assert.equal(ok.transaction, 'HP00000000000001');
console.log('hotmart webhook: 13 cenários simulados OK');
