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
    description: 'HENIZA Cult: álbuns e livros de Tael Strong, Rádio HENIZA e cursos de música na HENIZA EDUCA.',
    url: 'https://cult.heniza.com/',
  },
  art: {
    title: 'HENIZA Art — artesanato | Art.heniza.com',
    description: 'HENIZA Art: pintura, fotografia, bordado e crochê, com cursos livres na HENIZA EDUCA.',
    url: 'https://art.heniza.com/',
  },
  sante: {
    title: 'HENIZA Santé — sistema para clínicas e consultórios | sante.heniza.com',
    description: 'HENIZA Santé: agenda, fichas e página própria para clínicas e consultórios, com cursos por profissão na HENIZA EDUCA.',
    url: 'https://sante.heniza.com/',
  },
  educa: {
    title: 'HENIZA EDUCA — cursos livres | educa.heniza.com',
    description: 'HENIZA EDUCA: cursos livres por segmento — oficina mecânica, inteligência artificial, música, arte e saúde — com introdução gratuita e certificado verificável.',
    url: 'https://educa.heniza.com/',
  },
  'turma-fundadora': {
    title: 'OficIA — técnica R$ 97, gestão R$ 97, completa R$ 179 | HENIZA EDUCA',
    description: 'OficIA em três opções promocionais: técnica R$ 97 (primeiros 100), gestão sem técnica R$ 97 (regular R$ 162) e completa R$ 179 (regular R$ 259). Curso livre, certificado verificável, 12 meses, garantia de 7 dias.',
    url: 'https://educa.heniza.com/turma-fundadora',
  },
  'curso-de-mecanico': {
    title: 'Curso de mecânico online — mecânica e elétrica automotiva | HENIZA EDUCA',
    description: 'Curso de mecânica automotiva online: trilha OficIA | Mecânica - Elétrica & Tecnologias aplicadas, diagnóstico com prova, scanner, freios, suspensão, motor e câmbio. Curso livre com certificado verificável, Técnica R$ 97 para os primeiros 100 alunos, completa promocional R$ 179.',
    url: 'https://educa.heniza.com/curso-de-mecanico',
  },
  cursos: {
    title: 'Cursos livres HENIZA EDUCA — Tech, Cult, Art e SANTÉ',
    description: 'Cursos livres HENIZA EDUCA separados por segmento: mecânico, gestor de oficina, IA, música, arte e saúde. Introdução gratuita e certificado verificável.',
    url: 'https://educa.heniza.com/cursos',
  },
  'introducoes-diagnostico-automotivo-essencial': {
    title: 'OficIA | Gestão & Operação — introdução gratuita | HENIZA EDUCA',
    description: 'Introdução gratuita do curso OficIA | Gestão & Operação na HENIZA EDUCA. Aperfeiçoar quem já trabalha ou está entrando na oficina no método HENIZA: receber, diagnosticar com prova,',
    url: 'https://educa.heniza.com/introducoes/diagnostico-automotivo-essencial',
  },
  'introducoes-musica-cult-da-ideia-ao-lancamento': {
    title: 'Música Cult — da ideia ao lançamento — introdução gratuita | HENIZA EDUCA',
    description: 'Introdução gratuita do curso Música Cult — da ideia ao lançamento na HENIZA EDUCA. Formar quem cria música de verdade assumindo a base da Teoria Musical Cult: ideia e intenção, mel',
    url: 'https://educa.heniza.com/introducoes/musica-cult-da-ideia-ao-lancamento',
  },
  'introducoes-pintura-art-do-olhar-a-obra': {
    title: 'Pintura Art — do olhar à obra — introdução gratuita | HENIZA EDUCA',
    description: 'Introdução gratuita do curso Pintura Art — do olhar à obra na HENIZA EDUCA. Formar quem pinta de verdade com custo baixo: olhar e desenho, materiais baratos com segurança, cor, luz',
    url: 'https://educa.heniza.com/introducoes/pintura-art-do-olhar-a-obra',
  },
  'introducoes-fotografia-art-do-olhar-ao-portfolio': {
    title: 'Fotografia Art — do olhar ao portfólio — introdução gratuita | HENIZA EDUCA',
    description: 'Introdução gratuita do curso Fotografia Art — do olhar ao portfólio na HENIZA EDUCA. Formar quem fotografa com intenção e vende com honestidade: olhar e composição, luz, celular e ',
    url: 'https://educa.heniza.com/introducoes/fotografia-art-do-olhar-ao-portfolio',
  },
  'introducoes-teoria-musical-cult-do-som-ao-arranjo': {
    title: 'Teoria Musical Cult — do som ao arranjo — introdução gratuita | HENIZA EDUCA',
    description: 'Introdução gratuita do curso Teoria Musical Cult — do som ao arranjo na HENIZA EDUCA. Formar ouvido e entendimento musical de verdade: som e notas, ritmo e compasso, intervalos, es',
    url: 'https://educa.heniza.com/introducoes/teoria-musical-cult-do-som-ao-arranjo',
  },
  'introducoes-bordado-art-do-risco-a-peca': {
    title: 'Bordado Art — do risco à peça — introdução gratuita | HENIZA EDUCA',
    description: 'Introdução gratuita do curso Bordado Art — do risco à peça na HENIZA EDUCA. Formar quem borda peça completa e vendável: material barato bem escolhido, risco original, pontos essenc',
    url: 'https://educa.heniza.com/introducoes/bordado-art-do-risco-a-peca',
  },
  'introducoes-croche-art-do-fio-a-peca': {
    title: 'Crochê Art — do fio à peça — introdução gratuita | HENIZA EDUCA',
    description: 'Introdução gratuita do curso Crochê Art — do fio à peça na HENIZA EDUCA. Formar quem faz crochê de verdade e vende com segurança: materiais e tensão, pontos base, leitura de receit',
    url: 'https://educa.heniza.com/introducoes/croche-art-do-fio-a-peca',
  },
  'introducoes-ia-tech-comecando-sem-mito': {
    title: 'IA Tech — começando sem mito — introdução gratuita | HENIZA EDUCA',
    description: 'Introdução gratuita do curso IA Tech — começando sem mito na HENIZA EDUCA. Dar o primeiro passo de verdade na inteligência artificial, em linguagem simples: o que a IA é sem mito, ',
    url: 'https://educa.heniza.com/introducoes/ia-tech-comecando-sem-mito',
  },
  'introducoes-ia-tech-do-prompt-ao-projeto': {
    title: 'IA Tech — do prompt ao projeto — introdução gratuita | HENIZA EDUCA',
    description: 'Introdução gratuita do curso IA Tech — do prompt ao projeto na HENIZA EDUCA. Levar quem já usa IA no básico a construir com método: prompts avançados e reutilizáveis, avaliação de ',
    url: 'https://educa.heniza.com/introducoes/ia-tech-do-prompt-ao-projeto',
  },
  'introducoes-ia-tech-arquitetura-e-governanca': {
    title: 'IA Tech — arquitetura e governança — introdução gratuita | HENIZA EDUCA',
    description: 'Introdução gratuita do curso IA Tech — arquitetura e governança na HENIZA EDUCA. Formar quem projeta e governa sistemas de IA de ponta a ponta: arquitetura em camadas, avaliação e ',
    url: 'https://educa.heniza.com/introducoes/ia-tech-arquitetura-e-governanca',
  },
  'introducoes-gestao-clinicas-estetica-sante-do-portao-ao-lixo': {
    title: 'Gestão para Clínicas de Estética SANTÉ — do portão ao lixo — introdução gratuita | HENIZA EDUCA',
    description: 'Introdução gratuita do curso Gestão para Clínicas de Estética SANTÉ — do portão ao lixo na HENIZA EDUCA. Curso base SANTÉ + trilhas por profissão: a base comum (agenda, ficha e ana',
    url: 'https://educa.heniza.com/introducoes/gestao-clinicas-estetica-sante-do-portao-ao-lixo',
  },
  'introducoes-violao-cult-da-madeira-ao-som': {
    title: 'Violão Cult — da madeira ao som — introdução gratuita | HENIZA EDUCA',
    description: 'Introdução gratuita do curso Violão Cult — da madeira ao som na HENIZA EDUCA. Formar quem toca violão conhecendo o instrumento da madeira ao som: madeiras e peças, nylon ou aço, en',
    url: 'https://educa.heniza.com/introducoes/violao-cult-da-madeira-ao-som',
  },
  'introducoes-cavaquinho-cult-da-madeira-a-roda': {
    title: 'Cavaquinho Cult — da madeira à roda — introdução gratuita | HENIZA EDUCA',
    description: 'Introdução gratuita do curso Cavaquinho Cult — da madeira à roda na HENIZA EDUCA. Formar quem toca cavaquinho da madeira à roda: madeiras e peças, afinação D-G-B-D, encordoamentos,',
    url: 'https://educa.heniza.com/introducoes/cavaquinho-cult-da-madeira-a-roda',
  },
  'introducoes-piano-cult-da-madeira-ao-som': {
    title: 'Piano Cult — da madeira ao som — introdução gratuita | HENIZA EDUCA',
    description: 'Introdução gratuita do curso Piano Cult — da madeira ao som na HENIZA EDUCA. Formar quem toca piano conhecendo o instrumento da madeira ao som: tampo e cordas, anatomia, acústico o',
    url: 'https://educa.heniza.com/introducoes/piano-cult-da-madeira-ao-som',
  },
  'introducoes-viola-caipira-cult-da-madeira-ao-som': {
    title: 'Viola Caipira Cult — da madeira ao som — introdução gratuita | HENIZA EDUCA',
    description: 'Introdução gratuita do curso Viola Caipira Cult — da madeira ao som na HENIZA EDUCA. Formar quem toca viola caipira da madeira ao som, com todas as afinações num curso só: madeiras',
    url: 'https://educa.heniza.com/introducoes/viola-caipira-cult-da-madeira-ao-som',
  },
  'cursos-segmento-oficina-mecanico': {
    title: 'Curso para mecânico — mecânica e elétrica automotiva | HENIZA EDUCA',
    description: 'Curso livre para mecânico: diagnóstico com prova, elétrica, scanner, freios, suspensão, motor e câmbio. Introdução gratuita e certificado verificável.',
    url: 'https://educa.heniza.com/cursos?segmento=oficina-mecanico',
  },
  'cursos-segmento-oficina-gestor-recepcao': {
    title: 'Curso para dono, gestor e recepção de oficina | HENIZA EDUCA',
    description: 'Curso livre de gestão e operação de oficina: recepção, orçamento, aprovação, execução, entrega e finanças. Certificado verificável.',
    url: 'https://educa.heniza.com/cursos?segmento=oficina-gestor-recepcao',
  },
  'cursos-segmento-ia': {
    title: 'Cursos de inteligência artificial online | HENIZA EDUCA',
    description: 'Cursos livres de IA: começando sem mito, do prompt ao projeto e arquitetura e governança. Introdução gratuita e certificado verificável.',
    url: 'https://educa.heniza.com/cursos?segmento=ia',
  },
  'cursos-segmento-musica': {
    title: 'Cursos de música online — teoria e instrumentos | HENIZA EDUCA',
    description: 'Cursos livres de música: teoria, violão, cavaquinho, piano e viola caipira. Introdução gratuita e certificado verificável.',
    url: 'https://educa.heniza.com/cursos?segmento=musica',
  },
  'cursos-segmento-arte': {
    title: 'Cursos de arte online — pintura, fotografia, bordado e crochê | HENIZA EDUCA',
    description: 'Cursos livres de arte visual e manual: pintura, fotografia, bordado e crochê. Introdução gratuita e certificado verificável.',
    url: 'https://educa.heniza.com/cursos?segmento=arte',
  },
  'cursos-segmento-sante': {
    title: 'Curso de gestão para clínicas de estética | HENIZA EDUCA',
    description: 'Gestão para clínicas de estética por profissão, em revisão de profissional da área. Introdução gratuita na HENIZA EDUCA.',
    url: 'https://educa.heniza.com/cursos?segmento=sante',
  },
  empresa: {
    title: 'Portal da empresa — cadastre a demanda de formação | HENIZA EDUCA',
    description: 'Empresa: cadastre grátis a demanda de formação e competências da sua equipe na HENIZA EDUCA. Demanda privada, verificada pela HENIZA antes de qualquer conexão — sem vaga pública nem promessa de contratação.',
    url: 'https://educa.heniza.com/empresa',
  },
  introducoes: {
    title: 'Introduções gratuitas dos cursos | HENIZA EDUCA',
    description: 'Conheça grátis, sem cadastro, as introduções dos cursos livres HENIZA EDUCA por segmento: oficina, IA, música, arte e saúde.',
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
        const jsonLd = {
          '@context': 'https://schema.org',
          '@type': slug === 'curso-de-mecanico' || slug === 'turma-fundadora' ? 'Course' : 'WebPage',
          name: meta.title,
          description: meta.description,
          url: meta.url,
          inLanguage: 'pt-BR',
          provider: { '@type': 'Organization', name: 'HENIZA EDUCA', url: 'https://educa.heniza.com/' },
        };
        html = html.replace('</head>', `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script></head>`);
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
