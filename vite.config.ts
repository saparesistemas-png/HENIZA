import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

/**
 * Fotos da home e da EDUCA vivem no repo como SVG com JPEG embutido
 * em base64 (o push pelo conector não sobe binário). Rede corporativa
 * recusa esse formato e o navegador mostra só o texto alternativo —
 * foi o que o Tael viu no notebook da Localiza em 2026-12-19.
 * Este plugin extrai o JPEG de dentro e publica `.jpg` de verdade:
 * no build, converte os arquivos em dist/; no dev/preview, serve o
 * `.jpg` pedido a partir do `.svg` correspondente em public/.
 */
const JPEG_SVG_DIRS = ['home', 'covers', 'cursos'];

function jpegFromSvg(svg: string): Buffer | null {
  const match = svg.match(/data:image\/jpeg;base64,([A-Za-z0-9+/=]+)/);
  if (!match) return null;
  const bytes = Buffer.from(match[1], 'base64');
  return bytes.length > 4000 && bytes[0] === 0xff && bytes[1] === 0xd8 ? bytes : null;
}

function jpegAssets(): Plugin {
  const serveJpeg = (root: string) => (req: any, res: any, next: any) => {
    const url = decodeURIComponent((req.url || '').split('?')[0]);
    const match = url.match(new RegExp(`^/(${JPEG_SVG_DIRS.join('|')})/([\\w-]+)\\.jpg$`));
    if (!match) return next();
    const svgPath = path.join(root, 'public', match[1], `${match[2]}.svg`);
    if (!fs.existsSync(svgPath)) return next();
    const jpeg = jpegFromSvg(fs.readFileSync(svgPath, 'utf8'));
    if (!jpeg) return next();
    res.setHeader('Content-Type', 'image/jpeg');
    res.end(jpeg);
  };
  return {
    name: 'heniza-jpeg-assets',
    configureServer(server) {
      server.middlewares.use(serveJpeg(server.config.root));
    },
    configurePreviewServer(server) {
      server.middlewares.use(serveJpeg(server.config.root));
    },
    closeBundle() {
      const dist = path.resolve(__dirname, 'dist');
      for (const dir of JPEG_SVG_DIRS) {
        const dirPath = path.join(dist, dir);
        if (!fs.existsSync(dirPath)) continue;
        for (const file of fs.readdirSync(dirPath)) {
          if (!file.endsWith('.svg')) continue;
          const svgPath = path.join(dirPath, file);
          const jpeg = jpegFromSvg(fs.readFileSync(svgPath, 'utf8'));
          if (!jpeg) continue; // SVG vetorial de verdade (ex.: bancada) fica
          fs.writeFileSync(svgPath.replace(/\.svg$/, '.jpg'), jpeg);
          fs.unlinkSync(svgPath);
        }
      }
    },
  };
}


/**
 * Meta por superficie no HTML servido (auditoria 2026-12-21): buscador e
 * previa de WhatsApp/X/Facebook nao rodam JS, entao cada filha/rota de
 * venda precisa de title/description/OG/canonical proprios ja no HTML.
 * Gera dist/meta/<slug>.html a partir do index.html final (mesmo bundle
 * da SPA); o middleware.ts entrega a variante certa por host/rota.
 */
