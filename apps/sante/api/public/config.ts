import type { VercelRequest, VercelResponse } from '@vercel/node';

export default function handler(_req: VercelRequest, res: VercelResponse) {
  const signupEnabled =
    process.env.SANTE_PUBLIC_SIGNUP_ENABLED === 'true' &&
    Boolean(process.env.SMTP_HOST && process.env.EMAIL_FROM);
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ signupEnabled });
}
