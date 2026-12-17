/**
 * PDF leve gerado no aparelho (sem biblioteca): apostila ilustrada
 * do curso e certificado HENIZA EDUCA imprimível/compartilhável.
 * Ilustrações vetoriais próprias (diagramas das cenas do AVA).
 */
import type { CourseCertificate, CourseSchematic, FreeCourse } from './platform';
import { COURSE_SCENES, sceneForCourse } from '../components/courseScenes';
import { illustrationForSection, type CourseIllustrationSpec } from './courseIllustrations';

const enc = (s: string): Uint8Array => {
  const clean = s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/—|–/g, '-')
    .replace(/•/g, '-').replace(/→/g, '->').replace(/×/g, 'x').replace(/≥/g, '>=').replace(/✓/g, 'ok')
    .replace(/[^\x00-\xFF]/g, '?');
  const out = new Uint8Array(clean.length);
  for (let i = 0; i < clean.length; i++) out[i] = clean.charCodeAt(i) & 0xff;
  return out;
};
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

export type PdfArt = { bytes: Uint8Array; width: number; height: number };

function buildPdf(pageW: number, pageH: number, pages: string[][], art?: PdfArt | PdfArt[], sharedOps?: string[]): Uint8Array {
  const arts: PdfArt[] = !art ? [] : Array.isArray(art) ? art : [art];
  const objects: Uint8Array[] = [];
  const add = (body: string | Uint8Array) =>
    objects.push(typeof body === 'string' ? enc(body) : body);
  // 1 catálogo, 2 páginas, 3-6 fontes, 7.. artes, marca compartilhada, página+conteúdo
  const base = 7 + arts.length + (sharedOps ? 1 : 0);
  const pageIds = pages.map((_, i) => base + i * 2);
  add('<< /Type /Catalog /Pages 2 0 R >>');
  add(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>');
  for (const a of arts) {
    const head = enc(`<< /Type /XObject /Subtype /Image /Width ${a.width} /Height ${a.height} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${a.bytes.length} >>\nstream\n`);
    const tail = enc('\nendstream');
    const body = new Uint8Array(head.length + a.bytes.length + tail.length);
    body.set(head); body.set(a.bytes, head.length); body.set(tail, head.length + a.bytes.length);
    add(body);
  }
  if (sharedOps) {
    // Marca d'água tecnológica como Form XObject único, referenciado
    // em todas as páginas: riqueza visual sem repetir os comandos.
    const stream = enc(sharedOps.join('\n'));
    const head = enc(`<< /Type /XObject /Subtype /Form /BBox [0 0 ${pageW} ${pageH}] ` +
      `/Resources << /ExtGState << /GS05 << /Type /ExtGState /ca 0.05 /CA 0.05 >> /GS35 << /Type /ExtGState /ca 0.35 /CA 0.35 >> /GS55 << /Type /ExtGState /ca 0.55 /CA 0.55 >> /GS80 << /Type /ExtGState /ca 0.8 /CA 0.8 >> /GS100 << /Type /ExtGState /ca 1 /CA 1 >> >> >> /Length ${stream.length} >>\nstream\n`);
    const tail = enc('\nendstream');
    const body = new Uint8Array(head.length + stream.length + tail.length);
    body.set(head); body.set(stream, head.length); body.set(tail, head.length + stream.length);
    add(body);
  }
  const xobjects = [
    ...arts.map((_, ai) => `/Im${ai + 1} ${7 + ai} 0 R`),
    ...(sharedOps ? [`/Wm ${7 + arts.length} 0 R`] : []),
  ];
  pages.forEach((ops, i) => {
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R /F4 6 0 R >> /ExtGState << /GS05 << /Type /ExtGState /ca 0.05 /CA 0.05 >> /GS08 << /Type /ExtGState /ca 0.08 /CA 0.08 >> /GS12 << /Type /ExtGState /ca 0.12 /CA 0.12 >> /GS18 << /Type /ExtGState /ca 0.18 /CA 0.18 >> /GS35 << /Type /ExtGState /ca 0.35 /CA 0.35 >> /GS55 << /Type /ExtGState /ca 0.55 /CA 0.55 >> /GS80 << /Type /ExtGState /ca 0.8 /CA 0.8 >> /GS100 << /Type /ExtGState /ca 1 /CA 1 >> >>${xobjects.length ? ` /XObject << ${xobjects.join(' ')} >>` : ''} >> /Contents ${base + 1 + i * 2} 0 R >>`);
    const stream = enc(ops.join('\n'));
    const head = enc(`<< /Length ${stream.length} >>\nstream\n`);
    const tail = enc('\nendstream');
    const body = new Uint8Array(head.length + stream.length + tail.length);
    body.set(head); body.set(stream, head.length); body.set(tail, head.length + stream.length);
    add(body);
  });
  const chunks: Uint8Array[] = [enc('%PDF-1.4\n')];
  let offset = chunks[0].length;
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(offset);
    const head = enc(`${i + 1} 0 obj\n`);
    const tail = enc('\nendobj\n');
    chunks.push(head, body, tail);
    offset += head.length + body.length + tail.length;
  });
  const xrefAt = offset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) xref += `${String(off).padStart(10, '0')} 00000 n \n`;
  xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF`;
  chunks.push(enc(xref));
  const total = chunks.reduce((s, c) => s + c.length, 0);
  const out = new Uint8Array(total);
  let pos = 0;
  for (const c of chunks) { out.set(c, pos); pos += c.length; }
  return out;
}

const wrap = (text: string, maxChars: number): string[] => {
  const lines: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      if ((line + ' ' + word).trim().length > maxChars && line) { lines.push(line); line = word; }
      else line = (line + ' ' + word).trim();
    }
    if (line) lines.push(line);
  }
  return lines;
};

const fmt = (v: number) => Math.round(v * 10) / 10;
class Page {
  ops: string[] = [];
  y = 56;
  constructor(public w = 595, public h = 842) {}
  private Y(yTop: number) { return this.h - yTop; }
  text(s: string, x: number, yTop: number, size = 11, bold = false, rgb = '0.1 0.12 0.1') {
    this.ops.push(`${rgb} rg BT /${bold ? 'F2' : 'F1'} ${size} Tf ${fmt(x)} ${fmt(this.Y(yTop))} Td (${esc(s)}) Tj ET`);
  }
  center(s: string, yTop: number, size = 11, bold = false, rgb = '0.1 0.12 0.1') {
    const width = s.length * size * (bold ? 0.58 : 0.52);
    this.text(s, Math.max(24, (this.w - width) / 2), yTop, size, bold, rgb);
  }
  /** Texto serifado de diploma (Times), com espaçamento entre letras opcional. */
  serif(s: string, x: number, yTop: number, size = 12, bold = false, rgb = '0.1 0.12 0.1', spacing = 0) {
    this.ops.push(`${rgb} rg BT /${bold ? 'F4' : 'F3'} ${size} Tf ${fmt(spacing)} Tc ${fmt(x)} ${fmt(this.Y(yTop))} Td (${esc(s)}) Tj ET`);
  }
  serifWidth(s: string, size: number, bold = false, spacing = 0) {
    return s.length * (size * (bold ? 0.52 : 0.48) + spacing);
  }
  centerSerif(s: string, yTop: number, size = 12, bold = false, rgb = '0.1 0.12 0.1', spacing = 0) {
    const width = this.serifWidth(s, size, bold, spacing);
    this.serif(s, Math.max(24, (this.w - width) / 2), yTop, size, bold, rgb, spacing);
  }
  rect(x: number, yTop: number, w: number, h: number, fill: string, stroke?: string) {
    this.ops.push(`${fill} rg ${fmt(x)} ${fmt(this.Y(yTop + h))} ${fmt(w)} ${fmt(h)} re f`);
    if (stroke) this.ops.push(`${stroke} RG 1.2 w ${fmt(x)} ${fmt(this.Y(yTop + h))} ${fmt(w)} ${fmt(h)} re S`);
  }
  line(x1: number, y1: number, x2: number, y2: number, rgb = '0.7 0.75 0.7', width = 0.8) {
    this.ops.push(`${rgb} RG ${fmt(width)} w ${fmt(x1)} ${fmt(this.Y(y1))} m ${fmt(x2)} ${fmt(this.Y(y2))} l S`);
  }
  circle(cx: number, cyTop: number, r: number, fill: string) {
    const cy = this.Y(cyTop); const k = r * 0.5523;
    const f = fmt;
    this.ops.push(`${fill} rg ${f(cx + r)} ${f(cy)} m ${f(cx + r)} ${f(cy + k)} ${f(cx + k)} ${f(cy + r)} ${f(cx)} ${f(cy + r)} c ` +
      `${f(cx - k)} ${f(cy + r)} ${f(cx - r)} ${f(cy + k)} ${f(cx - r)} ${f(cy)} c ${f(cx - r)} ${f(cy - k)} ${f(cx - k)} ${f(cy - r)} ${f(cx)} ${f(cy - r)} c ` +
      `${f(cx + k)} ${f(cy - r)} ${f(cx + r)} ${f(cy - k)} ${f(cx + r)} ${f(cy)} c f`);
  }
  image(x: number, yTop: number, w: number, h: number, idx = 0) {
    this.ops.push(`q ${w} 0 0 ${h} ${x} ${this.Y(yTop + h)} cm /Im${idx + 1} Do Q`);
  }

  alpha(gs: string) { this.ops.push(`/${gs} gs`); }
  polygon(points: Array<[number, number]>, fill: string, stroke?: string, width = 1.2) {
    const pts = points.map(([x, y]) => `${fmt(x)} ${fmt(this.Y(y))}`);
    this.ops.push(`${fill} rg ${pts[0]} m ${pts.slice(1).map((pt) => `${pt} l`).join(' ')} h f`);
    if (stroke) this.ops.push(`${stroke} RG ${fmt(width)} w ${pts[0]} m ${pts.slice(1).map((pt) => `${pt} l`).join(' ')} h S`);
  }
  /**
   * H tecnológico tridimensional: ramos conectivos com malha de rede,
   * nós brilhando, trilhas de circuito, anéis orbitais com dados e
   * camadas de profundidade em gradiente neon. Na marca d'água tudo
   * fica a 95% de transparência (GS05), atrás do conteúdo.
   */
  branchH(cx: number, cy: number, scale: number, gs = 'GS100', faint = false, watermark = false) {
    const neon = faint ? '0.25 0.8 0.45' : '0.12 1 0.45';
    const cyan = faint ? '0.3 0.75 0.85' : '0 0.9 1';
    const mint = faint ? '0.55 0.95 0.7' : '0.55 1 0.75';
    const deep = faint ? '0.35 0.65 0.45' : '0.02 0.35 0.18';
    const face = faint ? '0.45 0.85 0.58' : '0.03 0.16 0.09';
    const tech = scale > 80; // detalhes ricos só no H grande (capa/marca/certificado)
    const detailGs = watermark ? gs : faint ? 'GS35' : 'GS55';
    const branches: Array<[[number, number], [number, number], [number, number]]> = [
      [[-0.42, -0.42], [-0.95, -0.78], [-1.45, -0.72]],
      [[-0.42, 0], [-1.02, -0.08], [-1.5, 0.22]],
      [[-0.42, 0.45], [-0.92, 0.82], [-1.38, 0.76]],
      [[0.42, -0.42], [0.95, -0.82], [1.48, -0.68]],
      [[0.42, 0], [1.04, 0.04], [1.52, -0.2]],
      [[0.42, 0.45], [0.9, 0.84], [1.4, 0.72]],
      [[0, -0.12], [-0.18, -0.9], [0.28, -1.28]],
      [[0, 0.12], [0.2, 0.92], [-0.24, 1.3]],
    ];
    const X = (v: number) => cx + v * scale;
    const Y = (v: number) => cy + v * scale;
    if (tech) {
      // Anéis orbitais tracejados com pontos de dados
      const ring = (rx: number, ry: number, angleDeg: number, rgb: string) => {
        const a = (angleDeg * Math.PI) / 180;
        const pt = (t: number): [number, number] => {
          const ex = Math.cos(t) * rx; const ey = Math.sin(t) * ry;
          return [X(ex * Math.cos(a) - ey * Math.sin(a)), Y(ex * Math.sin(a) + ey * Math.cos(a))];
        };
        this.alpha(detailGs);
        for (let i = 0; i < 60; i++) {
          if (i % 4 === 3) continue; // tracejado
          const [x1, y1] = pt((i / 60) * Math.PI * 2);
          const [x2, y2] = pt(((i + 1) / 60) * Math.PI * 2);
          this.line(x1, y1, x2, y2, rgb, Math.max(0.8, scale * 0.008));
        }
        this.alpha(gs);
        for (const t of [0.4, 1.7, 3.1, 4.4, 5.6]) {
          const [x, y] = pt(t);
          this.circle(x, y, Math.max(2, scale * 0.02), rgb);
          this.circle(x, y, Math.max(0.9, scale * 0.009), '0.92 1 0.95');
        }
      };
      ring(1.08, 0.4, -18, cyan);
      ring(0.98, 0.34, 24, neon);
      // Malha de rede ligando os nós dos ramos
      this.alpha(detailGs);
      const mids = branches.map((b) => b[1]);
      const ends = branches.map((b) => b[2]);
      for (let i = 0; i < mids.length; i++) {
        const [ax, ay] = mids[i]; const [bx, by] = mids[(i + 1) % mids.length];
        this.line(X(ax), Y(ay), X(bx), Y(by), cyan, Math.max(0.7, scale * 0.007));
        const [ex, ey] = ends[i];
        this.line(X(ex), Y(ey), X(bx), Y(by), neon, Math.max(0.6, scale * 0.006));
      }
      // Trilhas de circuito ortogonais saindo das hastes, com pads
      const traces: Array<Array<[number, number]>> = [
        [[-0.46, -0.3], [-0.78, -0.3], [-0.78, -0.55], [-1.12, -0.55]],
        [[-0.46, 0.28], [-0.72, 0.28], [-0.72, 0.58], [-1.05, 0.58]],
        [[0.46, -0.28], [0.76, -0.28], [0.76, -0.58], [1.1, -0.58]],
        [[0.46, 0.3], [0.7, 0.3], [0.7, 0.6], [1.02, 0.6]],
        [[-0.32, -0.58], [-0.32, -0.86], [-0.58, -0.86]],
        [[0.32, 0.58], [0.32, 0.88], [0.6, 0.88]],
        [[-0.32, 0.58], [-0.32, 0.82], [-0.62, 0.82]],
        [[0.32, -0.58], [0.32, -0.84], [0.64, -0.84]],
      ];
      const traceF = watermark ? 0.5 : 1;
      const compress = (v: number) => Math.sign(v) * (0.46 + Math.max(0, Math.abs(v) - 0.46) * traceF);
      traces.forEach((rawTrace, ti) => {
        const trace = rawTrace.map(([tx, ty]): [number, number] =>
          [Math.abs(tx) > 0.46 ? compress(tx) : tx, ty]);
        const rgb = ti % 2 ? cyan : neon;
        this.alpha(detailGs);
        for (let i = 0; i + 1 < trace.length; i++) {
          this.line(X(trace[i][0]), Y(trace[i][1]), X(trace[i + 1][0]), Y(trace[i + 1][1]), rgb, Math.max(0.9, scale * 0.011));
        }
        const [px, py] = trace[trace.length - 1];
        this.alpha(gs);
        if (ti % 3 === 0) {
          const r = Math.max(3, scale * 0.026);
          this.rect(X(px) - r, Y(py) - r, r * 2, r * 2, rgb);
          this.circle(X(px), Y(py), Math.max(1.2, scale * 0.011), '0.92 1 0.95');
        } else {
          this.circle(X(px), Y(py), Math.max(3, scale * 0.028), rgb);
          this.circle(X(px), Y(py), Math.max(1.4, scale * 0.013), faint ? '0.9 1 0.93' : DARK);
        }
      });
    }
    // Ramos conectivos com sub-ramos e nós brilhando (halo + núcleo)
    this.alpha(gs);
    for (const [[x1, y1], [x2, y2], [x3, y3]] of branches) {
      this.line(X(x1), Y(y1), X(x2), Y(y2), neon, Math.max(1, scale * 0.018));
      this.line(X(x2), Y(y2), X(x3), Y(y3), neon, Math.max(0.8, scale * 0.013));
      if (tech) {
        this.alpha(detailGs);
        const fx = x2 + (x3 - x2) * 0.45; const fy = y2 + (y3 - y2) * 0.45;
        this.line(X(fx), Y(fy), X(fx + (fy > 0 ? -0.16 : 0.16)), Y(fy + (fy > 0 ? 0.2 : -0.2)), cyan, Math.max(0.7, scale * 0.008));
        this.circle(X(fx + (fy > 0 ? -0.16 : 0.16)), Y(fy + (fy > 0 ? 0.2 : -0.2)), Math.max(1.8, scale * 0.018), cyan);
        this.circle(X(x2), Y(y2), Math.max(5, scale * 0.085), mint); // halo do nó
        this.alpha(gs);
      }
      this.circle(X(x2), Y(y2), Math.max(2.5, scale * 0.045), neon);
      this.circle(X(x2), Y(y2), Math.max(1.2, scale * 0.02), '0.92 1 0.95');
      this.circle(X(x3), Y(y3), Math.max(2, scale * 0.035), cyan);
      this.circle(X(x3), Y(y3), Math.max(0.9, scale * 0.016), faint ? '0.9 1 0.93' : DARK);
    }
    const shape: Array<[number, number]> = [
      [-0.46, -0.58], [-0.18, -0.58], [-0.18, -0.13], [0.18, -0.13], [0.18, -0.58],
      [0.46, -0.58], [0.46, 0.58], [0.18, 0.58], [0.18, 0.13], [-0.18, 0.13],
      [-0.18, 0.58], [-0.46, 0.58],
    ];
    const at = (dx: number, dy: number): Array<[number, number]> =>
      shape.map(([x, y]) => [X(x + dx), Y(y + dy)]);
    // Profundidade 3D: camadas extrudadas em gradiente (fundo -> frente)
    // Marca d'água: 95% de transparência em todas as camadas (GS05 = 5% opaco)
    const layers: Array<[number, number, string, string]> = tech
      ? [[0.22, -0.18, '0.02 0.22 0.3', watermark ? gs : 'GS35'],
         [0.16, -0.13, deep, watermark ? gs : faint ? 'GS35' : 'GS55'],
         [0.1, -0.08, '0.04 0.45 0.3', watermark ? gs : faint ? 'GS55' : 'GS80'],
         [0.05, -0.04, '0.06 0.6 0.38', watermark ? gs : 'GS80']]
      : [[0.16, -0.13, deep, watermark ? gs : faint ? 'GS35' : 'GS55'],
         [0.08, -0.065, deep, watermark ? gs : faint ? 'GS55' : 'GS80']];
    const depthF = tech ? Math.min(1, 150 / scale) : 1;
    for (const [dx, dy, fill, layerGs] of layers) {
      this.alpha(layerGs);
      this.polygon(at(dx * depthF, dy * depthF), fill, neon, Math.max(1, scale * 0.012));
    }
    this.alpha(gs);
    this.polygon(at(0, 0), face, neon, Math.max(1.4, scale * 0.02));
    if (tech) {
      // Núcleo interno menor e mais claro: gradiente dentro do H
      const inner = shape.map(([x, y]): [number, number] => [X(x * 0.8), Y(y * 0.86)]);
      this.alpha(detailGs);
      this.polygon(inner, mint, cyan, Math.max(0.8, scale * 0.009));
      // Circuito na barra central do H, com nós nas hastes
      this.alpha(gs);
      this.line(X(-0.32), Y(0), X(0.32), Y(0), cyan, Math.max(1, scale * 0.016));
      for (const nx of [-0.32, 0, 0.32]) {
        this.circle(X(nx), Y(0), Math.max(2.2, scale * 0.032), cyan);
        this.circle(X(nx), Y(0), Math.max(1, scale * 0.014), '0.92 1 0.95');
      }
    }
    // Brilho interno nas hastes
    this.alpha(detailGs);
    this.line(X(-0.36), Y(-0.48), X(-0.36), Y(0.48), neon, Math.max(1, scale * 0.025));
    this.line(X(0.36), Y(-0.48), X(0.36), Y(0.48), cyan, Math.max(1, scale * 0.025));
    this.line(X(-0.14), Y(0), X(0.14), Y(0), neon, Math.max(1, scale * 0.025));
    this.alpha('GS100');
  }
  para(s: string, x: number, maxChars: number, size = 11, leading = 15, bold = false, rgb = '0.15 0.17 0.15') {
    for (const line of wrap(s, maxChars)) { this.text(line, x, this.y, size, bold, rgb); this.y += leading; }
  }
}

const GREEN = '0 0.75 0.3';
export const formatHoursPdf = (h: number) =>
  `${String(Math.round(h * 10) / 10).replace('.', ',').replace(',0', '')}h`;
const DARK = '0.03 0.05 0.04';
const WHITE = '1 1 1';


const EDGE_RGB: Record<string, string> = {
  power: '1 0.42 0.34', ground: '0.1 0.95 0.45', signal: '0.98 0.75 0.14',
  fluid: '0.22 0.74 0.97', mech: '0.65 0.55 0.98',
};

/** Página de esquema (elétrico/mecânico) + legenda numerada, na apostila. */
function schematicPages(schematic: CourseSchematic): Page[] {
  const pages: Page[] = [];
  const p = new Page();
  p.rect(0, 0, 595, 842, DARK);
  p.rect(0, 0, 595, 10, GREEN);
  p.y = 58;
  p.para(schematic.title, 48, 44, 17, 22, true, WHITE); p.y += 4;
  p.para(schematic.subtitle, 48, 74, 11, 15, false, '0.8 0.85 0.8');
  const boxX = 48; const boxY = Math.max(p.y + 10, 150); const boxW = 499; const boxH = 310;
  p.rect(boxX, boxY, boxW, boxH, '0.04 0.07 0.06', GREEN);
  const X = (x: number) => boxX + (x / 1000) * boxW;
  const Y = (y: number) => boxY + (y / 620) * boxH;
  const byId = new Map(schematic.nodes.map((nd) => [nd.id, nd]));
  for (const ed of schematic.edges) {
    const a = byId.get(ed.from); const b = byId.get(ed.to);
    if (!a || !b) continue;
    p.line(X(a.x), Y(a.y), X(b.x), Y(b.y), EDGE_RGB[ed.kind] || '0.6 0.65 0.6', 1.8);
    p.circle(X(b.x), Y(b.y), 3, EDGE_RGB[ed.kind] || '0.6 0.65 0.6');
  }
  schematic.nodes.forEach((nd, i) => {
    const cx = X(nd.x); const cy = Y(nd.y); const w = 92; const h = 48;
    p.rect(cx - w / 2, cy - h / 2, w, h, '0.05 0.1 0.07', GREEN);
    const lines = wrap(nd.label, 17).slice(0, 3);
    lines.forEach((line, li) => {
      const width = line.length * 7.5 * 0.55;
      p.text(line, cx - width / 2, cy + 3 + li * 10 - (lines.length - 1) * 5, 7.5, true, WHITE);
    });
    p.circle(cx - w / 2, cy - h / 2, 9, GREEN);
    p.text(String(i + 1), cx - w / 2 - (i >= 9 ? 5 : 2.5), cy - h / 2 + 3.5, 8, true, DARK);
  });
  p.y = boxY + boxH + 30;
  p.para('Toque nos números na versão interativa do AVA (educa.heniza.com) para destacar o caminho de cada componente.', 48, 74, 10, 14, false, '0.8 0.85 0.8');
  p.y += 6;
  for (const [symbol, meaning] of schematic.symbols) {
    if (p.y > 730) break;
    p.para(`${symbol}: ${meaning}`, 48, 76, 9.5, 12.5, false, '0.85 0.9 0.85');
  }
  p.y += 4;
  if (p.y < 760) p.para(`Atenção: ${schematic.note}`, 48, 74, 9.5, 13, true, '0.98 0.8 0.4');
  pages.push(p);
  // Legenda numerada com ponto de medição
  let legend = new Page(); legend.y = 64;
  legend.text(`${schematic.title} - legenda`, 48, legend.y, 15, true); legend.y += 32;
  const flowLegend = (need = 70) => {
    if (legend.y > 842 - 70 - need) {
      pages.push(legend);
      legend = new Page(); legend.y = 64;
      legend.text(`${schematic.title} - legenda (continuação)`, 48, legend.y, 14, true);
      legend.y += 32;
    }
  };
  schematic.nodes.forEach((nd, i) => {
    flowLegend(96);
    legend.para(`${i + 1}. ${nd.label} - ${nd.fn}`, 48, 76, 10.5, 13, true);
    if (nd.measure) {
      legend.para(`Onde medir: ${nd.measure.where}. Esperado: ${nd.measure.expected}.`, 64, 74, 9.5, 12);
      legend.para(`Alto: ${nd.measure.high} Baixo: ${nd.measure.low} Zero: ${nd.measure.zero}`, 64, 74, 9.5, 12);
      legend.para(`Próximo passo: ${nd.measure.next}`, 64, 74, 9.5, 12, true, '0 0.45 0.2');
    }
    legend.para(`Teste/sintoma: ${nd.check} Dica: ${nd.tip}`, 64, 74, 9.5, 12);
    legend.y += 5;
  });
  pages.push(legend);
  return pages;
}

function jpegDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) { offset++; continue; }
    const markerByte = bytes[offset + 1];
    const length = (bytes[offset + 2] << 8) + bytes[offset + 3];
    if (length < 2) return null;
    if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(markerByte)) {
      return {
        height: (bytes[offset + 5] << 8) + bytes[offset + 6],
        width: (bytes[offset + 7] << 8) + bytes[offset + 8],
      };
    }
    offset += 2 + length;
  }
  return null;
}