const META_SURFACES: Record<string, { title: string; description: string; url: string }> = {
  tech: {
    title: 'HENIZA Tech — OficIA e tecnologia | tech.heniza.com',
    description: 'HENIZA Tech: OficIA, a plataforma da oficina que prova antes de trocar a peça. Teste grátis de 7 dias aberto, sem cartão e sem mensalidade.',
    url: 'https://tech.heniza.com/',
  },
  cult: {
    title: 'HENIZA Cult — música e livros | cult.heniza.com',
    description: 'HENIZA Cult: Sonora, álbuns e livros. Música e literatura da HENIZA Holding.',
    url: 'https://cult.heniza.com/',
  },
  art: {
    title: 'HENIZA Art — artesanato | Art.heniza.com',
    description: 'HENIZA Art (Art.heniza.com): artesanato em desenvolvimento, com cursos na HENIZA EDUCA. Catálogo ainda não lançado.',
    url: 'https://Art.heniza.com/',
  },
  sante: {
    title: 'SANTÉ — Tecnologia em prol da saúde | sante.heniza.com',
    description: 'SANTÉ (sante.heniza.com): tecnologia em prol da saúde, em desenvolvimento, com curso de gestão na HENIZA EDUCA.',
    url: 'https://sante.heniza.com/',
  },
  educa: {
    title: 'HENIZA EDUCA — cursos livres | educa.heniza.com',
    description: 'HENIZA EDUCA: cursos livres completos das trilhas Tech, Cult, Art e SANTÉ, com certificado de conclusão ao final.',
    url: 'https://educa.heniza.com/',
  },
  'turma-fundadora': {
    title: 'OficIA | Gestão & Operação — curso completo por R$ 97 | HENIZA EDUCA',
    description: 'OficIA | Gestão & Operação: curso livre complementar para sua empresa mecânica. 57 lições, apostila ilustrada e certificado verificável, 12 meses de acesso, R$ 97 no Pix, garantia de 7 dias.',
    url: 'https://educa.heniza.com/turma-fundadora',
  },
  'curso-de-mecanico': {
    title: 'Curso de mecânico online — mecânica e elétrica automotiva | HENIZA EDUCA',
    description: 'Curso de mecânica automotiva online: trilha OficIA | Mecânica - Elétrica & Tecnologias aplicadas, diagnóstico com prova, scanner, freios, suspensão, motor e câmbio. Curso livre com certificado verificável, R$ 97 para os primeiros 100 alunos.',
    url: 'https://educa.heniza.com/curso-de-mecanico',
  },
  introducoes: {
    title: 'Introduções gratuitas dos cursos | HENIZA EDUCA',
    description: 'Conheça grátis, sem login, as introduções dos 15 cursos livres da HENIZA EDUCA: Tech, Cult, Art e SANTÉ.',
    url: 'https://educa.heniza.com/introducoes',
  },
  oficia: {
    title: 'OficIA — a oficina que prova antes de trocar | oficia.heniza.com',
    description: 'OficIA: recepção, diagnóstico com prova, orçamento aprovado pelo cliente e entrega registrada. Teste grátis de 7 dias aberto para oficinas, sem cartão e sem mensalidade.',
    url: 'https://oficia.heniza.com/',
  },
  universidade: {
    title: 'Universidade OficIA — curso livre completo | universidade.heniza.com',
    description: 'Universidade OficIA: curso livre complementar da recepção à entrega para a sua empresa mecânica, com certificado de conclusão.',
    url: 'https://universidade.heniza.com/',
  },
};

function metaSurfaces(): Plugin {
  return {
    name: 'heniza-meta-surfaces',
    closeBundle() {
      const dist = path.resolve(__dirname, 'dist');
      const indexPath = path.join(dist, 'index.html');
      if (!fs.existsSync(indexPath)) return;
      const base = fs.readFileSync(indexPath, 'utf8');
      const outDir = path.join(dist, 'meta');
      fs.mkdirSync(outDir, { recursive: true });
      const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
      for (const [slug, meta] of Object.entries(META_SURFACES)) {
        let html = base;
        html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(meta.title)}</title>`);
        html = html.replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(meta.description)}$2`);
        html = html.replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(meta.title)}$2`);
        html = html.replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(meta.description)}$2`);
        html = html.replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${meta.url}$2`);
        html = html.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${meta.url}$2`);
        html = html.replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${esc(meta.title)}$2`);
        html = html.replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${esc(meta.description)}$2`);
        fs.writeFileSync(path.join(outDir, `${slug}.html`), html);
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), jpegAssets(), metaSurfaces()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
