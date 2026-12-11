import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import handler from '../api/photo-deletion.js';

type ResponseState = {
  statusCode: number;
  headers: Record<string, string>;
  body: unknown;
  ended: boolean;
};

function response(): { state: ResponseState; res: any } {
  const state: ResponseState = { statusCode: 200, headers: {}, body: undefined, ended: false };
  const res = {
    setHeader(name: string, value: string) { state.headers[name] = value; return res; },
    status(code: number) { state.statusCode = code; return res; },
    json(body: unknown) { state.body = body; return res; },
    end() { state.ended = true; return res; },
  };
  return { state, res };
}

test('recusa métodos diferentes de POST sem consultar autenticação ou banco', async () => {
  const { state, res } = response();
  await handler({ method: 'GET', headers: {} } as any, res);
  assert.equal(state.statusCode, 405);
  assert.equal(state.headers.Allow, 'POST, OPTIONS');
  assert.deepEqual(state.body, { ok: false, error: 'Method not allowed' });
});

test('responde OPTIONS sem executar operações de dados', async () => {
  const { state, res } = response();
  await handler({ method: 'OPTIONS', headers: {} } as any, res);
  assert.equal(state.statusCode, 204);
  assert.equal(state.ended, true);
});

test('exige autenticação antes de consultar o banco', async () => {
  const { state, res } = response();
  await handler({ method: 'POST', headers: {}, body: { action: 'request' } } as any, res);
  assert.equal(state.statusCode, 401);
  assert.deepEqual(state.body, { ok: false, error: 'Autenticação necessária.' });
});
