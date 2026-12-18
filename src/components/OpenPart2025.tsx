import React, { useEffect, useRef, useState } from 'react';

/**
 * Peça aberta 2025+ da HENIZA EDUCA — arquitetura aprovada pelo
 * Natan na prova do alternador inteligente (2026-12-17): camadas
 * (sistema → peça aberta → macro), micropeças com função/sintoma/
 * teste/cuidado, missões de bancada, nenhum número sobre a imagem,
 * nomes em botões abaixo, imagem presa no topo, gesto vertical
 * rola a lição e horizontal explora/gira a vista.
 * Imagem gerada representativa da tecnologia 2025+, sem marca —
 * não é foto nem peça fiel de nenhum modelo. Medida, torque e
 * procedimento são sempre os do manual do veículo.
 */

export type Open2025Id = 'alternador' | 'motor' | 'cambio' | 'freio' | 'direcao' | 'suspensao';

type Part = [string, string, string, string, string, string?];
type Layer = { id: string; title: string; img: string; cap: string; parts: Part[] };
type OpenData = {
  title: string; intro: string; changed: string;
  layers: Layer[]; missions: [string, string, string][];
};

const LOADERS: Record<Open2025Id, () => Promise<{ OPEN2025: OpenData }>> = {
  alternador: () => import('./open2025/alternadorData') as Promise<{ OPEN2025: OpenData }>,
  motor: () => import('./open2025/motorData') as Promise<{ OPEN2025: OpenData }>,
  cambio: () => import('./open2025/cambioData') as Promise<{ OPEN2025: OpenData }>,
  freio: () => import('./open2025/freioData') as Promise<{ OPEN2025: OpenData }>,
  direcao: () => import('./open2025/direcaoData') as Promise<{ OPEN2025: OpenData }>,
  suspensao: () => import('./open2025/suspensaoData') as Promise<{ OPEN2025: OpenData }>,
};

