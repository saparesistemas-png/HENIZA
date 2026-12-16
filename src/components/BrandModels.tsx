import React, { useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { COURSE_SCENES, type ScenePart } from './courseScenes';

/**
 * Biblioteca interativa por marca × sistema da HENIZA EDUCA.
 * A imagem é a cena realista (render tipo foto) do sistema, rotulada
 * como representativa — não é foto da peça exata de cada modelo.
 * Os modelos citados são os mais comuns de cada marca no Brasil e
 * as observações são de bancada, sem especificação inventada:
 * torque, medida e fluido são sempre os do manual do veículo.
 */

export type SystemId = 'freio' | 'motor' | 'cambio-manual' | 'cambio-automatico' | 'suspensao';

const SYSTEMS: { id: SystemId; label: string; scene: string }[] = [
  { id: 'freio', label: 'Freio', scene: 'freio' },
  { id: 'motor', label: 'Motor', scene: 'motor-interno' },
  { id: 'cambio-manual', label: 'Câmbio manual', scene: 'cambio' },
  { id: 'cambio-automatico', label: 'Câmbio automático', scene: 'cambio' },
  { id: 'suspensao', label: 'Suspensão', scene: 'suspensao' },
];

type Brand = {
  id: string; label: string; models: string;
  notes: Record<SystemId, string>;
};

const BRANDS: Brand[] = [
  {
    id: 'volkswagen', label: 'Volkswagen',
    models: 'Gol/Voyage 1.0 MPI · Polo/Virtus 1.0 TSI',
    notes: {
      freio: 'Nos populares da marca, confira se o disco é ventilado ou sólido e o tipo de pastilha pelo código da peça — muda por versão e ano. Sensor de desgaste, quando existe, volta ligado.',
      motor: 'MPI aspirado e TSI turbo são mundos diferentes: no TSI, pressão de combustível e turbo entram no diagnóstico; no MPI, o básico bem medido resolve a maioria.',
      'cambio-manual': 'Caixa manual com embreagem por atuador hidráulico nas versões recentes: pedal e atuador entram no teste antes de baixar a caixa.',
      'cambio-automatico': 'Automático convencional nas versões 1.6/TSI: fluido e código de falha antes de condenar; troca de fluido só pelo procedimento do manual.',
      suspensao: 'McPherson na frente e eixo de torção atrás nos populares: coxim, batente e bieleta são os ruídos de todo dia.',
    },
  },
  {
    id: 'fiat', label: 'Fiat',
    models: 'Mobi/Argo 1.0 Firefly · Strada/Toro',
    notes: {
      freio: 'Firefly popular usa disco na frente e tambor atrás em muitas versões: não orce o eixo traseiro sem olhar o que o carro realmente tem.',
      motor: 'Firefly 1.0/1.3 é corrente de sincronismo e três ou quatro cilindros conforme a versão: identifique o motor antes de qualquer orçamento.',
      'cambio-manual': 'Manual com comando por cabos: folga e regulagem do comando imitam defeito interno — confira cabos e articulação primeiro.',
      'cambio-automatico': 'Automático e CVT convivem na linha conforme modelo/ano: o fluido de um não serve no outro. Identifique a caixa pelo manual antes de abrir.',
      suspensao: 'Nos utilitários a suspensão traseira muda (feixe de molas na Strada): o conjunto se avalia pelo uso do carro, carga inclusa.',
    },
  },
  {
    id: 'hyundai', label: 'Hyundai',
    models: 'HB20 1.0 · Creta 1.0 TGDI',
    notes: {
      freio: 'HB20 e Creta têm conjuntos diferentes por versão: pastilha e disco se confirmam pelo código, e o sensor ABS volta limpo e bem fixado.',
      motor: 'HB20 1.0 aspirado e Creta TGDI turbo pedem diagnósticos diferentes: no TGDI, injeção direta e turbo entram na conversa.',
      'cambio-manual': 'Manual do HB20: embreagem e comando se testam antes de baixar; ruído em neutro com pedal solto/apertado separa rolamento de engrenagem.',
      'cambio-automatico': 'Automático do Creta/HB20: fluido, códigos e adaptação pelo scanner antes de qualquer condenação interna.',
      suspensao: 'McPherson na frente: coxim e batente fazem o ruído ao esterçar parado; bieleta denuncia em lombada.',
    },
  },
  {
    id: 'chevrolet', label: 'Chevrolet',
    models: 'Onix 1.0 · Tracker 1.0 Turbo',
    notes: {
      freio: 'Onix novo mudou conjunto por geração: confirme ano/versão e código da pastilha; disco se mede, não se chuta.',
      motor: 'Onix/Tracker 1.0 aspirado e turbo com correia banhada a óleo em parte da linha: óleo e prazo do manual são item de sobrevivência do motor.',
      'cambio-manual': 'Manual de seis marchas em parte da linha: óleo correto e comando conferidos antes de abrir a caixa.',
      'cambio-automatico': 'Automático de seis marchas: fluido e códigos primeiro; tranco se investiga com parâmetro ao vivo, não no achismo.',
      suspensao: 'McPherson na frente e eixo de torção atrás: bucha de bandeja e bieleta lideram o ruído; geometria depois de qualquer troca.',
    },
  },
];

export function RealisticViewer({ image, title, parts, selected, onSelect }: {
  image: string; title: string; parts: ScenePart[];
  selected: number; onSelect: (i: number) => void;
}) {
  const [scale, setScale] = useState(1);
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ dist: number; scale: number; x: number; y: number; tx: number; ty: number } | null>(null);
  const lastTap = useRef(0);

  const reset = () => { setScale(1); setTx(0); setTy(0); };
  const clamp = (s: number) => Math.min(4, Math.max(1, s));

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...pointers.current.values()];
    if (pts.length === 2) {
      gesture.current = {
        dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
        scale, x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2, tx, ty,
      };
    } else {
      gesture.current = { dist: 0, scale, x: e.clientX, y: e.clientY, tx, ty };
      const now = Date.now();
      if (now - lastTap.current < 320) { scale > 1 ? reset() : setScale(2.2); }
      lastTap.current = now;
    }
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId) || !gesture.current) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...pointers.current.values()];
    const g = gesture.current;
    if (pts.length === 2 && g.dist > 0) {
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      setScale(clamp(g.scale * (dist / g.dist)));
      setTx(g.tx + ((pts[0].x + pts[1].x) / 2 - g.x));
      setTy(g.ty + ((pts[0].y + pts[1].y) / 2 - g.y));
    } else if (pts.length === 1 && scale > 1) {
      setTx(g.tx + (e.clientX - g.x));
      setTy(g.ty + (e.clientY - g.y));
    }
  };
  const endPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) gesture.current = null;
    if (scale <= 1.01) reset();
  };

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-1.5" aria-label="Zoom da imagem">
        <button type="button" onClick={() => setScale((s) => clamp(+(s + 0.5).toFixed(1)))}
          className="min-h-[40px] rounded-lg border border-tech-borda px-3 py-1.5 text-xs font-black text-slate-200">Aproximar +</button>
        <button type="button" onClick={() => { const s = clamp(+(scale - 0.5).toFixed(1)); setScale(s); if (s === 1) { setTx(0); setTy(0); } }}
          className="min-h-[40px] rounded-lg border border-tech-borda px-3 py-1.5 text-xs font-black text-slate-200">Afastar −</button>
        <button type="button" onClick={reset}
          className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-tech-borda px-3 py-1.5 text-xs font-black text-slate-200">
          <RotateCcw className="h-3.5 w-3.5" /> Recentrar
        </button>
        <span className="text-[11px] font-semibold text-slate-400">Pinça para zoom · arraste para explorar · toque duplo aproxima</span>
      </div>
      <div
        className="relative touch-none select-none overflow-hidden rounded-xl border border-tech-borda bg-[#060907]"
        onPointerDown={onPointerDown} onPointerMove={onPointerMove}
        onPointerUp={endPointer} onPointerCancel={endPointer}
      >
        <div className="relative" style={{ transform: `translate(${tx}px, ${ty}px) scale(${scale})`, transformOrigin: 'center center' }}>
          <img src={image} alt={title} className="block w-full" draggable={false} loading="lazy" />
          {parts.map((p, i) => (
            <button key={p.name} type="button"
              onClick={(ev) => { ev.stopPropagation(); onSelect(i); }}
              onPointerDown={(ev) => ev.stopPropagation()}
              aria-label={`${i + 1}. ${p.name}`} aria-pressed={i === selected}
              className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-black shadow-lg"
              style={{
                left: `${p.x}%`, top: `${p.y}%`,
                width: i === selected ? 38 : 32, height: i === selected ? 38 : 32, fontSize: 14,
                background: i === selected ? '#00FF66' : 'rgba(4,21,10,.88)',
                color: i === selected ? '#04150a' : '#00FF66',
                border: '2px solid #00FF66',
                boxShadow: i === selected ? '0 0 0 6px rgba(0,255,102,.28), 0 6px 18px rgba(0,0,0,.6)' : '0 4px 14px rgba(0,0,0,.65)',
              }}>
              {i + 1}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function BrandModelLibrary({ initialSystem = 'freio' }: { initialSystem?: SystemId }) {
  const [brandId, setBrandId] = useState(BRANDS[0].id);
  const [systemId, setSystemId] = useState<SystemId>(initialSystem);
  const [selected, setSelected] = useState(0);
  const brand = BRANDS.find((b) => b.id === brandId) || BRANDS[0];
  const system = SYSTEMS.find((s) => s.id === systemId) || SYSTEMS[0];
  const scene = COURSE_SCENES[system.scene];
  const part = scene?.parts[selected];

  const pick = (fn: () => void) => { fn(); setSelected(0); };

  return (
    <div className="rounded-2xl border border-tech-destaque/30 bg-tech-cartao p-3.5">
      <p className="text-sm font-black text-white">🚗 Modelos por marca e sistema</p>
      <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
        Escolha a marca e o sistema. A imagem é a cena realista do sistema, representativa do
        conjunto — não é foto da peça exata de cada modelo. Torque, medida e fluido são sempre
        os do manual do veículo.
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Marca">
        {BRANDS.map((b) => (
          <button key={b.id} type="button" role="tab" aria-selected={b.id === brandId}
            onClick={() => pick(() => setBrandId(b.id))}
            className={`min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-black ${b.id === brandId ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda text-slate-200'}`}>
            {b.label}
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5" role="tablist" aria-label="Sistema">
        {SYSTEMS.map((s) => (
          <button key={s.id} type="button" role="tab" aria-selected={s.id === systemId}
            onClick={() => pick(() => setSystemId(s.id))}
            className={`min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-black ${s.id === systemId ? 'bg-[#FACC15] text-black' : 'border border-tech-borda text-slate-200'}`}>
            {s.label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm font-black text-white">{brand.label} — {system.label}</p>
      <p className="text-xs font-semibold text-slate-400">Modelos mais comuns: {brand.models}</p>
      {scene && (
        <div className="mt-2" key={`${brandId}-${systemId}`}>
          <RealisticViewer image={scene.image} title={`${brand.label} ${system.label}`}
            parts={scene.parts} selected={selected} onSelect={setSelected} />
        </div>
      )}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {scene?.parts.map((p, i) => (
          <button key={p.name} type="button" onClick={() => setSelected(i)} aria-pressed={i === selected}
            className={`min-h-[40px] rounded-full px-3 py-1.5 text-xs font-bold ${i === selected ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda text-slate-300'}`}>
            {i + 1}. {p.name}
          </button>
        ))}
      </div>
      {part && (
        <div className="mt-3 rounded-xl border border-tech-destaque/40 bg-tech-destaque/5 p-3.5 text-sm leading-relaxed text-slate-200">
          <p className="font-black text-white">{part.name} <span className="font-bold text-tech-destaque">· {part.where}</span></p>
          <p className="mt-1"><strong>Função:</strong> {part.fn}.</p>
          <p className="mt-1 text-amber-200"><strong>Dificuldade:</strong> {part.difficulty}.</p>
          <p className="mt-1 text-tech-destaque"><strong>Dica de bancada:</strong> {part.tip}.</p>
        </div>
      )}
      <p className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-sm leading-relaxed text-amber-100">
        <strong>Na {brand.label}:</strong> {brand.notes[systemId]}
      </p>
    </div>
  );
}
