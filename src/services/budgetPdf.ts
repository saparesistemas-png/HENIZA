/**
 * Orçamento da OficIA em PDF, gerado no aparelho (sem biblioteca,
 * sem custo): diagnóstico em linguagem simples, imagem da peça
 * aberta do sistema diagnosticado, itens, total e a decisão do
 * cliente quando já registrada. A imagem é a mesma vista explodida
 * da peça viva 2025+ da EDUCA — gerada representativa, sem marca,
 * não é foto da peça do carro do cliente (rotulado no rodapé).
 */

export type BudgetPdfData = {
  plate: string;
  vehicle: string;
  customer: string;
  symptom: string;
  problemName: string;
  systemLabel: string;
  explanation: string;
  estimatedTime: string;
  items: { description: string; kind: string; qty: number; unitPrice: number }[];
  total: number;
  dueDate?: string;
  decision?: { decision: string; by: string; channel: string; at: string } | null;
  /** Vista explodida (data URI) da peça viva do sistema, se houver. */
  explodedImage?: string | null;
};

const enc = (s: string): Uint8Array => {
  const clean = s
    .replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
    .replace(/—|–/g, '-').replace(/•/g, '-').replace(/→/g, '->')
    .replace(/×/g, 'x').replace(/≥/g, '>=').replace(/✓/g, 'ok')
    .replace(/[^\n\r\t -ÿ]/g, '?');
  const out = new Uint8Array(clean.length);
  for (let i = 0; i < clean.length; i++) out[i] = clean.charCodeAt(i) & 0xff;
  return out;
};
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
const brl = (v: number) =>
  `R$ ${v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, '.').replace('.', ',')}`;

function wrap(text: string, max: number): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    if (line && (line + ' ' + w).length > max) { lines.push(line); line = w; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

/** Converte a vista explodida (webp em data URI) para JPEG embutível. */
async function jpegBytes(dataUri: string): Promise<{ bytes: Uint8Array; w: number; h: number } | null> {
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = dataUri;
    });
    const w = 960;
    const h = Math.max(1, Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * w));
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#05070a';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const b64 = canvas.toDataURL('image/jpeg', 0.82).split(',')[1] || '';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { bytes, w, h };
  } catch {
    return null;
  }
}

