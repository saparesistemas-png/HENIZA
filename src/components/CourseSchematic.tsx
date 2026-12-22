import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { CourseSchematic, SchematicNode } from '../services/platform';

/**
 * Esquema interativo da HENIZA EDUCA (qualquer área). Desenho genérico
 * próprio (não é esquema de fabricante): toque num componente para
 * destacar o caminho ligado a ele e ver função, teste/medição e dica.
 *
 * Kind de esquemático e de aresta são livres: rótulo/cor da aresta vêm
 * de `schematic.edgeKinds` quando declarado, senão dos padrões abaixo,
 * senão neutro com o próprio nome. Glifo de nó também é livre:
 * `registerSchematicGlyph(nome, fn)` adiciona desenho novo por área;
 * glifo desconhecido usa fallback digno (caixa + inicial do nó).
 */

const EDGE_DEFAULTS: Record<string, { label: string; color: string }> = {
  power: { label: 'positivo/força', color: '#FF6B57' },
  ground: { label: 'massa/retorno', color: '#00FF66' },
  signal: { label: 'sinal/comando', color: '#FBBF24' },
  fluid: { label: 'fluido', color: '#38BDF8' },
  mech: { label: 'movimento', color: '#A78BFA' },
  audio: { label: 'áudio', color: '#E879F9' },
  midi: { label: 'MIDI/controle', color: '#A78BFA' },
  light: { label: 'luz', color: '#FDE68A' },
  data: { label: 'dados', color: '#22D3EE' },
  flow: { label: 'fluxo', color: '#2DD4BF' },
  thread: { label: 'fio/linha', color: '#FB7185' },
};
const KIND_ICONS: Record<string, string> = {
  eletrico: '🔌', mecanico: '🔩', sinal: '🎚️', harmonia: '🎼',
  exposicao: '📷', cor: '🎨', ponto: '🧶', esterilizacao: '🧼',
  agente: '🤖', arquitetura: '🧱',
};

