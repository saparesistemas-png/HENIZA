import React, { useEffect, useRef, useState } from 'react';

/**
 * Peça viva 2025+ da HENIZA EDUCA — arquitetura do piloto do
 * alternador inteligente aprovado pelo Natan (2026-12-18):
 * girar montado volta inteira + cima/baixo; desmontar peça por
 * peça para a bandeja e montar de volta; peça na mão girando
 * frente/lado/trás/cima/baixo com cartão função/falha/teste.
 * Celular: sem rolagem horizontal, imagem presa no topo, botões
 * quebrando linha; gesto vertical rola a lição, horizontal gira.
 * Imagens geradas representativas 2025+, sem marca — não é foto
 * nem peça fiel; giro com vistas geradas e fusão suave, não é
 * modelo 3D fiel. Medida/torque/procedimento: manual do veículo.
 */

export type Open2025Id = 'alternador' | 'motor' | 'cambio' | 'freio' | 'direcao' | 'suspensao';

type VivoPart = {
  id: string; name: string; box: [number, number, number, number];
  fn: string; fail: string; test: string;
  views: Record<'frente' | 'lado' | 'tras' | 'cima' | 'baixo', string>;
};
type VivoData = {
  title: string; intro: string; changed: string; exploded: string;
  mont: Record<string, string>; parts: VivoPart[];
};

const LOADERS: Record<Open2025Id, () => Promise<{ VIVO: VivoData }>> = {
  alternador: () => import('./open2025/vivo/alternadorVivoData') as unknown as Promise<{ VIVO: VivoData }>,
  motor: () => import('./open2025/vivo/motorVivoData') as unknown as Promise<{ VIVO: VivoData }>,
  cambio: () => import('./open2025/vivo/cambioVivoData') as unknown as Promise<{ VIVO: VivoData }>,
  freio: () => import('./open2025/vivo/freioVivoData') as unknown as Promise<{ VIVO: VivoData }>,
  direcao: () => import('./open2025/vivo/direcaoVivoData') as unknown as Promise<{ VIVO: VivoData }>,
  suspensao: () => import('./open2025/vivo/suspensaoVivoData') as unknown as Promise<{ VIVO: VivoData }>,
};

const MONT: [string, string][] = [
  ['mont-frente', 'Frente'], ['mont-frente-lado', 'Frente e lado'],
  ['mont-lado', 'Lado'], ['mont-tras-lado', 'Trás e lado'],
  ['mont-tras', 'Trás'], ['mont-outro-lado', 'Outro lado'],
  ['mont-outro-frente', 'Outro lado e frente'],
];
const PVIEWS: ['frente' | 'lado' | 'tras' | 'cima' | 'baixo', string][] = [
  ['frente', 'Frente'], ['lado', 'Lado'], ['tras', 'Trás'], ['cima', 'Cima'], ['baixo', 'Baixo'],
];
type Mode = 'montado' | 'desmontar' | 'peca';

