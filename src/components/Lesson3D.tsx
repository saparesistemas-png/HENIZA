import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Pause, Play, RotateCcw, Scan, Split } from 'lucide-react';
import { CULT_3D_MODELS } from './lesson3dCultModels';
import { MANUAL_3D_MODELS } from './lesson3dManualModels';
import { TECH_3D_MODELS } from './lesson3dTechModels';

/**
 * Motor 3D didático da HENIZA EDUCA (Canvas 2D, sem biblioteca pesada,
 * sem imagem/modelo de terceiros, custo zero).
 *
 * Como registrar um modelo novo (Onda 0 — infra generalizada):
 *   1. Monte um `Lesson3DModel` com chave livre (ex.: 'piano', 'camera'),
 *      peças com primitivas (box/cyl/disc/sphere/torus/cone/helix/line),
 *      rótulo próprio por peça (nome/onde/função/dificuldade/dica) e
 *      animação declarativa por peça/forma via campo `anim`.
 *   2. Chame `registerLesson3DModel(modelo)` num módulo importado pelo AVA
 *      (ou acrescente ao registro embutido abaixo).
 *   3. Ligue a lição no catálogo: `LESSON_EXTRA['curso:minha-licao'] =
 *      { model3d: 'piano', difficulty: '...', tip: '...' }`
 *      (api/_lib/courseCatalog.ts). O AVA mostra o painel 3D na seção;
 *      registrar o modelo + apontar a chave basta — nenhum código novo
 *      de tela. Modelo sem registro não aparece (nada de função falsa).
 *
 * Animação declarativa (`anim`, na peça ou numa forma):
 *   { kind: 'move', axis: 'y', amp: 0.1, speed: 2.6 }            vai-e-vem
 *   { kind: 'move', axis: 'z', amp: -0.07, speed: 2.2, mode: 'pulse' }
 *   { kind: 'spin', axis: 'z', speed: 0.9 }                        giro próprio
 *   { kind: 'compress', amount: 0.16, speed: 2.6 }                 mola/fole
 * Fase por forma (`phase`) faz pistões/teclas se moverem alternados
 * sem nenhum hardcoded por índice no motor.
 */

export type V3 = [number, number, number];

export type AnimSpec =
  | { kind: 'move'; axis: 'x' | 'y' | 'z'; amp: number; speed: number; phase?: number; mode?: 'sin' | 'pulse' }
  | { kind: 'spin'; axis: 'x' | 'y' | 'z'; speed: number; center?: V3;
      /** Ângulo máximo (rad): a peça vai e volta em vez de girar sem parar. */
      swing?: number }
  | { kind: 'compress'; amount: number; speed: number; phase?: number };

export type Lesson3DShape =
  | { k: 'box'; c: V3; s: V3; ry?: number; rz?: number; rx?: number; anim?: AnimSpec }
  | { k: 'cyl'; c: V3; r: number; h: number; axis?: 'x' | 'y' | 'z'; anim?: AnimSpec }
  | { k: 'disc'; c: V3; r: number; hole: number; t: number; axis?: 'x' | 'y' | 'z'; anim?: AnimSpec }
  | { k: 'sphere'; c: V3; r: number; anim?: AnimSpec }
  | { k: 'torus'; c: V3; R: number; r: number; axis?: 'x' | 'y' | 'z'; anim?: AnimSpec }
  | { k: 'cone'; c: V3; r: number; h: number; axis?: 'x' | 'y' | 'z'; anim?: AnimSpec }
  /** Tubo/cabo/corda entre dois pontos (mangueira, fio, corda, linha). */
  | { k: 'line'; a: V3; b: V3; r: number; anim?: AnimSpec }
  | { k: 'helix'; c: V3; R: number; r: number; h: number; turns: number; anim?: AnimSpec };

export type Lesson3DPartLabel = {
  name: string; where: string; fn: string; difficulty: string; tip: string;
};

export type Lesson3DPart = {
  /** Rótulo próprio da peça. Sem rótulo = casca/estrutura sem ponto numerado. */
  label?: Lesson3DPartLabel;
  color: string;
  shapes: Lesson3DShape[];
  /** Deslocamento na vista explodida ("Separar peças"). */
  explode: V3;
  /** Onde o ponto numerado ancora (obrigatório quando há rótulo). */
  anchor?: V3;
  /** Peça externa que fica transparente no raio-X. */
  shell?: boolean;
  anim?: AnimSpec | AnimSpec[];
};

export type Lesson3DModel = {
  key: string;
  title: string;
  hint: string;
  /** Nota honesta sob o título (ex.: modelo didático, não peça real). */
  note?: string;
  xrayDefault?: boolean;
  parts: Lesson3DPart[];
};

const REGISTRY = new Map<string, Lesson3DModel>();

export function registerLesson3DModel(model: Lesson3DModel): Lesson3DModel {
  if (!model.key || !model.parts.length) {
    throw new Error(`Modelo 3D inválido: chave e peças são obrigatórias (${model.key || 'sem chave'}).`);
  }
  const names = new Set<string>();
  for (const part of model.parts) {
    if (!part.shapes.length) throw new Error(`Modelo 3D ${model.key}: peça sem forma.`);
    if (part.label) {
      if (!part.anchor) throw new Error(`Modelo 3D ${model.key}: peça "${part.label.name}" sem anchor do ponto.`);
      if (names.has(part.label.name)) throw new Error(`Modelo 3D ${model.key}: rótulo repetido "${part.label.name}".`);
      names.add(part.label.name);
    }
  }
  REGISTRY.set(model.key, model);
  return model;
}

// Modelos da Cult (Onda 1): piano, mixer/palco, microfone, banda.
CULT_3D_MODELS.forEach(registerLesson3DModel);
// Modelos da Art manual (Onda 3): bastidor/novelo, laçada, square, amigurumi.
MANUAL_3D_MODELS.forEach(registerLesson3DModel);

// Modelos da Tech (Onda 4): rede neural, RAG/agente/API/custo e
// arquitetura em camadas com raio-X.
TECH_3D_MODELS.forEach(registerLesson3DModel);

export const lesson3DModel = (key?: string | null): Lesson3DModel | null =>
  (key && REGISTRY.get(key)) || null;

export const lesson3DModelKeys = (): string[] => [...REGISTRY.keys()];

/** Cena fotográfica antiga → modelo 3D equivalente, quando existe. */
const SCENE_TO_MODEL: Record<string, string> = {
  freio: 'freio', suspensao: 'suspensao', motor: 'motor', 'motor-interno': 'motor',
};
export const lesson3DModelForScene = (sceneId?: string | null): Lesson3DModel | null =>
  lesson3DModel(sceneId ? SCENE_TO_MODEL[sceneId] : null);

/* ---------- modelos embutidos (OficIA) ----------
 * Rótulos próprios do modelo: nome/onde/função/dificuldade/dica vivem
 * aqui, sem depender das cenas fotográficas (courseScenes). */
const L = (name: string, where: string, fn: string, difficulty: string, tip: string): Lesson3DPartLabel =>
  ({ name, where, fn, difficulty, tip });

