import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Pause, Play, RotateCcw, Scan, Split } from 'lucide-react';

/**
 * 3D didático interativo das lições da HENIZA EDUCA (freio, suspensão e motor).
 * Modelo esquemático próprio, gerado por código — sem imagem/modelo de terceiros,
 * sem biblioteca pesada: gira em todas as direções, zoom com pinça, vista
 * explodida, raio-X (transparência) e animação do funcionamento.
 * Não é peça de um modelo específico: ensina o conjunto e os pontos de conferência.
 */

type V3 = [number, number, number];
type Shape =
  | { k: 'box'; c: V3; s: V3; ry?: number; rz?: number }
  | { k: 'cyl'; c: V3; r: number; h: number; axis?: 'x' | 'y' | 'z' }
  | { k: 'disc'; c: V3; r: number; hole: number; t: number; axis?: 'x' | 'y' | 'z' }
  | { k: 'sphere'; c: V3; r: number }
  | { k: 'torus'; c: V3; R: number; r: number; axis?: 'x' | 'y' | 'z' }
  | { k: 'cone'; c: V3; r: number; h: number }
  | { k: 'helix'; c: V3; R: number; r: number; h: number; turns: number };

type Part = {
  /** índice na lista de pontos da cena (courseScenes) que esta peça representa */
  sceneIndex: number;
  color: string;
  shapes: Shape[];
  explode: V3;
  anchor: V3;
  /** peça externa que fica transparente no raio-X */
  shell?: boolean;
  /** deslocamento animado (t em segundos) */
  anim?: (t: number) => V3;
  /** rotação própria animada em torno do eixo z local */
  spinZ?: number;
};

export type Lesson3DKind = 'freio' | 'suspensao' | 'motor';

