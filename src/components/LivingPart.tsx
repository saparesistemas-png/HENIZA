import React, { useEffect, useRef, useState } from 'react';

/**
 * Peças vivas da HENIZA EDUCA — formato aprovado pelo Natan no
 * protótipo v2 do alternador: nenhum número/marcador sobre a
 * imagem, nomes das peças em botões abaixo dela, arrastar gira a
 * volta completa (frente, lados, trás), abrir o conjunto mostra o
 * interior peça a peça tocando direto na peça, cada peça interna
 * também gira, cartão com função/sintoma/teste, trilha de onde
 * está e zoom fora da imagem.
 *
 * Catálogo por fichas: sistema novo entra com uma ficha aqui e um
 * arquivo de vistas em ./living/, sem programar tela nova. As
 * vistas carregam sob demanda (dynamic import por sistema).
 * Imagens: ilustração gerada representativa, sem marca fingida —
 * não é foto da peça exata de nenhum modelo. Proveniência e
 * licenças em docs/educa-pecas-vivas-proveniencia.md.
 */

export type LivingSystemId =
  | 'alternador' | 'freio' | 'motor' | 'cambio-manual' | 'suspensao';

type LivingPartFicha = {
  id: string;
  name: string;
  /** Caixa de toque no interior aberto, em % [x1,y1,x2,y2]. */
  box: [number, number, number, number];
  fn: string;
  symptom: string;
  test: string;
  /** Linha das vistas da peça no arquivo de dados (partsRows) ou chave em parts. */
  row?: number;
  key?: string;
};

type LivingSystemFicha = {
  id: LivingSystemId;
  label: string;
  openLabel: string;
  parts: LivingPartFicha[];
  load: () => Promise<{ LIVING_ASSETS: LivingAssets }>;
};

type LivingAssets = {
  assembled: readonly string[];
  exploded: string;
  partsRows?: readonly (readonly string[])[];
  parts?: Record<string, readonly string[]>;
};

const VIEW_LABELS_8 = ['Frente', 'Frente e lado', 'Lado', 'Lado e trás', 'Trás', 'Trás e outro lado', 'Outro lado', 'Outro lado e frente'];
const VIEW_LABELS_4 = ['Frente', 'Lado', 'Trás', 'Outro lado'];

