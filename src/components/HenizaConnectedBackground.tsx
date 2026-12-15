/**
 * H tecnológico conectado da HENIZA como fundo da plataforma:
 * H gigante com ramos conectores, malha de rede, nós, trilhas de
 * circuito e anéis orbitais — mesma arte da apostila, a 95% de
 * transparência (opacidade 0.05), fixo atrás do conteúdo, sem
 * capturar clique e sem animação (leve no celular).
 */
const BRANCHES: Array<[[number, number], [number, number], [number, number]]> = [
  [[-0.42, -0.42], [-0.95, -0.78], [-1.45, -0.72]],
  [[-0.42, 0], [-1.02, -0.08], [-1.5, 0.22]],
  [[-0.42, 0.45], [-0.92, 0.82], [-1.38, 0.76]],
  [[0.42, -0.42], [0.95, -0.82], [1.48, -0.68]],
  [[0.42, 0], [1.04, 0.04], [1.52, -0.2]],
  [[0.42, 0.45], [0.9, 0.84], [1.4, 0.72]],
  [[0, -0.12], [-0.18, -0.9], [0.28, -1.28]],
  [[0, 0.12], [0.2, 0.92], [-0.24, 1.3]],
];

const TRACES: Array<Array<[number, number]>> = [
  [[-0.46, -0.3], [-0.78, -0.3], [-0.78, -0.55], [-1.12, -0.55]],
  [[-0.46, 0.28], [-0.72, 0.28], [-0.72, 0.58], [-1.05, 0.58]],
  [[0.46, -0.28], [0.76, -0.28], [0.76, -0.58], [1.1, -0.58]],
  [[0.46, 0.3], [0.7, 0.3], [0.7, 0.6], [1.02, 0.6]],
  [[-0.32, -0.58], [-0.32, -0.86], [-0.58, -0.86]],
  [[0.32, 0.58], [0.32, 0.88], [0.6, 0.88]],
  [[-0.32, 0.58], [-0.32, 0.82], [-0.62, 0.82]],
  [[0.32, -0.58], [0.32, -0.84], [0.64, -0.84]],
];

// Centro 500,500 · escala 330: o H cobre a tela e os ramos chegam às bordas.
const X = (v: number) => 500 + v * 330;
const Y = (v: number) => 500 + v * 330;
const pt = ([x, y]: [number, number]) => `${X(x)},${Y(y)}`;

const NEON = '#00ff66';
const CYAN = '#00e5ff';
const MINT = '#8cffb8';

function HShape({ dx, dy, fill, stroke }: { dx: number; dy: number; fill: string; stroke?: string }) {
  // H extrudado: duas hastes + barra central, em coordenadas do desenho.
  const bars: Array<[number, number, number, number]> = [
    [-0.46, -0.62, 0.26, 1.24],
    [0.2, -0.62, 0.26, 1.24],
    [-0.46, -0.13, 0.92, 0.26],
  ];
  return (
    <g transform={`translate(${dx} ${dy})`}>
      {bars.map(([x, y, w, h], i) => (
        <rect
          key={i}
          x={X(x)}
          y={Y(y)}
          width={w * 330}
          height={h * 330}
          rx={10}
          fill={fill}
          stroke={stroke}
          strokeWidth={stroke ? 3 : 0}
        />
      ))}
    </g>
  );
}

