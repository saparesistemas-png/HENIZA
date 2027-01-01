/**
 * Meta por superfície no HTML servido (auditoria 2026-12-21).
 * Buscador e prévia de WhatsApp/X/Facebook não rodam JS: sem isto, toda
 * filha e a página de venda do curso OficIA apareciam como a Holding.
 * O build gera dist/meta/<slug>.html (mesma SPA, title/OG próprios);
 * este middleware só entrega a variante certa nas rotas públicas abaixo.
 * Login, API e demais rotas não passam por aqui (matcher fechado).
 */
const HOST_SURFACE: Record<string, string> = {
  'tech.heniza.com': 'tech',
  'cult.heniza.com': 'cult',
  'art.heniza.com': 'art',
  'sante.heniza.com': 'sante',
  'educa.heniza.com': 'educa',
  'oficia.heniza.com': 'oficia',
  'universidade.heniza.com': 'universidade',
};

const EDUCA_PATH_SURFACE: Record<string, string> = {
  '/turma-fundadora': 'turma-fundadora',
  '/introducoes': 'introducoes',
  '/curso-de-mecanico': 'curso-de-mecanico',
  '/cursos': 'cursos',
  '/empresa': 'empresa',
};

export const config = {
  matcher: ['/', '/turma-fundadora', '/introducoes', '/introducoes/:slug', '/curso-de-mecanico', '/cursos', '/empresa'],
};

export default async function middleware(req: Request): Promise<Response | undefined> {
  if (req.method !== 'GET' && req.method !== 'HEAD') return undefined;
  const url = new URL(req.url);
  const host = url.hostname.toLowerCase();
  let slug: string | undefined;
  if (url.pathname === '/') slug = HOST_SURFACE[host];
  else if (host === 'educa.heniza.com') {
    slug = EDUCA_PATH_SURFACE[url.pathname];
    const segmento = url.pathname === '/cursos' ? url.searchParams.get('segmento') : null;
    if (segmento && /^[a-z-]+$/.test(segmento)) slug = `cursos-segmento-${segmento}`;
    const intro = url.pathname.match(/^\/introducoes\/([a-z0-9-]+)\/?$/);
    if (!slug && intro) slug = `introducoes-${intro[1]}`;
  }
  if (!slug) return undefined;

  const target = new URL(`/meta/${slug}.html`, url.origin);
  const res = await fetch(target, { headers: { 'x-heniza-meta': slug } });
  if (!res.ok) return undefined;
  const html = await res.text();
  return new Response(req.method === 'HEAD' ? null : html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=0, must-revalidate',
    },
  });
}
