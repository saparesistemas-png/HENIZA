import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSql } from '../_lib/db.js';
import { hasSameOrigin, requireSession } from '../_lib/session.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!['POST', 'PATCH'].includes(req.method || '')) {
    res.setHeader('Allow', 'POST, PATCH');
    return res.status(405).json({ error: 'Método não permitido.' });
  }
  if (!hasSameOrigin(req)) return res.status(403).json({ error: 'Origem não autorizada.' });
  const session = await requireSession(req, res);
  if (!session) return;

  const body = req.body && typeof req.body === 'object' ? req.body as Record<string, unknown> : {};
  const establishmentId = typeof body.establishmentId === 'string' ? body.establishmentId : '';

  if (req.method === 'PATCH') {
    const appointmentId = typeof body.appointmentId === 'string' ? body.appointmentId : '';
    const action = body.action === 'cancel' || body.action === 'reschedule' ? body.action : '';
    const startsAt = typeof body.startsAt === 'string' ? body.startsAt : '';
    if (!UUID_RE.test(establishmentId) || !UUID_RE.test(appointmentId) || !action ||
        (action === 'reschedule' && (!DATE_RE.test(startsAt) || !Number.isFinite(Date.parse(startsAt))))) {
      return res.status(400).json({ error: 'Confira os dados da alteração.' });
    }
    try {
      const sql = getSql();
      const rows = await sql`
        SELECT manage_appointment_for_user(
          ${session.user.id}, ${establishmentId}::uuid, ${appointmentId}::uuid,
          ${action}, ${action === 'reschedule' ? new Date(startsAt).toISOString() : null}::timestamptz
        ) AS appointment
      `;
      return res.status(200).json(rows[0]?.appointment || {});
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === '23P01' || code === '23505' || code === 'P0001') return res.status(409).json({ error: 'O horário escolhido está indisponível ou bloqueado.' });
      if (code === '42501') return res.status(403).json({ error: 'Você não tem permissão para alterar este atendimento.' });
      if (code === '22023') return res.status(400).json({ error: 'Este atendimento não pode ser alterado ou os dados são inválidos.' });
      if (code === 'P0002') return res.status(404).json({ error: 'Atendimento não encontrado.' });
      return res.status(500).json({ error: 'Não foi possível alterar o atendimento.' });
    }
  }

  const professionalId = typeof body.professionalId === 'string' ? body.professionalId : '';
  const serviceId = typeof body.serviceId === 'string' ? body.serviceId : '';
  const startsAt = typeof body.startsAt === 'string' ? body.startsAt : '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : null;
  if (!UUID_RE.test(establishmentId) || !UUID_RE.test(professionalId) || !UUID_RE.test(serviceId) ||
      !DATE_RE.test(startsAt) || !Number.isFinite(Date.parse(startsAt)) ||
      name.length < 2 || name.length > 120 ||
      phone.replace(/\D/g, '').length < 10 || phone.replace(/\D/g, '').length > 15 ||
      (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))) {
    return res.status(400).json({ error: 'Confira os dados do atendimento.' });
  }
  const startDate = new Date(startsAt);
  if (startDate.getTime() <= Date.now() || startDate.getTime() > Date.now() + 90 * 24 * 60 * 60 * 1000) {
    return res.status(400).json({ error: 'Escolha um horário dentro dos próximos 90 dias.' });
  }
  try {
    const sql = getSql();
    const rows = await sql`
      SELECT create_staff_appointment_result(
        ${session.user.id}, ${establishmentId}::uuid, ${professionalId}::uuid,
        ${serviceId}::uuid, ${startDate.toISOString()}::timestamptz,
        ${name}, ${phone}, ${email}
      ) AS booking
    `;
    return res.status(201).json(rows[0]?.booking || {});
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === '23P01' || code === '23505' || code === 'P0001') return res.status(409).json({ error: 'Esse horário não está disponível. Atualize os horários e escolha outro.' });
    if (code === '42501') return res.status(403).json({ error: 'Você não tem acesso a este estabelecimento.' });
    if (code === '22023') return res.status(400).json({ error: 'Os dados do atendimento não são válidos.' });
    if (code === 'P0002') return res.status(404).json({ error: 'Profissional ou serviço não encontrado.' });
    return res.status(500).json({ error: 'Não foi possível salvar o atendimento.' });
  }
}