const MODELS: Record<Lesson3DKind, { title: string; hint: string; parts: Part[] }> = {
  freio: {
    title: 'Freio em 3D — disco, pastilhas e pinça',
    hint: 'Arraste para girar em qualquer direção, pinça para zoom, toque nos números.',
    parts: [
      { sceneIndex: 0, color: '#9fb3c8', explode: [0, 0, -0.9], anchor: [-0.85, 0.75, 0], spinZ: 0.9,
        shapes: [
          { k: 'disc', c: [0, 0, 0], r: 1.25, hole: 0.42, t: 0.16, axis: 'z' },
          { k: 'disc', c: [0, 0, 0], r: 0.95, hole: 0.88, t: 0.2, axis: 'z' },
        ] },
      { sceneIndex: 6, color: '#5b6b7d', explode: [0, 0, -1.7], anchor: [0, 0, 0.1],
        shapes: [
          { k: 'cyl', c: [0, 0, -0.05], r: 0.42, h: 0.34, axis: 'z' },
          { k: 'cyl', c: [0.24, 0.24, 0.16], r: 0.07, h: 0.14, axis: 'z' },
          { k: 'cyl', c: [-0.24, 0.24, 0.16], r: 0.07, h: 0.14, axis: 'z' },
          { k: 'cyl', c: [0.24, -0.24, 0.16], r: 0.07, h: 0.14, axis: 'z' },
          { k: 'cyl', c: [-0.24, -0.24, 0.16], r: 0.07, h: 0.14, axis: 'z' },
        ] },
      { sceneIndex: 1, color: '#d97706', explode: [0.9, 0.35, 0.55], anchor: [1.05, 0.15, 0.22],
        anim: (t) => [0, 0, -0.07 * (0.5 + 0.5 * Math.sin(t * 2.2))],
        shapes: [{ k: 'box', c: [1.02, 0, 0.24], s: [0.5, 0.95, 0.13], rz: 0 }] },
      { sceneIndex: 1, color: '#b45309', explode: [0.9, 0.35, -0.55], anchor: [1.05, -0.35, -0.22],
        anim: (t) => [0, 0, 0.07 * (0.5 + 0.5 * Math.sin(t * 2.2))],
        shapes: [{ k: 'box', c: [1.02, 0, -0.24], s: [0.5, 0.95, 0.13] }] },
      { sceneIndex: 2, color: '#dc2626', explode: [1.7, 0.5, 0], anchor: [1.45, 0.45, 0], shell: true,
        shapes: [
          { k: 'box', c: [1.18, 0, 0.42], s: [0.62, 1.15, 0.22] },
          { k: 'box', c: [1.18, 0, -0.42], s: [0.62, 1.15, 0.22] },
          { k: 'box', c: [1.42, 0, 0], s: [0.2, 1.15, 1.05] },
          { k: 'cyl', c: [0.95, 0.62, 0], r: 0.08, h: 0.9, axis: 'z' },
          { k: 'cyl', c: [0.95, -0.62, 0], r: 0.08, h: 0.9, axis: 'z' },
        ] },
      { sceneIndex: 3, color: '#334155', explode: [0.6, 1.4, 0.4], anchor: [1.2, 1.05, 0.3],
        shapes: [
          { k: 'torus', c: [0.75, 0.95, 0.25], R: 0.42, r: 0.07, axis: 'x' },
          { k: 'cyl', c: [1.15, 0.62, 0.25], r: 0.07, h: 0.4, axis: 'y' },
        ] },
      { sceneIndex: 5, color: '#0ea5e9', explode: [-0.8, -1.2, 0.6], anchor: [-0.55, -0.95, 0.25],
        shapes: [
          { k: 'box', c: [-0.55, -0.95, 0.1], s: [0.22, 0.3, 0.22] },
          { k: 'cyl', c: [-0.55, -0.72, 0.1], r: 0.06, h: 0.3, axis: 'y' },
        ] },
    ],
  },
  suspensao: {
    title: 'Suspensão em 3D — amortecedor, mola e bandeja',
    hint: 'Arraste para girar em qualquer direção, pinça para zoom, toque nos números.',
    parts: [
      { sceneIndex: 2, color: '#475569', explode: [0, 1.5, 0], anchor: [0, 1.62, 0],
        shapes: [
          { k: 'disc', c: [0, 1.5, 0], r: 0.52, hole: 0.12, t: 0.16, axis: 'y' },
          { k: 'cyl', c: [0.34, 1.62, 0.34], r: 0.05, h: 0.18, axis: 'y' },
          { k: 'cyl', c: [-0.34, 1.62, 0.34], r: 0.05, h: 0.18, axis: 'y' },
          { k: 'cyl', c: [0, 1.62, -0.4], r: 0.05, h: 0.18, axis: 'y' },
        ] },
      { sceneIndex: 1, color: '#2563eb', explode: [-1.3, 0.5, 0], anchor: [-0.48, 0.75, 0],
        shapes: [{ k: 'helix', c: [0, 0.72, 0], R: 0.46, r: 0.075, h: 1.35, turns: 5 }] },
      { sceneIndex: 0, color: '#eab308', explode: [1.3, 0.2, 0], anchor: [0.3, 0.1, 0],
        shapes: [
          { k: 'cyl', c: [0, 0.15, 0], r: 0.24, h: 1.5, axis: 'y' },
          { k: 'cyl', c: [0, 1.05, 0], r: 0.09, h: 0.7, axis: 'y' },
          { k: 'cone', c: [0, 1.28, 0], r: 0.2, h: 0.3 },
        ] },
      { sceneIndex: 3, color: '#64748b', explode: [0, -1.3, 0.5], anchor: [0.55, -1.05, 0.2],
        anim: (t) => [0, 0.1 * Math.sin(t * 2.6), 0],
        shapes: [
          { k: 'box', c: [0.45, -1.05, 0], s: [1.5, 0.14, 0.85], rz: -0.1 },
          { k: 'cyl', c: [-0.25, -0.98, 0.3], r: 0.16, h: 0.34, axis: 'x' },
          { k: 'cyl', c: [-0.25, -0.98, -0.3], r: 0.16, h: 0.34, axis: 'x' },
        ] },
      { sceneIndex: 4, color: '#f97316', explode: [1.1, -0.9, 0.6], anchor: [1.15, -0.85, 0],
        anim: (t) => [0, 0.1 * Math.sin(t * 2.6), 0],
        shapes: [
          { k: 'sphere', c: [1.12, -0.92, 0], r: 0.17 },
          { k: 'cyl', c: [1.12, -0.68, 0], r: 0.07, h: 0.36, axis: 'y' },
        ] },
      { sceneIndex: 6, color: '#10b981', explode: [-1.2, -0.4, 0.7], anchor: [-0.75, 0.15, 0.45],
        shapes: [
          { k: 'cyl', c: [-0.72, -0.15, 0.45], r: 0.055, h: 1.1, axis: 'y' },
          { k: 'sphere', c: [-0.72, 0.42, 0.45], r: 0.11 },
          { k: 'sphere', c: [-0.72, -0.72, 0.45], r: 0.11 },
        ] },
      { sceneIndex: 5, color: '#a855f7', explode: [0.4, -0.5, 1.5], anchor: [1.05, -0.55, 0.85],
        shapes: [
          { k: 'cyl', c: [0.55, -0.62, 0.85], r: 0.07, h: 1.15, axis: 'x' },
          { k: 'sphere', c: [1.12, -0.62, 0.85], r: 0.14 },
        ] },
    ],
  },
  motor: {
    title: 'Motor em 3D — pistões, válvulas e compressão',
    hint: 'Arraste para girar em qualquer direção, pinça para zoom, toque nos números. Use o raio-X para ver dentro do bloco.',
    parts: [
      { sceneIndex: 1, color: '#64748b', explode: [0, 1.6, 0], anchor: [-0.9, 1.05, 0], shell: true,
        shapes: [
          { k: 'box', c: [0, 0.98, 0], s: [2.5, 0.42, 0.95] },
          { k: 'cyl', c: [0, 1.28, 0], r: 0.11, h: 2.3, axis: 'x' },
        ] },
      { sceneIndex: 2, color: '#cbd5e1', explode: [0, 0.2, 1.4], anchor: [-0.45, 0.35, 0.3],
        shapes: [0, 1, 2, 3].map((i) => ({ k: 'cyl' as const, c: [-0.9 + i * 0.6, 0.35, 0] as V3, r: 0.24, h: 0.34, axis: 'y' as const })) },
      { sceneIndex: 3, color: '#94a3b8', explode: [0, -0.7, 1.2], anchor: [0.9, -0.55, 0.3],
        shapes: [
          { k: 'cyl', c: [0, -0.55, 0], r: 0.13, h: 2.5, axis: 'x' },
          { k: 'disc', c: [-1.05, -0.55, 0], r: 0.34, hole: 0.13, t: 0.14, axis: 'x' },
          { k: 'disc', c: [-0.35, -0.55, 0], r: 0.34, hole: 0.13, t: 0.14, axis: 'x' },
          { k: 'disc', c: [0.35, -0.55, 0], r: 0.34, hole: 0.13, t: 0.14, axis: 'x' },
          { k: 'disc', c: [1.05, -0.55, 0], r: 0.34, hole: 0.13, t: 0.14, axis: 'x' },
        ] },
      { sceneIndex: 0, color: '#1f2937', explode: [-1.9, 0.3, 0], anchor: [-1.55, 0.35, 0],
        shapes: [
          { k: 'disc', c: [-1.45, 1.0, 0], r: 0.34, hole: 0.1, t: 0.12, axis: 'x' },
          { k: 'disc', c: [-1.45, -0.55, 0], r: 0.3, hole: 0.1, t: 0.12, axis: 'x' },
          { k: 'box', c: [-1.45, 0.22, 0.3], s: [0.1, 1.55, 0.09] },
          { k: 'box', c: [-1.45, 0.22, -0.3], s: [0.1, 1.55, 0.09] },
        ] },
      { sceneIndex: 5, color: '#475569', explode: [0, -1.6, 0], anchor: [0.7, -1.15, 0],
        shapes: [{ k: 'box', c: [0, -1.12, 0], s: [2.3, 0.42, 0.9] }] },
      { sceneIndex: 6, color: '#0ea5e9', explode: [2.1, 0.2, 0], anchor: [1.85, 0.35, 0],
        shapes: [
          { k: 'box', c: [1.8, 0.25, 0], s: [0.22, 1.7, 1.25] },
          { k: 'disc', c: [1.62, 0.25, 0], r: 0.42, hole: 0.12, t: 0.08, axis: 'x' },
        ] },
      { sceneIndex: 4, color: '#eab308', explode: [-0.9, -1.2, 0.8], anchor: [-1.15, -0.95, 0.3],
        shapes: [{ k: 'cyl', c: [-1.15, -0.92, 0], r: 0.2, h: 0.3, axis: 'x' }] },
      // bloco (casca) — sem ponto próprio, transparente no raio-X
      { sceneIndex: 2, color: '#334155', explode: [0, 0, -1.3], anchor: [0, 0, 0], shell: true,
        shapes: [{ k: 'box', c: [0, 0.05, 0], s: [2.5, 1.5, 0.95] }] },
    ],
  },
};