export async function buildBudgetPdf(data: BudgetPdfData): Promise<Blob> {
  const img = data.explodedImage ? await jpegBytes(data.explodedImage) : null;
  const today = new Date().toLocaleDateString('pt-BR');

  // Linhas do documento: [texto, fonte, tamanho, cor, espaço depois]
  type Line = { text: string; bold?: boolean; size?: number; color?: string; gap?: number; right?: string };
  const lines: Line[] = [];
  const push = (text: string, opts: Partial<Line> = {}) => lines.push({ text, ...opts });

  push(`Carro: ${data.plate}${data.vehicle ? ` - ${data.vehicle}` : ''}`, { bold: true, size: 13 });
  if (data.customer) push(`Cliente: ${data.customer}`, { size: 11 });
  push(`Data do orçamento: ${today}${data.dueDate ? ` - vencimento: ${data.dueDate}` : ''}`, { size: 11, gap: 10 });

  push('O QUE ENCONTRAMOS NO SEU CARRO', { bold: true, size: 11, color: '0.05 0.45 0.25', gap: 2 });
  if (data.symptom) wrap(`Você relatou: "${data.symptom}"`, 88).forEach((l) => push(l, { size: 11 }));
  if (data.problemName) wrap(`Diagnóstico da oficina: ${data.problemName}`, 88).forEach((l) => push(l, { size: 11, bold: true }));
  if (data.systemLabel) push(`Sistema envolvido: ${data.systemLabel}`, { size: 11 });
  wrap(data.explanation, 88).forEach((l) => push(l, { size: 11 }));
  if (data.estimatedTime) push(`Tempo estimado do serviço: ${data.estimatedTime}`, { size: 11, gap: 6 });

  const imgBlock = img ? 218 : 0;

  push('ITENS DO ORÇAMENTO', { bold: true, size: 11, color: '0.05 0.45 0.25', gap: 2 });
  for (const item of data.items) {
    const kind = item.kind === 'mao_de_obra' ? 'mão de obra' : item.kind === 'peca' ? 'peça' : 'outro';
    const label = `${item.description} (${kind}${item.qty > 1 ? ` x${item.qty}` : ''})`;
    const wrapped = wrap(label, 72);
    wrapped.forEach((l, i) =>
      push(l, { size: 11, right: i === 0 ? brl(item.qty * item.unitPrice) : undefined }));
  }
  push('TOTAL', { bold: true, size: 14, right: brl(data.total), gap: 10 });

  if (data.decision) {
    const when = new Date(data.decision.at).toLocaleString('pt-BR');
    push(
      data.decision.decision === 'aprovado'
        ? `Aprovação registrada: ${data.decision.by} aprovou via ${data.decision.channel} em ${when}.`
        : `Decisão registrada: ${data.decision.by} recusou via ${data.decision.channel} em ${when}.`,
      { size: 11, bold: true, gap: 6 });
  } else {
    push('Aguardando sua aprovação. Aprovando, a oficina libera a execução do serviço.', { size: 11, gap: 6 });
  }
  wrap(
    'A imagem mostra a peça aberta de forma ilustrativa (tecnologia atual, sem marca) para você ' +
    'entender onde está o defeito - não é foto da peça do seu carro. Qualquer item novo só entra ' +
    'com novo orçamento aprovado por você.',
    96).forEach((l) => push(l, { size: 9, color: '0.35 0.35 0.35' }));

  // Paginação simples: cabeçalho na 1ª página, imagem logo após o diagnóstico.
  const PAGE_W = 595, PAGE_H = 842, MARGIN = 50, TOP = 752, BOTTOM = 56;
  type Placed = { line: Line; y: number };
  const pages: { placed: Placed[]; imageY?: number }[] = [];
  let page: { placed: Placed[]; imageY?: number } = { placed: [] };
  let y = TOP;
  // Reserva o bloco da imagem depois das linhas do diagnóstico (antes dos itens).
  const itemsIdx = lines.findIndex((l) => l.text === 'ITENS DO ORÇAMENTO');
  lines.forEach((line, idx) => {
    if (idx === itemsIdx && img) {
      if (y - imgBlock < BOTTOM) { pages.push(page); page = { placed: [] }; y = TOP; }
      page.imageY = y - imgBlock + 44;
      y -= imgBlock;
    }
    const h = (line.size || 11) + 5 + (line.gap || 0);
    if (y - h < BOTTOM) { pages.push(page); page = { placed: [] }; y = TOP; }
    page.placed.push({ line, y });
    y -= h;
  });
  pages.push(page);

  const objects: Uint8Array[] = [];
  const addObj = (body: Uint8Array | string) => {
    objects.push(typeof body === 'string' ? enc(body) : body);
    return objects.length; // número do objeto (1-based)
  };
  const concat = (parts: Uint8Array[]) => {
    const total = parts.reduce((s, p) => s + p.length, 0);
    const out = new Uint8Array(total);
    let off = 0;
    for (const p of parts) { out.set(p, off); off += p.length; }
    return out;
  };

  // 1 catálogo, 2 páginas, 3/4 fontes, 5 imagem (opcional); páginas depois.
  const fontId = 3, fontBoldId = 4, imgId = img ? 5 : 0;
  const firstPageId = img ? 6 : 5;
  const pageIds = pages.map((_, i) => firstPageId + i * 2);

  addObj('<< /Type /Catalog /Pages 2 0 R >>');
  addObj(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  if (img) {
    addObj(concat([
      enc(`<< /Type /XObject /Subtype /Image /Width ${img.w} /Height ${img.h} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.bytes.length} >>\nstream\n`),
      img.bytes,
      enc('\nendstream'),
    ]));
  }

  pages.forEach((pg, pi) => {
    const contentId = pageIds[pi] + 1;
    const resources = img
      ? `<< /Font << /F1 ${fontId} 0 R /F2 ${fontBoldId} 0 R >> /XObject << /Im1 ${imgId} 0 R >> >>`
      : `<< /Font << /F1 ${fontId} 0 R /F2 ${fontBoldId} 0 R >> >>`;
    addObj(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
      `/Resources ${resources} /Contents ${contentId} 0 R >>`);

    let s = '';
    if (pi === 0) {
      s += '0.02 0.23 0.14 rg 0 772 595 70 re f\n';
      s += 'BT /F2 20 Tf 1 1 1 rg 50 816 Td (HENIZA OficIA) Tj ET\n';
      s += 'BT /F1 12 Tf 0.75 0.95 0.82 rg 50 794 Td (Orçamento do seu carro - diagnóstico explicado) Tj ET\n';
    }
    if (pg.imageY != null && img) {
      const iw = PAGE_W - MARGIN * 2;
      const ih = Math.min(168, (iw * img.h) / img.w);
      s += `q ${iw} 0 0 ${ih.toFixed(1)} ${MARGIN} ${pg.imageY.toFixed(1)} cm /Im1 Do Q\n`;
      s += `BT /F1 8.5 Tf 0.35 0.35 0.35 rg ${MARGIN} ${(pg.imageY - 11).toFixed(1)} Td ` +
        `(${esc('Peça aberta do sistema diagnosticado (imagem ilustrativa, sem marca).')}) Tj ET\n`;
    }
    for (const { line, y: ly } of pg.placed) {
      const size = line.size || 11;
      const color = line.color || '0.08 0.08 0.08';
      s += `BT /${line.bold ? 'F2' : 'F1'} ${size} Tf ${color} rg ${MARGIN} ${ly.toFixed(1)} Td (${esc(line.text)}) Tj ET\n`;
      if (line.right) {
        const approxW = line.right.length * size * 0.58;
        s += `BT /${line.bold ? 'F2' : 'F1'} ${size} Tf ${color} rg ` +
          `${(PAGE_W - MARGIN - approxW).toFixed(1)} ${ly.toFixed(1)} Td (${esc(line.right)}) Tj ET\n`;
      }
    }
    s += `BT /F1 8.5 Tf 0.45 0.45 0.45 rg ${MARGIN} 34 Td (HENIZA OficIA - orçamento gerado no sistema da oficina. Página ${pi + 1} de ${pages.length}.) Tj ET\n`;
    const stream = enc(s);
    addObj(concat([enc(`<< /Length ${stream.length} >>\nstream\n`), stream, enc('\nendstream')]));
  });

  const parts: Uint8Array[] = [enc('%PDF-1.4\n')];
  const offsets: number[] = [];
  let pos = parts[0].length;
  objects.forEach((body, i) => {
    offsets.push(pos);
    const chunk = concat([enc(`${i + 1} 0 obj\n`), body, enc('\nendobj\n')]);
    parts.push(chunk);
    pos += chunk.length;
  });
  const xrefPos = pos;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) xref += `${String(off).padStart(10, '0')} 00000 n \n`;
  xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  parts.push(enc(xref));
  return new Blob([concat(parts) as BlobPart], { type: 'application/pdf' });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
