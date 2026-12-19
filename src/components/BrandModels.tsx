import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { COURSE_SCENES, type ScenePart } from './courseScenes';
import { LivingPartViewer, type LivingSystemId } from './LivingPart';
import { OpenPart2025Viewer, type Open2025Id } from './OpenPart2025';

/**
 * Biblioteca interativa por sistema da HENIZA EDUCA.
 * A imagem é a cena realista (render tipo foto) do sistema, rotulada
 * como representativa do conjunto — não é foto da peça exata de
 * nenhum modelo. Por decisão do Natan (2026-12-16), não há seletor
 * de marcas: botão de marca só volta quando houver imagem fiel
 * daquele modelo, conferida. Até lá, as diferenças reais entre
 * marcas ficam como observações de bancada dentro de cada sistema,
 * sem fingir que a imagem é daquela marca e sem especificação
 * inventada: torque, medida e fluido são sempre os do manual.
 */

export type SystemId = 'alternador' | 'freio' | 'motor' | 'cambio-manual' | 'cambio-automatico' | 'suspensao' | 'direcao';

const SYSTEMS: { id: SystemId; label: string; scene?: string; living?: LivingSystemId; open2025?: Open2025Id }[] = [
  { id: 'alternador', label: 'Alternador 2025+', open2025: 'alternador' },
  { id: 'motor', label: 'Motor turbo flex 2025+', open2025: 'motor' },
  { id: 'cambio-automatico', label: 'Câmbio automático/CVT 2025+', open2025: 'cambio' },
  { id: 'freio', label: 'Freio EPB 2025+', open2025: 'freio' },
  { id: 'direcao', label: 'Direção EPS 2025+', open2025: 'direcao' },
  { id: 'suspensao', label: 'Suspensão 2025+', open2025: 'suspensao' },
  { id: 'cambio-manual', label: 'Câmbio manual', scene: 'cambio', living: 'cambio-manual' },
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
      alternador: 'Alternador com polia livre em muitas versões: confira o travamento num sentido só e a tensão de carga com consumidores ligados antes de condenar.',
      freio: 'Nos populares da marca, confira se o disco é ventilado ou sólido e o tipo de pastilha pelo código da peça — muda por versão e ano. Sensor de desgaste, quando existe, volta ligado.',
      motor: 'MPI aspirado e TSI turbo são mundos diferentes: no TSI, pressão de combustível e turbo entram no diagnóstico; no MPI, o básico bem medido resolve a maioria.',
      'cambio-manual': 'Caixa manual com embreagem por atuador hidráulico nas versões recentes: pedal e atuador entram no teste antes de baixar a caixa.',
      'cambio-automatico': 'Automático convencional nas versões 1.6/TSI: fluido e código de falha antes de condenar; troca de fluido só pelo procedimento do manual.',
      suspensao: 'McPherson na frente e eixo de torção atrás nos populares: coxim, batente e bieleta são os ruídos de todo dia.',
      direcao: 'EPS na linha atual: ângulo de direção calibrado após geometria; alimentação e códigos antes de condenar a caixa.',
    },
  },
  {
    id: 'fiat', label: 'Fiat',
    models: 'Mobi/Argo 1.0 Firefly · Strada/Toro',
    notes: {
      alternador: 'Nos Firefly, alternador e correia de acessórios se avaliam juntos: ruído de rolamento e polia livre imitam defeito de carga.',
      freio: 'Firefly popular usa disco na frente e tambor atrás em muitas versões: não orce o eixo traseiro sem olhar o que o carro realmente tem.',
      motor: 'Firefly 1.0/1.3 é corrente de sincronismo e três ou quatro cilindros conforme a versão: identifique o motor antes de qualquer orçamento.',
      'cambio-manual': 'Manual com comando por cabos: folga e regulagem do comando imitam defeito interno — confira cabos e articulação primeiro.',
      'cambio-automatico': 'Automático e CVT convivem na linha conforme modelo/ano: o fluido de um não serve no outro. Identifique a caixa pelo manual antes de abrir.',
      suspensao: 'Nos utilitários a suspensão traseira muda (feixe de molas na Strada): o conjunto se avalia pelo uso do carro, carga inclusa.',
      direcao: 'EPS nos modelos atuais: assistência desigual pede sensor de torque e calibração conferidos antes de trocar a caixa.',
    },
  },
  {
    id: 'hyundai', label: 'Hyundai',
    models: 'HB20 1.0 · Creta 1.0 TGDI',
    notes: {
      alternador: 'HB20/Creta: luz da bateria e tensão oscilando pedem teste de diodos e regulador antes de trocar o alternador inteiro.',
      freio: 'HB20 e Creta têm conjuntos diferentes por versão: pastilha e disco se confirmam pelo código, e o sensor ABS volta limpo e bem fixado.',
      motor: 'HB20 1.0 aspirado e Creta TGDI turbo pedem diagnósticos diferentes: no TGDI, injeção direta e turbo entram na conversa.',
      'cambio-manual': 'Manual do HB20: embreagem e comando se testam antes de baixar; ruído em neutro com pedal solto/apertado separa rolamento de engrenagem.',
      'cambio-automatico': 'Automático do Creta/HB20: fluido, códigos e adaptação pelo scanner antes de qualquer condenação interna.',
      suspensao: 'McPherson na frente: coxim e batente fazem o ruído ao esterçar parado; bieleta denuncia em lombada.',
      direcao: 'EPS no HB20/Creta: luz ESP após geometria costuma ser ângulo sem calibrar, não defeito de caixa.',
    },
  },
  {
    id: 'chevrolet', label: 'Chevrolet',
    models: 'Onix 1.0 · Tracker 1.0 Turbo',
    notes: {
      alternador: 'Onix/Tracker: carga comandada pela central em parte da linha — tensão variando pode ser estratégia, confira pelo scanner e manual.',
      freio: 'Onix novo mudou conjunto por geração: confirme ano/versão e código da pastilha; disco se mede, não se chuta.',
      motor: 'Onix/Tracker 1.0 aspirado e turbo com correia banhada a óleo em parte da linha: óleo e prazo do manual são item de sobrevivência do motor.',
      'cambio-manual': 'Manual de seis marchas em parte da linha: óleo correto e comando conferidos antes de abrir a caixa.',
      'cambio-automatico': 'Automático de seis marchas: fluido e códigos primeiro; tranco se investiga com parâmetro ao vivo, não no achismo.',
      suspensao: 'McPherson na frente e eixo de torção atrás: bucha de bandeja e bieleta lideram o ruído; geometria depois de qualquer troca.',
      direcao: 'EPS no Onix/Tracker: bateria e queda de tensão derrubam a assistência e imitam defeito de caixa.',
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
  const [imgTries, setImgTries] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => { setImgTries(0); setImgFailed(false); }, [image]);
  // Falha de rede/filtro: uma nova tentativa automática (cache-busting
  // leve) e, persistindo, aviso no lugar da imagem — sem pontos
  // flutuando sobre o vazio.
  const imgSrc = imgTries === 0 ? image : `${image}${image.includes('?') ? '&' : '?'}r=${imgTries}`;
  const onImgError = () => {
    if (imgTries === 0) setImgTries(1);
    else setImgFailed(true);
  };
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
        className={`relative select-none overflow-hidden rounded-xl border border-tech-borda bg-[#060907] ${scale > 1 ? 'touch-none' : 'touch-pan-y'}`}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove}
        onPointerUp={endPointer} onPointerCancel={endPointer}
      >
        {imgFailed ? (
          <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 px-4 text-center">
            <p className="text-sm font-bold text-slate-300">A imagem não carregou — pode ser a rede segurando o arquivo.</p>
            <button type="button"
              onClick={() => { setImgFailed(false); setImgTries((t) => t + 1); }}
              onPointerDown={(ev) => ev.stopPropagation()}
              className="min-h-[44px] rounded-xl bg-tech-destaque px-4 py-2 text-sm font-black text-tech-fundo">
              Recarregar imagem
            </button>
          </div>
        ) : (
        <div className="relative" style={{ transform: `translate(${tx}px, ${ty}px) scale(${scale})`, transformOrigin: 'center center' }}>
          <img src={imgSrc} alt={title} className="block h-auto w-full" draggable={false} loading="lazy" onError={onImgError} />
          {parts.map((p, i) => (
            <button key={p.name} type="button"
              onClick={(ev) => { ev.stopPropagation(); onSelect(i); }}
              onPointerDown={(ev) => ev.stopPropagation()}
              aria-label={p.name} aria-pressed={i === selected}
              className="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full"
              style={{ left: `${p.x}%`, top: `${p.y}%` }}>
              <span aria-hidden="true" className="block rounded-full"
                style={{
                  width: i === selected ? 22 : 16, height: i === selected ? 22 : 16,
                  background: i === selected ? 'rgba(0,255,102,.35)' : 'rgba(4,21,10,.35)',
                  border: '2px solid #00FF66',
                  boxShadow: i === selected ? '0 0 0 5px rgba(0,255,102,.25), 0 4px 12px rgba(0,0,0,.5)' : '0 2px 8px rgba(0,0,0,.5)',
                }} />
            </button>
          ))}
        </div>
        )}
      </div>
    </div>
  );
}