export const lesson3DKind = (sceneId?: string): Lesson3DKind | null =>
  sceneId === 'freio' ? 'freio'
  : sceneId === 'suspensao' ? 'suspensao'
  : sceneId === 'motor-interno' || sceneId === 'motor' ? 'motor'
  : null;

/* ---------- geometria ---------- */
type Face = { pts: V3[]; color: string; part: number; shell: boolean };

const rotAxis = (p: V3, axis: 'x' | 'y' | 'z'): V3 =>
  axis === 'z' ? p : axis === 'y' ? [p[0], p[2], -p[1]] : [p[2], p[1], -p[0]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

function shapeFaces(s: Shape): V3[][] {
  const out: V3[][] = [];
  const seg = 22;
  if (s.k === 'box') {
    const [x, y, z] = [s.s[0] / 2, s.s[1] / 2, s.s[2] / 2];
    const v: V3[] = [[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]];
    const rot = (p: V3): V3 => {
      let [a, b, c] = p;
      if (s.rz) { const co = Math.cos(s.rz), si = Math.sin(s.rz); [a, b] = [a * co - b * si, a * si + b * co]; }
      if (s.ry) { const co = Math.cos(s.ry), si = Math.sin(s.ry); [a, c] = [a * co + c * si, -a * si + c * co]; }
      return add([a, b, c], s.c);
    };
    [[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]].forEach((f) => out.push(f.map((i) => rot(v[i]))));
  } else if (s.k === 'cyl' || s.k === 'disc') {
    const axis = s.axis || 'y';
    const h = (s.k === 'cyl' ? s.h : s.t) / 2;
    const hole = s.k === 'disc' ? s.hole : 0;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      const P = (r: number, a: number, zz: number): V3 => add(rotAxis([Math.cos(a) * r, Math.sin(a) * r, zz], axis), s.c);
      out.push([P(s.r, a0, -h), P(s.r, a1, -h), P(s.r, a1, h), P(s.r, a0, h)]);
      if (hole > 0) {
        out.push([P(hole, a1, -h), P(hole, a0, -h), P(hole, a0, h), P(hole, a1, h)]);
        out.push([P(hole, a0, h), P(s.r, a0, h), P(s.r, a1, h), P(hole, a1, h)]);
        out.push([P(s.r, a0, -h), P(hole, a0, -h), P(hole, a1, -h), P(s.r, a1, -h)]);
      } else {
        out.push([add(rotAxis([0, 0, h], axis), s.c), P(s.r, a0, h), P(s.r, a1, h)]);
        out.push([add(rotAxis([0, 0, -h], axis), s.c), P(s.r, a1, -h), P(s.r, a0, -h)]);
      }
    }
  } else if (s.k === 'sphere') {
    const la = 10, lo = 16;
    const P = (i: number, j: number): V3 => {
      const th = (i / la) * Math.PI, ph = (j / lo) * Math.PI * 2;
      return add([s.r * Math.sin(th) * Math.cos(ph), s.r * Math.cos(th), s.r * Math.sin(th) * Math.sin(ph)], s.c);
    };
    for (let i = 0; i < la; i++) for (let j = 0; j < lo; j++) out.push([P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)]);
  } else if (s.k === 'torus') {
    const axis = s.axis || 'z', a2 = 10;
    const P = (i: number, j: number): V3 => {
      const u = (i / seg) * Math.PI * 2, v = (j / a2) * Math.PI * 2;
      const rr = s.R + s.r * Math.cos(v);
      return add(rotAxis([rr * Math.cos(u), rr * Math.sin(u), s.r * Math.sin(v)], axis), s.c);
    };
    for (let i = 0; i < seg; i++) for (let j = 0; j < a2; j++) out.push([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]);
  } else if (s.k === 'cone') {
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      const P = (a: number): V3 => add([Math.cos(a) * s.r, -s.h / 2, Math.sin(a) * s.r], s.c);
      out.push([add([0, s.h / 2, 0], s.c), P(a1), P(a0)]);
      out.push([add([0, -s.h / 2, 0], s.c), P(a0), P(a1)]);
    }
  } else if (s.k === 'helix') {
    const steps = s.turns * 18, sides = 7;
    const center = (i: number): V3 => {
      const a = (i / steps) * s.turns * Math.PI * 2;
      return [s.c[0] + Math.cos(a) * s.R, s.c[1] - s.h / 2 + (i / steps) * s.h, s.c[2] + Math.sin(a) * s.R];
    };
    for (let i = 0; i < steps; i++) {
      const c0 = center(i), c1 = center(i + 1);
      for (let j = 0; j < sides; j++) {
        const a0 = (j / sides) * Math.PI * 2, a1 = ((j + 1) / sides) * Math.PI * 2;
        const off = (a: number): V3 => [Math.cos(a) * s.r, 0, Math.sin(a) * s.r];
        out.push([add(c0, off(a0)), add(c0, off(a1)), add(c1, off(a1)), add(c1, off(a0))]);
      }
    }
  }
  return out;
}

