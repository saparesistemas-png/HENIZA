/** Regressões da varredura EDUCA 2026-12-23 (helpers puros, sem banco). */
import assert from 'node:assert';
import {
  CARD_WAITING_REASON,
  isCardWaiting,
  isKnownEducaFinanceAction,
  matchBankConfirmation,
} from '../api/_lib/educaFinanceAgent.js';

// 8) action desconhecida não vira submit
assert.equal(isKnownEducaFinanceAction('submit'), true);
assert.equal(isKnownEducaFinanceAction('queue'), true);
assert.equal(isKnownEducaFinanceAction('approve'), true);
assert.equal(isKnownEducaFinanceAction('aprove'), false);
assert.equal(isKnownEducaFinanceAction(''), false);
assert.equal(isKnownEducaFinanceAction('delete-all'), false);

// 2) cartão aberto sem confirmação é separado; divergente volta à fila
assert.equal(isCardWaiting({ status: 'pending_review', reason: CARD_WAITING_REASON }), true);
assert.equal(isCardWaiting({ status: 'pending_review', reason: 'Cartão Asaas divergente na conferência' }), false);
assert.equal(isCardWaiting({ status: 'approved', reason: CARD_WAITING_REASON }), false);
assert.equal(isCardWaiting({ status: 'pending_review', reason: 'Valor divergente' }), false);

// 2) ponte Pix nunca libera matrícula de cartão/Hotmart abandonada,
// mesmo com nome e valor batendo; comprovante Pix continua liberando.
const now = Date.now();
const base = {
  id: 'x1', name: 'Maria Silva', payerName: '', status: 'pending_review',
  createdAt: now - 3600_000, expectedAmountCents: 9700,
};
const input = { amountCents: 9700, payerName: 'Maria Silva', notifiedAt: now - 1800_000 };
assert.equal(matchBankConfirmation(input, [{ ...base, provider: 'asaas' }], now).decision, 'no_match');
assert.equal(matchBankConfirmation(input, [{ ...base, provider: 'hotmart' }], now).decision, 'no_match');
assert.equal(matchBankConfirmation(input, [{ ...base, provider: '' }], now).decision, 'released');
// Cartão abandonado + comprovante Pix da mesma pessoa: não vira ambíguo.
assert.equal(
  matchBankConfirmation(input, [
    { ...base, id: 'cartao', provider: 'asaas' },
    { ...base, id: 'pix', provider: '' },
  ], now).decision,
  'released',
);

console.log('test-educa-finance-fixes: ok');