registerLesson3DModel({
  key: 'freio',
  title: 'Freio em 3D — disco, pastilhas e pinça',
  hint: 'Arraste para girar em qualquer direção, pinça para zoom, toque nos números.',
  note: 'Modelo didático do conjunto, não de um carro específico.',
  parts: [
    { label: L('Disco de freio', 'No cubo da roda, gira com ela', 'Superfície de atrito da frenagem', 'Empeno/variação causa vibração no pedal', 'Meça espessura e compare ao mínimo do manual'),
      color: '#9fb3c8', explode: [0, 0, -0.9], anchor: [-0.85, 0.75, 0],
      anim: { kind: 'spin', axis: 'z', speed: 0.9 },
      shapes: [
        { k: 'disc', c: [0, 0, 0], r: 1.25, hole: 0.42, t: 0.16, axis: 'z' },
        { k: 'disc', c: [0, 0, 0], r: 0.95, hole: 0.88, t: 0.2, axis: 'z' },
      ] },
    { label: L('Cubo e rolamento', 'Centro da roda', 'Gira a roda e sustenta o disco', 'Cubo sujo/empenado causa vibração pós-troca', 'Limpe o cubo antes de montar disco novo'),
      color: '#5b6b7d', explode: [0, 0, -1.7], anchor: [0, 0, 0.1],
      shapes: [
        { k: 'cyl', c: [0, 0, -0.05], r: 0.42, h: 0.34, axis: 'z' },
        { k: 'cyl', c: [0.24, 0.24, 0.16], r: 0.07, h: 0.14, axis: 'z' },
        { k: 'cyl', c: [-0.24, 0.24, 0.16], r: 0.07, h: 0.14, axis: 'z' },
        { k: 'cyl', c: [0.24, -0.24, 0.16], r: 0.07, h: 0.14, axis: 'z' },
        { k: 'cyl', c: [-0.24, -0.24, 0.16], r: 0.07, h: 0.14, axis: 'z' },
      ] },
    { label: L('Pastilha', 'Dentro da pinça, dos dois lados do disco', 'Material de atrito que aperta o disco', 'Trocada sem medir e sem foto da prova', 'Foto com paquímetro é a prova para o cliente'),
      color: '#d97706', explode: [0.9, 0.35, 0.55], anchor: [1.05, 0.15, 0.22],
      anim: { kind: 'move', axis: 'z', amp: -0.07, speed: 2.2, mode: 'pulse' },
      shapes: [{ k: 'box', c: [1.02, 0, 0.24], s: [0.5, 0.95, 0.13] }] },
    { color: '#b45309', explode: [0.9, 0.35, -0.55], anchor: [1.05, -0.35, -0.22],
      anim: { kind: 'move', axis: 'z', amp: 0.07, speed: 2.2, mode: 'pulse' },
      shapes: [{ k: 'box', c: [1.02, 0, -0.24], s: [0.5, 0.95, 0.13] }] },
    { label: L('Pinça', 'Sobre o disco, fixa na manga de eixo', 'Aperta as pastilhas contra o disco', 'Pino deslizante travado desgasta irregular', 'Pino limpo e lubrificado evita retorno'),
      color: '#dc2626', explode: [1.7, 0.5, 0], anchor: [1.45, 0.45, 0], shell: true,
      shapes: [
        { k: 'box', c: [1.18, 0, 0.42], s: [0.62, 1.15, 0.22] },
        { k: 'box', c: [1.18, 0, -0.42], s: [0.62, 1.15, 0.22] },
        { k: 'box', c: [1.42, 0, 0], s: [0.2, 1.15, 1.05] },
        { k: 'cyl', c: [0.95, 0.62, 0], r: 0.08, h: 0.9, axis: 'z' },
        { k: 'cyl', c: [0.95, -0.62, 0], r: 0.08, h: 0.9, axis: 'z' },
      ] },
    { label: L('Mangueira flexível', 'Entre tubo rígido e pinça', 'Leva fluido sob pressão à roda', 'Ressecada/trincada é risco de segurança', 'Inspecione com roda esterçada, dos dois lados'),
      color: '#334155', explode: [0.6, 1.4, 0.4], anchor: [1.2, 1.05, 0.3],
      shapes: [
        { k: 'line', a: [1.15, 0.55, 0.25], b: [0.75, 1.15, 0.25], r: 0.07 },
        { k: 'line', a: [0.75, 1.15, 0.25], b: [0.35, 1.35, 0.25], r: 0.07 },
        { k: 'cyl', c: [1.15, 0.62, 0.25], r: 0.07, h: 0.4, axis: 'y' },
      ] },
    { label: L('Sensor ABS', 'Na manga de eixo, lendo a roda fônica', 'Informa velocidade da roda ao ABS', 'Sujeira/folga gera código intermitente', 'Limpe e confira fixação antes de condenar'),
      color: '#0ea5e9', explode: [-0.8, -1.2, 0.6], anchor: [-0.55, -0.95, 0.25],
      shapes: [
        { k: 'box', c: [-0.55, -0.95, 0.1], s: [0.22, 0.3, 0.22] },
        { k: 'cyl', c: [-0.55, -0.72, 0.1], r: 0.06, h: 0.3, axis: 'y' },
        { k: 'line', a: [-0.55, -1.1, 0.1], b: [-0.95, -1.45, 0.1], r: 0.035 },
      ] },
  ],
});