const shade = (hex: string, f: number): string => {
  const n = parseInt(hex.slice(1), 16);
  const cl = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${cl((n >> 16) & 255)},${cl((n >> 8) & 255)},${cl(n & 255)})`;
};

/* ---------- componente ---------- */
export function Lesson3D({ kind, selected, onSelect }: {
  kind: Lesson3DKind; selected: number; onSelect: (sceneIndex: number) => void;
}) {
  const model = MODELS[kind];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef({ rx: -0.45, ry: 0.7, zoom: 1, explode: 0, xray: kind === 'motor', anim: true, spin: false, t: 0 });
  const [ui, setUi] = useState({ explode: false, xray: kind === 'motor', anim: true, spin: false });
  const anchorsRef = useRef<{ x: number; y: number; sceneIndex: number }[]>([]);

  useEffect(() => { state.current.xray = ui.xray; state.current.anim = ui.anim; state.current.spin = ui.spin; }, [ui]);
  useEffect(() => {
    const target = ui.explode ? 1 : 0;
    const id = window.setInterval(() => {
      const s = state.current;
      s.explode += (target - s.explode) * 0.14;
      if (Math.abs(target - s.explode) < 0.01) { s.explode = target; window.clearInterval(id); }
    }, 30);
    return () => window.clearInterval(id);
  }, [ui.explode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0; let last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const s = state.current;
      if (s.anim) s.t += dt;
      if (s.spin) s.ry += dt * 0.7;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = canvas.clientWidth, H = canvas.clientHeight;
      if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const grad = ctx.createRadialGradient(W / 2, H / 2, 30, W / 2, H / 2, Math.max(W, H) * 0.75);
      grad.addColorStop(0, '#10241a'); grad.addColorStop(1, '#050a07');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);

      const cosY = Math.cos(s.ry), sinY = Math.sin(s.ry), cosX = Math.cos(s.rx), sinX = Math.sin(s.rx);
      const view = (p: V3): V3 => {
        const x = p[0] * cosY + p[2] * sinY, z0 = -p[0] * sinY + p[2] * cosY;
        return [x, p[1] * cosX - z0 * sinX, p[1] * sinX + z0 * cosX];
      };
      const scale = Math.min(W, H) * 0.30 * s.zoom;
      const proj = (p: V3): [number, number, number] => {
        const v = view(p); const f = 7 / (7 - v[2]);
        return [W / 2 + v[0] * scale * f, H / 2 - v[1] * scale * f, v[2]];
      };

      // pistões do motor sobem/descem em fases; demais peças usam anim próprio
      const faces: (Face & { depth: number; pts2: [number, number][]; light: number })[] = [];
      model.parts.forEach((part, pi) => {
        const off: V3 = [
          part.explode[0] * s.explode, part.explode[1] * s.explode, part.explode[2] * s.explode,
        ];
        if (s.anim && part.anim) { const a = part.anim(s.t); off[0] += a[0]; off[1] += a[1]; off[2] += a[2]; }
        part.shapes.forEach((shape, si) => {
          let sh = shape;
          if (kind === 'motor' && pi === 1 && s.anim) {
            const phase = [0, Math.PI, Math.PI, 0][si] || 0;
            const dy = 0.22 * Math.sin(s.t * 3.2 + phase);
            sh = { ...shape, c: [shape.c[0], shape.c[1] + dy, shape.c[2]] } as Shape;
          }
          if (kind === 'suspensao' && pi === 1 && s.anim) {
            const comp = 1 - 0.16 * (0.5 + 0.5 * Math.sin(s.t * 2.6));
            sh = { ...(shape as Extract<Shape, { k: 'helix' }>), h: 1.35 * comp };
          }
          shapeFaces(sh).forEach((pts) => {
            let moved = pts.map((p) => add(p, off));
            if (part.spinZ && s.anim) {
              const a = s.t * part.spinZ, co = Math.cos(a), si2 = Math.sin(a);
              moved = moved.map((p) => [p[0] * co - p[1] * si2, p[0] * si2 + p[1] * co, p[2]] as V3);
            }
            const v = moved.map(view);
            const u: V3 = [v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]];
            const w: V3 = [v[2][0] - v[0][0], v[2][1] - v[0][1], v[2][2] - v[0][2]];
            const n: V3 = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
            const nl = Math.hypot(...n) || 1;
            const light = 0.45 + 0.55 * Math.abs((n[0] * -0.4 + n[1] * 0.75 + n[2] * 0.55) / nl);
            const pts2 = moved.map((p) => { const q = proj(p); return [q[0], q[1]] as [number, number]; });
            faces.push({ pts: moved, color: part.color, part: pi, shell: !!part.shell,
              depth: v.reduce((acc, p) => acc + p[2], 0) / v.length, pts2, light });
          });
        });
      });
      faces.sort((a, b) => a.depth - b.depth);
      faces.forEach((f) => {
        const alpha = f.shell && s.xray ? 0.16 : 1;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        f.pts2.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
        ctx.closePath();
        ctx.fillStyle = shade(f.color, f.light);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 0.6; ctx.stroke();
      });
      ctx.globalAlpha = 1;

      // pontos numerados tocáveis
      const seen = new Set<number>();
      anchorsRef.current = [];
      model.parts.forEach((part) => {
        if (seen.has(part.sceneIndex)) return;
        seen.add(part.sceneIndex);
        const p = add(part.anchor, [part.explode[0] * s.explode, part.explode[1] * s.explode, part.explode[2] * s.explode]);
        const [x, y] = proj(p);
        anchorsRef.current.push({ x, y, sceneIndex: part.sceneIndex });
        const active = part.sceneIndex === selected;
        ctx.beginPath(); ctx.arc(x, y, active ? 17 : 14, 0, Math.PI * 2);
        ctx.fillStyle = active ? '#00FF66' : 'rgba(4,21,10,.9)'; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#00FF66'; ctx.stroke();
        ctx.fillStyle = active ? '#04150a' : '#00FF66';
        ctx.font = '900 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(part.sceneIndex + 1), x, y + 0.5);
      });
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [kind, model, selected]);

  /* gestos: arrastar gira em qualquer direção, pinça dá zoom, toque escolhe ponto */
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ moved: 0, pinch: 0, downAt: 0 });
  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    gesture.current.moved = 0; gesture.current.downAt = Date.now();
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current.pinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const s = state.current;
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (gesture.current.pinch > 0) s.zoom = Math.max(0.55, Math.min(2.6, s.zoom * (d / gesture.current.pinch)));
      gesture.current.pinch = d; gesture.current.moved += 4;
      return;
    }
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    gesture.current.moved += Math.abs(dx) + Math.abs(dy);
    s.ry += dx * 0.011;
    s.rx = Math.max(-1.5, Math.min(1.5, s.rx + dy * 0.011));
  };
  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (gesture.current.moved < 8 && Date.now() - gesture.current.downAt < 450) {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      let best: { d: number; sceneIndex: number } | null = null;
      anchorsRef.current.forEach((a) => {
        const d = Math.hypot(a.x - x, a.y - y);
        if (!best || d < best.d) best = { d, sceneIndex: a.sceneIndex };
      });
      if (best && (best as { d: number }).d < 36) onSelect((best as { sceneIndex: number }).sceneIndex);
    }
  };

  const btn = (active: boolean) =>
    `inline-flex min-h-[42px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black ${active ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda text-slate-200'}`;

  return (
    <div>
      <p className="text-sm font-black text-white">🧊 {model.title}</p>
      <p className="text-xs text-slate-400">{model.hint} Modelo didático do conjunto, não de um carro específico.</p>
      <canvas ref={canvasRef} role="img" aria-label={model.title}
        className="mt-2 block h-[340px] w-full touch-none rounded-xl border border-tech-borda sm:h-[420px]"
        onPointerDown={onPointerDown} onPointerMove={onPointerMove}
        onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
        onWheel={(e) => { state.current.zoom = Math.max(0.55, Math.min(2.6, state.current.zoom * (e.deltaY < 0 ? 1.09 : 0.92))); }} />
      <div className="mt-2 flex flex-wrap gap-1.5">
        <button type="button" className={btn(ui.anim)} aria-pressed={ui.anim}
          onClick={() => setUi((u) => ({ ...u, anim: !u.anim }))}>
          {ui.anim ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />} Funcionamento
        </button>
        <button type="button" className={btn(ui.explode)} aria-pressed={ui.explode}
          onClick={() => setUi((u) => ({ ...u, explode: !u.explode }))}>
          <Split className="h-3.5 w-3.5" /> Separar peças
        </button>
        <button type="button" className={btn(ui.xray)} aria-pressed={ui.xray}
          onClick={() => setUi((u) => ({ ...u, xray: !u.xray }))}>
          <Scan className="h-3.5 w-3.5" /> Raio-X
        </button>
        <button type="button" className={btn(ui.spin)} aria-pressed={ui.spin}
          onClick={() => setUi((u) => ({ ...u, spin: !u.spin }))}>
          <RotateCcw className="h-3.5 w-3.5" /> Girar sozinho
        </button>
        <button type="button" className={btn(false)}
          onClick={() => { state.current.rx = -0.45; state.current.ry = 0.7; state.current.zoom = 1; }}>
          <Maximize2 className="h-3.5 w-3.5" /> Recentrar
        </button>
      </div>
    </div>
  );
}
