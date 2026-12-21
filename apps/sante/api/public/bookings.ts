import { createHash } from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSql } from '../_lib/db.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getClientIp(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  const firstForwarded = Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0];
  return (req.headers['x-real-ip'] || firstForwarded || req.socket.remoteAddress || 'unknown').toString().trim();
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  const contentLength = Number(req.headers['content-length'] || 0);
  if (contentLength > 8192) {
    return res.status(413).json({ error: 'Solicitação muito grande.' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body as Record<string, unknown> : {};
  // Campo-isca simples para reduzir envios automatizados.
  if (typeof body.website === 'string' && body.website.length > 0) {
    return res.status(202).json({ received: true });
  }

  const slug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : '';
  const professionalId = typeof body.professionalId === 'string' ? body.professionalId : '';
  const serviceId = typeof body.serviceId === 'string' ? body.serviceId : '';
  const startsAt = typeof body.startsAt === 'string' ? body.startsAt : '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : null;

  if (!/^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])$/.test(slug) ||
      !UUID_RE.test(professionalId) || !UUID_RE.test(serviceId) ||
      name.length < 2 || name.length > 120 ||
      phone.replace(/\D/g, '').length < 10 || phone.replace(/\D/g, '').length > 15 ||
      (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/.test(startsAt) ||
      !Number.isFinite(Date.parse(startsAt))) {
    return res.status(400).json({ error: 'Confira os dados do agendamento.' });
  }

  const startDate = new Date(startsAt);
  const now = Date.now();
  if (startDate.getTime() <= now || startDate.getTime() > now + 90 * 24 * 60 * 60 * 1000) {
    return res.status(400).json({ error: 'Escolha um horário dentro dos próximos 90 dias.' });
  }

  try {
    const sql = getSql();
    const ipHash = createHash('sha256').update(getClientIp(req)).digest('hex');
    const rate = await sql`SELECT consume_public_booking_attempt(decode(${ipHash}, 'hex')) AS allowed`;
    if (!rate[0]?.allowed) {
      return res.status(429).json({ error: 'Muitas tentativas. Aguarde um pouco e tente novamente.' });
    }

    const result = await sql`
      WITH created AS (
        SELECT create_public_appointment(
          ${slug},
          ${professionalId}::uuid,
          ${serviceId}::uuid,
          ${startDate.toISOString()}::timestamptz,
          ${name},
          ${phone},
          ${email}
        ) AS appointment_id
      )
      SELECT a.id AS appointment_id, a.status
      FROM created c
      JOIN appointments a ON a.id = c.appointment_id
    `;

    return res.status(201).json({
      appointmentId: result[0]?.appointment_id,
      status: result[0]?.status
    });
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === '23P01' || code === '23505' || code === 'P0001') {
      return res.status(409).json({ error: 'Esse horário não está mais disponível. Atualize a agenda e escolha outro.' });
    }
    if (code === '22023') {
      return res.status(400).json({ error: 'Os dados enviados não são válidos.' });
    }
    if (code === 'P0002') {
      return res.status(404).json({ error: 'Profissional, serviço ou estabelecimento não encontrado.' });
    }
    return res.status(500).json({ error: 'Não foi possível concluir o agendamento agora.' });
  }
}