function wrapLabel(label: string): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of label.split(' ')) {
    if ((line + ' ' + word).trim().length > 19 && line) { lines.push(line); line = word; }
    else line = (line + ' ' + word).trim();
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

export type SchematicGlyphFn = (color: string) => React.ReactNode;
const GLYPH_REGISTRY = new Map<string, SchematicGlyphFn>();
/** Registra desenho de nó para uma área nova (ex.: 'piano', 'camera'). */
export function registerSchematicGlyph(name: string, fn: SchematicGlyphFn): void {
  GLYPH_REGISTRY.set(name, fn);
}
const glyphStroke = (color: string) => ({
  stroke: color, strokeWidth: 3, fill: 'none',
  strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
});

/** Símbolo técnico simples de cada componente, desenhado no nó. */
function Glyph({ glyph, color, label }: { glyph: string; color: string; label: string }) {
  const registered = GLYPH_REGISTRY.get(glyph);
  if (registered) return <>{registered(color)}</>;
  const s = glyphStroke(color);
  switch (glyph) {
    case 'battery':
      return (<g {...s}><rect x="-26" y="-13" width="52" height="26" rx="4" />
        <path d="M-13 -13v26M13 -13v26" /><path d="M-20 -20h10M-15 -25v10M10 -20h10" /></g>);
    case 'fuse':
      return (<g {...s}><rect x="-28" y="-11" width="56" height="22" rx="4" />
        <path d="M-20 0l7-7 7 14 7-14 7 14 7-7" /></g>);
    case 'relay':
      return (<g {...s}><rect x="-28" y="-15" width="56" height="30" rx="4" />
        <path d="M-20 8a6 6 0 0 1 12 0a6 6 0 0 1 12 0" /><path d="M-18 -8h20M2 -8l14-6" /></g>);
    case 'lamp':
      return (<g {...s}><circle r="15" /><path d="M-10-10L10 10M10-10L-10 10" /></g>);
    case 'motor':
      return (<g {...s}><circle r="16" /><text y="6" textAnchor="middle" fontSize="17" fontWeight="900" fill={color} stroke="none">M</text></g>);
    case 'ecu':
      return (<g {...s}><rect x="-24" y="-14" width="48" height="28" rx="3" />
        <path d="M-24-8h-8M-24 0h-8M-24 8h-8M24-8h8M24 0h8M24 8h8" />
        <text y="5" textAnchor="middle" fontSize="12" fontWeight="900" fill={color} stroke="none">ECU</text></g>);
    case 'sensor':
      return (<g {...s}><circle r="9" /><path d="M14-10a14 14 0 0 1 0 20M20-15a21 21 0 0 1 0 30" /></g>);
    case 'coil':
      return (<g {...s}><path d="M-24 8a8 8 0 0 1 16 0a8 8 0 0 1 16 0a8 8 0 0 1 16 0" /><path d="M-24 8h-6M24 8h6M0-8V-16" /></g>);
    case 'injector':
      return (<g {...s}><path d="M-8-16h16l-4 18h-8z" /><path d="M0 6v6M-8 14l-3 6M0 14v7M8 14l3 6" /></g>);
    case 'ground':
      return (<g {...s}><path d="M0-16v14M-16-2h32M-10 4h20M-4 10h8" /></g>);
    case 'switch':
      return (<g {...s}><circle cx="-20" cy="8" r="3.5" fill={color} /><circle cx="20" cy="8" r="3.5" fill={color} />
        <path d="M-20 8L14-12" /></g>);
    case 'pump':
      return (<g {...s}><circle r="16" /><path d="M0 0L0-13M0 0l11 7M0 0l-11 7" /><circle r="3.5" fill={color} /></g>);
    case 'valve':
      return (<g {...s}><path d="M-22-12v24l22-12zM22-12v24L0 0z" /><path d="M0 0V-18M-9-18h18" /></g>);
    case 'disc':
      return (<g {...s}><circle r="17" /><circle r="6" />
        <circle cx="0" cy="-11" r="2" fill={color} /><circle cx="10" cy="6" r="2" fill={color} /><circle cx="-10" cy="6" r="2" fill={color} /></g>);
    case 'pedal':
      return (<g {...s}><path d="M14-18L-8 12" /><rect x="-20" y="10" width="24" height="9" rx="3" transform="rotate(-18 -8 14)" /></g>);
    case 'spring':
      return (<g {...s}><path d="M0-18h0l-12 7 24 7-24 7 24 7-12 7" /></g>);
    case 'wheel':
      return (<g {...s}><circle r="17" /><circle r="5" /><path d="M0-17v12M15 8l-11-3M-15 8l11-3" /></g>);
    case 'gear':
      return (<g {...s}><circle r="11" />{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <line key={a} x1="0" y1="-11" x2="0" y2="-17" transform={`rotate(${a})`} />))}<circle r="3.5" fill={color} /></g>);
    case 'filter':
      return (<g {...s}><rect x="-15" y="-17" width="30" height="34" rx="4" /><path d="M-7-17v34M0-17v34M7-17v34" /></g>);
    case 'tank':
      return (<g {...s}><path d="M-20-14h40l-5 30h-30z" /><path d="M-17 2h34" strokeDasharray="4 3" /></g>);
    case 'radiator':
      return (<g {...s}><rect x="-26" y="-16" width="52" height="32" rx="3" />
        <path d="M-17-16v32M-8-16v32M0-16v32M8-16v32M17-16v32" /></g>);
    case 'belt':
      return (<g {...s}><circle cx="-18" cy="8" r="9" /><circle cx="18" cy="-8" r="12" />
        <path d="M-24 0L8-18M-11 15L25 2" /></g>);
    case 'joint':
      return (<g {...s}><circle cx="-14" cy="0" r="8" /><circle cx="14" cy="0" r="8" /><path d="M-6 0h12" /></g>);
    case 'note':
      return (<g {...s}><ellipse cx="-8" cy="12" rx="10" ry="7" transform="rotate(-18 -8 12)" />
        <path d="M2 10V-16c8 2 14 7 15 15-4-6-9-9-15-10" /></g>);
    case 'keyboard':
      return (<g {...s}><rect x="-30" y="-14" width="60" height="28" rx="3" />
        <path d="M-18-14v28M-6-14v28M6-14v28M18-14v28" />
        <path d="M-12-14v16M12-14v16" strokeWidth="7" /></g>);
    case 'mixer':
      return (<g {...s}><path d="M-24-16v32M0-16v32M24-16v32" />
        <rect x="-31" y="-4" width="14" height="8" rx="2" /><rect x="-7" y="4" width="14" height="8" rx="2" />
        <rect x="17" y="-10" width="14" height="8" rx="2" /></g>);
    case 'speaker':
      return (<g {...s}><path d="M-24-6h10l16-14v40L-14 6h-10z" />
        <path d="M10-10a16 16 0 0 1 0 20M17-16a25 25 0 0 1 0 32" /></g>);
    case 'mic':
      return (<g {...s}><rect x="-8" y="-20" width="16" height="28" rx="8" />
        <path d="M-16-2a16 16 0 0 0 32 0M0 14v8M-10 22h20" /></g>);
    case 'palette':
      return (<g {...s}><circle r="17" /><circle cx="-7" cy="-7" r="3.5" fill={color} />
        <circle cx="7" cy="-8" r="3.5" fill={color} /><circle cx="9" cy="6" r="3.5" fill={color} />
        <circle cx="-9" cy="7" r="4" /></g>);
    case 'brush':
      return (<g {...s}><path d="M14-18L-4 6" /><path d="M-4 6c-8 2-13 9-13 16 7 0 14-5 16-13z" /></g>);
    case 'camera':
      return (<g {...s}><rect x="-28" y="-13" width="56" height="30" rx="5" />
        <circle r="10" /><circle r="4" /><path d="M-12-13l5-7h14l5 7" /></g>);
    case 'lens':
      return (<g {...s}><circle r="17" /><circle r="10" /><circle r="3.5" fill={color} />
        <path d="M0-17v7M15 8l-7-3M-15 8l7-3" /></g>);
    case 'hoop':
      return (<g {...s}><circle r="16" /><circle r="11" strokeDasharray="3 4" />
        <path d="M0-16v-6M-7-22h14" /></g>);
    case 'needle':
      return (<g {...s}><path d="M-20 16C-6 2 8-10 22-16" /><ellipse cx="17" cy="-13" rx="6" ry="3" transform="rotate(-35 17 -13)" />
        <path d="M-20 16c-6 6-12 4-14-2" strokeDasharray="4 4" /></g>);
    case 'yarn':
      return (<g {...s}><circle r="16" /><path d="M-15-6c10 6 20 6 30 0M-16 4c11 7 21 7 32 0M-6-15c-4 10-4 20 0 30M6-15c4 10 4 20 0 30" /></g>);
    case 'chip':
      return (<g {...s}><rect x="-15" y="-15" width="30" height="30" rx="4" /><rect x="-6" y="-6" width="12" height="12" rx="2" />
        <path d="M-15-8h-8M-15 0h-8M-15 8h-8M15-8h8M15 0h8M15 8h8M-8-15v-8M0-15v-8M8-15v-8M-8 15v8M0 15v8M8 15v8" /></g>);
    case 'database':
      return (<g {...s}><ellipse cx="0" cy="-13" rx="18" ry="7" /><path d="M-18-13v26c0 4 8 7 18 7s18-3 18-7v-26" />
        <path d="M-18 0c0 4 8 7 18 7s18-3 18-7" /></g>);
    case 'shield':
      return (<g {...s}><path d="M0-19l16 6v10c0 10-7 16-16 20C-9 13-16 7-16-3V-13z" />
        <path d="M-7 0l5 5 9-10" /></g>);
    case 'cross':
      return (<g {...s}><circle r="18" /><path d="M0-10v20M-10 0h20" strokeWidth="6" /></g>);
    case 'person':
      return (<g {...s}><circle cx="0" cy="-10" r="8" /><path d="M-15 18c2-10 8-14 15-14s13 4 15 14" /></g>);
    case 'document':
      return (<g {...s}><path d="M-14-19h20l8 8v30h-28z" /><path d="M6-19v8h8M-7-2h14M-7 6h14M-7 14h9" /></g>);
    case 'chart':
      return (<g {...s}><path d="M-22 16h44M-22 16V-16" /><path d="M-16 8l10-10 8 5 12-13" />
        <circle cx="14" cy="-10" r="3" fill={color} /></g>);
    case 'clock':
      return (<g {...s}><circle r="17" /><path d="M0-10v10l8 5" /></g>);
    case 'money':
      return (<g {...s}><circle r="17" /><text y="7" textAnchor="middle" fontSize="19" fontWeight="900" fill={color} stroke="none">$</text></g>);
    case 'sun':
      return (<g {...s}><circle r="9" /><path d="M0-19v6M0 13v6M-19 0h6M13 0h6M-14-14l4 4M10 10l4 4M14-14l-4 4M-10 10l-4 4" /></g>);
    case 'hook':
      return (<g {...s}><path d="M-22 14L14-12" /><path d="M14-12c8-6 14-2 12 5-2 6-9 7-13 3" /></g>);
    case 'chain':
      return (<g {...s}><ellipse cx="-18" cy="4" rx="9" ry="6" transform="rotate(-30 -18 4)" /><ellipse cx="0" cy="-2" rx="9" ry="6" transform="rotate(-30 0 -2)" /><ellipse cx="18" cy="-8" rx="9" ry="6" transform="rotate(-30 18 -8)" /></g>);
    case 'stitch-x':
      return (<g {...s}><path d="M-14-14L14 14M14-14L-14 14" strokeWidth="6" /></g>);
    case 'stitch-t':
      return (<g {...s}><path d="M0-16v30M-15-16h30M-9 2h18" strokeWidth="5" /></g>);
    case 'ring':
      return (<g {...s}><circle r="16" /><circle r="9" strokeDasharray="4 4" /></g>);
    case 'grid':
      return (<g {...s}><rect x="-18" y="-18" width="36" height="36" rx="3" /><path d="M-6-18v36M6-18v36M-18-6h36M-18 6h36" /><path d="M-14-14l8 8M-6-14l-8 8" strokeWidth="4" /></g>);
    case 'scissors':
      return (<g {...s}><circle cx="-14" cy="13" r="6" /><circle cx="14" cy="13" r="6" /><path d="M-11 8L12-16M11 8L-12-16" /></g>);
    case 'ruler':
      return (<g {...s}><rect x="-26" y="-9" width="52" height="18" rx="3" /><path d="M-16-9v8M-6-9v11M4-9v8M14-9v11" /></g>);
    default:
      // Fallback digno: caixa com a inicial do nó — nunca desenho errado.
      return (<g {...s}><rect x="-22" y="-14" width="44" height="28" rx="5" />
        <text y="6" textAnchor="middle" fontSize="16" fontWeight="900" fill={color} stroke="none">
          {(label.trim()[0] || '?').toUpperCase()}
        </text></g>);
  }
}

