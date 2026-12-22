/**
 * Artes de cena da HENIZA Cult (Onda 1 da reconstrução EDUCA):
 * gramática de cena — ambiente + instrumento em uso + sequência ou
 * detalhe ancorado — em vez de colagem de ícones. Marcador numerado
 * nunca sobre texto: os pontos caem em detalhe do desenho e a legenda
 * vive nos chips abaixo da arte. 100% código, custo zero.
 */
export type CultPalette = {
  bg1: string; bg2: string; accent: string; accent2: string;
  gold: string; cream: string; ink: string; panel: string;
};
type MotifResult = { svg: string; points: Array<[number, number]> };
type MotifFn = (p: CultPalette) => MotifResult;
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

/** Ambiente: parede com painéis, janela com luz e piso em perspectiva. */
function room(p: CultPalette, opts: { window?: boolean; panels?: boolean } = {}) {
  let out = rr(48, 44, 864, 330, 24, p.panel, 'opacity=".55"');
  if (opts.panels !== false) {
    for (let i = 0; i < 6; i++) {
      out += rr(84 + i * 138, 76, 104, 250, 14, p.bg2, 'opacity=".8"')
        + rr(96 + i * 138, 92, 80, 218, 10, p.accent, 'opacity=".07"');
    }
  }
  if (opts.window) {
    out += rr(688, 70, 190, 210, 16, '#0e2a3a', `stroke="${p.cream}" stroke-opacity=".5" stroke-width="4"`)
      + line(783, 70, 783, 280, p.cream, 4, 'opacity=".5"')
      + line(688, 175, 878, 175, p.cream, 4, 'opacity=".5"')
      + circ(828, 118, 26, p.gold, 'opacity=".9"')
      + path('M 688 280 L 878 280 L 800 500 L 560 500 Z', p.gold, 'opacity=".10"');
  }
  out += path('M 48 374 L 912 374 L 912 500 L 48 500 Z', '#000000', 'opacity=".28"')
    + line(48, 374, 912, 374, p.accent, 3, 'opacity=".35"')
    + ell(480, 478, 380, 26, '#000', 'opacity=".35"');
  return out;
}

/** Pessoa estilizada em uso: cabeça, tronco, pernas e braços até o instrumento. */
function person(
  x: number, y: number, s: number, skin: string, shirt: string, pants: string,
  armL: [number, number], armR: [number, number], opts: { seated?: boolean; hair?: string } = {},
) {
  const hipY = y + (opts.seated ? 96 : 150) * s;
  let out = '';
  if (opts.seated) {
    out += sp(`M ${x - 18 * s} ${hipY} L ${x - 62 * s} ${hipY + 6 * s} L ${x - 66 * s} ${hipY + 92 * s}`, pants, 30 * s)
      + sp(`M ${x + 18 * s} ${hipY} L ${x + 62 * s} ${hipY + 6 * s} L ${x + 66 * s} ${hipY + 92 * s}`, pants, 30 * s);
  } else {
    out += sp(`M ${x - 14 * s} ${hipY} L ${x - 34 * s} ${hipY + 128 * s}`, pants, 30 * s)
      + sp(`M ${x + 14 * s} ${hipY} L ${x + 38 * s} ${hipY + 128 * s}`, pants, 30 * s)
      + ell(x - 38 * s, hipY + 134 * s, 24 * s, 10 * s, '#111827')
      + ell(x + 44 * s, hipY + 134 * s, 24 * s, 10 * s, '#111827');
  }
  out += path(`M ${x - 44 * s} ${hipY + 8 * s} C ${x - 48 * s} ${y + 52 * s} ${x - 30 * s} ${y + 34 * s} ${x} ${y + 34 * s} C ${x + 30 * s} ${y + 34 * s} ${x + 48 * s} ${y + 52 * s} ${x + 44 * s} ${hipY + 8 * s} Z`, shirt)
    + sp(`M ${x - 38 * s} ${y + 58 * s} L ${armL[0]} ${armL[1]}`, shirt, 26 * s)
    + sp(`M ${x + 38 * s} ${y + 58 * s} L ${armR[0]} ${armR[1]}`, shirt, 26 * s)
    + circ(armL[0], armL[1], 15 * s, skin) + circ(armR[0], armR[1], 15 * s, skin)
    + circ(x, y, 42 * s, skin)
    + path(`M ${x - 42 * s} ${y - 6 * s} A ${42 * s} ${42 * s} 0 0 1 ${x + 42 * s} ${y - 6 * s} L ${x + 42 * s} ${y - 22 * s} A ${44 * s} ${44 * s} 0 0 0 ${x - 42 * s} ${y - 22 * s} Z`, opts.hair || '#1f2937')
    + circ(x - 15 * s, y + 4 * s, 4.5 * s, '#111827') + circ(x + 15 * s, y + 4 * s, 4.5 * s, '#111827')
    + sp(`M ${x - 12 * s} ${y + 20 * s} Q ${x} ${y + 30 * s} ${x + 12 * s} ${y + 20 * s}`, '#7c2d12', 4 * s);
  return out;
}

