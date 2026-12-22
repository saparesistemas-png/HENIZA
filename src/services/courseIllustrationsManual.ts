/**
 * Artes de cena da Art manual (Onda 3 da reconstrução EDUCA):
 * gramática própria por curso — Bordado: bastidor grande mostrando a
 * técnica dentro dele + lupa com o caminho do ponto ampliado;
 * Crochê: peça em construção + gráfico legível com símbolos ao lado.
 * Marcador numerado nunca sobre texto: os pontos caem em detalhe do
 * desenho e a legenda vive nos chips abaixo da arte. 100% código.
 */
export type ManualPalette = {
  bg1: string; bg2: string; accent: string; accent2: string;
  gold: string; cream: string; ink: string; panel: string;
};
type MotifResult = { svg: string; points: Array<[number, number]> };
type MotifFn = (p: ManualPalette) => MotifResult;
const R = (svg: string, points: Array<[number, number]>): MotifResult => ({ svg, points });

const n = (v: number) => Math.round(v * 10) / 10;
const rr = (x: number, y: number, w: number, h: number, r: number, fill: string, extra = '') =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(r)}" fill="${fill}" ${extra}/>`;
const circ = (cx: number, cy: number, r: number, fill: string, extra = '') =>
  `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${fill}" ${extra}/>`;
const ell = (cx: number, cy: number, rx: number, ry: number, fill: string, extra = '') =>
  `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${extra}/>`;
const line = (x1: number, y1: number, x2: number, y2: number, stroke: string, w = 4, extra = '') =>
  `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${stroke}" stroke-width="${n(w)}" stroke-linecap="round" ${extra}/>`;
const path = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const sp = (d: string, stroke: string, w = 5, extra = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const txt = (x: number, y: number, s: string, size = 20, fill = '#fff', weight = 800) =>
  `<text x="${n(x)}" y="${n(y)}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="middle">${s}</text>`;

/** Mesa de trabalho: tampo em perspectiva + sombra da cena. */
function mesa(p: ManualPalette) {
  return path('M 40 400 L 920 400 L 920 505 L 40 505 Z', '#000000', 'opacity=".30"')
    + line(40, 400, 920, 400, p.accent, 3, 'opacity=".35"')
    + ell(480, 482, 390, 26, '#000', 'opacity=".35"');
}

/** Bastidor grande: aro de madeira, parafuso, tecido creme. `inner`
 *  desenha a técnica dentro do círculo (centro 430,255, raio útil 168). */
function bastidor(p: ManualPalette, inner: string, tecido = '#f7ead2') {
  return ell(430, 478, 215, 24, '#000', 'opacity=".35"')
    + circ(430, 255, 196, '#8a5632')
    + circ(430, 255, 196, 'none', 'stroke="#5f3a1e" stroke-width="6"')
    + circ(430, 255, 172, tecido)
    + circ(430, 255, 172, 'none', 'stroke="#d9c7a7" stroke-width="4"')
    + inner
    + rr(402, 38, 56, 34, 8, '#9aa5b1')
    + circ(430, 34, 15, p.gold, 'stroke="#8a6d1f" stroke-width="4"')
    + line(430, 22, 430, 46, '#8a6d1f', 5);
}

/** Lupa de detalhe: círculo ampliado do caminho do ponto, ligado ao
 *  detalhe do bastidor por duas linhas-guia. Centro 795,385, raio 92. */
function lupa(p: ManualPalette, inner: string, fromX: number, fromY: number) {
  return line(fromX, fromY, 735, 320, p.gold, 3, 'stroke-dasharray="8 8" opacity=".8"')
    + line(fromX, fromY, 720, 440, p.gold, 3, 'stroke-dasharray="8 8" opacity=".8"')
    + circ(795, 385, 98, '#fff8ec')
    + inner
    + circ(795, 385, 98, 'none', `stroke="${p.gold}" stroke-width="11"`)
    + line(862, 452, 918, 498, '#8a5632', 17);
}

/** Meada de linha com faixa de papel. */
function meada(x: number, y: number, cor: string, rot = 0, s = 1) {
  let fios = '';
  for (let i = 0; i < 7; i++) fios += line(x - 24 * s + i * 8 * s, y - 62 * s, x - 24 * s + i * 8 * s, y + 62 * s, '#00000055', 2.5 * s);
  return `<g transform="rotate(${rot} ${x} ${y})">`
    + rr(x - 34 * s, y - 74 * s, 68 * s, 148 * s, 30 * s, cor) + fios
    + rr(x - 36 * s, y - 20 * s, 72 * s, 42 * s, 8 * s, '#fff8ec')
    + circ(x, y + 1 * s, 11 * s, cor) + '</g>';
}

/** Agulha de bordado com fio saindo do olho. */
function agulhaBordado(x: number, y: number, corFio: string, rot = 35, s = 1) {
  return `<g transform="rotate(${rot} ${x} ${y})">`
    + sp(`M ${x} ${y - 95 * s} C ${x + 55 * s} ${y - 130 * s} ${x + 95 * s} ${y - 95 * s} ${x + 88 * s} ${y - 40 * s}`, corFio, 6 * s)
    + line(x, y - 100 * s, x, y + 95 * s, '#d7dee8', 9 * s)
    + ell(x, y - 82 * s, 7 * s, 17 * s, 'none', `stroke="#d7dee8" stroke-width="${5 * s}"`)
    + path(`M ${x - 5 * s} ${y + 88 * s} L ${x + 5 * s} ${y + 88 * s} L ${x} ${y + 112 * s} Z`, '#d7dee8')
    + '</g>';
}

/** Flor bordada: caule haste, folhas, pétalas margarida/cheio, centro nó. */
function florBordada(cx: number, cy: number, s: number, petala: string, centro: string, folha = '#22c55e') {
  let out = sp(`M ${cx - 55 * s} ${cy + 130 * s} C ${cx - 35 * s} ${cy + 70 * s} ${cx - 18 * s} ${cy + 40 * s} ${cx - 6 * s} ${cy + 12 * s}`, '#16a34a', 11 * s);
  out += ell(cx - 62 * s, cy + 78 * s, 42 * s, 19 * s, folha, `transform="rotate(-38 ${cx - 62 * s} ${cy + 78 * s})"`);
  out += ell(cx + 38 * s, cy + 92 * s, 40 * s, 18 * s, folha, `transform="rotate(32 ${cx + 38 * s} ${cy + 92 * s})"`);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 - Math.PI / 2;
    const px = cx + Math.cos(a) * 52 * s, py = cy - 38 * s + Math.sin(a) * 52 * s;
    out += ell(px, py, 34 * s, 20 * s, petala, `transform="rotate(${n(a * 180 / Math.PI)} ${n(px)} ${n(py)})" stroke="#00000022" stroke-width="2"`);
  }
  out += circ(cx, cy - 38 * s, 27 * s, centro)
    + circ(cx - 13 * s, cy - 48 * s, 9 * s, '#00000033')
    + circ(cx + 12 * s, cy - 30 * s, 9 * s, '#00000033')
    + circ(cx + 2 * s, cy - 26 * s, 8 * s, '#00000033');
  return out;
}