export default function HenizaConnectedBackground() {
  const mids = BRANCHES.map((b) => b[1]);
  const ends = BRANCHES.map((b) => b[2]);
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden print:hidden"
      style={{ opacity: 0.05 }}
    >
      <svg
        className="h-full w-full"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="xMidYMid slice"
        role="presentation"
      >
        <defs>
          <linearGradient id="heniza-h-face" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={MINT} />
            <stop offset="55%" stopColor={NEON} />
            <stop offset="100%" stopColor={CYAN} />
          </linearGradient>
        </defs>

        {/* Anéis orbitais tracejados com pontos de dados */}
        <g fill="none" strokeWidth={3}>
          <ellipse cx={500} cy={500} rx={356} ry={132} stroke={CYAN} strokeDasharray="26 14" transform="rotate(-18 500 500)" />
          <ellipse cx={500} cy={500} rx={323} ry={112} stroke={NEON} strokeDasharray="22 12" transform="rotate(24 500 500)" />
        </g>
        {[
          [820, 392], [648, 640], [196, 560], [352, 330], [742, 618], [262, 408],
        ].map(([cx, cy], i) => (
          <g key={i}>
            <circle cx={cx} cy={cy} r={9} fill={i % 2 ? NEON : CYAN} />
            <circle cx={cx} cy={cy} r={3.5} fill="#eafff2" />
          </g>
        ))}

        {/* Malha de rede ligando os nós dos ramos */}
        <g stroke={CYAN} strokeWidth={2.4}>
          {mids.map((m, i) => (
            <line key={`mesh-${i}`} x1={X(m[0])} y1={Y(m[1])} x2={X(mids[(i + 1) % mids.length][0])} y2={Y(mids[(i + 1) % mids.length][1])} />
          ))}
          {ends.map((e, i) => (
            <line key={`mesh2-${i}`} x1={X(e[0])} y1={Y(e[1])} x2={X(mids[(i + 1) % mids.length][0])} y2={Y(mids[(i + 1) % mids.length][1])} stroke={NEON} strokeWidth={2} />
          ))}
        </g>

        {/* Trilhas de circuito ortogonais com pads */}
        {TRACES.map((trace, i) => (
          <g key={`trace-${i}`}>
            <polyline
              points={trace.map(pt).join(' ')}
              fill="none"
              stroke={i % 2 ? CYAN : NEON}
              strokeWidth={3.6}
              strokeLinejoin="round"
            />
            <circle cx={X(trace[trace.length - 1][0])} cy={Y(trace[trace.length - 1][1])} r={7} fill="none" stroke={i % 2 ? CYAN : NEON} strokeWidth={3} />
            <circle cx={X(trace[trace.length - 1][0])} cy={Y(trace[trace.length - 1][1])} r={2.6} fill="#eafff2" />
          </g>
        ))}

        {/* Ramos conectores saindo do H, com nós brilhando */}
        {BRANCHES.map((branch, i) => (
          <g key={`branch-${i}`}>
            <polyline
              points={branch.map(pt).join(' ')}
              fill="none"
              stroke={i % 2 ? CYAN : NEON}
              strokeWidth={5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx={X(branch[1][0])} cy={Y(branch[1][1])} r={13} fill={i % 2 ? CYAN : NEON} opacity={0.45} />
            <circle cx={X(branch[1][0])} cy={Y(branch[1][1])} r={6.5} fill={i % 2 ? CYAN : NEON} />
            <circle cx={X(branch[2][0])} cy={Y(branch[2][1])} r={16} fill={i % 2 ? NEON : CYAN} opacity={0.4} />
            <circle cx={X(branch[2][0])} cy={Y(branch[2][1])} r={8} fill={i % 2 ? NEON : CYAN} />
            <circle cx={X(branch[2][0])} cy={Y(branch[2][1])} r={3.2} fill="#eafff2" />
          </g>
        ))}

        {/* H em camadas 3D: profundidade, depois a face em gradiente neon */}
        <HShape dx={26} dy={26} fill="#0a5c33" />
        <HShape dx={17} dy={17} fill="#0d7a42" />
        <HShape dx={8} dy={8} fill="#10a354" />
        <HShape dx={0} dy={0} fill="url(#heniza-h-face)" stroke={MINT} />

        {/* Circuito na barra central do H */}
        <g stroke="#04331c" strokeWidth={4} fill="none" strokeLinecap="round">
          <polyline points={`${X(-0.38)},${Y(0)} ${X(-0.12)},${Y(0)} ${X(-0.12)},${Y(-0.07)} ${X(0.14)},${Y(-0.07)}`} />
          <polyline points={`${X(0.38)},${Y(0.05)} ${X(0.1)},${Y(0.05)} ${X(0.1)},${Y(0.12)}`} />
        </g>
        <circle cx={X(0.14)} cy={Y(-0.07)} r={5} fill="#04331c" />
        <circle cx={X(-0.38)} cy={Y(0)} r={5} fill="#04331c" />
      </svg>
    </div>
  );
}
