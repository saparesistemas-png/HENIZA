import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { authFromRequest, hasPermission, signToken, verifyToken } from '../api/_lib/authTokens.js';

test('tokens de exclusão preservam o papel administrativo assinado e rejeitam adulteração', () => {
  const previous = process.env.AUTH_SECRET;
  process.env.AUTH_SECRET = 'test-only-secret-with-at-least-32-characters';
  try {
    const admin = signToken({ id: 'admin-test', email: 'admin@example.invalid', name: 'Admin de teste', role: 'Administrador', workshop: 'oficina-teste', isAdmin: true, permissions: ['*'] });
    const decoded = verifyToken(admin.token);
    assert.equal(decoded?.isAdmin, true);
    assert.equal(decoded?.sub, 'admin-test');
    assert.equal(hasPermission(decoded, 'os:write'), true);
    assert.equal(authFromRequest({ headers: { authorization: 'Bearer ' + admin.token } })?.isAdmin, true);
    const [body, signature] = admin.token.split('.');
    const alteredBody = Buffer.from(body, 'base64url').toString('utf8').replace('"isAdmin":true', '"isAdmin":false');
    const alteredToken = Buffer.from(alteredBody).toString('base64url') + '.' + signature;
    assert.equal(verifyToken(alteredToken), null);
  } finally {
    if (previous === undefined) delete process.env.AUTH_SECRET;
    else process.env.AUTH_SECRET = previous;
  }
});

test('usuário não administrador não recebe privilégio pelo nome da função', () => {
  const previous = process.env.AUTH_SECRET;
  process.env.AUTH_SECRET = 'test-only-secret-with-at-least-32-characters';
  try {
    const user = signToken({ id: 'operator-test', email: 'operator@example.invalid', name: 'Operador', role: 'Administrador', workshop: 'oficina-teste', isAdmin: false, permissions: ['os:read'] });
    const decoded = verifyToken(user.token);
    assert.equal(decoded?.isAdmin, false);
    assert.equal(hasPermission(decoded, 'os:write'), false);
    assert.equal(hasPermission(decoded, 'os:read'), true);
  } finally {
    if (previous === undefined) delete process.env.AUTH_SECRET;
    else process.env.AUTH_SECRET = previous;
  }
});