/** Segmentos de ponto (contorno) entre pontos. */
function segmentos(pts: Array<[number, number]>, cor: string, w = 8) {
  let out = '';
  for (let i = 0; i < pts.length - 1; i++) out += line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], cor, w);
  return out;
}

/** Novelo com voltas e ponta solta. */
function novelo(cx: number, cy: number, r: number, cor: string, sombra: string) {
  let out = ell(cx, cy + r + 12, r * 0.95, 15, '#000', 'opacity=".3"') + circ(cx, cy, r, cor);
  for (let i = -3; i <= 3; i++) {
    out += sp(`M ${cx - r * 0.92} ${cy + i * r * 0.24} C ${cx - r * 0.3} ${cy + i * r * 0.24 - r * 0.34} ${cx + r * 0.35} ${cy + i * r * 0.24 + r * 0.34} ${cx + r * 0.92} ${cy + i * r * 0.2}`, sombra, Math.max(3, r * 0.055), 'opacity=".65"');
    out += sp(`M ${cx + i * r * 0.24} ${cy - r * 0.92} C ${cx + i * r * 0.24 - r * 0.3} ${cy - r * 0.25} ${cx + i * r * 0.24 + r * 0.3} ${cy + r * 0.35} ${cx + i * r * 0.2} ${cy + r * 0.92}`, sombra, Math.max(2.5, r * 0.045), 'opacity=".45"');
  }
  return out + ell(cx - r * 0.34, cy - r * 0.42, r * 0.28, r * 0.14, '#fff', 'opacity=".35"');
}

/** Agulha de crochê com gancho. */
function agulhaCroche(x: number, y: number, cor: string, rot = -18, s = 1) {
  return `<g transform="rotate(${rot} ${x} ${y})">`
    + rr(x - 150 * s, y - 13 * s, 70 * s, 26 * s, 13 * s, '#7c4a21')
    + line(x - 85 * s, y, x + 130 * s, y, cor, 15 * s)
    + sp(`M ${x + 130 * s} ${y} C ${x + 158 * s} ${y - 4 * s} ${x + 162 * s} ${y - 30 * s} ${x + 140 * s} ${y - 38 * s}`, cor, 13 * s)
    + '</g>';
}