registerLesson3DModel({
  key: 'suspensao',
  title: 'Suspensão em 3D — amortecedor, mola e bandeja',
  hint: 'Arraste para girar em qualquer direção, pinça para zoom, toque nos números.',
  note: 'Modelo didático do conjunto, não de um carro específico.',
  parts: [
    { label: L('Coxim e batente', 'Topo do amortecedor, na carroceria', 'Isola ruído e limita curso', 'Coxim morto faz ruído ao esterçar parado', 'Ruído no esterço parado olha coxim primeiro'),
      color: '#475569', explode: [0, 1.5, 0], anchor: [0, 1.62, 0],
      shapes: [
        { k: 'disc', c: [0, 1.5, 0], r: 0.52, hole: 0.12, t: 0.16, axis: 'y' },
        { k: 'cyl', c: [0.34, 1.62, 0.34], r: 0.05, h: 0.18, axis: 'y' },
        { k: 'cyl', c: [-0.34, 1.62, 0.34], r: 0.05, h: 0.18, axis: 'y' },
        { k: 'cyl', c: [0, 1.62, -0.4], r: 0.05, h: 0.18, axis: 'y' },
      ] },
    { label: L('Mola', 'Ao redor ou ao lado do amortecedor', 'Sustenta o peso e absorve impacto', 'Quebrada na ponta passa despercebida', 'Inspecione as extremidades da mola'),
      color: '#2563eb', explode: [-1.3, 0.5, 0], anchor: [-0.48, 0.75, 0],
      shapes: [{ k: 'helix', c: [0, 0.72, 0], R: 0.46, r: 0.075, h: 1.35, turns: 5,
        anim: { kind: 'compress', amount: 0.16, speed: 2.6 } }] },
    { label: L('Amortecedor', 'Entre manga de eixo e carroceria', 'Controla o movimento da mola', 'Avaliado só pelo teste de balanço', 'Vazamento, rua e coxins entram na avaliação'),
      color: '#eab308', explode: [1.3, 0.2, 0], anchor: [0.3, 0.1, 0],
      shapes: [
        { k: 'cyl', c: [0, 0.15, 0], r: 0.24, h: 1.5, axis: 'y' },
        { k: 'cyl', c: [0, 1.05, 0], r: 0.09, h: 0.7, axis: 'y',
          anim: { kind: 'move', axis: 'y', amp: 0.08, speed: 2.6 } },
        { k: 'cone', c: [0, 1.28, 0], r: 0.2, h: 0.3 },
      ] },
    { label: L('Bandeja e buchas', 'Embaixo, ligando roda ao subchassi', 'Guia a roda e absorve vibração', 'Bucha trincada condenada sem demonstração', 'Alavanca + vídeo da folga é a prova'),
      color: '#64748b', explode: [0, -1.3, 0.5], anchor: [0.55, -1.05, 0.2],
      anim: { kind: 'move', axis: 'y', amp: 0.1, speed: 2.6 },
      shapes: [
        { k: 'box', c: [0.45, -1.05, 0], s: [1.5, 0.14, 0.85], rz: -0.1 },
        { k: 'cyl', c: [-0.25, -0.98, 0.3], r: 0.16, h: 0.34, axis: 'x' },
        { k: 'cyl', c: [-0.25, -0.98, -0.3], r: 0.16, h: 0.34, axis: 'x' },
      ] },
    { label: L('Pivô', 'Entre bandeja e manga de eixo', 'Articulação que gira e sustenta', 'Folga sem demonstração vira troca à toa', 'Compare com o outro lado'),
      color: '#f97316', explode: [1.1, -0.9, 0.6], anchor: [1.15, -0.85, 0],
      anim: { kind: 'move', axis: 'y', amp: 0.1, speed: 2.6 },
      shapes: [
        { k: 'sphere', c: [1.12, -0.92, 0], r: 0.17 },
        { k: 'cyl', c: [1.12, -0.68, 0], r: 0.07, h: 0.36, axis: 'y' },
      ] },
    { label: L('Bieleta', 'Ligando barra estabilizadora ao amortecedor/bandeja', 'Transmite força da estabilizadora', 'Ruído em lombada é clássico de bieleta', 'Reproduza em lombada antes de levantar'),
      color: '#10b981', explode: [-1.2, -0.4, 0.7], anchor: [-0.75, 0.15, 0.45],
      shapes: [
        { k: 'line', a: [-0.72, -0.72, 0.45], b: [-0.72, 0.42, 0.45], r: 0.055 },
        { k: 'sphere', c: [-0.72, 0.42, 0.45], r: 0.11 },
        { k: 'sphere', c: [-0.72, -0.72, 0.45], r: 0.11 },
      ] },
    { label: L('Terminal de direção', 'Ponta da barra de direção, na manga', 'Transmite o esterço à roda', 'Folga aqui muda alinhamento e come pneu', 'Depois de trocar, geometria conferida'),
      color: '#a855f7', explode: [0.4, -0.5, 1.5], anchor: [1.05, -0.55, 0.85],
      shapes: [
        { k: 'line', a: [0.0, -0.62, 0.85], b: [1.12, -0.62, 0.85], r: 0.07 },
        { k: 'sphere', c: [1.12, -0.62, 0.85], r: 0.14 },
      ] },
  ],
});

registerLesson3DModel({
  key: 'motor',
  title: 'Motor em 3D — pistões, válvulas e compressão',
  hint: 'Arraste para girar em qualquer direção, pinça para zoom, toque nos números. Use o raio-X para ver dentro do bloco.',
  note: 'Modelo didático do conjunto, não de um carro específico.',
  xrayDefault: true,
  parts: [
    { label: L('Cabeçote e comando', 'Topo do motor', 'Comanda válvulas e veda a câmara de combustão', 'Orçar retífica sem medir compressão', 'Compare cilindros entre si antes de abrir'),
      color: '#64748b', explode: [0, 1.6, 0], anchor: [-0.9, 1.05, 0], shell: true,
      shapes: [
        { k: 'box', c: [0, 0.98, 0], s: [2.5, 0.42, 0.95] },
        { k: 'cyl', c: [0, 1.28, 0], r: 0.11, h: 2.3, axis: 'x',
          anim: { kind: 'spin', axis: 'x', speed: 1.6, center: [0, 1.28, 0] } },
      ] },
    { label: L('Pistões e bielas', 'Bloco do motor', 'Transformam combustão em movimento', 'Fumaça sem separar anel, retentor e respiro', 'Cor da fumaça e condição contam a história'),
      color: '#cbd5e1', explode: [0, 0.2, 1.4], anchor: [-0.45, 0.35, 0.3],
      shapes: [0, Math.PI, Math.PI, 0].map((phase, i): Lesson3DShape => ({
        k: 'cyl', c: [-0.9 + i * 0.6, 0.35, 0], r: 0.24, h: 0.34, axis: 'y',
        anim: { kind: 'move', axis: 'y', amp: 0.22, speed: 3.2, phase },
      })) },
    { label: L('Virabrequim', 'Parte baixa do bloco', 'Recebe a força dos pistões e gira o conjunto', 'Ruído de baixo confundido com ruído de cima', 'Localize o ruído com estetoscópio de bancada'),
      color: '#94a3b8', explode: [0, -0.7, 1.2], anchor: [0.9, -0.55, 0.3],
      anim: { kind: 'spin', axis: 'x', speed: 3.2, center: [0, -0.55, 0] },
      shapes: [
        { k: 'cyl', c: [0, -0.55, 0], r: 0.13, h: 2.5, axis: 'x' },
        { k: 'disc', c: [-1.05, -0.55, 0], r: 0.34, hole: 0.13, t: 0.14, axis: 'x' },
        { k: 'disc', c: [-0.35, -0.55, 0], r: 0.34, hole: 0.13, t: 0.14, axis: 'x' },
        { k: 'disc', c: [0.35, -0.55, 0], r: 0.34, hole: 0.13, t: 0.14, axis: 'x' },
        { k: 'disc', c: [1.05, -0.55, 0], r: 0.34, hole: 0.13, t: 0.14, axis: 'x' },
      ] },
    { label: L('Correia de sincronismo', 'Frente do motor', 'Mantém virabrequim e comando no ponto', 'Dente fora do ponto imita defeito de injeção', 'Sincronismo pelo procedimento e prazo do manual'),
      color: '#1f2937', explode: [-1.9, 0.3, 0], anchor: [-1.55, 0.35, 0],
      shapes: [
        { k: 'disc', c: [-1.45, 1.0, 0], r: 0.34, hole: 0.1, t: 0.12, axis: 'x' },
        { k: 'disc', c: [-1.45, -0.55, 0], r: 0.3, hole: 0.1, t: 0.12, axis: 'x' },
        { k: 'line', a: [-1.45, 1.0, 0.3], b: [-1.45, -0.55, 0.27], r: 0.045 },
        { k: 'line', a: [-1.45, 1.0, -0.3], b: [-1.45, -0.55, -0.27], r: 0.045 },
      ] },
    { label: L('Cárter', 'Embaixo do motor', 'Guarda o óleo e denuncia vazamento e limalha', 'Rodar com nível baixo ou luz de óleo acesa', 'Luz de óleo é parada obrigatória de diagnóstico'),
      color: '#475569', explode: [0, -1.6, 0], anchor: [0.7, -1.15, 0],
      shapes: [{ k: 'box', c: [0, -1.12, 0], s: [2.3, 0.42, 0.9] }] },
    { label: L('Radiador e ventoinha', 'Frente do carro', 'Tiram calor do motor', 'Fervura tratada só completando água', 'Teste sob pressão acha vazamento escondido'),
      color: '#0ea5e9', explode: [2.1, 0.2, 0], anchor: [1.85, 0.35, 0],
      shapes: [
        { k: 'box', c: [1.8, 0.25, 0], s: [0.22, 1.7, 1.25] },
        { k: 'disc', c: [1.62, 0.25, 0], r: 0.42, hole: 0.12, t: 0.08, axis: 'x',
          anim: { kind: 'spin', axis: 'x', speed: 4, center: [1.62, 0.25, 0] } },
        { k: 'line', a: [1.7, 0.8, 0.3], b: [1.25, 0.8, 0.3], r: 0.06 },
        { k: 'line', a: [1.7, -0.3, -0.3], b: [1.25, -0.3, -0.3], r: 0.06 },
      ] },
    { label: L('Bomba de óleo', 'Frente/baixa do motor', 'Gera pressão de lubrificação', 'Confiar só na luz do painel', 'Pressão de óleo se mede com manômetro'),
      color: '#eab308', explode: [-0.9, -1.2, 0.8], anchor: [-1.15, -0.95, 0.3],
      shapes: [{ k: 'cyl', c: [-1.15, -0.92, 0], r: 0.2, h: 0.3, axis: 'x' }] },
    // Bloco (casca) — sem ponto próprio, transparente no raio-X
    { color: '#334155', explode: [0, 0, -1.3], shell: true,
      shapes: [{ k: 'box', c: [0, 0.05, 0], s: [2.5, 1.5, 0.95] }] },
  ],
});

