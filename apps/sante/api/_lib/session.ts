import type { VercelRequest, VercelResponse } from '@vercel/node';
import { auth } from './auth.js';

export function requestHeaders(req: VercelRequest) {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) headers.set(key, value.join(', '));
    else if (value) headers.set(key, value);
  }
  return headers;
}

export async function requireSession(req: VercelRequest, res: VercelResponse) {
  const session = await auth.api.getSession({ headers: requestHeaders(req) });
  if (!session) {
    res.status(401).json({ error: 'Faça login para continuar.' });
    return null;
  }
  return session;
}

export function hasSameOrigin(req: VercelRequest) {
  const origin = req.headers.origin;
  if (!origin) return false;

  try {
    const originUrl = new URL(origin);
    const host = req.headers.host;
    return Boolean(host && originUrl.host.toLowerCase() === host.toLowerCase());
  } catch {
    return false;
  }
}