function note(x: number, y: number, s: number, fill: string) {
  return ell(x, y, 22 * s, 15 * s, fill, `transform="rotate(-18 ${n(x)} ${n(y)})"`)
    + line(x + 19 * s, y - 4 * s, x + 19 * s, y - 84 * s, fill, 6 * s)
    + path(`M ${n(x + 19 * s)} ${n(y - 84 * s)} C ${n(x + 52 * s)} ${n(y - 74 * s)} ${n(x + 52 * s)} ${n(y - 44 * s)} ${n(x + 22 * s)} ${n(y - 34 * s)} C ${n(x + 38 * s)} ${n(y - 52 * s)} ${n(x + 36 * s)} ${n(y - 66 * s)} ${n(x + 19 * s)} ${n(y - 68 * s)} Z`, fill);
}
function staff(x1: number, x2: number, y: number, p: CultPalette, op = '.45') {
  return [0, 1, 2, 3, 4].map((i) => line(x1, y + i * 16, x2, y + i * 16, p.cream, 2, `opacity="${op}"`)).join('');
}
function wave(x: number, y: number, w: number, h: number, p: CultPalette, bars = 26) {
  let out = '';
  for (let i = 0; i < bars; i++) {
    const t = i / (bars - 1);
    const bh = h * (0.2 + 0.8 * Math.abs(Math.sin(t * 9.5) * Math.cos(t * 4.2)));
    out += rr(x + t * w, y - bh / 2, Math.max(4, w / bars * 0.48), bh, 4, i % 5 === 0 ? p.gold : p.accent, 'opacity=".92"');
  }
  return out;
}
/** Piano de cauda visto de frente/lado, com teclas e destaques. */
function piano(x: number, y: number, w: number, p: CultPalette, highlights: number[] = []) {
  const kw = w / 15;
  let keys = '';
  for (let i = 0; i < 15; i++) {
    keys += rr(x + i * kw, y + 64, kw - 2, 92, 4, highlights.includes(i) ? p.gold : '#f8fafc');
  }
  [0, 1, 3, 4, 5, 7, 8, 10, 11, 12].forEach((i) => {
    keys += rr(x + (i + 1) * kw - kw * 0.3, y + 64, kw * 0.6, 56, 4, '#111827');
  });
  return path(`M ${x - 26} ${y + 64} L ${x + w + 26} ${y + 64} L ${x + w + 6} ${y - 58} C ${x + w * 0.55} ${y - 118} ${x + w * 0.2} ${y - 96} ${x - 8} ${y - 40} Z`, '#2b1038',
    `stroke="${p.accent}" stroke-opacity=".5" stroke-width="3"`)
    + sp(`M ${x + 30} ${y - 30} C ${x + w * 0.4} ${y - 84} ${x + w * 0.75} ${y - 70} ${x + w - 20} ${y - 34}`, p.gold, 4, 'opacity=".65"')
    + rr(x - 26, y + 52, w + 52, 22, 8, '#3b0f45')
    + keys
    + line(x + 24, y + 156, x + 10, y + 238, '#1f2937', 16)
    + line(x + w - 24, y + 156, x + w - 10, y + 238, '#1f2937', 16)
    + rr(x + w / 2 - 46, y + 196, 92, 14, 6, '#1f2937')
    + [0, 1, 2].map((i) => rr(x + w / 2 - 34 + i * 28, y + 184, 18, 16, 5, p.gold)).join('');
}
function guitar(x: number, y: number, s: number, rot = -24) {
  return `<g transform="rotate(${rot} ${x} ${y})">`
    + circ(x, y + 40 * s, 62 * s, '#b45309') + circ(x + 16 * s, y - 26 * s, 48 * s, '#d97706')
    + circ(x + 6 * s, y + 6 * s, 24 * s, '#2b1608')
    + rr(x + 34 * s, y - 190 * s, 26 * s, 150 * s, 8 * s, '#6b3f22')
    + rr(x + 30 * s, y - 232 * s, 34 * s, 48 * s, 8 * s, '#3b2416')
    + [0, 1, 2].map((i) => line(x + 40 * s + i * 7 * s, y - 210 * s, x + 2 * s + i * 6 * s, y + 66 * s, '#fde68a', 2.4 * s, 'opacity=".8"')).join('')
    + '</g>';
}
function micStand(x: number, yTop: number, p: CultPalette, h = 250) {
  return line(x, yTop + 40, x, yTop + h, '#334155', 9)
    + ell(x, yTop + h + 8, 52, 12, '#111827')
    + rr(x - 17, yTop, 34, 76, 17, '#1f2937', `stroke="${p.accent}" stroke-width="3"`)
    + circ(x, yTop + 6, 24, '#475569')
    + [0, 1, 2].map((i) => sp(`M ${x - 20} ${yTop - 6 + i * 13} A 24 24 0 0 1 ${x + 20} ${yTop - 6 + i * 13}`, p.cream, 3, 'opacity=".55"')).join('')
    + sp(`M ${x + 14} ${yTop + 66} C ${x + 70} ${yTop + 130} ${x + 40} ${yTop + h - 30} ${x + 96} ${yTop + h + 4}`, '#111827', 5);
}
function speaker(x: number, y: number, s: number, p: CultPalette) {
  return rr(x, y, 120 * s, 190 * s, 14 * s, '#111827', `stroke="${p.accent}" stroke-opacity=".55" stroke-width="3"`)
    + circ(x + 60 * s, y + 128 * s, 42 * s, '#1f2937', `stroke="${p.accent}" stroke-width="${5 * s}"`)
    + circ(x + 60 * s, y + 128 * s, 18 * s, p.accent)
    + circ(x + 60 * s, y + 44 * s, 22 * s, '#1f2937', `stroke="${p.cream}" stroke-opacity=".6" stroke-width="${4 * s}"`)
    + line(x + 60 * s, y + 190 * s, x + 60 * s, y + 262 * s, '#334155', 9 * s)
    + line(x + 18 * s, y + 262 * s, x + 102 * s, y + 262 * s, '#334155', 8 * s);
}
function paper(x: number, y: number, w: number, h: number, p: CultPalette, lines = 6) {
  let out = rr(x + 8, y + 10, w, h, 12, '#000', 'opacity=".3"') + rr(x, y, w, h, 12, p.cream);
  for (let i = 0; i < lines; i++) {
    out += rr(x + 26, y + 34 + i * ((h - 56) / lines), w - 52 - (i % 3) * 30, 9, 5, i === 1 ? p.accent : p.ink, `opacity="${i === 1 ? '.9' : '.3'}"`);
  }
  return out;
}
function phone(x: number, y: number, w: number, h: number, p: CultPalette) {
  return rr(x, y, w, h, 26, '#101820', `stroke="${p.cream}" stroke-opacity=".55" stroke-width="3"`)
    + rr(x + 12, y + 16, w - 24, h - 44, 18, p.panel)
    + circ(x + w / 2, y + h - 14, 5, p.cream, 'opacity=".7"');
}

