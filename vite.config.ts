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

export default defineConfig({
  plugins: [react(), tailwindcss(), jpegAssets()],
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
