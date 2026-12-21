import { betterAuth } from 'better-auth';
import { Pool } from 'pg';
import nodemailer from 'nodemailer';

const connectionString = process.env.DATABASE_URL;
const secret = process.env.BETTER_AUTH_SECRET;
const vercelOrigin = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined;
const baseURL = process.env.VERCEL_ENV === 'preview' && vercelOrigin
  ? vercelOrigin
  : process.env.BETTER_AUTH_URL || vercelOrigin || 'http://localhost:3000';

if (!connectionString) throw new Error('DATABASE_URL não configurada.');
if (!secret || secret.length < 32) throw new Error('BETTER_AUTH_SECRET precisa ter ao menos 32 caracteres.');

const pool = new Pool({
  connectionString,
  max: 2,
  idleTimeoutMillis: 5_000,
  connectionTimeoutMillis: 5_000,
});

const signupEnabled =
  process.env.SANTE_PUBLIC_SIGNUP_ENABLED === 'true' &&
  Boolean(process.env.SMTP_HOST && process.env.EMAIL_FROM);

async function sendEmail(to: string, subject: string, text: string) {
  const host = process.env.SMTP_HOST;
  const from = process.env.EMAIL_FROM;
  if (!host || !from) throw new Error('SMTP não configurado; envio de e-mail indisponível.');

  const port = Number(process.env.SMTP_PORT || 587);
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD || '' }
      : undefined,
  });

  await transporter.sendMail({ from, to, subject, text });
}

export const isPublicSignupEnabled = signupEnabled;

export const auth = betterAuth({
  appName: 'SANTÉ',
  baseURL,
  secret,
  database: pool,
  trustedOrigins: [baseURL],
  user: { modelName: 'auth_user' },
  session: { modelName: 'auth_session', expiresIn: 60 * 60 * 24 * 14, updateAge: 60 * 60 * 24 },
  account: { modelName: 'auth_account' },
  verification: { modelName: 'auth_verification' },
  emailAndPassword: {
    enabled: true,
    disableSignUp: !signupEnabled,
    requireEmailVerification: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail(
        user.email,
        'Redefinição de senha — SANTÉ',
        `Olá, ${user.name}. Para criar uma nova senha, acesse: ${url}\n\nSe você não solicitou esta alteração, ignore esta mensagem.`,
      );
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60,
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail(
        user.email,
        'Confirme seu e-mail — SANTÉ',
        `Olá, ${user.name}. Confirme seu endereço de e-mail acessando: ${url}\n\nO link expira em uma hora.`,
      );
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 10,
  },
  advanced: {
    database: { validateSchema: true },
  },
});
