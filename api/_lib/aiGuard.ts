import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireWorkshopSession, type SessionContext } from './platformStore.js';

// Proteção dos endpoints de IA/operação: exige sessão válida, resolve a
// oficina no servidor (oficina suspensa é recusada, mesmo com sessão
// antiga) e limita o ritmo por usuário+IP (janela em memória da
// instância, best-effort em serverless) para ninguém consumir a cota
// do Gemini sem login.
const WINDOW_MS = 10 * 60 * 1000;
const hits = new Map<string, number[]>();

export async function requireAiSession(
  req: VercelRequest,
  res: VercelResponse,
  maxPerWindow: number,
  opts: { allowSuspended?: boolean; allowEducaStudent?: boolean } = {}
): Promise<SessionContext | null> {
  const session = await requireWorkshopSession(req, res, opts);
  if (!session) return null;
  const fwd = req.headers['x-forwarded-for'];
  const ip = (Array.isArray(fwd) ? fwd[0] : fwd || '').split(',')[0].trim() || 'unknown';
  const key = `${session.sub}|${ip}|${req.url || ''}`;
  const now = Date.now();
  const list = (hits.get(key) || []).filter((ts) => now - ts < WINDOW_MS);
  if (list.length >= maxPerWindow) {
    res.setHeader('Retry-After', String(Math.ceil(WINDOW_MS / 1000)));
    res.status(429).json({ ok: false, error: 'Muitas consultas à IA. Aguarde alguns minutos.' });
    return null;
  }
  list.push(now);
  hits.set(key, list);
  return session;
}
