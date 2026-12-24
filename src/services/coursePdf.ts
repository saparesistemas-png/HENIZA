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

/**
 * Larguras reais dos glifos (unidades/1000em, códigos 32-255) das
 * fontes base do PDF — Helvetica e Times, métricas padrão Adobe.
 * Sem isso, centralizar por estimativa desloca cada linha para um
 * lado (foi o desalinhamento da capa: até 55pt fora do centro).
 */
const FONT_WIDTHS: Record<string, number[]> = {
  helvetica: [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
    1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
    333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
    556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 556,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556,
    278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 552,
    400, 549, 333, 333, 333, 576, 537, 333, 333, 333, 365, 556, 834, 834, 834, 611,
    667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278,
    722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611,
    556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 549, 611, 556, 556, 556, 556, 500, 556, 500,
  ],
  helveticaBold: [
    278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
    975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
    333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
    611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584, 556,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556,
    278, 333, 556, 556, 556, 556, 280, 556, 333, 737, 370, 556, 584, 333, 737, 552,
    400, 549, 333, 333, 333, 576, 556, 333, 333, 333, 365, 556, 834, 834, 834, 611,
    722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278,
    722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611,
    556, 556, 556, 556, 556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278,
    611, 611, 611, 611, 611, 611, 611, 549, 611, 611, 611, 611, 611, 556, 611, 556,
  ],
  times: [
    250, 333, 408, 500, 500, 833, 778, 180, 333, 333, 500, 564, 250, 333, 250, 278,
    500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 278, 278, 564, 564, 564, 444,
    921, 722, 667, 667, 722, 611, 556, 722, 722, 333, 389, 722, 611, 889, 722, 722,
    556, 722, 667, 556, 611, 722, 722, 944, 722, 722, 611, 333, 278, 333, 469, 500,
    333, 444, 500, 444, 500, 444, 333, 500, 500, 278, 278, 500, 278, 778, 500, 500,
    500, 500, 333, 389, 278, 500, 500, 722, 500, 500, 444, 480, 200, 480, 541, 556,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556,
    250, 333, 500, 500, 500, 500, 200, 500, 333, 760, 276, 500, 564, 333, 760, 500,
    400, 549, 300, 300, 333, 576, 453, 333, 333, 300, 310, 500, 750, 750, 750, 444,
    722, 722, 722, 722, 722, 722, 889, 667, 611, 611, 611, 611, 333, 333, 333, 333,
    722, 722, 722, 722, 722, 722, 722, 564, 722, 722, 722, 722, 722, 722, 556, 500,
    444, 444, 444, 444, 444, 444, 667, 444, 444, 444, 444, 444, 278, 278, 278, 278,
    500, 500, 500, 500, 500, 500, 500, 549, 500, 500, 500, 500, 500, 500, 500, 500,
  ],
  timesBold: [
    250, 333, 555, 500, 500, 1000, 833, 278, 333, 333, 500, 570, 250, 333, 250, 278,
    500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 333, 333, 570, 570, 570, 500,
    930, 722, 667, 722, 722, 667, 611, 778, 778, 389, 500, 778, 667, 944, 722, 778,
    611, 778, 722, 556, 667, 722, 722, 1000, 722, 722, 667, 333, 278, 333, 581, 500,
    333, 500, 556, 444, 556, 444, 333, 500, 556, 278, 333, 556, 278, 833, 556, 500,
    556, 556, 444, 389, 333, 556, 500, 722, 500, 500, 444, 394, 220, 394, 520, 556,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556,
    250, 333, 500, 500, 500, 500, 220, 500, 333, 747, 300, 500, 570, 333, 747, 500,
    400, 549, 300, 300, 333, 576, 540, 333, 333, 300, 330, 500, 750, 750, 750, 500,
    722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 389, 389, 389, 389,
    722, 722, 778, 778, 778, 778, 778, 570, 778, 722, 722, 722, 722, 722, 611, 556,
    500, 500, 500, 500, 500, 500, 722, 444, 444, 444, 444, 444, 278, 278, 278, 278,
    500, 556, 500, 500, 500, 500, 500, 549, 500, 556, 556, 556, 556, 500, 556, 500,
  ],
};

/** Largura visual do texto já normalizado como o enc() grava no PDF. */
function measureText(s: string, size: number, bold = false, serif = false, spacing = 0): number {
  const clean = s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/—|–/g, '-')
    .replace(/•/g, '-').replace(/→/g, '->').replace(/×/g, 'x').replace(/≥/g, '>=').replace(/✓/g, 'ok')
    .replace(/[^\x00-\xFF]/g, '?');
  const widths = FONT_WIDTHS[serif ? (bold ? 'timesBold' : 'times') : (bold ? 'helveticaBold' : 'helvetica')];
  let units = 0;
  for (const ch of clean) {
    const code = ch.charCodeAt(0);
    units += code >= 32 && code < 256 ? widths[code - 32] : 556;
  }
  // Tc espaça depois de cada glifo; visualmente o último não conta.
  return (units / 1000) * size + spacing * Math.max(0, clean.length - 1);
}

export type PdfArt = { bytes: Uint8Array; width: number; height: number };

export type PdfTag = { s: string; alt?: string };
export type PdfPageInput = { ops: string[]; tags: PdfTag[] };

/**
 * PDF marcado (acessível) gerado na origem: cada texto/imagem entra
 * com marked content (MCID) e a árvore de estrutura (títulos,
 * parágrafos, figuras com texto alternativo) é escrita aqui, sem
 * ferramenta externa nem servidor — o aluno baixa já acessível.
 * Não é PDF/UA certificado; é a marcação que leitores de tela usam
 * para navegar por títulos e ler na ordem.
 */