export const LIVING_SYSTEMS: LivingSystemFicha[] = [
  {
    id: 'alternador', label: 'Alternador', openLabel: 'Abrir o alternador',
    load: () => import('./living/alternadorData'),
    parts: [
      { id: 'polia', key: 'polia', name: 'Polia', box: [1, 50, 16, 80], fn: 'Recebe a correia e gira o eixo do alternador.', symptom: 'Correia patinando, ruído ou polia livre travada derrubam a carga.', test: 'Gire e confira folga, sulcos e, se for polia livre, o travamento num sentido só.' },
      { id: 'carcaca-dianteira', key: 'carcaca-dianteira', name: 'Carcaça dianteira', box: [17, 32, 36, 78], fn: 'Sustenta o rolamento dianteiro e fixa o alternador no motor.', symptom: 'Trinca ou alojamento gasto desalinham o eixo e fazem ruído.', test: 'Confira trincas, orelhas de fixação e firmeza do rolamento no alojamento.' },
      { id: 'rotor', key: 'rotor', name: 'Rotor', box: [34, 38, 58, 64], fn: 'Gira dentro do estator e cria o campo magnético que gera energia.', symptom: 'Anéis coletores gastos ou bobina aberta fazem a carga cair ou oscilar.', test: 'Meça continuidade/resistência entre anéis e isolamento para o eixo; confira desgaste dos anéis.' },
      { id: 'estator', key: 'estator', name: 'Estator', box: [53, 28, 74, 57], fn: 'Bobinas fixas onde a corrente alternada é gerada.', symptom: 'Bobina queimada ou em curto causa carga fraca, cheiro de queimado e ruído.', test: 'Confira continuidade entre fases e isolamento para a carcaça, conforme o manual.' },
      { id: 'carcaca-traseira', key: 'carcaca-traseira', name: 'Carcaça traseira', box: [69, 17, 89, 55], fn: 'Fecha o conjunto, sustenta o rolamento traseiro e ajuda na ventilação.', symptom: 'Alojamento gasto gera vibração e desgaste prematuro do rolamento.', test: 'Confira trincas, ventilação livre e firmeza do rolamento.' },
      { id: 'rolamento', key: 'rolamento', name: 'Rolamento', box: [34, 58, 43, 73], fn: 'Deixa o eixo girar livre e alinhado.', symptom: 'Ronco que muda com a rotação, folga ou travamento.', test: 'Gire com a mão: tem de ser liso, sem aspereza, folga ou ponto duro.' },
      { id: 'diodos', key: 'diodos', name: 'Placa de diodos', box: [64, 55, 85, 73], fn: 'Transforma a corrente alternada do estator em corrente contínua para a bateria.', symptom: 'Diodo aberto ou em curto causa carga baixa, oscilação e pode descarregar a bateria parado.', test: 'Teste cada diodo com multímetro nos dois sentidos, conforme o manual.' },
      { id: 'regulador', key: 'regulador', name: 'Regulador e escovas', box: [82, 48, 99, 65], fn: 'Controla a tensão de carga e leva corrente ao rotor pelas escovas.', symptom: 'Escova gasta ou regulador falhando acende a luz da bateria ou gera tensão fora do padrão.', test: 'Confira comprimento e liberdade das escovas e a tensão de carga com o motor funcionando.' },
    ],
  },
  {
    id: 'freio', label: 'Freio', openLabel: 'Abrir o conjunto de freio',
    load: () => import('./living/freioData'),
    parts: [
      { id: 'disco', row: 0, name: 'Disco de freio', box: [18, 30, 43, 82], fn: 'Superfície de atrito onde a pastilha aperta para frear.', symptom: 'Empeno ou variação de espessura causa vibração no pedal e no volante.', test: 'Meça a espessura em vários pontos e compare ao mínimo gravado/manual; confira cubo limpo antes de condenar.' },
      { id: 'pastilha', row: 1, name: 'Pastilha', box: [40, 34, 60, 74], fn: 'Material de atrito que aperta o disco dos dois lados.', symptom: 'Desgaste irregular denuncia pinça ou pino travado; fim de vida faz ruído e alonga o pedal.', test: 'Meça a espessura do material dos dois lados e fotografe com paquímetro — é a prova para o cliente.' },
      { id: 'pinca', row: 2, name: 'Pinça e suporte', box: [55, 26, 82, 66], fn: 'Aperta as pastilhas contra o disco e desliza nos pinos-guia.', symptom: 'Pino travado ou pistão preso desgasta uma pastilha só e puxa a frenagem.', test: 'Confira deslizamento dos pinos, coifas e retorno do pistão; lubrificação só a indicada para freio.' },
    ],
  },
  {
    id: 'suspensao', label: 'Suspensão', openLabel: 'Abrir o conjunto de suspensão',
    load: () => import('./living/suspensaoData'),
    parts: [
      { id: 'amortecedor', row: 0, name: 'Amortecedor, mola e coxim', box: [8, 2, 48, 90], fn: 'A mola sustenta o peso; o amortecedor controla o movimento; o coxim isola ruído no topo.', symptom: 'Vazamento, coxim morto (ruído ao esterçar parado) e batente destruído são os clássicos.', test: 'Avalie vazamento, coxim, batente e extremidades da mola — não só o teste de balanço.' },
      { id: 'bandeja', row: 1, name: 'Bandeja, buchas e pivô', box: [24, 64, 57, 94], fn: 'Guia a roda, absorve vibração nas buchas e articula no pivô.', symptom: 'Bucha trincada e pivô com folga fazem ruído, desgaste de pneu e direção vaga.', test: 'Alavanca com vídeo da folga é a prova; compare com o outro lado.' },
      { id: 'bieleta', row: 2, name: 'Bieleta', box: [57, 66, 69, 92], fn: 'Liga a barra estabilizadora ao amortecedor ou à bandeja.', symptom: 'Ruído seco em lombada e piso irregular é o sintoma clássico.', test: 'Reproduza o ruído em lombada antes de levantar o carro; confira folga nas articulações.' },
    ],
  },
  {
    id: 'cambio-manual', label: 'Câmbio manual', openLabel: 'Abrir o câmbio',
    load: () => import('./living/cambio_manualData'),
    parts: [
      { id: 'engrenagens', row: 0, name: 'Engrenagens e eixos', box: [26, 22, 88, 78], fn: 'Pares de engrenagens helicoidais criam cada relação de marcha.', symptom: 'Dente lascado ou rolamento gasto fazem ronco que muda por marcha.', test: 'Separe ruído por marcha e por carga antes de abrir; óleo com limalha conta a história.' },
      { id: 'sincronizador', row: 1, name: 'Sincronizador', box: [35, 25, 67, 53], fn: 'Iguala a rotação da engrenagem ao eixo para a marcha entrar sem arranhar.', symptom: 'Marcha arranhando ou escapando pede anel sincronizador e luva na conversa.', test: 'Confira comando, cabos e óleo primeiro — folga de comando imita defeito interno.' },
      { id: 'disco-embreagem', row: 2, name: 'Disco de embreagem', box: [9, 62, 40, 93], fn: 'Transmite o torque do motor ao câmbio e absorve trancos nas molas.', symptom: 'Patina em subida, trepida na saída ou pedal duro apontam para o conjunto.', test: 'Teste de patinação e altura do pedal antes de baixar a caixa; meça o disco ao abrir.' },
    ],
  },
  {
    id: 'motor', label: 'Motor', openLabel: 'Abrir o motor',
    load: () => import('./living/motorData'),
    parts: [
      { id: 'cabecote', row: 1, name: 'Cabeçote e comandos', box: [3, 3, 60, 45], fn: 'Fecha os cilindros, guarda válvulas e comandos que comandam admissão e escape.', symptom: 'Junta queimada, válvula presa ou comando gasto derrubam compressão e fazem falha.', test: 'Compressão e vazamento por cilindro separam cabeçote de anéis antes de abrir.' },
      { id: 'pistao', row: 0, name: 'Pistão e biela', box: [4, 48, 34, 97], fn: 'Recebe a pressão da combustão e empurra o virabrequim pela biela.', symptom: 'Anel gasto queima óleo e perde compressão; folga de biela bate em carga.', test: 'Compressão seca × com óleo separa anel de válvula; meça folgas ao abrir.' },
      { id: 'virabrequim', row: 2, name: 'Virabrequim', box: [36, 52, 97, 94], fn: 'Transforma o sobe-e-desce dos pistões em rotação para o câmbio.', symptom: 'Bronzina gasta derruba pressão de óleo e faz batida grave no motor.', test: 'Pressão de óleo medida com manômetro antes de condenar bomba ou bronzina.' },
    ],
  },
];