/** Gráfico de crochê legível: papel, grade e símbolos grandes. */
function grafico(x: number, y: number, w: number, h: number, p: ManualPalette, linhas: string[][]) {
  let out = rr(x + 8, y + 10, w, h, 16, '#000', 'opacity=".3"')
    + rr(x, y, w, h, 16, '#fff8ec', `stroke="${p.accent}" stroke-width="3"`);
  const rows = linhas.length, cols = Math.max(...linhas.map((l) => l.length));
  const cw = (w - 36) / cols, ch = (h - 36) / rows;
  for (let i = 0; i <= cols; i++) out += line(x + 18 + i * cw, y + 18, x + 18 + i * cw, y + h - 18, '#d9c7a7', 2);
  for (let i = 0; i <= rows; i++) out += line(x + 18, y + 18 + i * ch, x + w - 18, y + 18 + i * ch, '#d9c7a7', 2);
  linhas.forEach((linha, ri) => linha.forEach((sim, ci) => {
    if (sim) out += txt(x + 18 + ci * cw + cw / 2, y + 18 + ri * ch + ch / 2 + 11, sim, 30, sim === '○' ? '#b45309' : '#9a3412', 900);
  }));
  return out;
}

/** Square de crochê em carreiras coloridas (vista de frente). */
function square(cx: number, cy: number, half: number, cores: string[]) {
  let out = ell(cx, cy + half + 16, half * 0.95, 16, '#000', 'opacity=".3"');
  cores.forEach((cor, i) => {
    const h = half * (1 - i * 0.24);
    out += rr(cx - h, cy - h, h * 2, h * 2, 14, cor, 'stroke="#00000033" stroke-width="3"');
  });
  const h0 = half * (1 - (cores.length - 1) * 0.24);
  out += circ(cx, cy, h0 * 0.42, '#fff8ec');
  // leques dos cantos
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dy]) => {
    out += circ(cx + dx * half * 0.88, cy + dy * half * 0.88, half * 0.1, '#fff8ec', 'opacity=".9"');
  });
  return out;
}

/** Fileiras de pontos com alturas diferentes (baixo/meio/alto). */
function fileirasPontos(x: number, y: number, cor: string) {
  let out = '';
  const alturas = [34, 54, 76];
  alturas.forEach((alt, ri) => {
    const baseY = y - ri * 92;
    for (let i = 0; i < 6; i++) {
      const px = x + i * 44;
      out += line(px, baseY, px, baseY - alt, cor, 11)
        + ell(px, baseY - alt - 8, 13, 9, cor);
    }
    out += line(x - 22, baseY + 8, x + 242, baseY + 8, '#00000044', 4, 'stroke-dasharray="7 7"');
  });
  return out;
}