export function buildApostilaPdf(
  course: FreeCourse,
  artInput?: Uint8Array | Record<string, Uint8Array | PdfArt>,
): Uint8Array {
  const rawArtMap: Record<string, Uint8Array | PdfArt> = !artInput ? {}
    : artInput instanceof Uint8Array ? { [sceneForCourse(course.id)]: artInput } : artInput;
  const artMap = new Map<string, PdfArt>();
  for (const [id, art] of Object.entries(rawArtMap)) {
    if (art instanceof Uint8Array) {
      const dims = jpegDimensions(art);
      artMap.set(id, {
        bytes: art,
        width: dims?.width || (id.startsWith('ilustracao-') ? 960 : 1280),
        height: dims?.height || (id.startsWith('ilustracao-') ? 600 : 800),
      });
    } else {
      const dims = jpegDimensions(art.bytes);
      artMap.set(id, dims ? { ...art, ...dims } : art);
    }
  }
  const sceneIds = [...new Set(course.modules.flatMap((m) =>
    m.lessons.map((l) => l.scene).filter(Boolean) as string[]))];
  const sectionIllustrations = course.modules.map((mod, mi) => {
    const hasScene = mod.lessons.some((l) => l.scene && COURSE_SCENES[l.scene]);
    return hasScene ? null : illustrationForSection(course.id, mod.title, mi);
  });
  const generatedIllustrations = sectionIllustrations.filter(Boolean) as CourseIllustrationSpec[];
  const schematicIds = [...new Set(course.modules.flatMap((m) =>
    m.lessons.flatMap((l) => (l.schematics || []).map((schematic) => schematic.id))))];
  const illustrationTotal = generatedIllustrations.length + sceneIds.length + schematicIds.length;
  const isWorkshopCourse = course.id === 'diagnostico-automotivo-essencial' || sceneIds.length > 0 || schematicIds.length > 0;
  const artIndex = new Map<string, number>();
  const arts: PdfArt[] = [];
  for (const id of [...sceneIds, ...generatedIllustrations.map((spec) => spec.id)]) {
    const art = artMap.get(id);
    if (art) { artIndex.set(id, arts.length); arts.push(art); }
  }
  const pages: Page[] = [];
  // Capa: H grande com ramos de conexão em 3D translúcido
  const cover = new Page();
  cover.rect(0, 0, 595, 842, DARK);
  cover.rect(0, 0, 595, 12, GREEN);
  cover.rect(0, 830, 595, 12, GREEN);
  // H gigante de fundo, ramos até as bordas, bem translúcido
  cover.branchH(297, 421, 400, 'GS05', true, true);
  cover.branchH(92, 112, 42, 'GS18');
  cover.branchH(505, 726, 46, 'GS18');
  cover.center('H E N I Z A', 76, 25, true, WHITE);
  cover.center('HENIZA EDUCA', 104, 13, true, '0.2 1 0.5');
  cover.line(218, 120, 377, 120, GREEN, 2);
  cover.branchH(297, 292, 118, 'GS100');
  cover.center((course.category || 'Curso livre de aperfeiçoamento profissional').toUpperCase(), 478, 10, true, '0.8 0.85 0.8');
  cover.y = 522;
  for (const line of wrap(course.title, 27)) { cover.center(line, cover.y, 31, true, WHITE); cover.y += 39; }
  if (course.subtitle) {
    cover.y += 2;
    for (const line of wrap(course.subtitle, 52).slice(0, 2)) {
      cover.center(line, cover.y, 14, true, '0.2 1 0.5'); cover.y += 20;
    }
  }
  const lessonsTotal = course.modules.reduce((n, m) => n + m.lessons.length, 0);
  cover.center(`Apostila ilustrada  ·  ${illustrationTotal} ilustrações  ·  ${course.modules.length} seções  ·  ${lessonsTotal} lições`, 640, 11.5, true, WHITE);
  cover.center(`${formatHoursPdf(course.hours)} online certificadas${course.recommendedPracticeHours ? ` + até ${formatHoursPdf(course.recommendedPracticeHours)} prática recomendada` : ''}`, 660, 11.5, true, WHITE);
  cover.y = 684;
  for (const line of wrap(course.objective, 74).slice(0, 3)) { cover.center(line, cover.y, 10.5, false, '0.82 0.87 0.82'); cover.y += 16; }
  cover.center('Certificado HENIZA EDUCA após prova final aprovada (nota mínima 60).', 748, 10, false, '0.8 0.85 0.8');
  cover.center('Não é diploma técnico nem reconhecimento do MEC.', 766, 10, false, '0.8 0.85 0.8');
  cover.center('educa.heniza.com', 798, 12, true, '0.2 1 0.5');
  pages.push(cover);
  // Sumário (paginado: curso completo tem muitas seções)
  let toc = new Page(); toc.y = 70;
  toc.text('Sumário', 48, toc.y, 20, true); toc.y += 36;
  const tocFlow = (need: number) => {
    if (toc.y > 842 - 80 - need) {
      pages.push(toc);
      toc = new Page(); toc.y = 70;
      toc.text('Sumário (continuação)', 48, toc.y, 16, true); toc.y += 34;
    }
  };
  course.modules.forEach((mod, mi) => {
    tocFlow(60 + mod.lessons.length * 15);
    toc.para(`Seção ${mi + 1} - ${mod.title}`, 48, 70, 13, 18, true, '0 0.45 0.2');
    mod.lessons.forEach((l) => toc.para(`- ${l.title} (${l.minutes} min)`, 64, 72, 11, 15));
    toc.para(`Avaliação da seção ${mi + 1} (10 min): nota mínima 60 para avançar.`, 64, 72, 11, 18, true);
    toc.y += 8;
  });
  tocFlow(110);
  toc.para('Avaliação final (15 min): 10 questões, nota mínima 60, libera o certificado HENIZA EDUCA imprimível e compartilhável.', 48, 72, 11, 16, true);
  toc.y += 10;
  toc.para(`Para quem: ${course.audience}. Pré-requisito: ${course.prerequisite}.`, 48, 72, 11, 16);
  toc.para(`Ilustrações desta apostila: ${illustrationTotal} no total, pelo menos uma por seção${schematicIds.length ? `, incluindo ${schematicIds.length} esquemas técnicos com legenda` : ''}. Cada arte traz pontos numerados e legenda para estudar olhando.`, 48, 72, 11, 16, true);
  if (isWorkshopCourse) {
    toc.para('Especificação de modelo se confere sempre no manual do veículo.', 48, 72, 11, 16);
  }
  toc.para(`Carga online certificada: ${formatHoursPdf(course.hours)} de conteúdo e avaliações online. A prática guiada das lições (até ${formatHoursPdf(course.recommendedPracticeHours || 0)}) é recomendada e não é conferida pelo AVA, por isso não entra na carga certificada. Os tempos por lição no sumário somam leitura e prática recomendada.`, 48, 72, 11, 16, true);
  pages.push(toc);
  // Cenas ilustradas 3D: uma página por cena, na seção da lição
  const scenePages = (sceneId: string): Page[] => {
    const scene = COURSE_SCENES[sceneId];
    if (!scene) return [];
    const out: Page[] = [];
    const d = new Page(); d.y = 64;
    d.text('Lição ilustrada em 3D - peças, locais e etapas', 48, d.y, 18, true); d.y += 26;
    d.para(scene.title, 48, 72, 12, 16, true, '0 0.45 0.2');
    d.para('Render ilustrativo gerado para a HENIZA: identifica sistema, peça e etapa; especificação do modelo se confere no manual. Toque nos pontos na versão interativa do AVA.', 48, 74, 10, 13.5);
    const boxY = d.y + 6; const boxW = 460; const boxH = 288; const boxX = 48 + (499 - boxW) / 2;
    if (!artIndex.has(sceneId)) {
      throw new Error(`A ilustração "${scene.title}" não carregou. Conecte-se à internet e tente gerar a apostila de novo.`);
    }
    d.image(boxX, boxY, boxW, boxH, artIndex.get(sceneId));
    scene.parts.forEach((part, i) => {
      const x = boxX + (part.x / 100) * boxW;
      const y = boxY + (part.y / 100) * boxH;
      d.circle(x, y, 12, DARK);
      d.circle(x, y, 10.5, GREEN);
      d.text(String(i + 1), x - (i >= 9 ? 6 : 3), y + 4, 10, true, DARK);
    });
    d.y = boxY + boxH + 28;
    let legend = d;
    scene.parts.forEach((part, i) => {
      if (legend.y > 716) {
        out.push(legend);
        legend = new Page(); legend.y = 64;
        legend.text('Lição ilustrada em 3D - legenda (continuação)', 48, legend.y, 16, true); legend.y += 34;
      }
      legend.para(`${i + 1}. ${part.name} - ${part.where}. ${part.fn}.`, 48, 76, 10, 12.5, true);
      legend.para(`Dificuldade: ${part.difficulty} Dica: ${part.tip}`, 64, 74, 9.5, 12);
      legend.y += 3;
    });
    out.push(legend);
    return out;
  };
  // Ilustração didática original da seção (cursos sem cena 3D própria
  // e seções da oficina que ainda não tinham cena): arte embutida,
  // legenda que ensina e três pontos numerados para olhar.
  const illustrationPage = (
    spec: CourseIllustrationSpec, sectionIndex: number,
    mod: FreeCourse['modules'][number],
  ): Page => {
    if (!artIndex.has(spec.id)) {
      throw new Error(`A ilustração da seção ${sectionIndex + 1} ("${spec.title}") não carregou. Tente gerar a apostila de novo.`);
    }
    const page = new Page(); page.y = 64;
    page.rect(0, 0, 595, 10, GREEN);
    page.text(`Ilustração da seção ${sectionIndex + 1}`, 48, page.y, 13, true, '0 0.45 0.2'); page.y += 30;
    page.para(spec.title, 48, 58, 20, 25, true);
    page.y += 8;
    // Seção com muitas lições: arte menor para a lista caber na página
    // sem invadir o rodapé (caixa de estudo com altura do conteúdo).
    const lessonLines = mod.lessons.reduce(
      (n, lesson) => n + wrap(`- ${lesson.title} (${lesson.minutes} min)`, 70).length, 0);
    const compText = mod.intro?.competencias?.length
      ? `Ao final: ${mod.intro.competencias.slice(0, 3).join('; ')}.` : '';
    const studyH = 24 + lessonLines * 15
      + (compText ? 4 + wrap(compText, 70).length * 14.5 : 0) + 18;
    const restH = 34 + wrap(spec.caption, 74).length * 17 + 10 + 26
      + spec.points.length * 24 + 8 + studyH + 18 + 30;
    const boxX = 48; const boxY = page.y; const boxW = 499;
    const boxH = Math.max(200, Math.min(312, 772 - boxY - restH));
    page.image(boxX, boxY, boxW, boxH, artIndex.get(spec.id));
    page.y = boxY + boxH + 34;
    page.para(spec.caption, 48, 74, 12, 17, true, '0.12 0.2 0.14');
    page.y += 10;
    page.text('O que olhar, ponto a ponto', 48, page.y, 13, true, '0 0.45 0.2'); page.y += 26;
    spec.points.forEach((point, i) => {
      page.circle(62, page.y - 5, 13, GREEN);
      page.text(String(i + 1), 62 - (i >= 9 ? 6 : 3.5), page.y, 11, true, WHITE);
      page.para(point, 88, 68, 12, 16, true);
      page.y += 8;
    });
    page.y += 8;
    page.rect(48, page.y - 18, 499, studyH, '0.93 0.98 0.94', '0.55 0.8 0.62');
    page.y += 8;
    page.text('Nesta seção você vai estudar', 68, page.y, 13, true, '0 0.45 0.2'); page.y += 24;
    for (const lesson of mod.lessons) {
      page.para(`- ${lesson.title} (${lesson.minutes} min)`, 68, 70, 11, 15, true);
    }
    if (mod.intro?.competencias?.length) {
      page.y += 4;
      page.para(`Ao final: ${mod.intro.competencias.slice(0, 3).join('; ')}.`, 68, 70, 10.5, 14.5, false, '0.18 0.3 0.2');
    }
    page.y += 18;
    if (page.y < 758) {
      page.para('Arte original HENIZA EDUCA, feita para esta seção. Use os números da imagem junto com esta legenda antes de abrir as lições.', 48, 74, 10.5, 15, false, '0.35 0.42 0.36');
    }
    return page;
  };
  // Esquemas mecânicos/elétricos do curso (uma página por esquema)
  const seenSchematics = new Set<string>();
  for (const mod of course.modules) {
    for (const lesson of mod.lessons) {
      for (const schematic of lesson.schematics || []) {
        if (seenSchematics.has(schematic.id)) continue;
        seenSchematics.add(schematic.id);
        pages.push(...schematicPages(schematic));
      }
    }
  }
  // Lições (cena ilustrada uma vez por apostila: a mesma cena em
  // duas seções gerava página de lição duplicada no PDF)
  const seenScenePages = new Set<string>();
  course.modules.forEach((mod, mi) => {
    const head = new Page(); head.y = 90;
    head.rect(0, 0, 595, 10, GREEN);
    head.text(`Seção ${mi + 1}`, 48, head.y, 14, true, '0 0.45 0.2'); head.y += 34;
    head.para(mod.title, 48, 44, 22, 28, true);
    if (mod.intro) {
      const intro = mod.intro;
      let page = head;
      const flowIntro = (need = 60) => {
        if (page.y > 842 - 80 - need) {
          pages.push(page);
          page = new Page(); page.y = 64;
          page.rect(0, 0, 595, 10, GREEN);
          page.para(`Seção ${mi + 1} - perspectiva (continuação)`, 48, 70, 13, 18, true, '0 0.45 0.2');
          page.y += 8;
        }
      };
      const headIntro = (t: string) => { flowIntro(48); page.y += 8; page.text(t, 48, page.y, 12.5, true, '0 0.45 0.2'); page.y += 20; };
      const paraIntro = (t: string) => { flowIntro(44); page.para(t, 48, 74, 11, 15.5); page.y += 2; };
      headIntro(`Perspectiva desta seção${mod.introMinutes ? ` (leitura de ${mod.introMinutes} min)` : ''}`);
      paraIntro(intro.perspectiva);
      headIntro('Ao final, você vai saber');
      for (const c of intro.competencias) { flowIntro(36); page.para(`- ${c}`, 64, 72, 11, 15.5); }
      headIntro('Por que importa');
      paraIntro(intro.importancia);
      headIntro('Na cadeia: antes e depois');
      paraIntro(intro.fluxo);
      headIntro('Erro que esta seção evita');
      paraIntro(intro.erroEvita);
      headIntro('Como saber que aprendeu');
      paraIntro(intro.comoSaber);
      page.y += 10;
      flowIntro(44);
      page.para('Ao fim desta seção: avaliação com nota mínima 60 para avançar. Se não atingir, revise as lições indicadas e tente de novo.', 48, 70, 11, 16, true);
      pages.push(page);
    } else {
      head.para('Ao fim desta seção: avaliação com nota mínima 60 para avançar. Se não atingir, revise as lições indicadas e tente de novo.', 48, 70, 11, 16);
      pages.push(head);
    }
    const generated = sectionIllustrations[mi];
    if (generated) pages.push(illustrationPage(generated, mi, mod));
    for (const sceneId of [...new Set(mod.lessons.map((l) => l.scene).filter(Boolean) as string[])]) {
      if (seenScenePages.has(sceneId)) continue;
      seenScenePages.add(sceneId);
      pages.push(...scenePages(sceneId));
    }
    for (const lesson of mod.lessons) {
      let p = new Page(); p.y = 64;
      const flow = (need = 60) => {
        if (p.y > 842 - 70 - need) { pages.push(p); p = new Page(); p.y = 64; }
      };
      const head2 = (t: string) => { flow(44); p.y += 6; p.text(t, 48, p.y, 12.5, true, '0 0.45 0.2'); p.y += 19; };
      const para = (t: string, bold = false, rgb?: string) => {
        for (const line of wrap(t, 78)) { flow(20); p.text(line, 48, p.y, 11, bold, rgb); p.y += 15.5; }
        p.y += 4;
      };
      const box = (t: string, fill: string, stroke: string, rgb: string) => {
        const lines = wrap(t, 72);
        flow(lines.length * 14 + 26);
        p.rect(48, p.y - 14, 499, lines.length * 14 + 20, fill, stroke);
        const y0 = p.y; p.y += 2;
        for (const line of lines) { p.text(line, 60, p.y, 10.5, true, rgb); p.y += 14; }
        p.y = y0 + lines.length * 14 + 24;
      };
      para(lesson.title, true);
      p.text(`${lesson.minutes} min (leitura ${lesson.readingMinutes ?? '-'} + prática ${lesson.practiceMinutes ?? '-'}${lesson.schematicMinutes ? ` + esquema ${lesson.schematicMinutes}` : ''}${lesson.sceneMinutes ? ` + cena 3D ${lesson.sceneMinutes}` : ''}) - Seção ${mi + 1}: ${mod.title}`, 48, p.y, 10, false, '0.4 0.45 0.4'); p.y += 28;
      for (const b of lesson.body) para(b);
      const d = lesson.deep;
      if (d) {
        head2(isWorkshopCourse ? 'O cliente diz -> o que significa' : 'Situação real -> o que significa');
        for (const [client, tech] of d.symptoms) para(`"${client}" -> ${tech}`);
        head2(isWorkshopCourse ? 'Causas prováveis - barata primeiro' : 'Causas prováveis - simples primeiro');
        d.causes.forEach((c, i) => para(`${i + 1}. ${c}`));
        box(`${isWorkshopCourse ? 'NÃO TROQUE DE CARA' : 'NÃO PULE ESTA ETAPA'}: ${d.dontSwap}`, '1 0.92 0.92', '0.85 0.3 0.3', '0.55 0.1 0.1');
        head2(isWorkshopCourse ? 'Teste passo a passo: sintoma -> teste -> decisão' : 'Prática passo a passo: observar -> fazer -> conferir');
        d.tests.forEach(([test, expected, decision], i) => {
          para(`${i + 1}. ${isWorkshopCourse ? 'Teste' : 'Passo'}: ${test}`, true);
          para(`   Esperado: ${expected}`);
          para(`   ${isWorkshopCourse ? 'Se não bater' : 'Se não sair como esperado'}: ${decision}`);
        });
        head2('Erros comuns e retrabalho');
        for (const m of d.mistakes) para(`- ${m}`);
        head2('Ferramentas');
        for (const t of d.tools) para(`- ${t}`);
        box(`SEGURANÇA: ${d.safety.join(' ')}`, '1 0.96 0.85', '0.9 0.7 0.2', '0.45 0.3 0.05');
        head2(isWorkshopCourse ? 'Caso de bancada' : 'Caso prático');
        para(d.caseStudy);
        box(`PRÁTICA GUIADA (${d.practiceMinutes} min): ${d.practice}`, '0.9 1 0.93', GREEN, '0 0.4 0.18');
        head2('Glossário rápido');
        for (const [term, meaning] of d.glossary) para(`${term}: ${meaning}`);
        box(`RESUMO DE 1 MINUTO: ${d.summary}`, '0.88 0.98 0.9', GREEN, '0.05 0.3 0.12');
      }
      for (const schematic of lesson.schematics || []) {
        box(`ESQUEMA INTERATIVO: ${schematic.title}. Estude a página do esquema nesta apostila e toque nos pontos no AVA: cada numero mostra onde medir, valor esperado e próximo passo. ${schematic.note}`,
          '0.9 0.96 1', '0.22 0.74 0.97', '0.05 0.3 0.5');
      }
      if (lesson.difficulty) box(`Dificuldade comum: ${lesson.difficulty}`, '1 0.96 0.85', '0.9 0.7 0.2', '0.45 0.3 0.05');
      if (lesson.tip) box(`${isWorkshopCourse ? 'Dica de bancada' : 'Dica prática'}: ${lesson.tip}`, '0.9 1 0.93', GREEN, '0 0.4 0.18');
      head2('Checklist da lição');
      for (const item of lesson.checklist) para(`[ ] ${item}`);
      flow(120);
      head2('Anotações');
      for (let i = 0; i < 4 && p.y < 780; i++) { p.line(48, p.y, 547, p.y); p.y += 26; }
      pages.push(p);
    }
  });
  const end = new Page(); end.y = 90;
  end.text('Avaliação final e certificado', 48, end.y, 20, true); end.y += 36;
  end.para('Concluídas as aulas e aprovadas todas as seções (nota mínima 60 em cada), a prova final de 10 questões libera, com nota mínima 60, o certificado HENIZA EDUCA imprimível e compartilhável, com código verificável em educa.heniza.com.', 48, 74, 12, 18);
  end.y += 12;
  end.para('Curso livre de aperfeiçoamento profissional: certificado de conclusão online, não é diploma tecnico nem reconhecimento do MEC. Prática guiada evidenciada e autoavaliada, não supervisionada, não entra na carga certificada.', 48, 74, 11, 16, true);
  pages.push(end);
  // Marca d'água: H tecnológico gigante cobrindo a folha toda, ramos
  // até as bordas, 95% de transparência (GS05), atrás do conteúdo.
  // Vai como XObject compartilhado: um desenho só para o PDF inteiro.
  const wm = new Page();
  wm.branchH(297, 421, 460, 'GS05', true, true);
  // Rodapé e numeração (menos capa)
  pages.forEach((p, i) => {
    if (i === 0) return;
    // Páginas escuras (esquema): marca depois do fundo, antes do conteúdo
    const darkBg = p.ops[0]?.includes(`${DARK} rg 0 0 595 842 re f`);
    if (darkBg) p.ops.splice(2, 0, '/Wm Do');
    else p.ops.unshift('/Wm Do');
    p.line(48, 806, 547, 806);
    p.text(`HENIZA EDUCA · ${course.title}`, 48, 824, 9, false, '0.45 0.5 0.45');
    p.text(`${i + 1} / ${pages.length}`, 510, 824, 9, false, '0.45 0.5 0.45');
  });
  return buildPdf(595, 842, pages.map((p) => p.ops), arts, wm.ops);
}