export function BrandModelLibrary({ initialSystem = 'freio' }: { initialSystem?: SystemId }) {
  const [systemId, setSystemId] = useState<SystemId>(initialSystem);
  const [selected, setSelected] = useState(0);
  const system = SYSTEMS.find((s) => s.id === systemId) || SYSTEMS[0];
  const scene = system.scene ? COURSE_SCENES[system.scene] : undefined;
  const part = scene?.parts[selected];

  return (
    <div className="w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-tech-destaque/30 bg-tech-cartao p-3 sm:p-3.5">
      <p className="text-sm font-black text-white">🚗 Sistemas do carro</p>
      <p className="mt-0.5 hidden text-xs leading-relaxed text-slate-400 sm:block">
        Peças vivas de carros de 2025 para cá: gire o conjunto montado, desmonte peça por peça para a bandeja e pegue cada peça na mão para ver frente, lados, trás, cima e baixo. A imagem é ilustração gerada representativa
        do conjunto — não é foto da peça exata de nenhum modelo. Torque, medida e fluido
        são sempre os do manual do veículo.
      </p>
      <div className="mt-2 grid grid-cols-2 gap-1.5 sm:mt-3 sm:flex sm:flex-wrap" role="tablist" aria-label="Sistema">
        {SYSTEMS.map((s) => (
          <button key={s.id} type="button" role="tab" aria-selected={s.id === systemId}
            onClick={() => { setSystemId(s.id); setSelected(0); }}
            className={`min-h-[44px] min-w-0 rounded-xl px-2 py-1.5 text-[12.5px] font-black leading-tight sm:px-3.5 sm:text-[13px] ${s.id === systemId ? 'bg-[#FACC15] text-black' : 'border border-tech-borda text-slate-200'}`}>
            {s.label}
          </button>
        ))}
      </div>
      
      {system.open2025 ? (
        <div className="mt-2" key={systemId}>
          <OpenPart2025Viewer systemId={system.open2025} />
        </div>
      ) : system.living ? (
        <div className="mt-2" key={systemId}>
          <LivingPartViewer systemId={system.living} />
        </div>
      ) : scene && (
        <div className="mt-2" key={systemId}>
          <RealisticViewer image={scene.image} title={system.label}
            parts={scene.parts} selected={selected} onSelect={setSelected} />
        </div>
      )}
      {!system.living && !system.open2025 && (
      <div className="mt-2 flex flex-wrap gap-1.5">
        {scene?.parts.map((p, i) => (
          <button key={p.name} type="button" onClick={() => setSelected(i)} aria-pressed={i === selected}
            className={`min-h-[40px] rounded-full px-3 py-1.5 text-xs font-bold ${i === selected ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda text-slate-300'}`}>
            {p.name}
          </button>
        ))}
      </div>
      )}
      {!system.living && !system.open2025 && part && (
        <div className="mt-3 rounded-xl border border-tech-destaque/40 bg-tech-destaque/5 p-3.5 text-sm leading-relaxed text-slate-200">
          <p className="font-black text-white">{part.name} <span className="font-bold text-tech-destaque">· {part.where}</span></p>
          <p className="mt-1"><strong>Função:</strong> {part.fn}.</p>
          <p className="mt-1 text-amber-200"><strong>Dificuldade:</strong> {part.difficulty}.</p>
          <p className="mt-1 text-tech-destaque"><strong>Dica de bancada:</strong> {part.tip}.</p>
        </div>
      )}
      <div className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5">
        <p className="text-sm font-black text-amber-100">Observações de bancada por marca</p>
        <p className="mt-0.5 text-xs leading-relaxed text-amber-100/80">
          O que muda na prática entre as marcas mais comuns neste sistema. A imagem acima é
          representativa do conjunto, não é de nenhuma destas marcas.
        </p>
        <ul className="mt-2 space-y-2">
          {BRANDS.map((b) => (
            <li key={b.id} className="text-sm leading-relaxed text-amber-100">
              <strong>{b.label}</strong>{' '}
              <span className="text-xs font-semibold text-amber-100/70">({b.models})</span>
              {' — '}{b.notes[systemId]}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