export function OpenPart2025Viewer({ systemId }: { systemId: Open2025Id }) {
  const [data, setData] = useState<OpenData | null>(null);
  const [layerId, setLayerId] = useState<string>('');
  const [part, setPart] = useState<Part | null>(null);
  const [found, setFound] = useState<Set<string>>(new Set());
  const [missionIdx, setMissionIdx] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState(0);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const lastTap = useRef(0);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    setData(null); setPart(null); setFound(new Set()); setMissionIdx(0); setFeedback(''); setZoom(1); setPan(0);
    LOADERS[systemId]().then((m) => {
      if (!alive) return;
      setData(m.OPEN2025);
      setLayerId(m.OPEN2025.layers.length > 1 ? m.OPEN2025.layers[1].id : m.OPEN2025.layers[0].id);
    }).catch(() => undefined);
    return () => { alive = false; };
  }, [systemId]);

  if (!data) {
    return <div className="flex min-h-[240px] items-center justify-center rounded-xl border border-tech-borda bg-[#05070a] text-sm font-bold text-slate-400">Carregando a peça aberta 2025+…</div>;
  }
  const layer = data.layers.find((l) => l.id === layerId) || data.layers[0];
  const total = data.layers.reduce((a, l) => a + l.parts.length, 0);
  const mission = data.missions[missionIdx];

  const bringIntoView = () => {
    const el = rootRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * 0.35) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  const goLayer = (id: string) => { setLayerId(id); setPart(null); setZoom(1); setPan(0); bringIntoView(); };
  const pick = (p: Part) => {
    setPart(p);
    setFound((f) => new Set(f).add(`${layer.id}:${p[0]}`));
    if (mission && mission[0] === layer.id && mission[1] === p[0]) {
      setFeedback('✓ Missão cumprida.');
      setMissionIdx((i) => i + 1);
      navigator.vibrate?.([40, 40, 80]);
    } else if (mission) {
      setFeedback('Ainda não é essa. Continue explorando — troque de camada pelos botões acima da missão.');
    }
    bringIntoView();
  };

  return (
    <div ref={rootRef} className="scroll-mt-2">
      <p className="text-sm font-black text-white">{data.title} <span className="ml-1 rounded-full bg-[#FACC15] px-2 py-0.5 text-[11px] font-black text-black">2025+</span></p>
      <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{data.intro}</p>

      <div className="sticky top-2 z-20 mt-2 overflow-hidden rounded-xl border border-tech-borda bg-[#05070a] shadow-[0_10px_28px_rgba(0,0,0,.55)]">
        <div
          className="relative mx-auto w-full touch-pan-y select-none overflow-hidden"
          style={{ aspectRatio: '4/3', width: 'min(100%, 62dvh)', cursor: 'grab' }}
          aria-label={`${data.title} — ${layer.title}`}
          onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); drag.current = { x: e.clientX, y: e.clientY }; }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            const dx = e.clientX - drag.current.x;
            if (Math.abs(dx) > 1) setPan((p) => Math.max(-60, Math.min(60, p + dx * 0.35)));
            drag.current.x = e.clientX; drag.current.y = e.clientY;
          }}
          onPointerUp={() => {
            drag.current = null;
            const now = Date.now();
            if (now - lastTap.current < 330) { setZoom((z) => (z > 1 ? 1 : 1.8)); lastTap.current = 0; return; }
            lastTap.current = now;
          }}
          onPointerCancel={() => { drag.current = null; }}
        >
          <img src={layer.img} alt={`${data.title} — ${layer.title}`} draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-contain"
            style={{ transform: `scale(${zoom}) perspective(900px) rotateY(${pan / 4}deg) translateX(${pan / 3}px)` }} />
        </div>
        <div className="h-[5px] bg-slate-800">
          <div className="h-full bg-emerald-400 transition-[width] duration-300" style={{ width: `${total ? (found.size / total) * 100 : 0}%` }} />
        </div>
        <div className="bg-[#121a23] px-3 py-1.5 text-xs font-semibold text-slate-300">{layer.cap}</div>
      </div>
      <p className="mt-1.5 text-[11px] leading-snug text-slate-400">
        Exploração: {found.size} de {total} micropeças conhecidas · arraste para os lados para explorar a vista · para cima/baixo rola a lição · toque duplo aproxima.
      </p>

      <div className="mt-2 flex flex-nowrap gap-1.5 overflow-x-auto pb-1 [-webkit-overflow-scrolling:touch]" aria-label="Camadas">
        {data.layers.map((l) => (
          <button key={l.id} type="button" onClick={() => goLayer(l.id)} aria-pressed={l.id === layer.id}
            className={`min-h-[44px] shrink-0 rounded-xl px-3 py-1.5 text-xs font-black ${l.id === layer.id ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda text-slate-200'}`}>
            {l.title.split('—')[0].trim()}
          </button>
        ))}
        <button type="button" onClick={() => setZoom((z) => Math.min(2.4, +(z + 0.25).toFixed(2)))}
          className="min-h-[44px] shrink-0 rounded-xl border border-tech-borda px-3 py-1.5 text-xs font-black text-slate-200">Zoom +</button>
        <button type="button" onClick={() => { setZoom((z) => Math.max(1, +(z - 0.25).toFixed(2))); setPan(0); }}
          className="min-h-[44px] shrink-0 rounded-xl border border-tech-borda px-3 py-1.5 text-xs font-black text-slate-200">Zoom −</button>
      </div>

      <div className="mt-2 rounded-xl border border-[#FACC15]/50 bg-[#FACC15]/5 p-3 text-[13px] leading-snug text-slate-200">
        <p className="font-black text-white">🎯 Missão de bancada</p>
        <p className="mt-0.5">{mission ? mission[2] : 'Missões concluídas. Você entrou no sistema, abriu a peça e desceu até parafuso, arruela, sensor e conector.'}</p>
        {feedback && <p className="mt-1 font-bold text-emerald-300">{feedback}</p>}
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Micropeças desta camada">
        {layer.parts.map((p) => (
          <button key={p[0]} type="button" onClick={() => pick(p)} aria-pressed={part?.[0] === p[0]}
            className={`min-h-[40px] rounded-full px-3 py-1.5 text-xs font-bold ${part?.[0] === p[0] ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda text-slate-200'}`}>
            {found.has(`${layer.id}:${p[0]}`) ? '✓ ' : ''}{p[0]}
          </button>
        ))}
      </div>

      <div className="mt-2 rounded-xl border border-tech-destaque/40 bg-tech-destaque/5 p-3 text-[13px] leading-snug text-slate-200">
        {part ? (
          <>
            <p className="font-black text-white">{part[0]}</p>
            <p className="mt-0.5"><strong>Função:</strong> {part[1]}</p>
            <p className="mt-0.5 text-amber-200"><strong>Quando falha:</strong> {part[2]}</p>
            <p className="mt-0.5 text-tech-destaque"><strong>Teste:</strong> {part[3]}</p>
            <p className="mt-0.5"><strong>Cuidado de montagem:</strong> {part[4]}</p>
            {part[5] && (
              <button type="button" onClick={() => goLayer(part[5] as string)}
                className="mt-2 min-h-[44px] rounded-xl bg-tech-destaque px-3 py-1.5 text-xs font-black text-tech-fundo">
                Entrar nesta peça ›
              </button>
            )}
          </>
        ) : (
          <>
            <p className="font-black text-white">{layer.title}</p>
            <p className="mt-0.5">Toque no nome de uma micropeça acima para abrir o cartão dela — ou siga a missão.</p>
          </>
        )}
      </div>

      <div className="mt-2 rounded-xl border border-tech-borda bg-tech-fundo/40 p-3 text-[13px] leading-snug text-slate-300">
        <p className="font-black text-white">O que mudou do carro antigo para o 2025+</p>
        <p className="mt-0.5">{data.changed}</p>
      </div>
      <p className="mt-1.5 text-[10px] leading-snug text-slate-500">
        Imagem gerada representativa da tecnologia 2025+, sem marca — não é foto nem peça fiel de nenhum modelo. Medida, torque e procedimento são os do manual do veículo.
      </p>
    </div>
  );
}
