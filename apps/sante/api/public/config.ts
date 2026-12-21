import type { VercelRequest, VercelResponse } from '@vercel/node';
import { isPublicSignupEnabled } from '../_lib/auth.js';

export default function handler(_req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ signupEnabled: isPublicSignupEnabled });
}