export const CULT_MOTIFS: Record<string, MotifFn> = {
  /* ---- Teoria ---- */
  'cena-som': (p) => R(
    room(p, { window: true })
    + speaker(96, 168, 1.05, p)
    + [0, 1, 2].map((i) => sp(`M ${250 + i * 34} ${205 - i * 26} A ${95 + i * 34} ${95 + i * 34} 0 0 1 ${250 + i * 34} ${395 + i * 26}`, p.gold, 6, `opacity="${0.85 - i * 0.22}"`)).join('')
    + person(560, 196, 1.05, '#8d5524', p.accent2, '#1e3a5f', [452, 330], [668, 300])
    + note(700, 210, 0.95, p.gold) + note(792, 262, 0.8, p.accent)
    + wave(430, 452, 400, 64, p, 30),
    [[156, 300], [498, 262], [700, 196]]),
  'cena-ritmo': (p) => R(
    room(p)
    + ell(480, 452, 360, 34, '#000', 'opacity=".35"')
    + person(300, 190, 1.0, '#c68642', p.accent, '#312e81', [392, 300], [452, 262])
    + circ(452, 258, 58, '#d6a15f', `stroke="${p.cream}" stroke-width="6"`)
    + [0, 1, 2, 3, 4].map((i) => circ(452 + Math.cos(i * 1.26) * 44, 258 + Math.sin(i * 1.26) * 44, 9, p.gold)).join('')
    + person(640, 196, 1.0, '#5c3a21', p.gold, '#134e4a', [548, 318], [724, 330], { hair: '#000' })
    + path('M 548 330 L 640 330 L 622 448 L 566 448 Z', '#8b4a2b')
    + ell(594, 332, 46, 14, '#fde68a')
    + path('M 806 150 L 880 330 L 732 330 Z', '#3b2416')
    + line(806, 318, 866, 190, p.gold, 8) + circ(866, 188, 17, p.accent, `stroke="${p.cream}" stroke-width="4"`)
    + [0, 1, 2, 3].map((i) => circ(150 + i * 66, 118 + (i % 2) * 22, i === 0 ? 24 : 17, i === 0 ? p.gold : p.accent)).join(''),
    [[238, 150], [452, 258], [866, 188]]),
  'cena-intervalo': (p) => R(
    room(p)
    + piano(150, 250, 560, p, [0, 4, 7])
    + sp('M 168 330 C 300 190 470 190 596 330', p.gold, 7, 'stroke-dasharray="12 10"')
    + note(168, 300, 0.9, p.gold) + note(596, 300, 0.9, p.accent)
    + person(812, 200, 1.02, '#e0ac69', p.accent, '#3b0764', [726, 322], [884, 296])
    + staff(96, 700, 108, p, '.35'),
    [[168, 300], [382, 226], [596, 300]]),
  'cena-escala': (p) => R(
    room(p, { window: true })
    + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const x = 120 + i * 92; const y = 420 - i * 36;
      return rr(x, y, 84, 30, 8, i === 0 || i === 7 ? p.gold : p.cream)
        + rr(x + 52, y - 34, 30, 36, 6, '#111827', `opacity="${[2, 6].includes(i) ? '0' : '1'}"`);
    }).join('')
    + sp('M 150 392 C 340 300 560 230 790 168', p.accent, 7, 'stroke-dasharray="12 10"')
    + person(828, 128, 0.92, '#8d5524', p.accent2, '#7f1d1d', [742, 238], [896, 214])
    + note(806, 300, 0.85, p.gold),
    [[162, 420], [492, 300], [790, 168]]),
  'cena-campo': (p) => R(
    room(p)
    + piano(110, 268, 520, p, [0, 3, 4])
    + [0, 1, 2, 3, 4, 5, 6].map((i) => {
      const x = 128 + i * 112; const major = [0, 3, 4].includes(i);
      return path(`M ${x} 168 L ${x + 42} 122 L ${x + 84} 168 Z`, major ? p.gold : p.accent2)
        + rr(x + 8, 168, 68, 56, 8, major ? p.gold : p.panel, `stroke="${p.cream}" stroke-opacity=".5" stroke-width="2"`)
        + txt(x + 42, 206, ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'][i], 24, major ? p.ink : p.cream, 900);
    }).join('')
    + person(790, 212, 1.0, '#c68642', p.accent, '#1e3a5f', [700, 330], [866, 352]),
    [[170, 138], [506, 138], [618, 138]]),
  'cena-cadencia': (p) => R(
    room(p)
    + path('M 90 470 C 300 380 420 470 560 380 C 680 302 760 360 872 268 L 872 500 L 90 500 Z', p.panel, 'opacity=".85"')
    + sp('M 120 448 C 320 356 440 448 575 356 C 690 278 770 332 858 252', p.gold, 8, 'stroke-dasharray="14 12"')
    + circ(150, 438, 40, p.accent) + txt(150, 450, 'I', 30, p.ink, 900)
    + circ(452, 398, 40, p.gold) + txt(452, 410, 'IV', 28, p.ink, 900)
    + circ(690, 308, 44, p.accent2) + txt(690, 320, 'V', 30, '#fff', 900)
    + rr(800, 120, 92, 150, 12, '#3b0f45', `stroke="${p.gold}" stroke-width="5"`)
    + circ(872, 198, 8, p.gold)
    + sp('M 812 132 L 880 132 L 880 258 L 812 258 Z', p.gold, 3, 'opacity=".5"')
    + person(300, 238, 0.98, '#5c3a21', p.accent2, '#312e81', [388, 344], [222, 366], { hair: '#000' })
    + guitar(388, 352, 0.92),
    [[112, 404], [652, 272], [846, 196]]),
  'cena-melodia-teoria': (p) => R(
    room(p, { window: true })
    + staff(96, 864, 150, p, '.4')
    + sp('M 110 330 C 250 210 340 380 470 252 C 580 146 670 330 852 196', p.gold, 8)
    + note(205, 300, 0.95, p.accent) + note(400, 320, 0.9, p.cream)
    + note(590, 196, 1.05, p.gold) + note(770, 252, 0.95, p.accent2)
    + sp('M 150 452 A 170 64 0 0 1 470 452', p.cream, 5, 'opacity=".7"')
    + sp('M 500 452 A 170 64 0 0 1 830 452', p.accent, 5)
    + person(480, 300, 0.9, '#e0ac69', p.accent, '#134e4a', [392, 402], [566, 388]),
    [[205, 300], [590, 196], [770, 252]]),
  'cena-leitura': (p) => R(
    room(p)
    + line(360, 300, 330, 478, '#334155', 10) + line(360, 300, 396, 478, '#334155', 10)
    + line(360, 300, 360, 478, '#334155', 8)
    + `<g transform="rotate(-4 360 210)">` + paper(196, 92, 328, 228, p, 0)
    + staff(228, 492, 140, p, '.75') + staff(228, 492, 228, p, '.75')
    + note(286, 196, 0.8, p.ink) + note(368, 182, 0.8, p.accent) + note(446, 206, 0.8, p.ink)
    + note(310, 282, 0.75, p.ink) + note(420, 268, 0.75, p.accent2)
    + note(246, 176, 0.9, p.ink) + '</g>'
    + person(640, 206, 1.02, '#8d5524', p.gold, '#3b0764', [540, 322], [736, 360])
    + guitar(724, 368, 0.95)
    + rr(96, 356, 190, 118, 14, p.panel, `stroke="${p.accent}" stroke-width="3"`)
    + txt(191, 404, 'Am7  D7', 30, p.cream, 900) + txt(191, 446, 'Gmaj7', 30, p.gold, 900),
    [[286, 196], [262, 458], [724, 368]]),
  'cena-ditado': (p) => R(
    room(p)
    + speaker(84, 150, 0.95, p)
    + wave(236, 210, 240, 84, p, 22)
    + person(560, 196, 1.05, '#c68642', p.accent2, '#1e3a5f', [470, 348], [650, 366])
    + sp('M 508 168 A 58 58 0 0 1 612 168', '#111827', 16)
    + rr(492, 158, 34, 62, 16, '#111827', `stroke="${p.accent}" stroke-width="4"`)
    + rr(594, 158, 34, 62, 16, '#111827', `stroke="${p.accent}" stroke-width="4"`)
    + rr(420, 392, 300, 22, 8, '#6b3f22') + line(452, 414, 440, 486, '#3b2416', 12) + line(688, 414, 700, 486, '#3b2416', 12)
    + paper(468, 318, 210, 82, p, 3)
    + line(642, 362, 700, 316, p.gold, 10) + path('M 700 316 L 716 300 L 688 300 Z', p.ink)
    + piano(716, 300, 196, p, [0, 4]),
    [[144, 272], [496, 258], [572, 356]]),
  'cena-harmonia-br': (p) => R(
    room(p, { panels: false })
    + path('M 48 44 L 912 44 L 912 374 L 48 374 Z', '#160a24')
    + [0, 1, 2].map((i) => path(`M ${190 + i * 290} 60 L ${110 + i * 290} 374 L ${300 + i * 290} 374 Z`, [p.accent, p.gold, p.accent2][i], 'opacity=".13"')).join('')
    + [190, 480, 770].map((x, i) => circ(x, 66, 20, [p.accent, p.gold, p.accent2][i])).join('')
    + person(270, 206, 1.0, '#5c3a21', p.gold, '#7f1d1d', [356, 316], [196, 348], { hair: '#000' })
    + guitar(356, 330, 0.95)
    + person(540, 196, 1.05, '#e0ac69', p.accent, '#312e81', [462, 322], [618, 300])
    + micStand(618, 226, p, 226)
    + circ(790, 330, 74, '#f8fafc', `stroke="${p.accent}" stroke-width="10"`)
    + circ(790, 330, 30, p.panel)
    + ell(700, 238, 76, 18, p.gold, 'transform="rotate(-12 700 238)"')
    + ell(838, 232, 72, 18, p.gold, 'transform="rotate(10 876 232)"')
    + paper(96, 392, 216, 96, p, 3),
    [[356, 330], [618, 252], [790, 330]]),
  /* ---- Música ---- */
  'cena-ideia': (p) => R(
    room(p, { window: true })
    + rr(96, 330, 300, 26, 10, '#6b3f22') + line(126, 356, 116, 478, '#3b2416', 13) + line(366, 356, 376, 478, '#3b2416', 13)
    + person(520, 200, 1.05, '#8d5524', p.accent, '#134e4a', [612, 300], [448, 330])
    + phone(586, 238, 92, 168, p)
    + circ(632, 306, 26, '#ef4444') + wave(600, 368, 64, 34, p, 10)
    + note(716, 196, 0.95, p.gold) + note(800, 252, 0.8, p.accent)
    + paper(140, 238, 190, 96, p, 4)
    + guitar(196, 420, 0.8, -38),
    [[632, 306], [716, 196], [234, 286]]),
  'cena-melodia-harmonia': (p) => R(
    room(p)
    + piano(120, 262, 540, p, [0, 2, 4, 7])
    + sp('M 150 300 C 300 176 470 176 620 292', p.gold, 7, 'stroke-dasharray="12 10"')
    + note(300, 216, 0.95, p.gold) + note(470, 206, 0.9, p.accent)
    + person(792, 204, 1.02, '#c68642', p.accent2, '#3b0764', [700, 330], [872, 316])
    + circ(150, 150, 38, p.accent) + txt(150, 162, 'I', 30, p.ink, 900)
    + circ(330, 118, 38, p.gold) + txt(330, 130, 'vi', 28, p.ink, 900)
    + circ(510, 150, 38, p.accent2) + txt(510, 162, 'IV', 28, '#fff', 900),
    [[300, 216], [392, 360], [728, 272]]),
  'cena-letra': (p) => R(
    room(p, { window: true })
    + rr(150, 368, 560, 26, 10, '#6b3f22') + line(190, 394, 180, 486, '#3b2416', 13) + line(670, 394, 680, 486, '#3b2416', 13)
    + paper(250, 150, 340, 224, p, 0)
    + rr(282, 182, 220, 46, 23, p.accent) + txt(392, 213, 'hook que gruda', 25, '#fff', 900)
    + [0, 1, 2, 3].map((i) => rr(282, 256 + i * 30, 270 - i * 34, 11, 6, p.ink, 'opacity=".32"')).join('')
    + person(764, 210, 1.0, '#5c3a21', p.gold, '#312e81', [668, 336], [848, 352], { hair: '#000' })
    + line(668, 336, 596, 300, p.gold, 11) + path('M 596 300 L 578 282 L 612 278 Z', p.ink)
    + note(150, 196, 0.9, p.gold),
    [[528, 205], [392, 300], [668, 336]]),
  'cena-forma': (p) => R(
    room(p, { panels: false })
    + path('M 48 44 L 912 44 L 912 374 L 48 374 Z', '#160a24')
    + [0, 1, 2, 3, 4].map((i) => {
      const x = 96 + i * 164; const h = [90, 130, 180, 250, 150][i];
      return rr(x, 430 - h, 128, h, 14, [p.accent2, p.accent, p.gold, p.accent, p.accent2][i], 'opacity=".88"')
        + txt(x + 64, 466, ['intro', 'verso', 'pré', 'REFRÃO', 'ponte'][i], 21, p.cream, 900);
    }).join('')
    + sp('M 130 320 C 300 300 430 240 580 190 C 700 150 790 220 880 260', p.cream, 7, 'stroke-dasharray="12 10"')
    + person(556, 196, 0.95, '#e0ac69', '#fff7ff', '#7f1d1d', [478, 300], [636, 282])
    + micStand(636, 214, p, 216),
    [[224, 340], [700, 214], [880, 260]]),
  'cena-arranjo': (p) => R(
    room(p, { panels: false })
    + path('M 48 44 L 912 44 L 912 374 L 48 374 Z', '#160a24')
    + [0, 1, 2].map((i) => path(`M ${200 + i * 280} 56 L ${120 + i * 280} 374 L ${310 + i * 280} 374 Z`, [p.accent2, p.gold, p.accent][i], 'opacity=".12"')).join('')
    + circ(480, 330, 86, '#f8fafc', `stroke="${p.accent}" stroke-width="11"`) + circ(480, 330, 34, p.panel)
    + ell(368, 226, 82, 19, p.gold, 'transform="rotate(-12 368 226)"')
    + ell(600, 220, 86, 19, p.gold, 'transform="rotate(10 600 220)"')
    + person(210, 200, 1.0, '#5c3a21', p.accent2, '#1e3a5f', [292, 312], [140, 344], { hair: '#000' })
    + guitar(292, 326, 0.95)
    + person(764, 204, 1.0, '#c68642', p.gold, '#134e4a', [676, 330], [844, 318])
    + piano(656, 322, 216, p, [0, 4])
    + micStand(480, 150, p, 150),
    [[292, 326], [480, 330], [764, 380]]),
  'cena-voz': (p) => R(
    room(p)
    + [0, 1, 2, 3].map((i) => rr(96 + i * 96, 84, 78, 250, 12, p.accent2, 'opacity=".28"')).join('')
    + person(430, 198, 1.08, '#e0ac69', p.accent, '#312e81', [338, 330], [522, 314])
    + sp('M 384 166 A 52 52 0 0 1 476 166', '#111827', 15)
    + rr(370, 156, 32, 58, 15, '#111827', `stroke="${p.gold}" stroke-width="4"`)
    + rr(458, 156, 32, 58, 15, '#111827', `stroke="${p.gold}" stroke-width="4"`)
    + micStand(612, 196, p, 252)
    + circ(548, 240, 52, 'none', `stroke="${p.gold}" stroke-width="9"`)
    + circ(548, 240, 46, '#ffffff', 'opacity=".14"')
    + wave(700, 400, 190, 72, p, 20)
    + rr(120, 392, 220, 84, 14, p.panel, `stroke="${p.accent}" stroke-width="3"`)
    + circ(168, 434, 20, '#ef4444') + wave(204, 434, 110, 44, p, 12),
    [[366, 264], [548, 240], [612, 222]]),
  'cena-producao': (p) => R(
    room(p)
    + rr(120, 384, 720, 26, 10, '#3b2416') + line(170, 410, 160, 486, '#241031', 13) + line(790, 410, 800, 486, '#241031', 13)
    + rr(250, 104, 460, 286, 18, '#0b1220', `stroke="${p.accent}" stroke-opacity=".6" stroke-width="4"`)
    + [0, 1, 2, 3].map((i) => rr(278, 140 + i * 56, 404, 40, 10, i % 2 ? '#172554' : '#12314a')
      + rr(296 + i * 44, 150 + i * 56, 300 - i * 38, 20, 10, [p.accent, p.gold, p.accent2, p.cream][i], 'opacity=".92"')).join('')
    + line(452, 124, 452, 374, p.gold, 5)
    + rr(430, 356, 44, 18, 8, p.gold)
    + speaker(96, 190, 0.85, p) + speaker(768, 190, 0.85, p)
    + person(480, 300, 0.82, '#8d5524', p.accent2, '#1e3a5f', [398, 392], [562, 392])
    + paper(140, 392, 176, 88, p, 3),
    [[452, 220], [156, 300], [228, 436]]),
  'cena-mix': (p) => R(
    room(p)
    + speaker(84, 140, 1.0, p) + speaker(756, 140, 1.0, p)
    + wave(330, 240, 300, 84, p, 28)
    + person(480, 150, 0.88, '#c68642', p.accent, '#312e81', [404, 262], [556, 262])
    + sp('M 440 122 A 46 46 0 0 1 520 122', '#111827', 13)
    + rr(428, 114, 28, 50, 13, '#111827') + rr(504, 114, 28, 50, 13, '#111827')
    + path('M 250 470 L 710 470 L 660 330 L 300 330 Z', '#101820')
    + path('M 300 330 L 660 330 L 710 470 L 250 470 Z', 'none', `stroke="${p.accent}" stroke-opacity=".55" stroke-width="3"`)
    + Array.from({ length: 7 }, (_, i) => {
      const x = 330 + i * 50;
      return line(x, 356, x - 12, 440, p.cream, 4, 'opacity=".45"')
        + rr(x - 20, 378 + (i % 4) * 15, 34, 16, 7, i % 3 === 0 ? p.gold : p.accent)
        + circ(x + 4, 344, 11, '#1f2937', `stroke="${i % 2 ? p.accent2 : p.accent}" stroke-width="4"`);
    }).join(''),
    [[144, 268], [480, 240], [480, 404]]),
  'cena-direitos': (p) => R(
    room(p, { window: true })
    + paper(190, 92, 330, 330, p, 0)
    + note(355, 238, 1.1, p.accent)
    + rr(238, 330, 234, 14, 7, p.ink, 'opacity=".3"')
    + sp('M 248 386 C 300 356 330 398 382 372 C 420 354 448 380 470 366', p.ink, 5)
    + circ(640, 300, 96, p.gold, `stroke="${p.cream}" stroke-width="7"`)
    + txt(640, 330, '©', 84, p.ink, 900)
    + sp('M 596 378 L 572 478 L 640 438 L 708 478 L 684 378', p.accent2, 20)
    + person(806, 216, 0.95, '#5c3a21', p.accent, '#134e4a', [724, 330], [876, 348], { hair: '#000' })
    + guitar(724, 346, 0.85),
    [[355, 238], [640, 214], [355, 386]]),
  'cena-carreira': (p) => R(
    room(p, { panels: false })
    + path('M 48 44 L 912 44 L 912 374 L 48 374 Z', '#160a24')
    + path('M 480 56 L 300 374 L 660 374 Z', p.gold, 'opacity=".14"')
    + circ(480, 64, 22, p.gold)
    + rr(300, 392, 360, 30, 12, '#241031', `stroke="${p.accent}" stroke-opacity=".6" stroke-width="3"`)
    + person(480, 190, 1.08, '#e0ac69', p.accent, '#7f1d1d', [392, 312], [566, 292])
    + guitar(566, 316, 0.95)
    + micStand(392, 216, p, 196)
    + [150, 270, 690, 810].map((x, i) => circ(x, 452, 36, i % 2 ? p.accent2 : p.accent)
      + path(`M ${x - 44} 500 C ${x - 40} 468 ${x + 40} 468 ${x + 44} 500 Z`, i % 2 ? p.accent2 : p.accent, 'opacity=".85"')).join('')
    + note(250, 180, 0.9, p.gold) + note(716, 170, 0.9, p.accent),
    [[416, 256], [566, 316], [270, 452]]),
};