export function OpenPart2025Viewer({ systemId }: { systemId: Open2025Id }) {
  const [data, setData] = useState<VivoData | null>(null);
  const [mode, setMode] = useState<Mode>('montado');
  const [angle, setAngle] = useState(0);
  const [vert, setVert] = useState<'cima' | 'baixo' | null>(null);
  const [partIdx, setPartIdx] = useState(0);
  const [removed, setRemoved] = useState(0);
  const [flying, setFlying] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    let timer: number | undefined;
    setData(null); setMode('montado'); setAngle(0); setVert(null);
    setPartIdx(0); setRemoved(0); setFlying(false); setLoadError(false);
    // Falha de rede/filtro não pode virar "Carregando…" eterno:
    // uma nova tentativa automática e, persistindo, aviso honesto.
    const load = (n: number) => {
      LOADERS[systemId]()
        .then((m) => { if (alive) setData(m.VIVO); })
        .catch(() => {
          if (!alive) return;
          if (n < 1) timer = window.setTimeout(() => { if (alive) load(n + 1); }, 2500);
          else setLoadError(true);
        });
    };
    load(0);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [systemId, attempt]);

  if (!data) {
    if (loadError) {
      return (
        <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-xl border border-tech-borda bg-[#05070a] px-4 text-center">
          <p className="text-sm font-bold text-slate-300">A peça viva não carregou — pode ser a rede segurando o arquivo.</p>
          <button type="button" onClick={() => setAttempt((a) => a + 1)}
            className="min-h-[44px] rounded-xl bg-tech-destaque px-4 py-2 text-sm font-black text-tech-fundo">
            Tentar de novo
          </button>
        </div>
      );
    }
    return <div className="flex min-h-[240px] items-center justify-center rounded-xl border border-tech-borda bg-[#05070a] text-sm font-bold text-slate-400">Carregando a peça viva 2025+…</div>;
  }

  const part = data.parts[Math.min(partIdx, data.parts.length - 1)];
  const next = data.parts[removed] as VivoPart | undefined;
  const horiz: [string, string][] = mode === 'peca'
    ? PVIEWS.slice(0, 3).map(([k, label]) => [part.views[k], label] as [string, string])
    : MONT.map(([k, label]) => [data.mont[k], label] as [string, string]);
  const pos = (((angle % 360) + 360) % 360) / (360 / horiz.length);
  const base = Math.floor(pos) % horiz.length;
  const frac = pos - Math.floor(pos);
  const vertImg = vert
    ? (mode === 'peca' ? part.views[vert] : data.mont[vert === 'cima' ? 'mont-cima' : 'mont-baixo'])
    : null;
  const vertLabel = vert === 'cima' ? 'Cima' : 'Baixo';
  const capR = mode === 'desmontar'
    ? `${removed} de ${data.parts.length} retiradas`
    : vert ? vertLabel
    : `${horiz[Math.round(pos) % horiz.length][1]} · ${Math.round(((angle % 360) + 360) % 360)}°`;
  const barPct = mode === 'desmontar'
    ? (removed / data.parts.length) * 100
    : vert ? 100 : (((angle % 360) + 360) % 360) / 3.6;

  const bringIntoView = () => {
    const el = rootRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * 0.35) {
      el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  };
  const goMode = (m: Mode) => { setMode(m); bringIntoView(); };
  const pickPart = (i: number) => {
    setPartIdx(i); setAngle(0); setVert(null); setMode('peca'); bringIntoView();
  };

  const removeNext = () => {
    if (flying || !next) return;
    const stage = stageRef.current;
    const tray = trayRef.current;
    if (!stage || !tray) { setRemoved((r) => r + 1); return; }
    setFlying(true);
    const r = stage.getBoundingClientRect();
    const t = tray.getBoundingClientRect();
    const img = document.createElement('img');
    img.src = next.views.frente;
    img.alt = '';
    Object.assign(img.style, {
      position: 'fixed', zIndex: '60', borderRadius: '12px',
      border: '2px solid #00e065', objectFit: 'cover', pointerEvents: 'none',
      transition: 'all .65s cubic-bezier(.2,.8,.25,1)',
      left: `${r.left + (r.width * next.box[0]) / 100}px`,
      top: `${r.top + (r.height * next.box[1]) / 100}px`,
      width: `${(r.width * (next.box[2] - next.box[0])) / 100}px`,
      height: `${(r.height * (next.box[3] - next.box[1])) / 100}px`,
    });
    document.body.appendChild(img);
    requestAnimationFrame(() => Object.assign(img.style, {
      left: `${t.left + 10}px`, top: `${t.top + 6}px`,
      width: '64px', height: '48px', opacity: '.25',
    }));
    window.setTimeout(() => {
      img.remove();
      setRemoved((n) => n + 1);
      setFlying(false);
      navigator.vibrate?.(35);
    }, 680);
  };

  const tabBtn = (m: Mode, label: string) => (
    <button type="button" role="tab" aria-selected={mode === m} onClick={() => goMode(m)}
      className={`min-h-[46px] min-w-0 rounded-xl px-1.5 py-1.5 text-[12.5px] font-black leading-tight ${mode === m ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda text-slate-200'}`}>
      {label}
    </button>
  );
  const viewBtn = (label: string, on: boolean, onClick: () => void) => (
    <button key={label} type="button" onClick={onClick} aria-pressed={on}
      className={`min-h-[40px] min-w-0 rounded-full px-3 py-1.5 text-xs font-bold ${on ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda text-slate-200'}`}>
      {label}
    </button>
  );
  const cardPart = mode === 'montado' ? null : mode === 'desmontar' ? next : part;

  return (
    <div ref={rootRef} className="w-full min-w-0 max-w-full scroll-mt-2 overflow-hidden">
      <p className="text-sm font-black text-white">{data.title} <span className="ml-1 rounded-full bg-[#FACC15] px-2 py-0.5 text-[11px] font-black text-black">2025+</span></p>
      <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{data.intro}</p>

      <div className="mt-2 grid grid-cols-3 gap-1.5" role="tablist" aria-label="Modo da peça viva">
        {tabBtn('montado', '1 · Girar montado')}
        {tabBtn('desmontar', '2 · Desmontar')}
        {tabBtn('peca', '3 · Peça na mão')}
      </div>

      <div className="sticky top-2 z-20 mt-2 overflow-hidden rounded-xl border border-tech-borda bg-[#05070a] shadow-[0_10px_28px_rgba(0,0,0,.55)]">
        <div ref={stageRef}
          className="relative mx-auto w-full touch-pan-y select-none overflow-hidden"
          style={{ aspectRatio: '4/3', maxHeight: '52dvh', cursor: mode === 'desmontar' ? 'default' : 'grab' }}
          aria-label={`${data.title} — peça viva`}
          onPointerDown={(e) => {
            if (mode === 'desmontar') return;
            (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            if (!drag.current || mode === 'desmontar') return;
            const dx = e.clientX - drag.current.x;
            if (Math.abs(dx) > 1) {
              if (vert && Math.abs(dx) > 14) setVert(null);
              setAngle((a) => a + dx * 0.7);
              drag.current.x = e.clientX;
              drag.current.y = e.clientY;
            }
          }}
          onPointerUp={() => { drag.current = null; }}
          onPointerCancel={() => { drag.current = null; }}>
          {mode === 'desmontar' ? (
            <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2" style={{ aspectRatio: '16/9' }}>
              <img src={data.exploded} alt={`${data.title} aberto, peça a peça`} draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
              {data.parts.slice(0, removed).map((p) => (
                <div key={p.id} className="pointer-events-none absolute rounded-xl"
                  style={{
                    left: `${p.box[0]}%`, top: `${p.box[1]}%`,
                    width: `${p.box[2] - p.box[0]}%`, height: `${p.box[3] - p.box[1]}%`,
                    background: 'rgba(3,10,6,.78)',
                  }} />
              ))}
              {next && (
                <div className="pointer-events-none absolute rounded-[14px] border-[3px] border-[#00e065] shadow-[0_0_22px_rgba(0,224,101,.55)]"
                  style={{
                    left: `${next.box[0]}%`, top: `${next.box[1]}%`,
                    width: `${next.box[2] - next.box[0]}%`, height: `${next.box[3] - next.box[1]}%`,
                  }} />
              )}
            </div>
          ) : vertImg ? (
            <img src={vertImg} alt={`${data.title} — ${vertLabel}`} draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full object-contain" />
          ) : (
            <>
              <img src={horiz[base][0]} alt={`${data.title} — ${horiz[base][1]}`} draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full object-contain" />
              <img src={horiz[(base + 1) % horiz.length][0]} alt="" draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full object-contain"
                style={{ opacity: frac }} />
            </>
          )}
        </div>
        <div className="h-[5px] bg-slate-800">
          <div className="h-full bg-emerald-400 transition-[width] duration-150" style={{ width: `${barPct}%` }} />
        </div>
        <div className="flex items-center justify-between gap-2 bg-[#121a23] px-3 py-1.5 text-xs font-semibold text-slate-300">
          <span className="min-w-0">
            {mode === 'desmontar'
              ? (next ? `Próxima a retirar: ${next.name}` : 'Desmontado por completo')
              : mode === 'peca' ? part.name : `${data.title} montado`}
          </span>
          <span className="shrink-0">{capR}</span>
        </div>
      </div>

      <p className="mt-1.5 text-[11px] leading-snug text-slate-400">
        {mode === 'desmontar'
          ? 'Retire na ordem da bancada. A peça destacada sai e vai para a bandeja; toque nela na bandeja para girar na mão.'
          : 'Arraste para os lados para girar a volta inteira. Cima e baixo pelos botões. Para cima/baixo na tela rola a lição.'}
      </p>

      {mode !== 'desmontar' && (
        <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Vistas">
          {(mode === 'montado' ? MONT : PVIEWS.slice(0, 3).map(([, l]) => ['', l] as [string, string]))
            .map(([, label], i) => viewBtn(label, !vert && Math.round(pos) % horiz.length === i,
              () => { setVert(null); setAngle(i * (360 / horiz.length)); }))}
          {viewBtn('Cima', vert === 'cima', () => setVert('cima'))}
          {viewBtn('Baixo', vert === 'baixo', () => setVert('baixo'))}
        </div>
      )}

      {mode === 'montado' && (
        <div className="mt-2 grid grid-cols-[1.4fr_1fr] gap-1.5">
          <button type="button" onClick={() => goMode('desmontar')}
            className="min-h-[46px] min-w-0 rounded-xl bg-[#FACC15] px-2 py-1.5 text-sm font-black text-black">
            Desmontar peça por peça ›
          </button>
          <button type="button" onClick={() => { setAngle(0); setVert(null); }}
            className="min-h-[46px] min-w-0 rounded-xl border border-tech-borda px-2 py-1.5 text-[12.5px] font-black text-slate-200">
            Voltar à frente
          </button>
        </div>
      )}

      {mode === 'desmontar' && (
        <div className="mt-2 grid grid-cols-[1.4fr_1fr] gap-1.5">
          <button type="button" disabled={!next || flying} onClick={removeNext}
            className="min-h-[46px] min-w-0 rounded-xl bg-[#FACC15] px-2 py-1.5 text-sm font-black text-black disabled:opacity-40">
            {next ? `Retirar: ${next.name}` : 'Tudo retirado ✓'}
          </button>
          <button type="button" disabled={removed === 0 || flying}
            onClick={() => setRemoved((r) => Math.max(0, r - 1))}
            className="min-h-[46px] min-w-0 rounded-xl border border-tech-borda px-2 py-1.5 text-[12.5px] font-black text-slate-200 disabled:opacity-40">
            Montar de volta
          </button>
        </div>
      )}

      {mode === 'peca' && (
        <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Peças">
          {data.parts.map((p, i) => viewBtn(p.name, i === partIdx, () => pickPart(i)))}
        </div>
      )}

      <p className="mt-3 text-[11px] leading-snug text-slate-400">
        Bandeja de peças retiradas — toque numa peça para girar ela na mão:
      </p>
      <div ref={trayRef}
        className="mt-1 flex min-h-[46px] flex-wrap items-center gap-1.5 rounded-xl border border-dashed border-emerald-800 p-1.5">
        {removed === 0 && <span className="px-1 text-xs text-slate-400">Nenhuma peça retirada ainda. Vá em “Desmontar”.</span>}
        {data.parts.slice(0, removed).map((p, i) => (
          <button key={p.id} type="button" onClick={() => pickPart(i)}
            className="min-h-[40px] min-w-0 rounded-full border border-tech-borda px-3 py-1.5 text-xs font-bold text-slate-200">
            ✓ {p.name}
          </button>
        ))}
      </div>

      <div className="mt-2 rounded-xl border border-tech-destaque/40 bg-tech-destaque/5 p-3 text-[13px] leading-snug text-slate-200">
        {cardPart ? (
          <>
            <p className="font-black text-white">{cardPart.name}</p>
            <p className="mt-0.5"><strong>Função:</strong> {cardPart.fn}</p>
            <p className="mt-0.5 text-amber-200"><strong>Quando falha:</strong> {cardPart.fail}</p>
            <p className="mt-0.5 text-tech-destaque"><strong>Teste de bancada:</strong> {cardPart.test}</p>
          </>
        ) : (
          <>
            <p className="font-black text-white">{data.title}</p>
            <p className="mt-0.5">{data.changed}</p>
          </>
        )}
      </div>

      <p className="mt-1.5 text-[10px] leading-snug text-slate-500">
        Imagem gerada representativa da tecnologia 2025+, sem marca — não é foto nem peça fiel de nenhum
        modelo. O giro usa vistas geradas da mesma peça (frente, lados, trás, cima e baixo) com fusão
        suave entre elas; não é modelo 3D fiel. Medida, torque e procedimento são os do manual do veículo.
      </p>
    </div>
  );
}