/* Direção elétrica: volante, pinhão, cremalheira e rodas no mesmo
 * compasso (curso = raio do pinhão × ângulo do volante). */
const girarVolante: AnimSpec = { kind: 'spin', axis: 'y', speed: 1.2, swing: 1.2, center: [-0.5, 0, 0] };
const correrCremalheira: AnimSpec = { kind: 'move', axis: 'x', amp: 0.29, speed: 1.2 };
const esterçar = (x: number): AnimSpec => ({ kind: 'spin', axis: 'y', speed: 1.2, swing: 0.48, center: [x, -0.55, -0.32] });
const lados = [-1, 1];

/** Reduz o conjunto inteiro (a direção é larga e cortava na tela do celular). */
function emEscala(model: Lesson3DModel, k: number, dy: number): Lesson3DModel {
  const p = ([x, y, z]: V3): V3 => [x * k, (y + dy) * k, z * k];
  const v = ([x, y, z]: V3): V3 => [x * k, y * k, z * k];
  const anim = (a: AnimSpec): AnimSpec => a.kind === 'move' ? { ...a, amp: a.amp * k }
    : a.kind === 'spin' && a.center ? { ...a, center: p(a.center) } : a;
  return { ...model, parts: model.parts.map((part) => ({ ...part,
    anchor: part.anchor && p(part.anchor), explode: v(part.explode),
    anim: part.anim && (Array.isArray(part.anim) ? part.anim.map(anim) : anim(part.anim)),
    shapes: part.shapes.map((shape) => {
      const o: Record<string, unknown> = { ...shape };
      for (const key of ['c', 'a', 'b']) if (o[key]) o[key] = p(o[key] as V3);
      if (o.s) o.s = v(o.s as V3);
      for (const key of ['r', 'R', 'h', 'hole', 't']) if (typeof o[key] === 'number') o[key] = (o[key] as number) * k;
      return o as Lesson3DShape;
    }),
  })) };
}

registerLesson3DModel(emEscala({
  key: 'direcao',
  title: 'Direção em 3D — do volante à roda',
  hint: 'Arraste para girar em qualquer direção, pinça para zoom, toque nos números.',
  note: 'Modelo didático de direção com assistência elétrica na coluna, não de um carro específico.',
  parts: [
    { label: L('Volante', 'Topo da coluna', 'Recebe o esforço do motorista', 'Volante torto corrigido só mudando a posição dele', 'Volante centrado se acerta no alinhamento'),
      color: '#dc2626', explode: [0, 0.9, 0], anchor: [-0.5, 1.65, 0.62], anim: girarVolante,
      shapes: [
        { k: 'torus', c: [-0.5, 1.65, 0], R: 0.62, r: 0.08, axis: 'y' },
        { k: 'line', a: [-1.1, 1.65, 0], b: [0.1, 1.65, 0], r: 0.05 },
        { k: 'line', a: [-0.5, 1.65, 0], b: [-0.5, 1.65, 0.6], r: 0.05 },
      ] },
    { label: L('Coluna e cruzeta', 'Entre volante e caixa de direção', 'Leva o giro do volante até o pinhão', 'Folga ou ponto duro atribuído direto à caixa', 'Confira cruzetas antes de condenar a caixa'),
      color: '#16a34a', explode: [-1, 0.3, 0], anchor: [-0.5, 0.05, 0], anim: girarVolante,
      shapes: [
        { k: 'cyl', c: [-0.5, 0.65, 0], r: 0.09, h: 2, axis: 'y' },
        { k: 'box', c: [-0.5, 0.05, 0], s: [0.3, 0.18, 0.18] },
      ] },
    { label: L('Sensor de torque e motor elétrico', 'Na coluna (em outros carros, na caixa)', 'Mede o esforço no volante e ajuda a girar', 'Condenar a caixa sem olhar alimentação e massa', 'Leia o código de falha e meça a alimentação'),
      color: '#2563eb', explode: [1.2, 0.4, 0.4], anchor: [0.05, 0.6, 0],
      shapes: [
        { k: 'cyl', c: [-0.5, 0.6, 0], r: 0.24, h: 0.36, axis: 'y' },
        { k: 'cyl', c: [-0.05, 0.6, 0], r: 0.2, h: 0.55, axis: 'x' },
      ] },
    { label: L('Pinhão', 'Dentro da caixa de direção', 'Transforma o giro em movimento lateral', 'Ruído no pinhão confundido com suspensão', 'Reproduza o ruído esterçando o volante'),
      color: '#eab308', explode: [0, 0, -1.1], anchor: [-0.5, -0.35, 0], anim: girarVolante,
      shapes: [
        { k: 'cyl', c: [-0.5, -0.5, 0], r: 0.22, h: 0.34, axis: 'y' },
        ...[0, 1, 2, 3, 4, 5].map((i): Lesson3DShape => ({ k: 'box', ry: (i * Math.PI) / 3,
          c: [-0.5 + 0.22 * Math.cos((i * Math.PI) / 3), -0.5, -0.22 * Math.sin((i * Math.PI) / 3)], s: [0.1, 0.34, 0.08] })),
      ] },
    { label: L('Cremalheira', 'Dentro da caixa, de um lado ao outro', 'Corre para os lados e empurra as barras', 'Folga interna avaliada sem demonstrar', 'Mova a roda e sinta a folga na barra'),
      color: '#cbd5e1', explode: [0, -0.8, 0], anchor: [0.3, -0.55, 0.3], anim: correrCremalheira,
      shapes: [
        { k: 'cyl', c: [0, -0.55, 0.3], r: 0.09, h: 2.4, axis: 'x' },
        ...Array.from({ length: 11 }, (_, i): Lesson3DShape => ({ k: 'box', c: [-1 + i * 0.13, -0.55, 0.2], s: [0.06, 0.16, 0.08] })),
      ] },
    { label: L('Coifas', 'Nas duas pontas da caixa', 'Protegem a cremalheira de água e sujeira', 'Coifa rasgada ignorada', 'Olhe com a roda esterçada'),
      color: '#334155', explode: [0, 0.2, 1.2], anchor: [1.2, -0.55, 0.3], anim: correrCremalheira,
      shapes: lados.flatMap((l) => [0, 1, 2].map((i): Lesson3DShape => (
        { k: 'torus', c: [l * (1.1 + i * 0.1), -0.55, 0.3], R: 0.12, r: 0.04, axis: 'x' }))) },
    { label: L('Barra e terminal de direção', 'Da cremalheira à manga de eixo', 'Transmitem o movimento à roda', 'Folga no terminal muda o alinhamento', 'Depois de trocar, geometria conferida'),
      color: '#a855f7', explode: [0, -0.3, 1.5], anchor: [-1.75, -0.55, 0.3], anim: correrCremalheira,
      shapes: lados.flatMap((l): Lesson3DShape[] => [
        { k: 'line', a: [l * 1.2, -0.55, 0.3], b: [l * 2.05, -0.55, 0.28], r: 0.055 },
        { k: 'sphere', c: [l * 2.05, -0.55, 0.28], r: 0.11 },
      ]) },
    ...lados.map((l): Lesson3DPart => ({
      label: l === 1 ? L('Roda e manga de eixo', 'Nas pontas da direção', 'Esterçam conforme a barra empurra', 'Pneu gasto trocado sem achar a causa', 'O desgaste do pneu ajuda a achar o defeito') : undefined,
      color: '#475569', explode: [l * 0.8, 0, 0], anchor: [2.35, 0.14, -0.32], anim: esterçar(l * 2.2),
      shapes: [
        { k: 'torus', c: [l * 2.35, -0.55, -0.32], R: 0.55, r: 0.14, axis: 'x' },
        { k: 'disc', c: [l * 2.35, -0.55, -0.32], r: 0.34, hole: 0.1, t: 0.1, axis: 'x' },
        { k: 'line', a: [l * 2.2, -0.55, -0.32], b: [l * 2.05, -0.55, 0.28], r: 0.07 },
      ] })),
  ],
}, 0.64, -0.3));