export const MANUAL_MOTIFS: Record<string, MotifFn> = {
  // ---------- Bordado: bastidor + lupa do caminho do ponto ----------
  'bastidor-materiais': (p) => R(
    mesa(p)
    + bastidor(p,
      // trama do tecido visível + centro marcado
      Array.from({ length: 9 }, (_, i) => line(300 + i * 33, 130, 300 + i * 33, 380, '#d9c7a7', 2, 'opacity=".55"')).join('')
      + Array.from({ length: 8 }, (_, i) => line(285, 145 + i * 33, 575, 145 + i * 33, '#d9c7a7', 2, 'opacity=".55"')).join('')
      + line(398, 255, 462, 255, p.accent, 5, 'stroke-dasharray="9 8"')
      + line(430, 223, 430, 287, p.accent, 5, 'stroke-dasharray="9 8"'))
    + meada(105, 250, '#e11d48', -10) + meada(168, 265, '#16a34a', 8) + meada(105, 405, '#f59e0b', 14, 0.9)
    + agulhaBordado(655, 190, '#e11d48', 32)
    + lupa(p,
      Array.from({ length: 5 }, (_, i) => line(735 + i * 30, 310, 735 + i * 30, 460, '#c9a06c', 5)).join('')
      + Array.from({ length: 5 }, (_, i) => line(720, 325 + i * 30, 870, 325 + i * 30, '#c9a06c', 5)).join('')
      + segmentos([[745, 420], [775, 390], [805, 420], [835, 390]], '#e11d48', 11)
      + circ(775, 390, 9, '#fff') + circ(835, 390, 9, '#fff'),
      430, 255),
    [[430, 255], [795, 385], [130, 255]]),
  'bastidor-risco': (p) => R(
    mesa(p)
    + rr(70, 110, 190, 250, 12, '#fff8ec', 'transform="rotate(-6 165 235)"')
    + sp('M 165 300 C 150 250 140 215 150 180', '#94a3b8', 5, 'transform="rotate(-6 165 235)"')
    + circ(155, 160, 34, 'none', 'stroke="#94a3b8" stroke-width="5" transform="rotate(-6 165 235)"')
    + bastidor(p,
      // risco tracejado da flor sobre o tecido
      sp('M 375 385 C 395 320 410 285 424 248', '#64748b', 5, 'stroke-dasharray="11 9"')
      + circ(430, 205, 62, 'none', 'stroke="#64748b" stroke-width="5" stroke-dasharray="11 9"')
      + ell(368, 320, 44, 20, 'none', 'stroke="#64748b" stroke-width="5" stroke-dasharray="11 9" transform="rotate(-35 368 320)"')
      + ell(492, 335, 42, 19, 'none', 'stroke="#64748b" stroke-width="5" stroke-dasharray="11 9" transform="rotate(30 492 335)"'))
    + agulhaBordado(665, 185, '#64748b', 30, 0.9)
    + lupa(p,
      sp('M 725 440 C 770 390 820 350 868 322', '#64748b', 7, 'stroke-dasharray="16 12"')
      + segmentos([[730, 452], [772, 408], [812, 372]], '#e11d48', 12)
      + circ(812, 372, 10, '#fff'),
      430, 205),
    [[430, 205], [795, 385], [160, 220]]),
  'bastidor-pontos1': (p) => R(
    mesa(p)
    + bastidor(p,
      florBordada(455, 235, 1.05, '#fb7185', '#facc15')
      + segmentos([[300, 360], [335, 330], [368, 358], [400, 325]], '#0ea5e9', 8))
    + meada(115, 260, '#fb7185', -8) + agulhaBordado(660, 180, '#fb7185', 34)
    + lupa(p,
      // caminho do ponto atrás ampliado: entra, volta ao ponto anterior
      segmentos([[728, 425], [772, 382], [816, 425], [858, 382]], '#e11d48', 13)
      + [728, 772, 816, 858].map((x, i) => circ(x, i % 2 ? 382 : 425, 10, '#fff', 'stroke="#e11d48" stroke-width="4"')).join('')
      + sp('M 772 382 C 790 345 800 345 816 425', '#f59e0b', 6, 'stroke-dasharray="9 8"'),
      455, 200),
    [[455, 200], [795, 385], [115, 260]]),
  'bastidor-pontos2': (p) => R(
    mesa(p)
    + bastidor(p,
      florBordada(430, 225, 1.15, '#a78bfa', '#facc15')
      // festonê na borda inferior do tecido
      + Array.from({ length: 9 }, (_, i) => {
        const x = 320 + i * 28;
        return line(x, 392, x, 362, '#0ea5e9', 8) + line(x, 392, x + 24, 392, '#0ea5e9', 8);
      }).join(''))
    + meada(112, 255, '#a78bfa', -9) + meada(112, 405, '#0ea5e9', 12, 0.9)
    + lupa(p,
      // nó francês ampliado: enrolado + dedo segurando (arco)
      circ(795, 405, 46, '#facc15') + circ(778, 390, 16, '#00000033') + circ(814, 416, 15, '#00000033')
      + sp('M 745 330 C 780 305 825 305 852 335', '#e11d48', 9)
      + line(795, 366, 795, 318, '#d7dee8', 10)
      + ell(795, 332, 8, 16, 'none', 'stroke="#d7dee8" stroke-width="6"'),
      430, 190),
    [[430, 190], [795, 385], [430, 380]]),
  'bastidor-livre': (p) => R(
    mesa(p)
    + bastidor(p,
      florBordada(395, 215, 1.0, '#f97316', '#7c2d12')
      + circ(520, 330, 15, '#e11d48') + circ(552, 300, 11, '#facc15') + circ(495, 368, 10, '#a78bfa')
      + sp('M 500 385 C 525 355 540 335 548 312', '#16a34a', 7))
    + meada(110, 250, '#f97316', -10) + meada(110, 400, '#16a34a', 10, 0.9)
    + lupa(p,
      // texturas lado a lado: cheio liso, nó, alinhavo espaçado
      Array.from({ length: 5 }, (_, i) => line(730, 330 + i * 16, 800, 330 + i * 16, '#22c55e', 10)).join('')
      + circ(838, 345, 17, '#facc15') + circ(838, 388, 14, '#facc15') + circ(812, 368, 12, '#facc15')
      + segmentos([[730, 435], [762, 435]], '#0ea5e9', 10) + segmentos([[782, 435], [814, 435]], '#0ea5e9', 10) + segmentos([[834, 435], [862, 435]], '#0ea5e9', 10),
      520, 330),
    [[395, 180], [795, 385], [535, 345]]),
  'bastidor-pontocruz': (p) => R(
    mesa(p)
    + bastidor(p,
      Array.from({ length: 11 }, (_, i) => line(290 + i * 28, 125, 290 + i * 28, 385, '#d9c7a7', 2.5, 'opacity=".7"')).join('')
      + Array.from({ length: 10 }, (_, i) => line(290, 125 + i * 28, 570, 125 + i * 28, '#d9c7a7', 2.5, 'opacity=".7"')).join('')
      + [[4, 2], [5, 2], [6, 2], [3, 3], [4, 3], [5, 3], [6, 3], [7, 3], [4, 4], [5, 4], [6, 4], [5, 5], [4, 6], [6, 6], [5, 7]]
        .map(([cx, cy]) => {
          const x = 290 + cx * 28, y = 125 + cy * 28;
          return line(x + 4, y + 4, x + 24, y + 24, '#dc2626', 7) + line(x + 4, y + 24, x + 24, y + 4, '#b91c1c', 7);
        }).join('')
      + line(416, 255, 444, 255, '#2563eb', 5) + line(430, 241, 430, 269, '#2563eb', 5), '#fdf6e3')
    + meada(112, 260, '#dc2626', -8)
    + lupa(p,
      // X ampliado com a mesma perna por cima + avesso limpo embaixo
      line(745, 320, 845, 420, '#dc2626', 16) + line(745, 420, 845, 320, '#991b1b', 16)
      + line(730, 455, 862, 455, '#f59e0b', 9, 'stroke-dasharray="4 14"'),
      430, 255),
    [[430, 255], [795, 385], [112, 260]]),
  'bastidor-cor': (p) => R(
    mesa(p)
    + bastidor(p,
      // flor em degradê: pétalas do claro ao escuro ao redor do centro
      sp('M 430 395 C 425 350 428 315 430 278', '#16a34a', 11)
      + ell(362, 355, 46, 20, '#22c55e', 'transform="rotate(-35 362 355)"')
      + ell(498, 360, 44, 19, '#16a34a', 'transform="rotate(30 498 360)"')
      + ['#fda4af', '#fb8fab', '#fb7185', '#f43f5e', '#e11d48', '#be123c', '#881337'].map((cor, i) => {
        const a = (i / 7) * Math.PI * 2 - Math.PI / 2;
        const px = 430 + Math.cos(a) * 58, py = 215 + Math.sin(a) * 58;
        return ell(px, py, 40, 23, cor, `transform="rotate(${n(a * 180 / Math.PI)} ${n(px)} ${n(py)})" stroke="#00000022" stroke-width="2"`);
      }).join('')
      + circ(430, 215, 28, '#facc15') + circ(418, 205, 9, '#00000033') + circ(442, 224, 9, '#00000033'))
    + meada(92, 215, '#fda4af', -12, 0.95) + meada(152, 235, '#f43f5e', 4, 0.95)
    + meada(92, 385, '#881337', 10, 0.95) + meada(158, 400, '#16a34a', -6, 0.9)
    + lupa(p,
      // fileira de transição: fios dos dois tons misturados
      ['#fb7185', '#f43f5e', '#be123c'].map((cor, ri) =>
        Array.from({ length: 4 }, (_, i) => line(738, 338 + ri * 42 + i * 10, 852, 338 + ri * 42 + i * 10, cor, 8)).join('')).join('')
      + line(738, 392, 852, 392, '#fda4af', 7) + line(738, 404, 852, 404, '#be123c', 7),
      488, 180),
    [[430, 215], [795, 385], [125, 300]]),
  'bastidor-acabamento': (p) => R(
    mesa(p)
    + bastidor(p, florBordada(430, 230, 1.05, '#fb7185', '#facc15'))
    // avesso em painel ao lado
    + rr(78, 150, 150, 190, 18, '#e8dcc4', 'stroke="#b7793f" stroke-width="7"')
    + segmentos([[105, 300], [140, 265], [172, 295]], '#e11d48', 7)
    + circ(105, 300, 8, '#f59e0b')
    + line(105, 205, 200, 205, '#94a3b8', 5, 'stroke-dasharray="8 8"')
    + agulhaBordado(660, 175, '#fb7185', 30, 0.85)
    + lupa(p,
      // margem virada e franzida atrás do aro
      circ(795, 385, 72, 'none', 'stroke="#d9c7a7" stroke-width="26"')
      + Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return line(795 + Math.cos(a) * 82, 385 + Math.sin(a) * 82, 795 + Math.cos(a) * 52, 385 + Math.sin(a) * 52, '#e11d48', 7);
      }).join('')
      + circ(795, 385, 40, '#f7ead2'),
      560, 380),
    [[430, 195], [795, 385], [150, 245]]),
  'bastidor-vendavel': (p) => R(
    mesa(p)
    + bastidor(p, florBordada(430, 230, 1.1, '#e11d48', '#facc15'))
    // celular fotografando a peça
    + rr(688, 95, 128, 225, 22, '#101820', 'stroke="#94a3b8" stroke-width="4" transform="rotate(7 752 207)"')
    + rr(700, 115, 104, 175, 12, '#f7ead2', 'transform="rotate(7 752 207)"')
    + circ(752, 200, 42, 'none', 'stroke="#8a5632" stroke-width="9" transform="rotate(7 752 207)"')
    + circ(752, 195, 16, '#e11d48', 'transform="rotate(7 752 207)"')
    + circ(752, 305, 9, '#f8fafc', 'transform="rotate(7 752 207)"')
    + meada(112, 300, '#e11d48', -9)
    + lupa(p,
      // detalhe do ponto que a foto precisa mostrar
      Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return ell(795 + Math.cos(a) * 42, 385 + Math.sin(a) * 42, 34, 20, '#fb7185', `transform="rotate(${n(a * 180 / Math.PI)} ${n(795 + Math.cos(a) * 42)} ${n(385 + Math.sin(a) * 42)})"`);
      }).join('') + circ(795, 385, 24, '#facc15'),
      430, 195),
    [[430, 195], [795, 385], [752, 200]]),
  'bastidor-preco': (p) => R(
    mesa(p)
    + bastidor(p, florBordada(415, 225, 1.0, '#a78bfa', '#facc15'))
    // etiqueta de preço pendurada no aro, longe da lupa
    + sp('M 330 425 C 300 445 275 452 248 458', '#f59e0b', 5)
    + rr(95, 425, 155, 72, 14, '#fff8ec', 'stroke="#f59e0b" stroke-width="5" transform="rotate(-6 172 461)"')
    + txt(150, 468, 'R$', 34, '#92400e', 900)
    + line(185, 455, 232, 455, '#d9c7a7', 7) + line(185, 475, 218, 475, '#d9c7a7', 7)
    // caderno de motivos
    + rr(70, 150, 150, 190, 12, '#fff8ec', 'stroke="#94a3b8" stroke-width="4" transform="rotate(-5 145 245)"')
    + circ(145, 215, 32, 'none', 'stroke="#a78bfa" stroke-width="6" transform="rotate(-5 145 245)"')
    + sp('M 145 247 C 140 278 138 295 140 312', '#16a34a', 6, 'transform="rotate(-5 145 245)"')
    + lupa(p,
      // ficha da peça: linhas de conta sem prometer número
      [0, 1, 2, 3].map((i) => line(735, 340 + i * 34, 855 - (i % 2) * 35, 340 + i * 34, i === 3 ? '#16a34a' : '#94a3b8', 10)).join('')
      + circ(735, 340, 8, '#e11d48') + circ(735, 442, 8, '#16a34a'),
      500, 330),
    [[415, 190], [795, 385], [228, 438]]),

  // ---------- Crochê: peça em construção + gráfico legível ----------
  'croche-materiais': (p) => R(
    mesa(p)
    + novelo(330, 300, 125, '#f97316', '#9a3412')
    + rr(255, 262, 150, 76, 12, '#fff8ec', 'transform="rotate(-8 330 300)"')
    + line(282, 288, 378, 288, '#94a3b8', 7) + line(282, 312, 350, 312, '#94a3b8', 7)
    + sp('M 430 240 C 520 200 600 215 665 175', '#fb923c', 9)
    + agulhaCroche(625, 215, '#c084fc', -16, 1.15)
    // amostra com régua
    + rr(520, 360, 210, 120, 12, '#2dd4bf', 'stroke="#0f766e" stroke-width="5"')
    + Array.from({ length: 5 }, (_, i) => line(520, 384 + i * 24, 730, 384 + i * 24, '#0f766e', 4, 'opacity=".6"')).join('')
    + rr(505, 330, 240, 30, 8, '#facc15')
    + Array.from({ length: 9 }, (_, i) => line(530 + i * 26, 330, 530 + i * 26, 346, '#92400e', 4)).join('')
    + grafico(90, 70, 210, 150, p, [['○', '×', '×', '○'], ['×', 'T', 'T', '×'], ['○', '×', '×', '○']]),
    [[330, 300], [625, 420], [700, 190]]),
  'croche-pontos': (p) => R(
    mesa(p)
    + rr(150, 95, 430, 360, 20, '#fff8ec', 'opacity=".14"')
    + fileirasPontos(215, 420, '#f97316')
    + agulhaCroche(620, 150, '#c084fc', -14, 1.1)
    + novelo(790, 390, 82, '#38bdf8', '#075985')
    + sp('M 735 330 C 660 280 640 220 665 165', '#7dd3fc', 8)
    + grafico(640, 60, 250, 165, p, [['†', '†', '†', '†'], ['T', 'T', 'T', 'T'], ['×', '×', '×', '×'], ['○', '○', '○', '○']]),
    [[330, 345], [655, 78], [790, 390]]),
  'croche-receita': (p) => R(
    mesa(p)
    + grafico(110, 75, 400, 360, p, [
      ['○', '×', '×', '×', '○'],
      ['×', 'T', '○', 'T', '×'],
      ['×', '○', '†', '○', '×'],
      ['×', 'T', '○', 'T', '×'],
      ['○', '×', '×', '×', '○'],
    ])
    // marcador de carreira sobre o gráfico
    + rr(96, 228, 428, 16, 8, p.gold, 'opacity=".9"')
    + square(715, 290, 128, ['#38bdf8', '#facc15', '#fb7185', '#a78bfa'])
    + agulhaCroche(715, 105, '#c084fc', -12, 0.95)
    + novelo(150, 445, 52, '#fb7185', '#9f1239'),
    [[128, 92], [715, 290], [715, 100]]),
  'croche-forma': (p) => R(
    mesa(p)
    // disco abrindo com aumentos marcados
    + circ(350, 275, 165, '#38bdf8') + circ(350, 275, 122, '#7dd3fc') + circ(350, 275, 80, '#bae6fd') + circ(350, 275, 40, '#fff8ec')
    + Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return circ(350 + Math.cos(a) * 143, 275 + Math.sin(a) * 143, 13, '#facc15', 'stroke="#92400e" stroke-width="4"');
    }).join('')
    + sp('M 545 180 C 600 160 645 165 685 195', p.accent2, 8) + path('M 685 195 L 655 192 L 672 168 Z', p.accent2)
    + sp('M 545 370 C 600 395 645 390 685 360', '#fb7185', 8) + path('M 685 360 L 672 388 L 655 364 Z', '#fb7185')
    // esfera fechando
    + circ(775, 275, 92, '#f9a8d4')
    + [-45, -15, 15, 45].map((dy) => ell(775, 275 + dy, Math.sqrt(92 * 92 - dy * dy), 13, 'none', 'stroke="#be185d" stroke-width="4" opacity=".55"')).join('')
    + grafico(90, 60, 200, 130, p, [['×', '×', '×'], ['×', '○', '×'], ['×', '×', '×']]),
    [[350, 132], [775, 275], [105, 72]]),
  'croche-planas': (p) => R(
    mesa(p)
    + square(360, 275, 175, ['#a78bfa', '#38bdf8', '#facc15', '#fb7185'])
    + square(690, 175, 88, ['#fb7185', '#facc15', '#38bdf8'])
    + square(690, 385, 88, ['#38bdf8', '#a78bfa', '#facc15'])
    // junção entre squares
    + Array.from({ length: 6 }, (_, i) => line(545, 140 + i * 55, 592, 140 + i * 55, '#fff8ec', 7, 'stroke-dasharray="3 12"')).join('')
    + agulhaCroche(360, 70, '#c084fc', -10, 0.9),
    [[360, 275], [690, 175], [568, 275]]),
  'croche-circulares': (p) => R(
    mesa(p)
    // disco plano
    + circ(290, 300, 145, '#2dd4bf') + circ(290, 300, 105, '#5eead4') + circ(290, 300, 66, '#99f6e4') + circ(290, 300, 30, '#fff8ec')
    + sp('M 290 300 C 320 330 360 345 405 340', '#0f766e', 7)
    // tubo/cesto subindo reto
    + path('M 600 200 L 840 200 L 815 455 L 625 455 Z', '#f97316')
    + ell(720, 200, 120, 34, '#ffedd5', 'stroke="#9a3412" stroke-width="6"')
    + ell(720, 200, 88, 23, '#7c2d12')
    + [265, 330, 395].map((y) => sp(`M ${612 + (y - 200) * 0.1} ${y} C 680 ${y + 22} 760 ${y + 22} ${828 - (y - 200) * 0.1} ${y}`, '#9a3412', 6, 'opacity=".65"')).join('')
    + agulhaCroche(720, 110, '#c084fc', -12, 1.0)
    + grafico(90, 55, 200, 125, p, [['○', '×', '○'], ['×', '○', '×'], ['○', '×', '○']]),
    [[290, 300], [720, 200], [105, 68]]),
  'croche-amigurumi': (p) => R(
    mesa(p)
    // cabeça esfera com olhos e focinho
    + circ(400, 250, 150, '#f9a8d4')
    + [-80, -40, 0, 40, 80].map((dy) => ell(400, 250 + dy, Math.sqrt(Math.max(400, 150 * 150 - dy * dy)), 16, 'none', 'stroke="#be185d" stroke-width="4" opacity=".45"')).join('')
    + circ(345, 225, 19, '#111827') + circ(455, 225, 19, '#111827')
    + circ(352, 218, 6, '#fff') + circ(462, 218, 6, '#fff')
    + ell(400, 295, 52, 38, '#fff7ed')
    + sp('M 378 292 C 390 306 410 306 422 292', '#9f1239', 7)
    + circ(292, 145, 34, '#f9a8d4') + circ(508, 145, 34, '#f9a8d4')
    + circ(292, 145, 17, '#fbcfe8') + circ(508, 145, 17, '#fbcfe8')
    // corpo + enchimento ao lado
    + ell(400, 445, 88, 52, '#f472b6')
    + circ(690, 360, 78, '#fef3c7') + circ(650, 320, 42, '#fffbeb') + circ(725, 315, 38, '#fffbeb')
    + agulhaCroche(700, 150, '#c084fc', -14, 1.0)
    + novelo(140, 420, 58, '#f472b6', '#9f1239'),
    [[400, 225], [690, 350], [140, 420]]),
  'croche-acabamento': (p) => R(
    mesa(p)
    // peça bloqueada com alfinetes na tábua
    + rr(150, 105, 430, 350, 18, '#c9a06c', 'stroke="#8a5632" stroke-width="6"')
    + square(365, 280, 138, ['#38bdf8', '#facc15', '#fb7185'])
    + [[205, 140], [525, 140], [205, 420], [525, 420], [365, 128], [365, 432]].map(([x, y]) =>
      circ(x, y, 11, '#e11d48', 'stroke="#fff" stroke-width="3"') + line(x, y, x + (x < 365 ? 26 : -26), y + (y < 280 ? 26 : -26), '#d7dee8', 5)).join('')
    // agulha de tapeçaria escondendo a ponta
    + line(640, 160, 800, 300, '#d7dee8', 10)
    + ell(652, 172, 9, 20, 'none', 'stroke="#d7dee8" stroke-width="6" transform="rotate(41 652 172)"')
    + sp('M 645 155 C 590 110 540 120 505 165', '#fb7185', 8)
    // zíper/forro
    + rr(640, 360, 230, 95, 16, '#2dd4bf')
    + line(655, 408, 855, 408, '#0f766e', 9)
    + Array.from({ length: 10 }, (_, i) => line(668 + i * 20, 396, 668 + i * 20, 420, '#f8fafc', 5)).join('')
    + rr(700, 392, 34, 32, 8, '#facc15'),
    [[365, 280], [725, 230], [755, 408]]),
  'croche-cor': (p) => R(
    mesa(p)
    // peça listrada com troca de cor limpa
    + rr(220, 110, 340, 350, 20, '#38bdf8')
    + rr(220, 185, 340, 62, 4, '#facc15') + rr(220, 247, 340, 62, 4, '#fb7185')
    + rr(220, 309, 340, 62, 4, '#a78bfa') + rr(220, 371, 340, 89, 18, '#2dd4bf')
    + Array.from({ length: 6 }, (_, i) => line(220, 140 + i * 58, 560, 140 + i * 58, '#00000033', 5)).join('')
    + line(560, 247, 640, 247, '#fb7185', 9) + circ(560, 247, 12, '#fff', 'stroke="#fb7185" stroke-width="5"')
    + novelo(720, 190, 78, '#fb7185', '#9f1239')
    + novelo(720, 380, 78, '#a78bfa', '#5b21b6')
    + agulhaCroche(390, 70, '#c084fc', -10, 0.9)
    + grafico(70, 80, 130, 170, p, [['T'], ['T'], ['×'], ['×']]),
    [[390, 278], [720, 190], [560, 247]]),
  'croche-preco': (p) => R(
    mesa(p)
    + square(360, 270, 165, ['#fb7185', '#facc15', '#38bdf8', '#a78bfa'])
    // celular fotografando
    + rr(665, 85, 125, 220, 22, '#101820', 'stroke="#94a3b8" stroke-width="4" transform="rotate(7 727 195)"')
    + rr(677, 105, 101, 170, 12, '#fff8ec', 'transform="rotate(7 727 195)"')
    + rr(695, 135, 65, 65, 8, '#fb7185', 'transform="rotate(7 727 195)"')
    + rr(708, 148, 39, 39, 6, '#facc15', 'transform="rotate(7 727 195)"')
    + circ(727, 292, 9, '#f8fafc', 'transform="rotate(7 727 195)"')
    // etiqueta de preço
    + sp('M 510 385 C 555 405 580 420 600 442', '#f59e0b', 5)
    + rr(575, 430, 150, 72, 14, '#fff8ec', 'stroke="#f59e0b" stroke-width="5" transform="rotate(-8 650 466)"')
    + txt(625, 470, 'R$', 32, '#92400e', 900)
    + novelo(130, 420, 55, '#38bdf8', '#075985'),
    [[360, 270], [727, 195], [712, 442]]),
};
