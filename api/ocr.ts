/**
 * POST /api/ocr — wrapper autenticado.
 * A rota pública é reescrita para /api/misc?r=ocr; este arquivo existe
 * apenas para não deixar uma cópia sem autenticação acessível.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAiSession } from './_lib/aiGuard.js';
import { ocrHandler } from './_lib/ocrHandler.js';

export const config = { maxDuration: 30 };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!(await requireAiSession(req, res, 60))) return;
  return ocrHandler(req, res);
}