/* ---------- modelos da Art (Onda 2: Pintura + Fotografia) ----------
 * Cavalete com pincelada animada e camadas que explodem; câmera com
 * íris girando, obturador pulsando e sensor visível no raio-X. */

registerLesson3DModel({
  key: 'cavalete',
  title: 'Cavalete em 3D — tela, paleta e pincelada',
  hint: 'Arraste para girar, pinça para zoom, toque nos números. Use "Separar peças" para explodir as camadas da pintura.',
  note: 'Modelo didático do posto de pintura, não de um cavalete específico.',
  parts: [
    { label: L('Cavalete', 'Tripé que sustenta a tela na altura do olho', 'Segura a pintura firme e vertical para julgar valor e desenho sem distorção', 'Pintar com a tela deitada na mesa distorce proporção e valor', 'Tela na altura do olho, afastando dois passos para conferir'),
      color: '#b7793f', explode: [0, -0.45, -0.35], anchor: [-0.75, -1.15, 0.25],
      shapes: [
        { k: 'line', a: [-0.62, 1.15, 0], b: [-0.95, -1.55, 0.35], r: 0.07 },
        { k: 'line', a: [0.62, 1.15, 0], b: [0.95, -1.55, 0.35], r: 0.07 },
        { k: 'line', a: [0, 1.3, -0.1], b: [0, -1.55, -0.95], r: 0.07 },
        { k: 'line', a: [-0.85, -0.72, 0.18], b: [0.85, -0.72, 0.18], r: 0.06 },
        { k: 'box', c: [0, 1.28, 0], s: [0.22, 0.34, 0.16] },
      ] },
    { label: L('Tela e fundo', 'Suporte preparado sobre o cavalete', 'Fundo selado segura a cor e já pode ser a cor dominante da obra', 'Pintar em suporte cru que suga a tinta e apaga a cor', 'Duas ou três camadas finas de fundo, secando entre elas'),
      color: '#f8fafc', explode: [0, 0.12, -0.3], anchor: [-0.72, 0.85, 0.12], shell: true,
      shapes: [
        { k: 'box', c: [0, 0.28, 0], s: [1.7, 2.0, 0.09] },
        { k: 'box', c: [0, 0.28, 0.06], s: [1.54, 1.84, 0.03] },
      ] },
    { label: L('Camada de valor (mancha)', 'Primeira camada sobre o fundo: massas claras e escuras', 'Resolve desenho e claro-escuro antes de a cor distrair', 'Cor bonita sobre valor errado continua chapada', 'Confira a mancha em foto preto e branco antes da cor'),
      color: '#6b5844', explode: [0, 0.12, 0.3], anchor: [0.45, -0.25, 0.22],
      shapes: [
        { k: 'box', c: [-0.3, 0.75, 0.1], s: [0.95, 0.75, 0.04], rz: 0.08 },
        { k: 'box', c: [0.38, -0.18, 0.1], s: [0.8, 0.95, 0.04], rz: -0.06 },
        { k: 'sphere', c: [0.42, 0.82, 0.12], r: 0.24 },
      ] },
    { label: L('Camada de cor e luz', 'Velatura nas sombras e camada opaca nas luzes, sobre o valor', 'Tinge o mapa de valor com profundidade, sem redesenhar nada', 'Cobrir o mapa inteiro com cor opaca e perder a estrutura', 'Vele a sombra, opaque a luz, impasto só no ponto focal'),
      color: '#fb923c', explode: [0, 0.12, 0.62], anchor: [0.42, 0.82, 0.3],
      shapes: [
        { k: 'box', c: [-0.32, 0.78, 0.16], s: [0.9, 0.68, 0.035], rz: 0.08 },
        { k: 'sphere', c: [0.42, 0.82, 0.2], r: 0.2 },
        { k: 'box', c: [0.1, -0.55, 0.16], s: [1.15, 0.34, 0.035], rz: -0.04 },
      ] },
    { label: L('Pincel e pincelada', 'Na mão do pintor, tocando a tela', 'Carga, pressão, ângulo e direção descrevem a forma', 'Alisar tudo até sumir a mão, ou textura aleatória em tudo', 'Maior pincel que a área permite; detalhe é a última camada'),
      color: '#b7793f', explode: [0.6, 0.35, 0.45], anchor: [0.95, 0.35, 0.45],
      anim: [
        { kind: 'move', axis: 'x', amp: 0.34, speed: 1.7 },
        { kind: 'move', axis: 'y', amp: 0.1, speed: 3.4 },
      ],
      shapes: [
        { k: 'line', a: [0.62, 0.28, 0.26], b: [1.5, 0.78, 0.54], r: 0.05 },
        { k: 'cyl', c: [0.56, 0.25, 0.24], r: 0.075, h: 0.22, axis: 'x' },
        { k: 'cone', c: [0.38, 0.2, 0.2], r: 0.09, h: 0.3, axis: 'x' },
      ] },
    { color: '#e2703a', explode: [0.6, 0.35, 0.45],
      anim: [
        { kind: 'move', axis: 'x', amp: 0.34, speed: 1.7 },
        { kind: 'move', axis: 'y', amp: 0.1, speed: 3.4 },
      ],
      shapes: [{ k: 'box', c: [0.05, 0.18, 0.2], s: [0.72, 0.13, 0.03], rz: 0.05 }] },
    { label: L('Paleta de mistura', 'Ao lado do cavalete, na altura da mão', 'Mistura com receita anotada: cor repetível é cor profissional', 'Misturar direto na pintura sem amostra e virar lama', 'Amostra pequena, receita em partes, julgar depois de seca'),
      color: '#d6a15c', explode: [-0.65, -0.18, 0.4], anchor: [-1.25, -0.62, 0.55],
      shapes: [
        { k: 'disc', c: [-1.18, -0.72, 0.45], r: 0.44, hole: 0.1, t: 0.06, axis: 'y' },
      ] },
    { color: '#ef4444', explode: [-0.65, -0.08, 0.4],
      shapes: [{ k: 'disc', c: [-1.45, -0.6, 0.3], r: 0.13, hole: 0.01, t: 0.06, axis: 'y' }] },
    { color: '#2563eb', explode: [-0.65, -0.08, 0.4],
      shapes: [{ k: 'disc', c: [-0.98, -0.6, 0.28], r: 0.13, hole: 0.01, t: 0.06, axis: 'y' }] },
    { color: '#facc15', explode: [-0.65, -0.08, 0.4],
      shapes: [{ k: 'disc', c: [-1.22, -0.6, 0.66], r: 0.13, hole: 0.01, t: 0.06, axis: 'y' }] },
    { color: '#f8fafc', explode: [-0.65, -0.08, 0.4],
      shapes: [{ k: 'disc', c: [-0.88, -0.6, 0.56], r: 0.12, hole: 0.01, t: 0.06, axis: 'y' }] },
    { label: L('Tubos e pote de água', 'Na bandeja do cavalete', 'Poucas cores bem escolhidas e água limpa para controlar a tinta', 'Vinte bisnagas abertas e água suja sujando toda mistura', 'Cinco cores, dois potes: um para enxaguar, um limpo'),
      color: '#2dd4bf', explode: [0.3, -0.55, 0.4], anchor: [0.72, -1.02, 0.5],
      shapes: [
        { k: 'cyl', c: [0.72, -1.08, 0.42], r: 0.17, h: 0.34, axis: 'y' },
        { k: 'cyl', c: [0.28, -1.16, 0.5], r: 0.08, h: 0.3, axis: 'z' },
        { k: 'cyl', c: [0.05, -1.16, 0.5], r: 0.08, h: 0.3, axis: 'z' },
      ] },
  ],
});

