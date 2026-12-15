/**
 * PDF leve gerado no aparelho (sem biblioteca): apostila ilustrada
 * do curso e certificado OFICIA HENIZA imprimível.
 * Ilustrações vetoriais próprias (diagramas das cenas do AVA).
 */
import type { CourseCertificate, CourseSchematic, FreeCourse } from './platform';
import { COURSE_SCENES, sceneForCourse } from '../components/courseScenes';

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

function buildPdf(pageW: number, pageH: number, pages: string[][], art?: PdfArt | PdfArt[]): Uint8Array {
  const arts: PdfArt[] = !art ? [] : Array.isArray(art) ? art : [art];
  const objects: Uint8Array[] = [];
  const add = (body: string | Uint8Array) =>
    objects.push(typeof body === 'string' ? enc(body) : body);
  // 1 catálogo, 2 páginas, 3/4 fontes, 5.. artes, depois página+conteúdo
  const base = 5 + arts.length;
  const pageIds = pages.map((_, i) => base + i * 2);
  add('<< /Type /Catalog /Pages 2 0 R >>');
  add(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  for (const a of arts) {
    const head = enc(`<< /Type /XObject /Subtype /Image /Width ${a.width} /Height ${a.height} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${a.bytes.length} >>\nstream\n`);
    const tail = enc('\nendstream');
    const body = new Uint8Array(head.length + a.bytes.length + tail.length);
    body.set(head); body.set(a.bytes, head.length); body.set(tail, head.length + a.bytes.length);
    add(body);
  }
  pages.forEach((ops, i) => {
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> /ExtGState << /GS05 << /Type /ExtGState /ca 0.05 /CA 0.05 >> /GS08 << /Type /ExtGState /ca 0.08 /CA 0.08 >> /GS12 << /Type /ExtGState /ca 0.12 /CA 0.12 >> /GS18 << /Type /ExtGState /ca 0.18 /CA 0.18 >> /GS35 << /Type /ExtGState /ca 0.35 /CA 0.35 >> /GS55 << /Type /ExtGState /ca 0.55 /CA 0.55 >> /GS80 << /Type /ExtGState /ca 0.8 /CA 0.8 >> /GS100 << /Type /ExtGState /ca 1 /CA 1 >> >>${arts.length ? ` /XObject << ${arts.map((_, ai) => `/Im${ai + 1} ${5 + ai} 0 R`).join(' ')} >>` : ''} >> /Contents ${base + 1 + i * 2} 0 R >>`);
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

class Page {
  ops: string[] = [];
  y = 56;
  constructor(public w = 595, public h = 842) {}
  private Y(yTop: number) { return this.h - yTop; }
  text(s: string, x: number, yTop: number, size = 11, bold = false, rgb = '0.1 0.12 0.1') {
    this.ops.push(`${rgb} rg BT /${bold ? 'F2' : 'F1'} ${size} Tf ${x} ${this.Y(yTop)} Td (${esc(s)}) Tj ET`);
  }
  center(s: string, yTop: number, size = 11, bold = false, rgb = '0.1 0.12 0.1') {
    const width = s.length * size * (bold ? 0.58 : 0.52);
    this.text(s, Math.max(24, (this.w - width) / 2), yTop, size, bold, rgb);
  }
  rect(x: number, yTop: number, w: number, h: number, fill: string, stroke?: string) {
    this.ops.push(`${fill} rg ${x} ${this.Y(yTop + h)} ${w} ${h} re f`);
    if (stroke) this.ops.push(`${stroke} RG 1.2 w ${x} ${this.Y(yTop + h)} ${w} ${h} re S`);
  }
  line(x1: number, y1: number, x2: number, y2: number, rgb = '0.7 0.75 0.7', width = 0.8) {
    this.ops.push(`${rgb} RG ${width} w ${x1} ${this.Y(y1)} m ${x2} ${this.Y(y2)} l S`);
  }
  circle(cx: number, cyTop: number, r: number, fill: string) {
    const cy = this.Y(cyTop); const k = r * 0.5523;
    this.ops.push(`${fill} rg ${cx + r} ${cy} m ${cx + r} ${cy + k} ${cx + k} ${cy + r} ${cx} ${cy + r} c ` +
      `${cx - k} ${cy + r} ${cx - r} ${cy + k} ${cx - r} ${cy} c ${cx - r} ${cy - k} ${cx - k} ${cy - r} ${cx} ${cy - r} c ` +
      `${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy} c f`);
  }
  image(x: number, yTop: number, w: number, h: number, idx = 0) {
    this.ops.push(`q ${w} 0 0 ${h} ${x} ${this.Y(yTop + h)} cm /Im${idx + 1} Do Q`);
  }

  alpha(gs: string) { this.ops.push(`/${gs} gs`); }
  polygon(points: Array<[number, number]>, fill: string, stroke?: string, width = 1.2) {
    const pts = points.map(([x, y]) => `${x} ${this.Y(y)}`);
    this.ops.push(`${fill} rg ${pts[0]} m ${pts.slice(1).map((pt) => `${pt} l`).join(' ')} h f`);
    if (stroke) this.ops.push(`${stroke} RG ${width} w ${pts[0]} m ${pts.slice(1).map((pt) => `${pt} l`).join(' ')} h S`);
  }
  /** H tridimensional extrudado com ramos de conexão translúcidos. */
  branchH(cx: number, cy: number, scale: number, gs = 'GS100', faint = false, watermark = false) {
    const neon = faint ? '0.25 0.8 0.45' : '0.12 1 0.45';
    const deep = faint ? '0.35 0.65 0.45' : '0.02 0.35 0.18';
    const face = faint ? '0.45 0.85 0.58' : '0.03 0.16 0.09';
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
    this.alpha(gs);
    for (const [[x1, y1], [x2, y2], [x3, y3]] of branches) {
      this.line(cx + x1 * scale, cy + y1 * scale, cx + x2 * scale, cy + y2 * scale, neon, Math.max(1, scale * 0.018));
      this.line(cx + x2 * scale, cy + y2 * scale, cx + x3 * scale, cy + y3 * scale, neon, Math.max(0.8, scale * 0.013));
      this.circle(cx + x2 * scale, cy + y2 * scale, Math.max(2.5, scale * 0.045), neon);
      this.circle(cx + x3 * scale, cy + y3 * scale, Math.max(2, scale * 0.035), neon);
      this.circle(cx + x3 * scale, cy + y3 * scale, Math.max(0.9, scale * 0.016), faint ? '0.9 1 0.93' : DARK);
    }
    const shape: Array<[number, number]> = [
      [-0.46, -0.58], [-0.18, -0.58], [-0.18, -0.13], [0.18, -0.13], [0.18, -0.58],
      [0.46, -0.58], [0.46, 0.58], [0.18, 0.58], [0.18, 0.13], [-0.18, 0.13],
      [-0.18, 0.58], [-0.46, 0.58],
    ];
    const at = (dx: number, dy: number): Array<[number, number]> =>
      shape.map(([x, y]) => [cx + (x + dx) * scale, cy + (y + dy) * scale]);
    // extrusão: camadas deslocadas para cima/direita, translúcidas
    // Marca d'água: 95% de transparência em todas as camadas (GS05 = 5% opaco)
    this.alpha(watermark ? gs : faint ? 'GS35' : 'GS55');
    this.polygon(at(0.16, -0.13), deep, neon, Math.max(1, scale * 0.012));
    this.alpha(watermark ? gs : faint ? 'GS55' : 'GS80');
    this.polygon(at(0.08, -0.065), deep, neon, Math.max(1, scale * 0.012));
    this.alpha(gs);
    this.polygon(at(0, 0), face, neon, Math.max(1.4, scale * 0.02));
    // brilho interno nas hastes
    this.alpha(watermark ? gs : faint ? 'GS35' : 'GS55');
    this.line(cx - 0.36 * scale, cy - 0.48 * scale, cx - 0.36 * scale, cy + 0.48 * scale, neon, Math.max(1, scale * 0.025));
    this.line(cx + 0.36 * scale, cy - 0.48 * scale, cx + 0.36 * scale, cy + 0.48 * scale, neon, Math.max(1, scale * 0.025));
    this.line(cx - 0.14 * scale, cy, cx + 0.14 * scale, cy, neon, Math.max(1, scale * 0.025));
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
  p.para('Toque nos números na versão interativa do AVA (universidade.heniza.com) para destacar o caminho de cada componente.', 48, 74, 10, 14, false, '0.8 0.85 0.8');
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

export function buildApostilaPdf(
  course: FreeCourse, artInput?: Uint8Array | Record<string, Uint8Array>
): Uint8Array {
  const artMap: Record<string, Uint8Array> = !artInput ? {}
    : artInput instanceof Uint8Array ? { [sceneForCourse(course.id)]: artInput } : artInput;
  const sceneIds = [...new Set(course.modules.flatMap((m) =>
    m.lessons.map((l) => l.scene).filter(Boolean) as string[]))];
  if (!sceneIds.includes('motor')) sceneIds.unshift('motor');
  const artIndex = new Map<string, number>();
  const arts: PdfArt[] = [];
  for (const id of sceneIds) {
    if (artMap[id]) { artIndex.set(id, arts.length); arts.push({ bytes: artMap[id], width: 1280, height: 800 }); }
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
  cover.center('UNIVERSIDADE OFICIA', 104, 13, true, '0.2 1 0.5');
  cover.line(218, 120, 377, 120, GREEN, 2);
  cover.branchH(297, 292, 118, 'GS100');
  cover.center('CURSO LIVRE DE QUALIFICAÇÃO PROFISSIONAL', 478, 10, true, '0.8 0.85 0.8');
  cover.y = 522;
  for (const line of wrap(course.title, 27)) { cover.center(line, cover.y, 31, true, WHITE); cover.y += 39; }
  if (course.subtitle) {
    cover.y += 2;
    for (const line of wrap(course.subtitle, 52).slice(0, 2)) {
      cover.center(line, cover.y, 14, true, '0.2 1 0.5'); cover.y += 20;
    }
  }
  const lessonsTotal = course.modules.reduce((n, m) => n + m.lessons.length, 0);
  cover.center(`Apostila ilustrada  ·  ${formatHoursPdf(course.hours)}  ·  ${course.modules.length} seções  ·  ${lessonsTotal} lições`, 648, 12, true, WHITE);
  cover.y = 672;
  for (const line of wrap(course.objective, 74).slice(0, 3)) { cover.center(line, cover.y, 10.5, false, '0.82 0.87 0.82'); cover.y += 16; }
  cover.center('Certificado OFICIA HENIZA após prova final aprovada (nota mínima 60).', 748, 10, false, '0.8 0.85 0.8');
  cover.center('Não é diploma técnico nem reconhecimento do MEC.', 766, 10, false, '0.8 0.85 0.8');
  cover.center('universidade.heniza.com', 798, 12, true, '0.2 1 0.5');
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
  toc.para('Avaliação final (15 min): 10 questões, nota mínima 60, libera o certificado OFICIA HENIZA imprimível.', 48, 72, 11, 16, true);
  toc.y += 10;
  toc.para(`Para quem: ${course.audience}. Pré-requisito: ${course.prerequisite}.`, 48, 72, 11, 16);
  toc.para('Especificação de modelo se confere sempre no manual do veículo.', 48, 72, 11, 16);
  toc.para(`Carga horária honesta: ${formatHoursPdf(course.hours)} = soma das lições (leitura pelo tamanho do texto + prática guiada + estudo dos esquemas interativos, 8 min cada, e das cenas ilustradas 3D, 5 min cada) + avaliações de seção (10 min cada) + prova final (15 min).`, 48, 72, 11, 16, true);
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
    if (artIndex.has(sceneId)) d.image(boxX, boxY, boxW, boxH, artIndex.get(sceneId));
    else d.rect(boxX, boxY, boxW, boxH, '0.05 0.08 0.06', GREEN);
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
  // Lições
  course.modules.forEach((mod, mi) => {
    const head = new Page(); head.y = 90;
    head.rect(0, 0, 595, 10, GREEN);
    head.text(`Seção ${mi + 1}`, 48, head.y, 14, true, '0 0.45 0.2'); head.y += 34;
    head.para(mod.title, 48, 44, 22, 28, true);
    head.para('Ao fim desta seção: avaliação com nota mínima 60 para avançar. Se não atingir, revise as lições indicadas e tente de novo.', 48, 70, 11, 16);
    pages.push(head);
    for (const sceneId of [...new Set(mod.lessons.map((l) => l.scene).filter(Boolean) as string[])]) {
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
        head2('O cliente diz -> o que significa');
        for (const [client, tech] of d.symptoms) para(`"${client}" -> ${tech}`);
        head2('Causas prováveis - barata primeiro');
        d.causes.forEach((c, i) => para(`${i + 1}. ${c}`));
        box(`NÃO TROQUE DE CARA: ${d.dontSwap}`, '1 0.92 0.92', '0.85 0.3 0.3', '0.55 0.1 0.1');
        head2('Teste passo a passo: sintoma -> teste -> decisão');
        d.tests.forEach(([test, expected, decision], i) => {
          para(`${i + 1}. Teste: ${test}`, true);
          para(`   Esperado: ${expected}`);
          para(`   Se não bater: ${decision}`);
        });
        head2('Erros comuns e retrabalho');
        for (const m of d.mistakes) para(`- ${m}`);
        head2('Ferramentas');
        for (const t of d.tools) para(`- ${t}`);
        box(`SEGURANÇA: ${d.safety.join(' ')}`, '1 0.96 0.85', '0.9 0.7 0.2', '0.45 0.3 0.05');
        head2('Caso de bancada');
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
      if (lesson.tip) box(`Dica de bancada: ${lesson.tip}`, '0.9 1 0.93', GREEN, '0 0.4 0.18');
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
  end.para('Concluídas as aulas e aprovadas todas as seções (nota mínima 60 em cada), a prova final de 10 questões libera, com nota mínima 60, o certificado OFICIA HENIZA imprimível com código verificável em universidade.heniza.com.', 48, 74, 12, 18);
  end.y += 12;
  end.para('Curso livre de qualificação profissional: certificado de conclusão, não é diploma tecnico nem reconhecimento do MEC.', 48, 74, 11, 16, true);
  pages.push(end);
  // Rodapé e numeração (menos capa)
  pages.forEach((p, i) => {
    if (i === 0) return;
    // Marca d'água: H gigante cobrindo a folha toda, ramos até as bordas,
    // 95% de transparência (GS05), atrás do conteúdo
    const wm = new Page();
    wm.branchH(297, 421, 460, 'GS05', true, true);
    // Páginas escuras (esquema): marca depois do fundo, antes do conteúdo
    const darkBg = p.ops[0]?.includes(`${DARK} rg 0 0 595 842 re f`);
    if (darkBg) p.ops.splice(2, 0, ...wm.ops);
    else p.ops.unshift(...wm.ops);
    p.line(48, 806, 547, 806);
    p.text(`Universidade OficIA · ${course.title}`, 48, 824, 9, false, '0.45 0.5 0.45');
    p.text(`${i + 1} / ${pages.length}`, 510, 824, 9, false, '0.45 0.5 0.45');
  });
  return buildPdf(595, 842, pages.map((p) => p.ops), arts);
}

export function buildCertificatePdf(cert: CourseCertificate, studentName: string): Uint8Array {
  const p = new Page(842, 595);
  p.rect(0, 0, 842, 595, '0.98 0.99 0.98');
  p.rect(24, 24, 794, 547, '1 1 1', GREEN);
  p.ops.push(`${GREEN} RG 3 w 36 ${595 - 559} 770 523 re S`);
  // H gigante cobrindo a folha, 95% de transparência
  p.branchH(421, 297, 340, 'GS05', true, true);
  p.branchH(92, 96, 34, 'GS35', true);
  p.branchH(752, 500, 34, 'GS35', true);
  p.center('HENIZA', 92, 26, true, DARK);
  p.center('Universidade OficIA', 122, 14, true, '0 0.5 0.22');
  p.center('CERTIFICADO OFICIA HENIZA', 182, 30, true, DARK);
  p.center('Certificamos que', 228, 13, false, '0.35 0.4 0.35');
  p.center(studentName || cert.name, 268, 28, true, '0 0.4 0.18');
  p.center('concluiu o curso livre de qualificação profissional', 304, 13, false, '0.35 0.4 0.35');
  let y = 340;
  for (const line of wrap(cert.courseTitle, 52)) { p.center(line, y, 19, true, DARK); y += 26; }
  p.center(`Carga horária: ${formatHoursPdf(cert.hours)}  -  Data: ${new Date(cert.issuedAt).toLocaleDateString('pt-BR')}`, y + 14, 13);
  p.center(`Codigo de verificação: ${cert.code}`, y + 44, 13, true, '0 0.4 0.18');
  p.center(`Confira em universidade.heniza.com/?certificado=${cert.code}`, y + 68, 11, false, '0.35 0.4 0.35');
  p.center('Curso livre de qualificação profissional - certificado de conclusão.', 512, 10, false, '0.45 0.5 0.45');
  p.center('Não é diploma tecnico nem reconhecimento do MEC.', 530, 10, false, '0.45 0.5 0.45');
  return buildPdf(842, 595, [p.ops]);
}

export function downloadPdf(bytes: Uint8Array, filename: string) {
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
