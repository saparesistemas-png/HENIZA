import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authFromRequest, hasPermission } from './_lib/authTokens.js';
import { addKnowledgeSource, createKnowledgeEntry, listKnowledge, reviewKnowledgeEntry } from './_lib/knowledge';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = authFromRequest(req);
  if (!user) return res.status(401).json({ ok: false, error: 'Autenticação necessária.' });

  try {
    if (req.method === 'GET') {
      if (!hasPermission(user, 'knowledge:read')) return res.status(403).json({ ok: false, error: 'Seu perfil não pode consultar a base técnica.' });
      const status = user.isAdmin && typeof req.query?.status === 'string'
        ? req.query.status
        : 'approved';
      return res.status(200).json({ ok: true, data: await listKnowledge(status) });
    }
    if (req.method === 'POST') {
      if (!hasPermission(user, 'knowledge:contribute')) return res.status(403).json({ ok: false, error: 'Seu perfil não pode contribuir com a base técnica.' });
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const title = typeof body.title === 'string' ? body.title.trim().slice(0, 180) : '';
      const content = typeof body.content === 'string' ? body.content.trim().slice(0, 12000) : '';
      if (!title || !content) return res.status(400).json({ ok: false, error: 'Título e conteúdo são obrigatórios.' });
      return res.status(201).json({
        ok: true,
        data: await createKnowledgeEntry({
          title,
          content,
          source_type: typeof body.source_type === 'string' ? body.source_type.slice(0, 80) : 'user_submission',
          source_url: typeof body.source_url === 'string' ? body.source_url.slice(0, 1000) : null,
          author_name: user.name,
          vehicle_make: typeof body.vehicle_make === 'string' ? body.vehicle_make.slice(0, 100) : null,
          vehicle_model: typeof body.vehicle_model === 'string' ? body.vehicle_model.slice(0, 100) : null,
          tags: Array.isArray(body.tags) ? body.tags.slice(0, 20).map((tag: unknown) => String(tag).slice(0, 40)) : [],
        }),
      });
    }
    if (req.method === 'PATCH') {
      if (!user.isAdmin) return res.status(403).json({ ok: false, error: 'Somente administradores podem revisar conteúdo.' });
      const { id, status, notes } = req.body ?? {};
      if (!id || !['approved', 'rejected'].includes(status)) return res.status(400).json({ ok: false, error: 'id e status válido são obrigatórios.' });
      return res.status(200).json({ ok: true, data: await reviewKnowledgeEntry(String(id), status, user.sub, typeof notes === 'string' ? notes.slice(0, 2000) : undefined) });
    }
    if (req.method === 'PUT') {
      if (!user.isAdmin) return res.status(403).json({ ok: false, error: 'Somente administradores podem adicionar fontes.' });
      const { knowledgeId, citation, ...source } = req.body ?? {};
      if (!knowledgeId || !citation) return res.status(400).json({ ok: false, error: 'knowledgeId e citation são obrigatórios.' });
      return res.status(201).json({ ok: true, data: await addKnowledgeSource({
        knowledgeId: String(knowledgeId),
        citation: String(citation).slice(0, 1000),
        url: typeof source.url === 'string' ? source.url.slice(0, 1000) : undefined,
        publisher: typeof source.publisher === 'string' ? source.publisher.slice(0, 160) : undefined,
        excerpt: typeof source.excerpt === 'string' ? source.excerpt.slice(0, 3000) : undefined,
        reliability: typeof source.reliability === 'string' ? source.reliability.slice(0, 40) : undefined,
      }) });
    }
    res.setHeader('Allow', 'GET, POST, PATCH, PUT');
    return res.status(405).json({ ok: false, error: 'Método não permitido.' });
  } catch (error) {
    console.error('[knowledge]', error);
    return res.status(500).json({ ok: false, error: 'Não foi possível acessar a base técnica.' });
  }
}