registerLesson3DModel({
  key: 'camera',
  title: 'Câmera em 3D — lente, íris, obturador e sensor',
  hint: 'Arraste para girar, pinça para zoom, toque nos números. Use o raio-X para ver o sensor dentro do corpo e "Separar peças" para explodir o caminho da luz.',
  note: 'Modelo didático do caminho da luz, não de uma câmera específica.',
  parts: [
    { label: L('Lente', 'Frente da câmera, apontada para o assunto', 'Distância focal desenha a relação entre assunto e fundo: 24 mm abre e distorce, 50 mm é natural, 85 mm comprime e respeita o rosto', 'Retrato a 30 cm com lente aberta deformando nariz e testa', 'Afaste-se para 2–3 m e use 50–85 mm no retrato'),
      color: '#38bdf8', explode: [0, 0, 0.7], anchor: [0.45, 0.45, 0.95], shell: true,
      shapes: [
        { k: 'cyl', c: [0, 0, 0.72], r: 0.44, h: 0.55, axis: 'z' },
        { k: 'disc', c: [0, 0, 1.0], r: 0.4, hole: 0.24, t: 0.08, axis: 'z' },
        { k: 'disc', c: [0, 0, 0.48], r: 0.46, hole: 0.34, t: 0.1, axis: 'z' },
      ] },
    { label: L('Diafragma (íris)', 'Dentro da lente, lâminas em volta da passagem de luz', 'Abertura f/1.8 a f/16 regula quanta luz entra e a profundidade de campo', 'f/1.8 em produto que precisava provar detalhe inteiro', 'f/1.8–2.8 isola retrato; f/8–11 prova produto e grupo'),
      color: '#f59e0b', explode: [0, 0, 0.42], anchor: [-0.34, -0.34, 0.8],
      shapes: [0, 1, 2, 3, 4, 5].map((i): Lesson3DShape => {
        const a = (i / 6) * Math.PI * 2;
        return {
          k: 'box',
          c: [Math.cos(a) * 0.23, Math.sin(a) * 0.23, 0.76] as V3,
          s: [0.27, 0.15, 0.035] as V3,
          rz: a + 0.7,
          anim: { kind: 'spin', axis: 'z', speed: 0.85, center: [0, 0, 0.76] as V3 },
        };
      }) },
    { label: L('Corpo da câmera', 'Caixa que guarda sensor, obturador, bateria e cartão', 'Protege o caminho da luz e comanda foco, exposição e arquivo', 'Comprar corpo caro antes de dominar luz, lente e celular', 'Celular dominado fatura antes de câmera financiada'),
      color: '#1f2937', explode: [0, 0.3, -0.2], anchor: [-0.95, 0.62, 0.1], shell: true,
      shapes: [
        { k: 'box', c: [0, 0, 0], s: [2.15, 1.35, 0.85] },
        { k: 'box', c: [0.92, -0.08, 0.18], s: [0.42, 1.15, 0.72] },
        { k: 'box', c: [0, 0.82, -0.02], s: [0.72, 0.34, 0.7] },
      ] },
    { label: L('Obturador', 'Cortina na frente do sensor, dentro do corpo', 'Velocidade de 1/30 a 1/1000 regula tempo, movimento e tremida', '1/30 na mão com lente longa tremendo a foto inteira', 'Velocidade segura: inverso da focal ou mais rápido'),
      color: '#e879f9', explode: [0, -0.5, 0.2], anchor: [0.62, -0.5, 0.28],
      anim: { kind: 'move', axis: 'y', amp: -0.17, speed: 2.4, mode: 'pulse' },
      shapes: [
        { k: 'box', c: [0, 0.16, 0.02], s: [0.82, 0.58, 0.05] },
        { k: 'box', c: [0, -0.28, 0.02], s: [0.82, 0.28, 0.05] },
      ] },
    { label: L('Sensor', 'Fundo do corpo, atrás do obturador — veja no raio-X', 'Capta a luz com sensibilidade ISO 100 a 3200; subir ISO cobra ruído', 'ISO alto como primeiro recurso em vez de luz, abertura e apoio', 'ISO 100–400 limpo; 800–1600 resolve interior; acima, grão'),
      color: '#22c55e', explode: [0, 0, -0.6], anchor: [-0.58, 0.48, -0.18],
      shapes: [
        { k: 'box', c: [0, 0, -0.12], s: [0.95, 0.66, 0.08] },
        { k: 'box', c: [0, 0, -0.05], s: [0.78, 0.5, 0.04] },
      ] },
    { label: L('Visor e disparador', 'Topo do corpo, onde o olho e o dedo trabalham', 'Enquadrar, focar no olho ou no detalhe e disparar sem tremer', 'Focar no fundo e conferir só na miniatura', 'Amplie a foto na tela e confira o foco no olho'),
      color: '#94a3b8', explode: [0.35, 0.55, -0.1], anchor: [0.82, 0.98, 0.12],
      shapes: [
        { k: 'cyl', c: [0.82, 0.76, 0.12], r: 0.13, h: 0.14, axis: 'y' },
        { k: 'box', c: [0, 0.72, -0.42], s: [0.42, 0.3, 0.18] },
        { k: 'disc', c: [-0.78, 0.72, 0.05], r: 0.2, hole: 0.08, t: 0.12, axis: 'y' },
      ] },
    { label: L('Bateria e cartão', 'Base e lateral do corpo', 'Energia e arquivo: original guardado, cópia para cada destino', 'Cartão tratado como arquivo e original apagado sem backup', 'Original em dois lugares, um fora do aparelho'),
      color: '#facc15', explode: [0.45, -0.55, -0.15], anchor: [0.92, -0.78, 0.1],
      shapes: [
        { k: 'box', c: [0.88, -0.62, 0.05], s: [0.34, 0.52, 0.5] },
        { k: 'box', c: [-0.88, -0.55, 0.05], s: [0.3, 0.42, 0.08] },
      ] },
  ],
});