export function SchematicDiagram({ schematic }: { schematic: CourseSchematic }) {
  const [selectedId, setSelectedId] = useState(schematic.nodes[0]?.id || '');
  const [zoom, setZoom] = useState(1);
  const byId = useMemo(
    () => new Map(schematic.nodes.map((nd) => [nd.id, nd])),
    [schematic]
  );
  const selected: SchematicNode | undefined = byId.get(selectedId) || schematic.nodes[0];
  const connected = useMemo(() => {
    const set = new Set<string>();
    schematic.edges.forEach((ed) => {
      if (ed.from === selectedId) set.add(ed.to);
      if (ed.to === selectedId) set.add(ed.from);
    });
    return set;
  }, [schematic, selectedId]);
  const kindsUsed = [...new Set(schematic.edges.map((ed) => ed.kind))];
  const edgeKind = (kind: string) =>
    schematic.edgeKinds?.[kind] || EDGE_DEFAULTS[kind] || { label: kind, color: '#94a3b8' };

  return (
    <div className="rounded-2xl border border-sky-400/30 bg-tech-cartao p-3.5">
      <p className="text-sm font-black text-white">
        {KIND_ICONS[schematic.kind] || '🧩'} {schematic.title}
        <span className="ml-2 rounded-full bg-sky-400/15 px-2 py-0.5 text-[11px] font-black text-sky-300">
          esquema interativo · {schematic.minutes} min
        </span>
      </p>
      <p className="mt-1 text-xs leading-relaxed text-slate-400">{schematic.subtitle}</p>

      <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Zoom do esquema">
        <button type="button" onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.3).toFixed(1)))}
          className="min-h-[40px] rounded-lg border border-tech-borda px-3 py-1.5 text-xs font-black text-slate-200">Aproximar +</button>
        <button type="button" onClick={() => setZoom((z) => Math.max(1, +(z - 0.3).toFixed(1)))}
          className="min-h-[40px] rounded-lg border border-tech-borda px-3 py-1.5 text-xs font-black text-slate-200">Afastar −</button>
        <button type="button" onClick={() => setZoom(1)}
          className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-tech-borda px-3 py-1.5 text-xs font-black text-slate-200">
          <RotateCcw className="h-3.5 w-3.5" /> Recentrar
        </button>
      </div>

      <div className="relative mt-2 overflow-auto rounded-xl border border-tech-borda"
        style={{ maxHeight: zoom > 1 ? 560 : undefined }}>
        <div style={{ width: `${zoom * 100}%` }}>
          <svg viewBox="0 0 1000 620" className="block w-full" role="img"
            aria-label={schematic.title}>
            <defs>
              <linearGradient id={`bg-${schematic.id}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#08130d" />
                <stop offset="55%" stopColor="#060907" />
                <stop offset="100%" stopColor="#0a1220" />
              </linearGradient>
              <pattern id={`grid-${schematic.id}`} width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M40 0H0V40" fill="none" stroke="#ffffff" strokeOpacity="0.05" strokeWidth="1" />
              </pattern>
              {kindsUsed.map((kind) => (
                <marker key={kind} id={`arr-${schematic.id}-${kind}`} viewBox="0 0 10 10"
                  refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M0 0L10 5L0 10z" fill={edgeKind(kind).color} />
                </marker>
              ))}
              <style>{`@keyframes heniza-flow { to { stroke-dashoffset: -28; } }`}</style>
            </defs>
            <rect width="1000" height="620" fill={`url(#bg-${schematic.id})`} />
            <rect width="1000" height="620" fill={`url(#grid-${schematic.id})`} />
            {schematic.edges.map((ed, i) => {
              const a = byId.get(ed.from); const b = byId.get(ed.to);
              if (!a || !b) return null;
              const active = ed.from === selectedId || ed.to === selectedId;
              const color = edgeKind(ed.kind).color;
              // Encurta a linha para a seta parar na borda do nó.
              const dx = b.x - a.x; const dy = b.y - a.y;
              const len = Math.hypot(dx, dy) || 1;
              const trim = 62;
              const x1 = a.x + (dx / len) * trim; const y1 = a.y + (dy / len) * (trim * 0.62);
              const x2 = b.x - (dx / len) * trim; const y2 = b.y - (dy / len) * (trim * 0.62);
              return (
                <g key={i} opacity={active ? 1 : 0.32}>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color}
                    strokeWidth={active ? 5 : 3} strokeLinecap="round"
                    strokeDasharray={active ? '10 8' : undefined}
                    style={active ? { animation: 'heniza-flow 0.9s linear infinite' } : undefined}
                    markerEnd={`url(#arr-${schematic.id}-${ed.kind})`} />
                  {ed.label && active && (
                    <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 8} textAnchor="middle"
                      fontSize="16" fontWeight="800" fill={color}
                      stroke="#060907" strokeWidth="4" paintOrder="stroke">
                      {ed.label}
                    </text>
                  )}
                </g>
              );
            })}
            {schematic.nodes.map((nd, i) => {
              const isSel = nd.id === selectedId;
              const isConn = connected.has(nd.id);
              const lines = wrapLabel(nd.label);
              const accent = isSel ? '#00FF66' : isConn ? '#38BDF8' : '#3f6212';
              return (
                <g key={nd.id} transform={`translate(${nd.x} ${nd.y})`}
                  onClick={() => setSelectedId(nd.id)}
                  role="button" aria-label={`${i + 1}. ${nd.label}`}
                  style={{ cursor: 'pointer' }}>
                  <rect x="-88" y="-46" width="176" height="92" rx="16"
                    fill={isSel ? '#0d2b18' : '#0c130f'}
                    stroke={isSel ? '#00FF66' : isConn ? '#38BDF8' : '#2c3a30'}
                    strokeWidth={isSel ? 4 : 2} />
                  <g transform="translate(0 -22)">
                    <Glyph glyph={nd.glyph} label={nd.label} color={isSel ? '#00FF66' : '#a7f3c9'} />
                  </g>
                  {lines.map((line, li) => (
                    <text key={li} y={12 + li * 19 - (lines.length - 1) * 9} textAnchor="middle"
                      fontSize="17" fontWeight="800" fill="#f8fafc">{line}</text>
                  ))}
                  <circle cx="-88" cy="-46" r="15" fill={isSel ? '#00FF66' : '#04150a'}
                    stroke="#00FF66" strokeWidth="2.5" />
                  <text x="-88" y="-40" textAnchor="middle" fontSize="15" fontWeight="900"
                    fill={isSel ? '#04150a' : '#00FF66'}>{i + 1}</text>
                  <rect x="-88" y="-46" width="176" height="92" rx="16" fill="transparent" />
                  <title>{nd.label} — {nd.fn}</title>
                  <circle r="0" fill={accent} />
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-bold text-slate-300">
        {kindsUsed.map((kind) => (
          <span key={kind} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-1 w-6 rounded" style={{ background: edgeKind(kind).color }} />
            {edgeKind(kind).label}
          </span>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {schematic.nodes.map((nd, i) => (
          <button key={nd.id} type="button" onClick={() => setSelectedId(nd.id)}
            aria-pressed={nd.id === selectedId}
            className={`min-h-[40px] rounded-full px-3 py-1.5 text-xs font-bold ${nd.id === selectedId ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda text-slate-300'}`}>
            {i + 1}. {nd.label}
          </button>
        ))}
      </div>

      {selected && (
        <div className="mt-3 rounded-xl border border-sky-400/40 bg-sky-400/5 p-3.5 text-sm leading-relaxed text-slate-200">
          <p className="font-black text-white">{selected.label}</p>
          <p className="mt-1"><strong>Função:</strong> {selected.fn}</p>
          {selected.measure && (
            <div className="mt-2 rounded-lg border border-tech-borda bg-tech-fundo/60 p-3">
              <p className="text-xs font-black uppercase tracking-wide text-sky-300">📏 Ponto de medição</p>
              <p className="mt-1"><strong>Onde medir:</strong> {selected.measure.where}</p>
              <p className="mt-1 text-tech-destaque"><strong>Esperado:</strong> {selected.measure.expected}</p>
              <p className="mt-1"><strong>Se der alto:</strong> {selected.measure.high}</p>
              <p className="mt-1"><strong>Se der baixo:</strong> {selected.measure.low}</p>
              <p className="mt-1"><strong>Se der zero:</strong> {selected.measure.zero}</p>
              <p className="mt-1 text-amber-200"><strong>Próximo passo:</strong> {selected.measure.next}</p>
            </div>
          )}
          <p className="mt-2"><strong>Teste / sintoma:</strong> {selected.check}</p>
          <p className="mt-1 text-tech-destaque"><strong>Dica:</strong> {selected.tip}</p>
        </div>
      )}

      <details className="mt-3 rounded-xl border border-tech-borda bg-tech-fundo/50 p-3">
        <summary className="min-h-[40px] cursor-pointer text-xs font-black uppercase tracking-wide text-sky-300">
          Símbolos deste esquema
        </summary>
        <dl className="mt-2 space-y-1 text-sm text-slate-300">
          {schematic.symbols.map(([symbol, meaning], i) => (
            <div key={i} className="flex flex-wrap gap-x-2">
              <dt className="font-bold text-white">{symbol}:</dt><dd>{meaning}</dd>
            </div>
          ))}
        </dl>
      </details>
      <p className="mt-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-xs leading-relaxed text-amber-100">
        ⚠️ {schematic.note}
      </p>
    </div>
  );
}