function buildPdf(pageW: number, pageH: number, pages: PdfPageInput[], art?: PdfArt | PdfArt[], sharedOps?: string[], title = 'HENIZA EDUCA'): Uint8Array {
  const arts: PdfArt[] = !art ? [] : Array.isArray(art) ? art : [art];
  const objects: Uint8Array[] = [];
  const add = (body: string | Uint8Array) =>
    objects.push(typeof body === 'string' ? enc(body) : body);
  // 1 catálogo, 2 páginas, 3-6 fontes, 7.. artes, marca compartilhada, página+conteúdo
  const base = 7 + arts.length + (sharedOps ? 1 : 0);
  const pageIds = pages.map((_, i) => base + i * 2);
  const structRootId = base + pages.length * 2;
  const docElemId = structRootId + 1;
  const elemBase = docElemId + 1;
  const totalTags = pages.reduce((n, pg) => n + pg.tags.length, 0);
  const parentTreeId = elemBase + totalTags;
  const infoId = parentTreeId + 1;
  add(`<< /Type /Catalog /Pages 2 0 R /MarkInfo << /Marked true >> /Lang (pt-BR) ` +
    `/StructTreeRoot ${structRootId} 0 R /ViewerPreferences << /DisplayDocTitle true >> >>`);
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
  pages.forEach(({ ops }, i) => {
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /StructParents ${i} /Tabs /S ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R /F4 6 0 R >> /ExtGState << /GS05 << /Type /ExtGState /ca 0.05 /CA 0.05 >> /GS08 << /Type /ExtGState /ca 0.08 /CA 0.08 >> /GS12 << /Type /ExtGState /ca 0.12 /CA 0.12 >> /GS15 << /Type /ExtGState /ca 0.15 /CA 0.15 >> /GS18 << /Type /ExtGState /ca 0.18 /CA 0.18 >> /GS35 << /Type /ExtGState /ca 0.35 /CA 0.35 >> /GS55 << /Type /ExtGState /ca 0.55 /CA 0.55 >> /GS80 << /Type /ExtGState /ca 0.8 /CA 0.8 >> /GS100 << /Type /ExtGState /ca 1 /CA 1 >> >>${xobjects.length ? ` /XObject << ${xobjects.join(' ')} >>` : ''} >> /Contents ${base + 1 + i * 2} 0 R >>`);
    const stream = enc(ops.join('\n'));
    const head = enc(`<< /Length ${stream.length} >>\nstream\n`);
    const tail = enc('\nendstream');
    const body = new Uint8Array(head.length + stream.length + tail.length);
    body.set(head); body.set(stream, head.length); body.set(tail, head.length + stream.length);
    add(body);
  });
  // Árvore de estrutura: Document -> elementos na ordem de leitura.
  add(`<< /Type /StructTreeRoot /K ${docElemId} 0 R /ParentTree ${parentTreeId} 0 R /ParentTreeNextKey ${pages.length} >>`);
  const elemIds: number[][] = [];
  let nextElem = elemBase;
  pages.forEach((pg) => { elemIds.push(pg.tags.map(() => nextElem++)); });
  add(`<< /Type /StructElem /S /Document /P ${structRootId} 0 R /K [${elemIds.flat().map((id) => `${id} 0 R`).join(' ')}] >>`);
  pages.forEach((pg, pi) => {
    pg.tags.forEach((tag, mcid) => {
      add(`<< /Type /StructElem /S /${tag.s} /P ${docElemId} 0 R /Pg ${pageIds[pi]} 0 R /K ${mcid}` +
        `${tag.alt ? ` /Alt (${esc(tag.alt)})` : ''} >>`);
    });
  });
  add(`<< /Nums [${pages.map((_, pi) => `${pi} [${elemIds[pi].map((id) => `${id} 0 R`).join(' ')}]`).join(' ')}] >>`);
  add(`<< /Title (${esc(title)}) /Author (HENIZA EDUCA) /Producer (HENIZA EDUCA) /Creator (HENIZA EDUCA) >>`);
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
  xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info ${infoId} 0 R >>\nstartxref\n${xrefAt}\n%%EOF`;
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
  tags: PdfTag[] = [];
  y = 56;
  constructor(public w = 595, public h = 842) {}
  private Y(yTop: number) { return this.h - yTop; }
  /** Envolve a operação em marked content; 'Artifact' = decorativo. */
  private mark(tag: string, op: string, alt?: string) {
    if (tag === 'Artifact') { this.ops.push(`/Artifact BMC ${op} EMC`); return; }
    const mcid = this.tags.length;
    this.tags.push({ s: tag, alt });
    this.ops.push(`/${tag} << /MCID ${mcid} >> BDC ${op} EMC`);
  }
  private autoTag(size: number, bold: boolean) {
    return size >= 26 ? 'H1' : size >= 16 ? 'H2' : bold && size >= 12 ? 'H3' : 'P';
  }
  text(s: string, x: number, yTop: number, size = 11, bold = false, rgb = '0.1 0.12 0.1', spacing = 0, tag?: string) {
    this.mark(tag ?? this.autoTag(size, bold),
      `${rgb} rg BT /${bold ? 'F2' : 'F1'} ${size} Tf ${fmt(spacing)} Tc ${fmt(x)} ${fmt(this.Y(yTop))} Td (${esc(s)}) Tj ET`);
  }
  center(s: string, yTop: number, size = 11, bold = false, rgb = '0.1 0.12 0.1', spacing = 0) {
    const width = measureText(s, size, bold, false, spacing);
    this.text(s, Math.max(24, (this.w - width) / 2), yTop, size, bold, rgb, spacing);
  }
  /** Texto serifado de diploma (Times), com espaçamento entre letras opcional. */
  serif(s: string, x: number, yTop: number, size = 12, bold = false, rgb = '0.1 0.12 0.1', spacing = 0) {
    this.mark(this.autoTag(size, bold),
      `${rgb} rg BT /${bold ? 'F4' : 'F3'} ${size} Tf ${fmt(spacing)} Tc ${fmt(x)} ${fmt(this.Y(yTop))} Td (${esc(s)}) Tj ET`);
  }
  serifWidth(s: string, size: number, bold = false, spacing = 0) {
    return measureText(s, size, bold, true, spacing);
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
  /** Sem alt = imagem decorativa (Artifact, leitor de tela ignora). */
  image(x: number, yTop: number, w: number, h: number, idx = 0, alt?: string) {
    this.mark(alt ? 'Figure' : 'Artifact', `q ${w} 0 0 ${h} ${x} ${this.Y(yTop + h)} cm /Im${idx + 1} Do Q`, alt);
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
   * camadas de profundidade em gradiente neon. Na marca d'água vira
   * silhueta única a 95% de transparência real (GS05, uma passada),
   * atrás do conteúdo — sem empilhar camadas que acumulam opacidade.
   */
  branchH(cx: number, cy: number, scale: number, gs = 'GS100', faint = false, watermark = false, spread = 1) {
    if (watermark) {
      // 95% de transparência DE VERDADE: silhueta única do H + ramos,
      // uma passada só a GS05 (5% opaco). Sem camadas 3D, anéis, malha
      // nem brilhos empilhados — era o empilhamento que virava mancha.
      const Xw = (v: number) => cx + v * scale;
      const Yw = (v: number) => cy + v * scale;
      this.alpha('GS05');
      const shapeW: Array<[number, number]> = [
        [-0.46, -0.58], [-0.18, -0.58], [-0.18, -0.13], [0.18, -0.13], [0.18, -0.58],
        [0.46, -0.58], [0.46, 0.58], [0.18, 0.58], [0.18, 0.13], [-0.18, 0.13],
        [-0.18, 0.58], [-0.46, 0.58],
      ];
      this.polygon(shapeW.map(([x, y]) => [Xw(x), Yw(y)] as [number, number]), '0.1 0.55 0.3');
      const branchesW: Array<[[number, number], [number, number]]> = [
        [[-0.42, -0.42], [-1.2, -0.75]], [[-0.42, 0], [-1.25, 0.05]],
        [[-0.42, 0.45], [-1.15, 0.78]], [[0.42, -0.42], [1.22, -0.7]],
        [[0.42, 0], [1.28, -0.05]], [[0.42, 0.45], [1.18, 0.75]],
        [[0, -0.12], [0.05, -1.05]], [[0, 0.12], [-0.05, 1.08]],
      ];
      for (const [[x1, y1], [x2, y2]] of branchesW) {
        this.line(Xw(x1), Yw(y1), Xw(x2), Yw(y2), '0.1 0.55 0.3', Math.max(1, scale * 0.014));
        this.circle(Xw(x2), Yw(y2), Math.max(2, scale * 0.03), '0.1 0.55 0.3');
      }
      this.alpha('GS100');
      return;
    }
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
    ].map((branch) => branch.map(([bx, by]): [number, number] =>
      // spread < 1 encurta os ramos laterais: no nome HENIZA o H fica
      // colado ao E sem os ramos cruzarem a letra seguinte.
      [Math.abs(bx) > 0.46 ? Math.sign(bx) * (0.46 + (Math.abs(bx) - 0.46) * spread) : bx, by],
    ) as [[number, number], [number, number], [number, number]]);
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
const GOLD = '0.92 0.78 0.45';
const GOLD_DIM = '0.72 0.56 0.26';
const CREAM = '0.98 0.94 0.85';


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
    : artInput instanceof Uint8Array ? { [sceneForCourse(course.id) || course.id]: artInput } : artInput;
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
  // Esquemático não é mais só de oficina (Cult/Art/Tech/SANTÉ nas ondas):
  // rótulo de bancada só para o curso de oficina de verdade.
  const isWorkshopCourse = course.id === 'diagnostico-automotivo-essencial' || sceneIds.length > 0;
  const isOficIA = course.id === 'diagnostico-automotivo-essencial';
  // Instrumentos Cult têm 12 seções e a final sorteia uma por seção.
  const finalQuestions = ['violao-cult-da-madeira-ao-som', 'cavaquinho-cult-da-madeira-a-roda', 'piano-cult-da-madeira-ao-som', 'viola-caipira-cult-da-madeira-ao-som'].includes(course.id) ? 12 : 10;
  if (isOficIA && !sceneIds.includes('motor')) sceneIds.unshift('motor');
  // A capa da apostila OficIA usa o motor aberto ao fundo; garante a
  // arte mesmo se nenhuma lição trouxer essa cena.
  if (isOficIA && !sceneIds.includes('motor-interno')) sceneIds.push('motor-interno');
  const artIndex = new Map<string, number>();
  const arts: PdfArt[] = [];
  for (const id of [...sceneIds, ...generatedIllustrations.map((spec) => spec.id)]) {
    const art = artMap.get(id);
    if (art) { artIndex.set(id, arts.length); arts.push(art); }
  }
  const pages: Page[] = [];
  // Capa: o H icônico gigante, protagonista tomando a capa inteira,
  // com os ramos de conexão tecnológicos — circuito e rede saindo
  // do H, sem ramos de louro dourados. HENIZA EDUCA e o título
  // ligado ao OficIA presentes sem competir, sem letrinha
  // (detalhe vai para a ficha).
  const cover = new Page();
  cover.rect(0, 0, 595, 842, '0.01 0.16 0.09');
  // Motor aberto ao fundo pegando a capa inteira, de ponta a ponta,
  // a 85% de transparência (15% de opacidade): presença sutil atrás
  // do H, sem competir com ele nem com as letras. A arte é 1280x800
  // (1,6:1) e a página é 595x842: para cobrir a página toda sem
  // distorcer, escala pela altura (842 x 1,6 = 1347 de largura) e
  // centraliza — o excedente lateral sai pelas bordas, sem faixa
  // vazia em cima nem embaixo.
  const coverMotorIdx = isOficIA ? artIndex.get('motor-interno') : undefined;
  if (coverMotorIdx !== undefined) {
    cover.alpha('GS15');
    cover.image(-376, 0, 1347, 842, coverMotorIdx);
    cover.alpha('GS100');
  }
  const frame = (m: number, w: number, rgb: string) => {
    cover.line(m, m, 595 - m, m, rgb, w);
    cover.line(m, 842 - m, 595 - m, 842 - m, rgb, w);
    cover.line(m, m, m, 842 - m, rgb, w);
    cover.line(595 - m, m, 595 - m, 842 - m, rgb, w);
  };
  const rule = (y: number, half = 150) => {
    cover.line(297 - half, y, 297 - 14, y, GOLD_DIM, 1);
    cover.line(297 + 14, y, 297 + half, y, GOLD_DIM, 1);
    cover.polygon([[297, y - 5], [304, y], [297, y + 5], [290, y]], GOLD);
  };
  // Nós de conexão nas laterais do H (sem ramos de louro dourados):
  // só rede e circuito abraçando o H.
  for (const side of [1, -1]) {
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      const theta = (-72 + t * 144) * (Math.PI / 180);
      const x = 297 + side * (202 + 20 * Math.cos(theta));
      const y = 388 + 252 * Math.sin(theta);
      if (i % 3 === 1) {
        cover.line(x, y, x + side * 26, y - 14, '0.12 1 0.45', 1.4);
        cover.circle(x + side * 30, y - 16, 4.5, '0.12 1 0.45');
        cover.circle(x + side * 30, y - 16, 2, '0.92 1 0.95');
      }
    }
  }
  // Rede de conexões saindo do H: linhas, nós e trilhas de circuito
  const nodes: Array<[number, number, number, number]> = [
    // [deX, deY, nóX, nóY]
    [205, 250, 108, 196], [205, 388, 92, 388], [205, 520, 112, 578],
    [390, 250, 488, 196], [390, 388, 504, 388], [390, 520, 484, 578],
    [240, 218, 196, 168], [355, 218, 402, 168],
    [240, 552, 198, 602], [355, 552, 400, 602],
  ];
  for (const [x1, y1, x2, y2] of nodes) {
    cover.alpha('GS55');
    cover.line(x1, y1, x2, y2, '0.12 1 0.45', 1.6);
    cover.line(x2, y2, x2 + (x2 < 297 ? -34 : 34), y2, '0 0.9 1', 1.2);
    cover.alpha('GS35');
    cover.circle(x2, y2, 15, '0.55 1 0.75');
    cover.alpha('GS100');
    cover.circle(x2, y2, 6, '0.12 1 0.45');
    cover.circle(x2, y2, 2.6, '0.92 1 0.95');
  }
  // Trilhas ortogonais de circuito nas laterais
  const traces: Array<Array<[number, number]>> = [
    [[190, 300], [132, 300], [132, 262], [92, 262]],
    [[190, 470], [140, 470], [140, 512], [98, 512]],
    [[406, 300], [464, 300], [464, 262], [504, 262]],
    [[406, 470], [456, 470], [456, 512], [498, 512]],
  ];
  for (const trace of traces) {
    cover.alpha('GS55');
    for (let i = 0; i + 1 < trace.length; i++) {
      cover.line(trace[i][0], trace[i][1], trace[i + 1][0], trace[i + 1][1], '0 0.9 1', 1.4);
    }
    cover.alpha('GS100');
    const [px, py] = trace[trace.length - 1];
    cover.circle(px, py, 5, '0 0.9 1');
    cover.circle(px, py, 2.2, '0.01 0.16 0.09');
  }
  // O H icônico gigante: haste esquerda verde neon, haste direita
  // prata, nó de conexão no centro — o logo tomando a capa.
  const hShape: Array<[number, number]> = [
    [188, 212], [256, 212], [256, 356], [340, 356], [340, 212],
    [408, 212], [408, 564], [340, 564], [340, 420], [256, 420],
    [256, 564], [188, 564],
  ];
  // Brilho em camadas atrás do H
  for (const [dx, dy, gs] of [[16, -14, 'GS35'], [10, -9, 'GS55'], [5, -4, 'GS80']] as Array<[number, number, string]>) {
    cover.alpha(gs);
    cover.polygon(hShape.map(([x, y]): [number, number] => [x + dx, y + dy]),
      '0.02 0.3 0.16', '0.12 1 0.45', 2);
  }
  cover.alpha('GS100');
  cover.polygon(hShape, '0.02 0.14 0.08', '0.12 1 0.45', 4);
  // Haste esquerda: verde neon tecnológico com pontos de circuito
  cover.polygon([[198, 224], [246, 224], [246, 552], [198, 552]], '0.03 0.35 0.16', '0.3 1 0.55', 2);
  cover.line(222, 240, 222, 536, '0.3 1 0.55', 2.4);
  for (const py of [268, 330, 446, 508]) {
    cover.circle(222, py, 5, '0.92 1 0.95');
    cover.circle(222, py, 2.4, '0.03 0.35 0.16');
  }
  // Haste direita: prata escovada em faixas
  cover.polygon([[350, 224], [398, 224], [398, 552], [350, 552]], '0.72 0.78 0.82', '0.92 0.96 0.98', 2);
  cover.polygon([[350, 224], [368, 224], [368, 552], [350, 552]], '0.88 0.92 0.95');
  cover.polygon([[384, 224], [398, 224], [398, 552], [384, 552]], '0.45 0.52 0.58');
  cover.line(374, 240, 374, 536, '0.55 0.62 0.68', 2);
  // Barra central e nó de conexão
  cover.polygon([[246, 366], [350, 366], [350, 410], [246, 410]], '0.03 0.3 0.15', '0.12 1 0.45', 2.4);
  cover.line(222, 388, 374, 388, '0 0.9 1', 3);
  cover.alpha('GS35');
  cover.circle(297, 388, 40, '0.12 1 0.45');
  cover.alpha('GS100');
  cover.circle(297, 388, 27, '0.02 0.2 0.1');
  cover.circle(297, 388, 20, '0.12 1 0.45');
  cover.circle(297, 388, 12, '0.02 0.25 0.12');
  cover.circle(297, 388, 5.5, '0.92 1 0.95');
  frame(18, 1.6, GOLD_DIM); frame(26, 0.8, GOLD); frame(32, 1, GOLD_DIM);
  // Instituição no topo, palavra única e uniforme
  cover.centerSerif('HENIZA EDUCA', 104, 38, true, CREAM, 4);
  cover.center(isOficIA ? 'FORMAÇÃO · TECNOLOGIA · OFICINA' : 'HENIZA EDUCA · CURSO LIVRE', 136, 12, true, GOLD, 2.5);
  rule(158, 170);
  // Título do curso ligado ao projeto central, na base, sem competir
  rule(628, 170);
  if (isOficIA) {
    cover.center('APOSTILA ILUSTRADA', 668, 13, true, GOLD, 7);
    cover.centerSerif('OficIA', 730, 66, true, CREAM);
    cover.centerSerif('Formação da Oficina Inteligente — da recepção à entrega', 762, 17, true, GOLD);
  } else {
    cover.y = 690;
    for (const line of wrap(course.title.replace(' - ', ' — '), 24)) {
      cover.centerSerif(line, cover.y, 34, true, CREAM); cover.y += 42;
    }
  }
  const lessonsTotal = course.modules.reduce((n, m) => n + m.lessons.length, 0);
  cover.center(`${course.modules.length} seções · ${lessonsTotal} lições · ${formatHoursPdf(course.hours)} online · educa.heniza.com`, 792, 14, true, CREAM);
  pages.push(cover);
  // Abertura: o método em uma página — o "tchan" que faltava entre
  // a capa e o sumário. Vende o jeito HENIZA de trabalhar e ensina
  // a usar a apostila na bancada, não só a ler.
  const open = new Page();
  open.rect(0, 0, 595, 842, '0.01 0.13 0.07');
  open.rect(0, 0, 595, 10, GOLD_DIM);
  open.rect(0, 832, 595, 10, GOLD_DIM);
  open.branchH(500, 110, 40, 'GS35');
  open.text(isOficIA ? 'ANTES DE TROCAR A PEÇA,' : 'APRENDER, PRATICAR,', 48, 120, 27, true, WHITE);
  open.text(isOficIA ? 'PROVE.' : 'PROVAR.', 48, 154, 27, true, '0.2 1 0.5');
  open.line(48, 172, 250, 172, GOLD, 2.5);
  open.y = 204;
  const openPara = (t: string, bold = false, rgb = '0.88 0.92 0.88') => {
    for (const line of wrap(t, 68)) { open.text(line, 48, open.y, 12, bold, rgb); open.y += 18; }
    open.y += 8;
  };
  openPara(isOficIA
    ? 'Esta apostila não forma trocador de peças. Forma quem recebe o carro, escuta o cliente, testa antes de condenar, orça com prova, executa com registro e entrega sem retrabalho.'
    : 'Esta apostila acompanha o curso no AVA: perspectiva, ilustração, lições, prática registrada e avaliação em cada seção, com prova final e certificado só no final.');
  openPara(isOficIA ? 'O carro anda em sete etapas, sempre nesta ordem:' : 'Cada seção anda no mesmo ciclo, sempre nesta ordem:', true, GOLD);
  const stages = isOficIA
    ? ['Recepção', 'Diagnóstico', 'Orçamento', 'Aprovação', 'Execução', 'Pagamento', 'Entrega']
    : ['Perspectiva', 'Ilustração', 'Lições', 'Prática', 'Avaliação', 'Prova final', 'Certificado'];
  stages.forEach((stage, i) => {
    const x = 48 + i * 72;
    open.circle(x + 24, open.y + 16, 17, i % 2 ? GOLD : GREEN);
    open.text(String(i + 1), x + 20, open.y + 21, 12, true, DARK);
    const w = stage.length * 4.6;
    open.text(stage, x + 24 - w / 2, open.y + 52, 8.5, true, WHITE);
    if (i < stages.length - 1) open.line(x + 44, open.y + 16, x + 68, open.y + 16, GOLD_DIM, 1.5);
  });
  open.y += 86;
  openPara(isOficIA ? 'Como usar na bancada' : 'Como usar esta apostila', true, GOLD);
  const uses: Array<[string, string]> = isOficIA ? [
    ['Leia a lição', 'sintoma, causas baratas primeiro e o teste que decide.'],
    ['Meça e anote', 'cada lição tem espaço de medição e anotação. Número anotado vale mais que memória.'],
    ['Use o cartão da seção', 'checklist destacável ao fim de cada seção: imprima, leve para o carro, risque à mão.'],
    ['Prove no AVA', 'peças vivas, esquemas tocáveis, prática evidenciada e prova em educa.heniza.com.'],
  ] : [
    ['Veja a ilustração', 'os pontos numerados e a legenda de cada seção mostram o que olhar antes das lições.'],
    ['Leia e pratique', 'cada lição tem prática guiada com tempo e espaço de anotação. Registro vale mais que memória.'],
    ['Use o cartão da seção', 'checklist destacável ao fim de cada seção: imprima, leve para a prática, risque à mão.'],
    ['Prove no AVA', 'avaliação por seção com nota mínima 60, prova final e certificado em educa.heniza.com.'],
  ];
  for (const [t, d] of uses) openPara(`${t}: ${d}`);
  open.y += 6;
  open.rect(48, open.y - 16, 499, 74, '0.03 0.2 0.11', GOLD_DIM);
  open.y += 8;
  for (const line of wrap(isOficIA
    ? 'REGRA DE PARADA: híbrido/alta tensão, airbag e elevador sem procedimento = pare e chame quem é habilitado. Nenhum diagnóstico vale um acidente.'
    : 'REGRA DA CASA: segurança e limite do próprio escopo acima de pressa e de venda. Na dúvida, pare, confira a fonte certa e registre a evidência.', 66)) {
    open.text(line, 64, open.y, 11.5, true, GOLD); open.y += 17;
  }
  open.y += 34;
  openPara('O que você leva desta apostila', true, GOLD);
  const gains = isOficIA
    ? ['Diagnóstico com prova, não com palpite', 'Orçamento que o cliente aprova entendendo', 'Execução sem retrabalho e entrega sem volta', 'Cartões de bancada para usar no carro real']
    : ['Perspectiva e ilustração por seção', 'Prática guiada com registro', 'Avaliação com nota mínima 60', 'Certificado só no final'];
  gains.forEach((g, i) => {
    const x = 48 + (i % 2) * 256; const y = open.y + Math.floor(i / 2) * 74;
    open.rect(x, y, 243, 62, '0.03 0.2 0.11', GOLD_DIM);
    open.circle(x + 24, y + 24, 11, GREEN);
    open.text('ok', x + 18, y + 28, 8, true, DARK);
    let ly = y + 22;
    for (const line of wrap(g, 26)) { open.text(line, x + 44, ly, 10.5, true, WHITE); ly += 14; }
  });
  open.center('HENIZA EDUCA · educa.heniza.com', 792, 11, true, '0.2 1 0.5');
  pages.push(open);
  // Ficha do curso: tudo que saiu da capa mora aqui, por dentro —
  // categoria, carga detalhada, objetivo, público e certificado.
  const ficha = new Page();
  ficha.rect(0, 0, 595, 10, GOLD_DIM);
  ficha.branchH(512, 92, 34, 'GS35');
  ficha.text('Ficha do curso', 48, 92, 24, true, '0.02 0.3 0.14');
  ficha.line(48, 110, 220, 110, GOLD, 2.2);
  ficha.y = 146;
  const fichaRow = (label: string, value: string) => {
    ficha.para(label.toUpperCase(), 48, 72, 10, 14, true, GOLD_DIM);
    ficha.para(value, 48, 70, 12.5, 17, false, '0.12 0.16 0.12');
    ficha.y += 14;
  };
  fichaRow('Curso', course.title.replace(' - ', ' — '));
  fichaRow('Categoria', course.category || 'Curso livre de aperfeiçoamento profissional');
  if (course.system) fichaRow('Trilha', course.system);
  fichaRow('Conteúdo', isOficIA ? `${course.modules.length} seções · ${lessonsTotal} lições, com esquemas, peças vivas no AVA e cartão de bancada ao fim de cada seção.` : `${course.modules.length} seções · ${lessonsTotal} lições, com ilustração por seção e cartão de prática ao fim de cada seção.`);
  fichaRow('Carga horária', `${formatHoursPdf(course.hours)} online certificadas${course.recommendedPracticeHours ? ` + até ${formatHoursPdf(course.recommendedPracticeHours)} de prática guiada recomendada à parte, evidenciada e autoavaliada, não supervisionada` : ''}.`);
  fichaRow('Objetivo', course.objective);
  fichaRow('Para quem', course.audience);
  fichaRow('Pré-requisito', course.prerequisite);
  fichaRow('Certificado', 'Certificado HENIZA EDUCA após as lições e a prova final aprovada (nota mínima 60), com código de verificação pública. Curso livre de qualificação: não é diploma técnico nem tem reconhecimento do MEC.');
  fichaRow('Onde estudar', isOficIA ? 'educa.heniza.com — lições, peças vivas, prática evidenciada e provas no AVA.' : 'educa.heniza.com — lições, ilustrações, prática evidenciada e provas no AVA.');
  pages.push(ficha);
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
  toc.para(`Avaliação final (15 min): ${finalQuestions} questões, nota mínima 60, libera o certificado HENIZA EDUCA imprimível e compartilhável.`, 48, 72, 11, 16, true);
  toc.y += 10;
  toc.para(`Para quem: ${course.audience}. Pré-requisito: ${course.prerequisite}.`, 48, 72, 11, 16);
  toc.para(`Ilustrações desta apostila: ${illustrationTotal} no total, pelo menos uma por seção${schematicIds.length ? `, incluindo ${schematicIds.length} esquemas técnicos com legenda` : ''}. Cada arte traz pontos numerados e legenda para estudar olhando.`, 48, 72, 11, 16, true);
  if (isWorkshopCourse) {
    toc.para('Especificação de modelo se confere sempre no manual do veículo.', 48, 72, 11, 16);
  }
  toc.para(isOficIA ? 'Ao fim de cada seção: cartão de bancada destacável (checklist + medições). Ao fim da apostila: glossário consolidado e índice de códigos citados.' : 'Ao fim de cada seção: cartão de prática destacável (checklist + registro). Ao fim da apostila: glossário consolidado.', 48, 72, 11, 16, true);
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
    d.image(boxX, boxY, boxW, boxH, artIndex.get(sceneId), `Ilustração da lição: ${scene.title}. Peças numeradas na legenda abaixo.`);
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
    // Arte 960x600 (8:5): altura menor encolhe a largura junto,
    // centralizada — nunca esticar a imagem em caixa variável.
    const boxY = page.y;
    const boxH = Math.max(200, Math.min(312, 772 - boxY - restH));
    const boxW = Math.min(499, boxH * 8 / 5);
    const boxX = 48 + (499 - boxW) / 2;
    page.image(boxX, boxY, boxW, boxH, artIndex.get(spec.id), `Ilustração da seção ${sectionIndex + 1}: ${spec.title}. ${spec.caption}`);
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
      page.para('Arte original HENIZA EDUCA, feita para esta seção. Use os pontos acima junto com esta legenda antes de abrir as lições.', 48, 74, 10.5, 15, false, '0.35 0.42 0.36');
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
    // Divisória de seção: página escura de respiro, como livro de verdade
    const divider = new Page();
    divider.rect(0, 0, 595, 842, '0.01 0.13 0.07');
    divider.rect(0, 0, 595, 10, GOLD_DIM);
    divider.rect(0, 832, 595, 10, GOLD_DIM);
    divider.branchH(492, 716, 44, 'GS35');
    divider.text(String(mi + 1).padStart(2, '0'), 48, 250, 92, true, '0.05 0.35 0.18');
    divider.text(`SEÇÃO ${mi + 1} DE ${course.modules.length}`, 52, 292, 13, true, GOLD);
    divider.y = 344;
    for (const line of wrap(mod.title, 30)) { divider.text(line, 48, divider.y, 30, true, WHITE); divider.y += 38; }
    divider.line(48, divider.y + 4, 250, divider.y + 4, GOLD, 2.5);
    divider.y += 44;
    divider.text('Nesta seção:', 48, divider.y, 12, true, GOLD); divider.y += 26;
    for (const l of mod.lessons) {
      for (const line of wrap(`- ${l.title} (${l.minutes} min)`, 64)) {
        divider.text(line, 64, divider.y, 11.5, false, '0.88 0.92 0.88'); divider.y += 17;
      }
    }
    divider.y += 14;
    divider.text(isOficIA ? 'Ao fim: avaliação da seção (nota mínima 60) e cartão de bancada destacável.' : 'Ao fim: avaliação da seção (nota mínima 60) e cartão de prática destacável.', 48, divider.y, 11, true, '0.2 1 0.5');
    pages.push(divider);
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
    // Cartão de bancada destacável da seção: imprimir, levar ao carro
    const card = new Page(); card.y = 64;
    card.rect(0, 0, 595, 10, GOLD_DIM);
    card.text(`${isOficIA ? 'CARTÃO DE BANCADA' : 'CARTÃO DE PRÁTICA'} — Seção ${mi + 1}`, 48, card.y, 16, true, '0 0.4 0.18'); card.y += 24;
    card.para(mod.title, 48, 64, 13, 17, true); card.y += 4;
    card.para(isOficIA ? 'Imprima esta página ou copie à mão. Risque cada item no carro; medição sem anotação não é prova.' : 'Imprima esta página ou copie à mão. Risque cada item ao praticar; prática sem registro não vira evidência.', 48, 74, 10.5, 14, false, '0.4 0.45 0.4');
    card.y += 10;
    for (const lesson of mod.lessons) {
      if (card.y > 700) break;
      card.para(lesson.title, 48, 70, 11.5, 15, true, '0 0.45 0.2');
      for (const item of lesson.checklist.slice(0, 4)) {
        if (card.y > 740) break;
        card.rect(56, card.y - 10, 12, 12, WHITE, '0 0.45 0.2');
        card.para(item, 78, 68, 10.5, 14);
      }
      card.y += 6;
    }
    if (card.y < 640) {
      card.y += 8;
      card.text(isOficIA ? 'MEDIÇÕES DESTA SEÇÃO' : 'REGISTRO DA PRÁTICA DESTA SEÇÃO', 48, card.y, 12, true, '0 0.4 0.18'); card.y += 22;
      const cols: Array<[string, number]> = isOficIA ? [['O que medi', 48], ['Esperado', 250], ['Medido', 360], ['Decisão', 452]] : [['O que pratiquei', 48], ['Esperado', 250], ['Resultado', 360], ['Próximo passo', 452]];
      for (const [t, x] of cols) card.text(t, x, card.y, 10, true, '0.4 0.45 0.4');
      card.y += 10; card.line(48, card.y, 547, card.y, GOLD_DIM, 1.2); card.y += 30;
      for (let r = 0; r < 5 && card.y < 770; r++) {
        for (const [, x] of cols.slice(1)) card.line(x - 8, card.y, x - 8, card.y - 24, '0.8 0.85 0.8', 0.7);
        card.line(48, card.y, 547, card.y, '0.8 0.85 0.8', 0.7); card.y += 30;
      }
    }
    card.text('✂ - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -', 48, 796, 9, false, '0.6 0.65 0.6');
    pages.push(card);
  });
  // Glossário consolidado + índice de códigos citados
  const glossary = new Map<string, string>();
  const codeIndex = new Map<string, Set<string>>();
  for (const mod of course.modules) for (const lesson of mod.lessons) {
    for (const [term, meaning] of lesson.deep?.glossary || []) if (!glossary.has(term)) glossary.set(term, meaning);
    const hay = [lesson.title, ...lesson.body, ...(lesson.deep?.causes || []), lesson.deep?.caseStudy || ''].join(' ');
    for (const m of hay.matchAll(/\b[PBCU][0-9]{4}\b/g)) {
      if (!codeIndex.has(m[0])) codeIndex.set(m[0], new Set());
      codeIndex.get(m[0])!.add(lesson.title);
    }
  }
  if (glossary.size) {
    let g = new Page(); g.y = 64;
    g.rect(0, 0, 595, 10, GOLD_DIM);
    g.text('Glossário consolidado', 48, g.y, 20, true); g.y += 30;
    g.para(isOficIA ? 'Todos os termos das lições, num lugar só, para consultar na bancada.' : 'Todos os termos das lições, num lugar só, para consultar durante a prática.', 48, 74, 11, 15, false, '0.4 0.45 0.4'); g.y += 12;
    for (const [term, meaning] of [...glossary.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      if (g.y > 740) { pages.push(g); g = new Page(); g.y = 64; g.text('Glossário (continuação)', 48, g.y, 16, true); g.y += 34; }
      g.para(`${term}: ${meaning}`, 48, 76, 10.5, 14);
      g.y += 3;
    }
    pages.push(g);
  }
  if (codeIndex.size) {
    let c = new Page(); c.y = 64;
    c.rect(0, 0, 595, 10, GOLD_DIM);
    c.text('Índice de códigos citados', 48, c.y, 20, true); c.y += 30;
    c.para('Código de falha não é diagnóstico: é o começo do teste. Volte à lição indicada e prove antes de trocar.', 48, 74, 11, 15, true, '0 0.45 0.2'); c.y += 12;
    for (const [code, titles] of [...codeIndex.entries()].sort()) {
      if (c.y > 740) { pages.push(c); c = new Page(); c.y = 64; c.text('Índice de códigos (continuação)', 48, c.y, 16, true); c.y += 34; }
      c.para(`${code} — ${[...titles].join('; ')}`, 48, 76, 10.5, 14);
      c.y += 3;
    }
    pages.push(c);
  }
  if (isOficIA) {
    // Apêndice de referência (fora da carga horária e das avaliações):
    // guias rápidos de bancada pedidos pelo Tael em 2026-12-23.
    const guias: [string, string, [string, string][]][] = [
      ['Apêndice — Sensores do motor e suas falhas', 'Sintoma típico e medição que prova antes de condenar. Código de falha aponta o caminho do teste; não condena a peça.', [
        ['O2 Sonda lambda', 'Consumo alto, mistura errada. Medir: oscilação ~0,1-0,9 V no scanner.'],
        ['MAP Pressão do coletor', 'Lenta irregular, perda de força. Medir: vácuo + tensão variando.'],
        ['CKP Rotação do virabrequim', 'Não pega, morre quente. Medir: sinal/osciloscópio, não só resistência.'],
        ['ECT Temperatura do motor', 'Partida difícil, ventoinha louca. Medir: resistência x temperatura real.'],
        ['MAF Fluxo de ar', 'Engasgo, perda de potência. Medir: g/s no scanner + conector.'],
        ['KS Detonação', 'Grilo, avanço cortado. Conferir: torque, combustível, sinal.'],
        ['TPS Posição da borboleta', 'Falha ao acelerar. Medir: varredura sem buracos.'],
        ['Pressão do óleo', 'Luz acesa no painel. Provar: manômetro antes de condenar.'],
        ['VSS Velocidade', 'Velocímetro/câmbio errando. Medir: pulsos do sinal.'],
      ]],
      ['Apêndice — Luzes do painel e o que fazer', 'Vermelha = pare. Amarela = atenção. Oriente o cliente com este guia na entrega.', [
        ['Injeção/motor', 'Piscando: reduza e pare. Fixa: escaneie logo, não ignore.'],
        ['ABS', 'Freio comum funciona, sem ABS. Cuidado e oficina.'],
        ['Bateria/carga', 'Alternador não carrega. Desligue acessórios, oficina já.'],
        ['Pressão do óleo', 'PARE e desligue. Confira o nível. Não rode assim.'],
        ['Temperatura', 'Superaqueceu: pare, desligue, não abra a tampa quente.'],
        ['Airbag', 'Pode não abrir na batida. Oficina o quanto antes.'],
        ['Direção assistida', 'Volante pesado. Reduza a velocidade e procure oficina.'],
        ['Pressão dos pneus', 'Calibre os 4 e confira se há furo ou vazamento.'],
        ['Revisão', 'Manutenção vencida. Agende, não deixe acumular.'],
      ]],
      ['Apêndice — Diagnóstico por barulho: suspensão e direção', 'Barulho aponta a suspeita; só a prova condena a peça. Som, suspeita e prova de cada uma das 9 peças.', [
        ['Bieleta', 'Toc-toc seco em ondulação. Prova: folga na articulação com a roda suspensa.'],
        ['Buchas da estabilizadora', 'Rangido / estalo seco. Prova: trinca e movimento da barra.'],
        ['Pivô da bandeja', 'Cloc em manobra e buraco. Prova: folga com alavanca e estado da coifa.'],
        ['Buchas da bandeja', 'Batida surda ao frear/arrancar. Prova: trinca e deslocamento com alavanca.'],
        ['Bandeja (conjunto)', 'Batida e carro puxando. Prova: buchas e pivô medidos, não chute.'],
        ['Terminal de direção', 'Toc ao virar, folga no volante. Prova: balançar a roda 3-9h e folga no terminal.'],
        ['Barra axial', 'Toc dentro da coifa. Prova: folga axial com a coifa afastada.'],
        ['Caixa de direção', 'Cloc ao esterçar, folga no centro. Prova: folga entrada/saída e vazamento.'],
        ['Coxim do amortecedor', 'Estalo virando parado. Prova: rolamento travando, mola salta.'],
      ]],
    ];
    for (const [title, intro, rows] of guias) {
      const p = new Page(); p.y = 64;
      p.rect(0, 0, 595, 10, GOLD_DIM);
      p.text(title, 48, p.y, 18, true); p.y += 28;
      p.para(intro, 48, 74, 11, 15, false, '0.4 0.45 0.4'); p.y += 14;
      for (const [a, b] of rows) {
        p.para(a, 48, 74, 11.5, 15, true, '0 0.45 0.2');
        p.para(b, 48, 74, 11, 15); p.y += 8;
      }
      p.y += 6;
      p.para('Arte realista deste guia no AVA, em Guias rápidos de bancada dentro do curso.', 48, 74, 10.5, 14, true, '0 0.45 0.2');
      pages.push(p);
    }
  }
  const end = new Page(); end.y = 90;
  end.text('Avaliação final e certificado', 48, end.y, 20, true); end.y += 36;
  end.para(`Concluídas as aulas e aprovadas todas as seções (nota mínima 60 em cada), a prova final de ${finalQuestions} questões libera, com nota mínima 60, o certificado HENIZA EDUCA imprimível e compartilhável, com código verificável em educa.heniza.com.`, 48, 74, 12, 18);
  end.y += 12;
  end.para('Curso livre de aperfeiçoamento profissional: certificado de conclusão online, não é diploma tecnico nem reconhecimento do MEC. Prática guiada evidenciada e autoavaliada, não supervisionada, não entra na carga certificada.', 48, 74, 11, 16, true);
  end.y += 18;
  end.para('Próximo passo', 48, 64, 16, 20, true, '0 0.45 0.2');
  end.para(isOficIA ? '1. Faça a prova final no AVA e emita seu certificado verificável. 2. Leve um cartão de bancada para o próximo carro real e registre a medição. 3. Traga o caso para a OficIA: diagnóstico aprovado vira conhecimento da sua oficina na OricIA. 4. Escolha a próxima trilha por cargo na EDUCA — Recepção, Oficina ou Gestão.' : '1. Faça a prova final no AVA e emita seu certificado verificável. 2. Refaça a prática final registrando o resultado. 3. Escolha o próximo curso da sua trilha na EDUCA.', 48, 74, 12, 18);
  pages.push(end);
  // Contracapa
  const back = new Page();
  back.rect(0, 0, 595, 842, '0.01 0.13 0.07');
  back.rect(0, 0, 595, 10, GOLD_DIM);
  back.rect(0, 832, 595, 10, GOLD_DIM);
  back.branchH(297, 330, 120, 'GS100');
  back.center('HENIZA EDUCA', 540, 20, true, WHITE, 8);
  back.center('Formar gente é o negócio.', 576, 14, true, GOLD);
  back.center(isOficIA ? 'Antes de trocar a peça, prove.' : 'Prática registrada, certificado verificável.', 606, 12, false, '0.88 0.92 0.88');
  back.center('educa.heniza.com', 720, 13, true, '0.2 1 0.5');
  back.center('Curso livre de aperfeiçoamento profissional. Não é diploma técnico nem reconhecimento do MEC.', 756, 9, false, '0.75 0.8 0.75');
  pages.push(back);
  // Marca d'água: H tecnológico gigante cobrindo a folha toda, ramos
  // até as bordas, 95% de transparência (GS05), atrás do conteúdo.
  // Vai como XObject compartilhado: um desenho só para o PDF inteiro.
  const wm = new Page();
  wm.branchH(297, 421, 460, 'GS05', true, true);
  // Rodapé e numeração (menos capa)
  pages.forEach((p, i) => {
    if (i === 0 || i === pages.length - 1) return;
    // Páginas escuras (esquema): marca depois do fundo, antes do conteúdo
    const darkBg = p.ops[0]?.includes(`${DARK} rg 0 0 595 842 re f`);
    if (darkBg) p.ops.splice(2, 0, '/Wm Do');
    else p.ops.unshift('/Wm Do');
    p.line(48, 806, 547, 806);
    p.text(`HENIZA EDUCA · ${course.title}`, 48, 824, 9, false, '0.45 0.5 0.45', 0, 'Artifact');
    p.text(`${i + 1} / ${pages.length}`, 510, 824, 9, false, '0.45 0.5 0.45', 0, 'Artifact');
  });
  return buildPdf(595, 842, pages.map((p) => ({ ops: p.ops, tags: p.tags })), arts, wm.ops,
    `Apostila ilustrada - ${course.title} - HENIZA EDUCA`);
}

export type CertificateSignature = { name?: string; role?: string };

/**
 * Quem assina o certificado: Natanael Souza, Fundador e CEO
 * (definido por ele em 2026-12-18; a assinatura dele vai na arte
 * de fundo). Configurável sem mexer no fluxo:
 * VITE_EDUCA_CERT_SIGNER_NAME / VITE_EDUCA_CERT_SIGNER_ROLE na Vercel.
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
  // Visual aprovado pelo Natan (2026-12-18): HENIZA EDUCA
  // preenchendo toda a linha com letras trabalhadas conforme o
  // logo, slogan CONECTAR PARA TRANSFORMAR, moldura ornamental
  // sem linha quadrada interna, sem ramos laterais, assinatura
  // dele e selo inferior — tudo na arte de fundo.
  if (bg) {
    p.image(0, 0, 842, 595, 0);
  } else {
    // Sem a arte de fundo, o certificado sai mesmo assim no mesmo tom.
    p.rect(0, 0, 842, 595, '0.01 0.16 0.09');
    p.ops.push(`${GOLD_DIM} RG 2 w 18 ${595 - 577} 806 559 re S`);
    p.centerSerif('HENIZA EDUCA', 118, 47, true, CREAM, 4);
    p.centerSerif('CONECTAR PARA TRANSFORMAR', 152, 12.5, true, GOLD, 4);
  }
  p.centerSerif('Certificado de Conclusão', 232, 38, true, GOLD);
  p.centerSerif('Conferimos este certificado a', 274, 14, false, MUTED);
  const name = (studentName || cert.name || 'Aluno').trim();
  const nameSize = name.length > 36 ? 26 : name.length > 28 ? 32 : 40;
  p.centerSerif(name, 318, nameSize, true, GOLD);
  p.centerSerif('pela conclusão, com aproveitamento, do curso', 342, 14, false, MUTED);
  let y = 368;
  for (const line of wrap(cert.courseTitle, 52).slice(0, 2)) {
    p.centerSerif(line, y, 20, true, CREAM); y += 24;
  }
  // Trilha, carga e data em três colunas, como no modelo aprovado
  const hoursText = formatHoursPdf(cert.hours).replace(/h$/, cert.hours === 1 ? ' hora' : ' horas');
  const cols: Array<[string, string]> = [
    ['TRILHA', track],
    ['CARGA ONLINE CERTIFICADA', hoursText],
    ['DATA DE CONCLUSÃO', issued],
  ];
  const colY = Math.max(y + 16, 412);
  cols.forEach(([label, value], i) => {
    const cx = 207 + i * 214;
    if (i > 0) p.line(cx - 107, colY - 4, cx - 107, colY + 34, GOLD_DIM, 1);
    const labelW = measureText(label, 10, true, false, 1.5);
    p.ops.push(`${GOLD} rg BT /F2 10 Tf 1.5 Tc ${fmt(cx - labelW / 2)} ${fmt(595 - colY)} Td (${esc(label)}) Tj ET`);
    const valueSize = value.length > 24 ? 13 : 16;
    const valueW = p.serifWidth(value, valueSize, true);
    p.serif(value, cx - valueW / 2, colY + 28, valueSize, true, CREAM);
  });
  // Assinatura do fundador (na arte), nome e cargo abaixo da linha
  p.line(110, 532, 304, 532, GOLD_DIM, 1);
  const signer = signature.name?.trim() || 'Natanael Souza';
  p.serif(signer, 207 - p.serifWidth(signer, 14, true) / 2, 550, 14, true, CREAM);
  const role = signature.role?.trim() || 'Fundador e CEO';
  p.serif(role, 207 - p.serifWidth(role, 11.5) / 2, 566, 11.5, false, GOLD);
  // Código de verificação, à direita do selo inferior (na arte)
  const codeCx = 635;
  const codeLabel = 'CÓDIGO DE VERIFICAÇÃO';
  const codeLabelW = measureText(codeLabel, 10, true, false, 1.5);
  p.ops.push(`${GOLD} rg BT /F2 10 Tf 1.5 Tc ${fmt(codeCx - codeLabelW / 2)} ${fmt(595 - 492)} Td (${esc(codeLabel)}) Tj ET`);
  p.serif(cert.code, codeCx - p.serifWidth(cert.code, 17, true) / 2, 518, 17, true, CREAM);
  p.serif(verifyUrl, codeCx - p.serifWidth(verifyUrl, 10.5) / 2, 538, 10.5, false, MUTED);
  const practiceHours = cert.practiceHours;
  if (practiceHours) {
    // Sob o código, em duas linhas, sem invadir assinatura/selo.
    const practiceLines = [
      `Mais até ${formatHoursPdf(practiceHours)} de prática guiada evidenciada,`,
      'autoavaliada, não supervisionada, fora da carga certificada.',
    ];
    practiceLines.forEach((line, i) => {
      p.serif(line, codeCx - p.serifWidth(line, 8.5) / 2, 554 + i * 11, 8.5, false, MUTED);
    });
  }
  p.centerSerif(
    'Curso livre de aperfeiçoamento profissional. A HENIZA EDUCA não é universidade formal, não emite diploma e não possui reconhecimento do MEC.',
    584, 8.5, false, MUTED);
  return buildPdf(842, 595, [{ ops: p.ops, tags: p.tags }], bg, undefined,
    `Certificado HENIZA EDUCA - ${cert.courseTitle}`);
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