/* ---------- geometria ---------- */
type Face = { pts: V3[]; color: string; shell: boolean };

const rotAxis = (p: V3, axis: 'x' | 'y' | 'z'): V3 =>
  axis === 'z' ? p : axis === 'y' ? [p[0], p[2], -p[1]] : [p[2], p[1], -p[0]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

function shapeFaces(s: Lesson3DShape): V3[][] {
  const out: V3[][] = [];
  const seg = 22;
  if (s.k === 'box') {
    const [x, y, z] = [s.s[0] / 2, s.s[1] / 2, s.s[2] / 2];
    const v: V3[] = [[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]];
    const rot = (p: V3): V3 => {
      let [a, b, c] = p;
      if (s.rz) { const co = Math.cos(s.rz), si = Math.sin(s.rz); [a, b] = [a * co - b * si, a * si + b * co]; }
      if (s.ry) { const co = Math.cos(s.ry), si = Math.sin(s.ry); [a, c] = [a * co + c * si, -a * si + c * co]; }
      if (s.rx) { const co = Math.cos(s.rx), si = Math.sin(s.rx); [b, c] = [b * co - c * si, b * si + c * co]; }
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
    const axis = s.axis || 'y';
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      const P = (a: number): V3 => add(rotAxis([Math.cos(a) * s.r, Math.sin(a) * s.r, -s.h / 2], axis), s.c);
      out.push([add(rotAxis([0, 0, s.h / 2], axis), s.c), P(a1), P(a0)]);
      out.push([add(rotAxis([0, 0, -s.h / 2], axis), s.c), P(a0), P(a1)]);
    }
  } else if (s.k === 'line') {
    // Tubo entre dois pontos quaisquer: base ortonormal em torno do eixo a→b.
    const axis = norm(sub(s.b, s.a));
    const helper: V3 = Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = norm(cross(axis, helper));
    const v = cross(axis, u);
    const sides = 10;
    const P = (center: V3, ang: number): V3 => add(center, [
      (u[0] * Math.cos(ang) + v[0] * Math.sin(ang)) * s.r,
      (u[1] * Math.cos(ang) + v[1] * Math.sin(ang)) * s.r,
      (u[2] * Math.cos(ang) + v[2] * Math.sin(ang)) * s.r,
    ]);
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2;
      out.push([P(s.a, a0), P(s.a, a1), P(s.b, a1), P(s.b, a0)]);
      out.push([s.b, P(s.b, a0), P(s.b, a1)]);
      out.push([s.a, P(s.a, a1), P(s.a, a0)]);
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

/** Aplica o `anim` declarativo de uma forma no tempo t (segundos). */
function animatedShape(shape: Lesson3DShape, t: number): Lesson3DShape {
  const anim = shape.anim;
  if (!anim) return shape;
  if (anim.kind === 'move') {
    const wave = Math.sin(t * anim.speed + (anim.phase || 0));
    const d = anim.mode === 'pulse' ? anim.amp * (0.5 + 0.5 * wave) : anim.amp * wave;
    const off: V3 = anim.axis === 'x' ? [d, 0, 0] : anim.axis === 'y' ? [0, d, 0] : [0, 0, d];
    if (shape.k === 'line') return { ...shape, a: add(shape.a, off), b: add(shape.b, off) };
    return { ...shape, c: add(shape.c, off) } as Lesson3DShape;
  }
  if (anim.kind === 'compress') {
    const f = 1 - anim.amount * (0.5 + 0.5 * Math.sin(t * anim.speed + (anim.phase || 0)));
    if (shape.k === 'helix') return { ...shape, h: shape.h * f };
    if (shape.k === 'box') return { ...shape, s: [shape.s[0], shape.s[1] * f, shape.s[2]] };
    if (shape.k === 'cyl') return { ...shape, h: shape.h * f };
  }
  return shape;
}

function spinPoints(pts: V3[], anim: Extract<AnimSpec, { kind: 'spin' }>, t: number): V3[] {
  const a = anim.swing ? anim.swing * Math.sin(t * anim.speed) : t * anim.speed, co = Math.cos(a), si = Math.sin(a);
  const c = anim.center || [0, 0, 0] as V3;
  return pts.map((p) => {
    const [x, y, z] = sub(p, c);
    const r: V3 = anim.axis === 'z' ? [x * co - y * si, x * si + y * co, z]
      : anim.axis === 'y' ? [x * co + z * si, y, -x * si + z * co]
      : [x, y * co - z * si, y * si + z * co];
    return add(r, c);
  });
}

/* ---------- componente ---------- */
export function Lesson3D({ modelKey, selected, onSelect }: {
  modelKey: string;
  /** Índice entre as peças com rótulo (pontos numerados). */
  selected?: number;
  onSelect?: (pointIndex: number) => void;
}) {
  const model = lesson3DModel(modelKey);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef({ rx: -0.45, ry: 0.7, zoom: 1, explode: 0, xray: false, anim: true, spin: false, t: 0 });
  const [ui, setUi] = useState({ explode: false, xray: false, anim: true, spin: false });
  const [internalSelected, setInternalSelected] = useState(0);
  const sel = selected ?? internalSelected;
  const select = onSelect || setInternalSelected;
  const anchorsRef = useRef<{ x: number; y: number; pointIndex: number }[]>([]);
  // Perf celular: o AVA monta todas as seções de uma vez; canvas fora
  // da tela não pode seguir animando (era o travamento relatado).
  const visibleRef = useRef(true);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => { visibleRef.current = entries.some((e) => e.isIntersecting); },
      { rootMargin: '120px' },
    );
    io.observe(canvas);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const xray = Boolean(model?.xrayDefault);
    state.current = { rx: -0.45, ry: 0.7, zoom: 1, explode: 0, xray, anim: true, spin: false, t: 0 };
    setUi({ explode: false, xray, anim: true, spin: false });
    setInternalSelected(0);
  }, [modelKey]); // eslint-disable-line react-hooks/exhaustive-deps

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
    if (!canvas || !model) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0; let last = performance.now();
    const draw = (now: number) => {
      if (!visibleRef.current || document.hidden) {
        // Fora da tela/aba oculta: dorme e só confere de novo depois,
        // sem redesenhar o modelo 60x por segundo à toa.
        last = now;
        raf = window.setTimeout(() => { raf = requestAnimationFrame(draw); }, 300);
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const s = state.current;
      if (s.anim) s.t += dt;
      if (s.spin) s.ry += dt * 0.7;
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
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

      const faces: (Face & { depth: number; pts2: [number, number][]; light: number })[] = [];
      model.parts.forEach((part) => {
        const off: V3 = [
          part.explode[0] * s.explode, part.explode[1] * s.explode, part.explode[2] * s.explode,
        ];
        const anims = part.anim ? (Array.isArray(part.anim) ? part.anim : [part.anim]) : [];
        const spins: Extract<AnimSpec, { kind: 'spin' }>[] = [];
        if (s.anim) {
          for (const anim of anims) {
            if (anim.kind === 'move') {
              const wave = Math.sin(s.t * anim.speed + (anim.phase || 0));
              const d = anim.mode === 'pulse' ? anim.amp * (0.5 + 0.5 * wave) : anim.amp * wave;
              off[anim.axis === 'x' ? 0 : anim.axis === 'y' ? 1 : 2] += d;
            } else if (anim.kind === 'spin') spins.push(anim);
          }
        }
        part.shapes.forEach((shape) => {
          const sh = s.anim ? animatedShape(shape, s.t) : shape;
          const shapeSpin = s.anim && shape.anim?.kind === 'spin' ? shape.anim : null;
          shapeFaces(sh).forEach((pts) => {
            let moved = pts.map((p) => add(p, off));
            if (shapeSpin) moved = spinPoints(moved, shapeSpin, s.t);
            for (const spin of spins) moved = spinPoints(moved, spin, s.t);
            const v = moved.map(view);
            const u = sub(v[1], v[0]);
            const w = sub(v[2], v[0]);
            const n = cross(u, w);
            const nl = Math.hypot(...n) || 1;
            const light = 0.45 + 0.55 * Math.abs((n[0] * -0.4 + n[1] * 0.75 + n[2] * 0.55) / nl);
            const pts2 = moved.map((p) => { const q = proj(p); return [q[0], q[1]] as [number, number]; });
            faces.push({ pts: moved, color: part.color, shell: !!part.shell,
              depth: v.reduce((acc, p) => acc + p[2], 0) / v.length, pts2, light });
          });
        });
      });
      faces.sort((a, b) => a.depth - b.depth);
      faces.forEach((f) => {
        ctx.globalAlpha = f.shell && s.xray ? 0.16 : 1;
        ctx.beginPath();
        f.pts2.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
        ctx.closePath();
        ctx.fillStyle = shade(f.color, f.light);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 0.6; ctx.stroke();
      });
      ctx.globalAlpha = 1;

      // pontos numerados tocáveis (um por peça com rótulo)
      anchorsRef.current = [];
      let pointIndex = -1;
      model.parts.forEach((part) => {
        if (!part.label || !part.anchor) return;
        pointIndex += 1;
        const p = add(part.anchor, [part.explode[0] * s.explode, part.explode[1] * s.explode, part.explode[2] * s.explode]);
        const [x, y] = proj(p);
        anchorsRef.current.push({ x, y, pointIndex });
        const active = pointIndex === sel;
        ctx.beginPath(); ctx.arc(x, y, active ? 17 : 14, 0, Math.PI * 2);
        ctx.fillStyle = active ? '#00FF66' : 'rgba(4,21,10,.9)'; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#00FF66'; ctx.stroke();
        ctx.fillStyle = active ? '#04150a' : '#00FF66';
        ctx.font = '900 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(pointIndex + 1), x, y + 0.5);
      });
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.clearTimeout(raf); };
  }, [model, sel]);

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
      let best: { d: number; pointIndex: number } | null = null;
      anchorsRef.current.forEach((a) => {
        const d = Math.hypot(a.x - x, a.y - y);
        if (!best || d < best.d) best = { d, pointIndex: a.pointIndex };
      });
      if (best && (best as { d: number }).d < 36) select((best as { pointIndex: number }).pointIndex);
    }
  };

  if (!model) return null;

  const btn = (active: boolean) =>
    `inline-flex min-h-[42px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black ${active ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda text-slate-200'}`;

  return (
    <div>
      <p className="text-sm font-black text-white">🧊 {model.title}</p>
      <p className="text-xs text-slate-400">{model.hint}{model.note ? ` ${model.note}` : ''}</p>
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

/**
 * Painel completo do modelo 3D: canvas + chips das peças + cartão do
 * rótulo (nome/onde/função/dificuldade/dica) vindos do próprio modelo.
 * É o que o AVA renderiza para qualquer `model3d` registrado.
 */
export function Lesson3DPanel({ modelKey }: { modelKey: string }) {
  // Monta o canvas só quando o painel se aproxima da tela: o AVA
  // renderiza todas as seções juntas e montar 4+ modelos 3D de uma
  // vez travava o celular. Placeholder com altura próxima evita pulo.
  const [near, setNear] = useState(false);
  const holderRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (near) return;
    const el = holderRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setNear(true); return; }
    const io = new IntersectionObserver(
      (entries) => { if (entries.some((e) => e.isIntersecting)) setNear(true); },
      { rootMargin: '700px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  const model = lesson3DModel(modelKey);
  const [selected, setSelected] = useState(0);
  const labels = useMemo(
    () => (model ? model.parts.filter((p) => p.label).map((p) => p.label as Lesson3DPartLabel) : []),
    [model],
  );
  useEffect(() => { setSelected(0); }, [modelKey]);
  if (!model) return null;
  const part = labels[selected];
  return (
    <div ref={holderRef} className="rounded-2xl border border-tech-destaque/30 bg-tech-cartao p-3 sm:p-3.5">
      {near
        ? <Lesson3D modelKey={modelKey} selected={selected} onSelect={setSelected} />
        : (
          <div className="flex h-[340px] items-center justify-center rounded-xl border border-tech-borda text-xs font-bold text-slate-400 sm:h-[420px]">
            🧊 {model.title} — carregando ao rolar até aqui
          </div>
        )}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {labels.map((label, i) => (
          <button key={label.name} type="button" onClick={() => setSelected(i)} aria-pressed={i === selected}
            className={`min-h-[40px] rounded-full px-3 py-1.5 text-xs font-bold ${i === selected ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda text-slate-300'}`}>
            {i + 1}. {label.name}
          </button>
        ))}
      </div>
      {part && (
        <div className="mt-3 rounded-xl border border-tech-destaque/40 bg-tech-destaque/5 p-3.5 text-sm leading-relaxed text-slate-200">
          <p className="font-black text-white">{part.name} <span className="font-bold text-tech-destaque">· {part.where}</span></p>
          <p className="mt-1"><strong>Função:</strong> {part.fn}.</p>
          <p className="mt-1 text-amber-200"><strong>Dificuldade:</strong> {part.difficulty}.</p>
          <p className="mt-1 text-tech-destaque"><strong>Dica:</strong> {part.tip}.</p>
        </div>
      )}
    </div>
  );
}