type Mode = 'assembled' | 'open' | 'part';

export function LivingPartViewer({ systemId }: { systemId: LivingSystemId }) {
  const system = LIVING_SYSTEMS.find((s) => s.id === systemId) || LIVING_SYSTEMS[0];
  const [assets, setAssets] = useState<LivingAssets | null>(null);
  const [mode, setMode] = useState<Mode>('assembled');
  const [part, setPart] = useState<LivingPartFicha | null>(null);
  const [angle, setAngle] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [tilt, setTilt] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; t: number; moved: number } | null>(null);
  const lastTap = useRef(0);

  useEffect(() => {
    let alive = true;
    let timer: number | undefined;
    setAssets(null); setMode('assembled'); setPart(null); setAngle(0); setZoom(1); setTilt(0); setLoadError(false);
    // Falha de rede/filtro não pode virar "Carregando…" eterno:
    // uma nova tentativa automática e, persistindo, aviso honesto.
    const load = (n: number) => {
      system.load()
        .then((m) => { if (alive) setAssets(m.LIVING_ASSETS as LivingAssets); })
        .catch(() => {
          if (!alive) return;
          if (n < 1) timer = window.setTimeout(() => { if (alive) load(n + 1); }, 2500);
          else setLoadError(true);
        });
    };
    load(0);
    return () => { alive = false; window.clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [systemId, attempt]);

  const frames: readonly string[] = !assets ? []
    : mode === 'part' && part
      ? (part.key ? assets.parts?.[part.key] || [] : assets.partsRows?.[part.row ?? 0] || [])
      : assets.assembled;
  const labels = frames.length > 4 ? VIEW_LABELS_8 : VIEW_LABELS_4;
  const norm = ((angle % 360) + 360) % 360;
  const step = frames.length ? 360 / frames.length : 90;
  const pos = frames.length ? norm / step : 0;
  const base = frames.length ? Math.floor(pos) % frames.length : 0;
  const frac = pos - Math.floor(pos);
  const next = frames.length ? (base + 1) % frames.length : 0;

  // Sem rolar para cima e para baixo: ao abrir/trocar de peça, o
  // visualizador inteiro (imagem + botões + cartão) volta para o
  // topo da tela de uma vez, se ele tiver saído de vista.
  const bringIntoView = () => {
    const el = rootRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * 0.35) {
      el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  };
  const go = (m: Mode) => { setMode(m); setAngle(0); setZoom(1); setTilt(0); bringIntoView(); };
  const selectPart = (p: LivingPartFicha) => { setPart(p); go('part'); };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, t: Date.now(), moved: 0 };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    const dy = e.clientY - drag.current.y;
    drag.current.moved += Math.abs(dx) + Math.abs(dy);
    if (mode !== 'open' && Math.abs(dx) > 1) {
      setAngle((a) => a + dx * 0.55);
      setTilt((t) => Math.max(-10, Math.min(10, t - dy * 0.04)));
    }
    drag.current.x = e.clientX; drag.current.y = e.clientY;
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const wasTap = drag.current && drag.current.moved < 10 && Date.now() - drag.current.t < 450;
    drag.current = null;
    if (!wasTap) return;
    const now = Date.now();
    if (now - lastTap.current < 330) { setZoom((z) => (z > 1 ? 1 : 1.8)); lastTap.current = 0; return; }
    lastTap.current = now;
    if (mode === 'open') {
      const r = e.currentTarget.getBoundingClientRect();
      let x = ((e.clientX - r.left) / r.width) * 100;
      let y = ((e.clientY - r.top) / r.height) * 100;
      x = 50 + (x - 50) / zoom; y = 50 + (y - 50) / zoom;
      const hits = system.parts.filter((p) => x >= p.box[0] && x <= p.box[2] && y >= p.box[1] && y <= p.box[3]);
      hits.sort((a, b) => {
        const ca = [(a.box[0] + a.box[2]) / 2, (a.box[1] + a.box[3]) / 2];
        const cb = [(b.box[0] + b.box[2]) / 2, (b.box[1] + b.box[3]) / 2];
        return Math.hypot(x - ca[0], y - ca[1]) - Math.hypot(x - cb[0], y - cb[1]);
      });
      if (hits[0]) selectPart(hits[0]);
    }
  };

  const crumbs: { label: string; mode: Mode }[] = [{ label: system.label, mode: 'assembled' }];
  if (mode !== 'assembled') crumbs.push({ label: 'Interior', mode: 'open' });
  if (mode === 'part' && part) crumbs.push({ label: part.name, mode: 'part' });

  return (
    <div ref={rootRef} className="scroll-mt-2">
      <nav className="mb-1.5 flex flex-wrap items-center gap-1.5" aria-label="Onde você está">
        {crumbs.map((c, i) => (
          <React.Fragment key={c.mode}>
            {i > 0 && <span className="text-slate-500">›</span>}
            <button type="button" onClick={() => go(c.mode)} aria-current={mode === c.mode ? 'page' : undefined}
              className={`min-h-[36px] rounded-full px-3 py-1 text-xs font-black ${mode === c.mode ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda text-slate-200'}`}>
              {c.label}
            </button>
          </React.Fragment>
        ))}
      </nav>

      <div className="sticky top-2 z-20 overflow-hidden rounded-xl border border-tech-borda bg-[#05070a] shadow-[0_10px_28px_rgba(0,0,0,.55)]">
        <div
          className="relative mx-auto w-full touch-pan-y select-none overflow-hidden"
          style={{
            aspectRatio: mode === 'open' ? '4/3' : '1/1',
            // Imagem inteira, sem corte: a largura respeita a altura
            // disponivel em vez de estourar e ser cortada pelo maxHeight.
            width: mode === 'open' ? 'min(100%, 62dvh)' : 'min(100%, 46dvh)',
            cursor: 'grab',
          }}
          onPointerDown={onPointerDown} onPointerMove={onPointerMove}
          onPointerUp={onPointerUp} onPointerCancel={() => { drag.current = null; }}
          aria-label={`${system.label} interativo`}
        >
          {!assets && !loadError && (
            <div className="flex h-full min-h-[240px] items-center justify-center text-sm font-bold text-slate-400">
              Carregando a peça viva…
            </div>
          )}
          {!assets && loadError && (
            <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-3 px-4 text-center">
              <p className="text-sm font-bold text-slate-300">A peça viva não carregou — pode ser a rede segurando o arquivo.</p>
              <button type="button" onClick={() => setAttempt((a) => a + 1)}
                onPointerDown={(e) => e.stopPropagation()}
                className="min-h-[44px] rounded-xl bg-tech-destaque px-4 py-2 text-sm font-black text-tech-fundo">
                Tentar de novo
              </button>
            </div>
          )}
          {assets && mode === 'open' && (
            <>
              <img src={assets.exploded} alt={`${system.label} aberto, peça a peça`} draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full object-contain"
                style={{ transform: `scale(${zoom})` }} />
              {part && (
                <div className="pointer-events-none absolute rounded-2xl border-[3px] border-emerald-400"
                  style={{
                    left: `${part.box[0]}%`, top: `${part.box[1]}%`,
                    width: `${part.box[2] - part.box[0]}%`, height: `${part.box[3] - part.box[1]}%`,
                    boxShadow: '0 0 0 2px rgba(5,46,22,.9), 0 0 24px rgba(34,197,94,.5)',
                  }} />
              )}
            </>
          )}
          {assets && mode !== 'open' && frames.length > 0 && (
            <>
              <img src={frames[base]} alt={system.label} draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full object-contain"
                style={{ transform: `scale(${zoom}) perspective(900px) rotateX(${tilt}deg)` }} />
              <img src={frames[next]} alt="" draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full object-contain"
                style={{ opacity: frac, transform: `scale(${zoom}) perspective(900px) rotateX(${tilt}deg)` }} />
            </>
          )}
        </div>
        <div className="h-[5px] bg-slate-800">
          <div className="h-full bg-emerald-400 transition-[width] duration-75"
            style={{ width: mode === 'open' ? '100%' : `${(norm / 360) * 100}%` }} />
        </div>
        <div className="flex items-center justify-between gap-2 bg-[#121a23] px-3 py-1.5 text-xs font-semibold text-slate-300">
          <span>{mode === 'open'
            ? (part ? `${part.name} selecionada` : 'Interior aberto — toque numa peça')
            : labels[Math.round(pos) % Math.max(labels.length, 1)]}</span>
          <span>{mode === 'open' ? 'peça a peça' : `${Math.round(norm)}°`}</span>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-4 gap-1.5">
        <button type="button" aria-label={mode === 'assembled' ? system.openLabel : mode === 'open' ? 'Montar de volta' : 'Ver interior aberto'}
          onClick={() => go(mode === 'assembled' ? 'open' : mode === 'open' ? 'assembled' : 'open')}
          className="min-h-[44px] rounded-xl bg-tech-destaque px-1.5 py-1.5 text-xs font-black leading-tight text-tech-fundo">
          {mode === 'assembled' ? 'Abrir' : mode === 'open' ? 'Montar' : 'Interior'}
        </button>
        <button type="button" disabled={mode === 'assembled'}
          onClick={() => go(mode === 'part' ? 'open' : 'assembled')}
          className="min-h-[44px] rounded-xl border border-tech-borda px-1.5 py-1.5 text-xs font-black leading-tight text-slate-200 disabled:opacity-40">
          Voltar
        </button>
        <button type="button" onClick={() => setZoom((z) => Math.min(2.4, +(z + 0.25).toFixed(2)))}
          className="min-h-[44px] rounded-xl border border-tech-borda px-1.5 py-1.5 text-xs font-black leading-tight text-slate-200">Zoom +</button>
        <button type="button" onClick={() => setZoom((z) => Math.max(1, +(z - 0.25).toFixed(2)))}
          className="min-h-[44px] rounded-xl border border-tech-borda px-1.5 py-1.5 text-xs font-black leading-tight text-slate-200">Zoom −</button>
      </div>
      <p className="mt-1.5 text-[11px] leading-snug text-slate-400">
        {mode === 'open'
          ? 'Toque direto na peça ou escolha pelo nome abaixo.'
          : 'Arraste para os lados para girar · para cima/baixo rola a lição · toque duplo aproxima.'}
      </p>

      <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Peças">
        {system.parts.map((p) => (
          <button key={p.id} type="button" onClick={() => selectPart(p)} aria-pressed={part?.id === p.id}
            className={`min-h-[40px] min-w-0 rounded-full px-3 py-1.5 text-xs font-bold ${part?.id === p.id && mode === 'part' ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda text-slate-200'}`}>
            {p.name}
          </button>
        ))}
      </div>

      <div className="mt-2 rounded-xl border border-tech-destaque/40 bg-tech-destaque/5 p-3 text-[13px] leading-snug text-slate-200">
        {mode === 'assembled' && (
          <>
            <p className="font-black text-white">{system.label} montado</p>
            <p className="mt-0.5">Gire para ver frente, lados e trás. Quando quiser, abra e veja o interior peça a peça.</p>
          </>
        )}
        {mode === 'open' && !part && (
          <>
            <p className="font-black text-white">Interior aberto</p>
            <p className="mt-0.5">Toque direto numa peça ou escolha pelo nome acima. Ela abre sozinha e também gira.</p>
          </>
        )}
        {part && mode !== 'assembled' && (
          <>
            <p className="font-black text-white">{part.name}</p>
            <p className="mt-0.5"><strong>Função:</strong> {part.fn}</p>
            <p className="mt-0.5 text-amber-200"><strong>Quando falha:</strong> {part.symptom}</p>
            <p className="mt-0.5 text-tech-destaque"><strong>Teste de bancada:</strong> {part.test}</p>
            {mode === 'part' && <p className="mt-0.5">Arraste para girar esta peça.</p>}
          </>
        )}
      </div>
      <p className="mt-1.5 text-[10px] leading-snug text-slate-500">
        Ilustração gerada representativa, sem marca — não é foto da peça exata de nenhum modelo.
      </p>
    </div>
  );
}