export type CertificateSignature = { name?: string; role?: string };

/**
 * Quem assina o certificado. Configurável sem mexer no fluxo:
 * VITE_EDUCA_CERT_SIGNER_NAME / VITE_EDUCA_CERT_SIGNER_ROLE na Vercel.
 * Sem configuração, o certificado sai assinado pela casa
 * ("HENIZA EDUCA · Responsável pela formação"), sem inventar pessoa.
 */
export const CERTIFICATE_SIGNATURE: CertificateSignature = {
  name: (import.meta as any).env?.VITE_EDUCA_CERT_SIGNER_NAME || '',
  role: (import.meta as any).env?.VITE_EDUCA_CERT_SIGNER_ROLE || '',
};

export function buildCertificatePdf(
  cert: CourseCertificate,
  studentName: string,
  options?: { signature?: CertificateSignature; hArt?: PdfArt; bgArt?: PdfArt; track?: string },
): Uint8Array {
  const signature = options?.signature ?? CERTIFICATE_SIGNATURE;
  const track = options?.track || trackForCertificate(cert.courseId);
  const issued = new Date(cert.issuedAt).toLocaleDateString('pt-BR',
    { day: 'numeric', month: 'long', year: 'numeric' });
  const verifyUrl = `educa.heniza.com/?certificado=${cert.code}`;
  const p = new Page(842, 595);
  const GOLD = '0.92 0.78 0.45';
  const GOLD_DIM = '0.78 0.62 0.3';
  const CREAM = '0.98 0.94 0.85';
  const MUTED = '0.85 0.88 0.8';
  const bg = options?.bgArt ?? options?.hArt;
  // Visual aprovado pelo Natan: diploma clássico, fundo verde
  // tecnológico sem robô, H do logo no nome, ramos nas laterais e
  // selo inferior, sem logo/medalhao no topo, página preenchida.
  if (bg) {
    p.image(0, 0, 842, 595, 0);
  } else {
    // Sem a arte de fundo, o certificado sai mesmo assim no mesmo tom.
    p.rect(0, 0, 842, 595, '0.01 0.16 0.09');
    p.ops.push(`${GOLD_DIM} RG 2 w 18 ${595 - 577} 806 559 re S`);
    p.ops.push(`${GOLD} RG 0.8 w 30 ${595 - 565} 782 535 re S`);
    p.branchH(185, 96, 34, 'GS100');
  }
  // Nome da instituição: H do logo (na arte) + letras grandes
  p.serif('ENIZA EDUCA', 248, 118, 47, true, CREAM, 7);
  p.centerSerif('FORMAÇÃO  ·  TECNOLOGIA  ·  OFICINA', 152, 12.5, true, GOLD, 4);
  const rule = (y: number) => {
    p.line(118, y, 398, y, GOLD_DIM, 1);
    p.line(444, y, 724, y, GOLD_DIM, 1);
    p.polygon([[421, y - 5], [428, y], [421, y + 5], [414, y]], GOLD);
  };
  rule(172);
  p.centerSerif('Certificado de Conclusão', 218, 40, true, GOLD);
  rule(240);
  p.centerSerif('Conferimos este certificado a', 270, 14, false, MUTED);
  const name = (studentName || cert.name || 'Aluno').trim();
  const nameSize = name.length > 36 ? 26 : name.length > 28 ? 32 : 40;
  p.centerSerif(name, 314, nameSize, true, GOLD);
  p.centerSerif('pela conclusão, com aproveitamento, do curso', 342, 14, false, MUTED);
  let y = 374;
  for (const line of wrap(cert.courseTitle, 52).slice(0, 2)) {
    p.centerSerif(line, y, 20, true, CREAM); y += 26;
  }
  // Trilha, carga e data em três colunas, como no modelo aprovado
  const hoursText = formatHoursPdf(cert.hours).replace(/h$/, cert.hours === 1 ? ' hora' : ' horas');
  const cols: Array<[string, string]> = [
    ['TRILHA', track],
    ['CARGA ONLINE CERTIFICADA', hoursText],
    ['DATA DE CONCLUSÃO', issued],
  ];
  const colY = Math.max(y + 16, 424);
  cols.forEach(([label, value], i) => {
    const cx = 196 + i * 225;
    if (i > 0) p.line(cx - 112, colY - 4, cx - 112, colY + 34, GOLD_DIM, 1);
    const labelW = label.length * (10 * 0.58 + 1.5);
    p.ops.push(`${GOLD} rg BT /F2 10 Tf 1.5 Tc ${fmt(cx - labelW / 2)} ${fmt(595 - colY)} Td (${esc(label)}) Tj ET`);
    const valueSize = value.length > 24 ? 13 : 16;
    const valueW = p.serifWidth(value, valueSize, true);
    p.serif(value, cx - valueW / 2, colY + 28, valueSize, true, CREAM);
  });
  // Assinatura configurável (sem pessoa inventada), à esquerda
  p.line(104, 516, 310, 516, GOLD_DIM, 1);
  const signer = signature.name?.trim() || 'HENIZA EDUCA';
  p.serif(signer, 207 - p.serifWidth(signer, 14, true) / 2, 536, 14, true, CREAM);
  const role = signature.role?.trim() || 'Responsável pela formação';
  p.serif(role, 207 - p.serifWidth(role, 11.5) / 2, 554, 11.5, false, MUTED);
  // Código de verificação, à direita do selo inferior (na arte)
  const codeCx = 640;
  const codeLabel = 'CÓDIGO DE VERIFICAÇÃO';
  const codeLabelW = codeLabel.length * (10 * 0.58 + 1.5);
  p.ops.push(`${GOLD} rg BT /F2 10 Tf 1.5 Tc ${fmt(codeCx - codeLabelW / 2)} ${fmt(595 - 508)} Td (${esc(codeLabel)}) Tj ET`);
  p.serif(cert.code, codeCx - p.serifWidth(cert.code, 17, true) / 2, 534, 17, true, CREAM);
  p.serif(verifyUrl, codeCx - p.serifWidth(verifyUrl, 10.5) / 2, 554, 10.5, false, MUTED);
  const practiceHours = cert.practiceHours ?? (cert.courseId === 'diagnostico-automotivo-essencial' ? 14.8 : undefined);
  if (practiceHours) {
    p.centerSerif(
      cert.hours > 8
        ? 'Carga registrada na emissão; a prática guiada é evidenciada e autoavaliada, não supervisionada.'
        : `Mais até ${formatHoursPdf(practiceHours)} de prática guiada evidenciada e autoavaliada, não supervisionada pelo AVA e fora da carga certificada.`,
      562, 9.5, false, MUTED);
  }
  p.centerSerif(
    'Curso livre de aperfeiçoamento profissional. A HENIZA EDUCA não é universidade formal, não emite diploma e não possui reconhecimento do MEC.',
    576, 8.5, false, MUTED);
  return buildPdf(842, 595, [p.ops], bg);
}

/** Trilha exibida no certificado, pelo curso concluído. */
function trackForCertificate(courseId: string): string {
  const id = (courseId || '').toLowerCase();
  if (id.includes('cult')) return 'Cult';
  if (id.includes('art')) return 'Art';
  if (id.includes('sante') || id.includes('saude')) return 'SANTÉ';
  if (id.includes('ia-tech')) return 'Tech · IA';
  return 'Tech · Oficina';
}

export function downloadPdf(bytes: Uint8Array, filename: string) {
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
