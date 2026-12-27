import React from 'react';

interface HenizaLogoProps {
  variant?: 'full' | 'compact' | 'badge' | 'icon';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showSlogan?: boolean;
  className?: string;
}

/**
 * HENIZA Official Visual Identity Component
 * - Geometric "H" emblem
 * - Wordmark legível em mobile e desktop (sem E estilizado em barras)
 * - Slogan oficial
 */
export const HenizaEmblem: React.FC<{ size?: number; className?: string }> = ({ size = 48, className = '' }) => {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 160 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <filter id={`heniza-green-glow-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id={`heniza-node-glow-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <linearGradient id={`titanium-bevel-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="25%" stopColor="#E2E8F0" />
          <stop offset="50%" stopColor="#94A3B8" />
          <stop offset="75%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>

        <linearGradient id={`titanium-dark-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#94A3B8" />
          <stop offset="50%" stopColor="#475569" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>

        <linearGradient id={`neon-green-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#00FF66" />
          <stop offset="50%" stopColor="#10E575" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>

        <radialGradient id={`node-core-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="40%" stopColor="#00FF66" />
          <stop offset="100%" stopColor="#059669" />
        </radialGradient>
      </defs>

      <g opacity="0.6" stroke="#00FF66" strokeWidth="1.2" strokeLinecap="round">
        <path d="M 40 80 L 12 80 M 36 62 L 18 62 L 8 52 M 38 98 L 22 98 L 10 110" />
        <circle cx="8" cy="52" r="2" fill="#00FF66" />
        <circle cx="10" cy="110" r="2" fill="#00FF66" />
        <circle cx="12" cy="80" r="2.5" fill="#00FF66" />
        <path d="M 120 80 L 148 80 M 124 62 L 142 62 L 152 52 M 122 98 L 138 98 L 150 110" />
        <circle cx="152" cy="52" r="2" fill="#00FF66" />
        <circle cx="150" cy="110" r="2" fill="#00FF66" />
        <circle cx="148" cy="80" r="2.5" fill="#00FF66" />
      </g>

      <circle cx="80" cy="80" r="62" stroke="#00FF66" strokeWidth="0.8" opacity="0.25" strokeDasharray="4 6" />
      <circle cx="80" cy="80" r="50" stroke="#00FF66" strokeWidth="0.5" opacity="0.15" />

      <g filter={`url(#heniza-green-glow-${uid})`}>
        <path
          d="M 46 32 L 68 32 L 68 86 L 56 94 L 46 86 Z"
          fill="none"
          stroke="#00FF66"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M 46 74 L 56 66 L 68 74 L 68 128 L 46 128 Z"
          fill="none"
          stroke="#00FF66"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M 48 34 L 66 34 L 66 84 L 56 92 L 48 86 Z M 48 76 L 56 68 L 66 74 L 66 126 L 48 126 Z"
          fill={`url(#neon-green-${uid})`}
          opacity="0.28"
        />
        <path d="M 52 42 L 52 64 M 60 48 L 60 76 M 52 98 L 52 118 M 60 102 L 60 120" stroke="#00FF66" strokeWidth="1" opacity="0.8" />
        <circle cx="52" cy="42" r="1.5" fill="#FFFFFF" />
        <circle cx="60" cy="76" r="1.5" fill="#FFFFFF" />
        <circle cx="52" cy="118" r="1.5" fill="#FFFFFF" />
      </g>

      <g filter={`url(#heniza-green-glow-${uid})`}>
        <path
          d="M 58 84 L 102 76 L 104 84 L 60 92 Z"
          fill={`url(#titanium-bevel-${uid})`}
          stroke="#00FF66"
          strokeWidth="1.5"
        />
        <circle cx="80" cy="84" r="9" fill="#0C130F" stroke="#00FF66" strokeWidth="2.5" filter={`url(#heniza-node-glow-${uid})`} />
        <circle cx="80" cy="84" r="5.5" fill={`url(#node-core-${uid})`} />
        <circle cx="80" cy="84" r="2" fill="#FFFFFF" />
      </g>

      <g>
        <path
          d="M 94 32 L 114 32 L 114 128 L 94 128 L 94 76 L 104 68 L 104 42 L 94 36 Z"
          fill={`url(#titanium-bevel-${uid})`}
          stroke="#CBD5E1"
          strokeWidth="1.5"
        />
        <path
          d="M 104 32 L 114 32 L 114 128 L 108 128 L 108 44 Z"
          fill={`url(#titanium-dark-${uid})`}
          opacity="0.45"
        />
        <path d="M 94 32 L 94 128" stroke="#00FF66" strokeWidth="1" opacity="0.6" />
        <path d="M 102 96 L 102 118 M 98 104 L 98 114" stroke="#64748B" strokeWidth="1" />
        <circle cx="102" cy="96" r="1.2" fill="#00FF66" />
      </g>
    </svg>
  );
};

export const HenizaCircularBadge: React.FC<{ size?: number; className?: string }> = ({ size = 80, className = '' }) => {
  return (
    <div
      className={`relative rounded-full flex items-center justify-center p-1 shrink-0 ${className}`}
      style={{
        width: size,
        height: size,
        background: 'radial-gradient(circle, #0F1A13 40%, #060A08 100%)',
        boxShadow: '0 0 20px -2px rgba(0, 255, 102, 0.35), inset 0 0 15px rgba(0, 255, 102, 0.2)',
        border: '2px solid rgba(203, 213, 225, 0.4)',
      }}
    >
      <div
        className="absolute inset-0 rounded-full pointer-events-none"
        style={{
          border: '1.5px solid rgba(0, 255, 102, 0.5)',
          boxShadow: 'inset 0 0 8px rgba(0, 255, 102, 0.3)',
        }}
      />
      <HenizaEmblem size={size * 0.72} />
    </div>
  );
};

/**
 * Wordmark legível: letras reais "HENIZA".
 * Mobile: texto sólido (sem bg-clip-text / sem E em 3 barras).
 * Desktop: E em verde neon, demais letras claras.
 */
export const HenizaWordmark: React.FC<{ size?: 'sm' | 'md' | 'lg' | 'xl'; className?: string }> = ({
  size = 'md',
  className = '',
}) => {
  const sizeClasses = {
    sm: 'text-base tracking-[0.08em]',
    md: 'text-xl tracking-[0.08em]',
    lg: 'text-3xl tracking-[0.08em]',
    xl: 'text-5xl tracking-[0.08em]',
  }[size];

  // Letras reais, fonte limpa e espaçamento curto: lê-se HENIZA sem esforço,
  // inclusive no topo em tela pequena.
  return (
    <span
      className={`notranslate font-black font-display select-none whitespace-nowrap ${sizeClasses} ${className}`}
      aria-label="HENIZA"
      title="HENIZA"
    >
      <span className="text-white">HENIZ</span>
      <span className="text-tech-destaque drop-shadow-[0_0_8px_rgba(0,255,102,0.55)]">A</span>
    </span>
  );
};

export default function HenizaBrand({
  variant = 'full',
  size = 'md',
  showSlogan = true,
  className = '',
}: HenizaLogoProps) {
  if (variant === 'icon') {
    return <HenizaEmblem size={size === 'sm' ? 28 : size === 'md' ? 36 : 48} className={className} />;
  }

  if (variant === 'badge') {
    return (
      <div className={`flex flex-col items-center text-center ${className}`}>
        <HenizaCircularBadge size={size === 'sm' ? 56 : size === 'md' ? 76 : 96} />
        <div className="mt-2">
          <HenizaWordmark size={size === 'sm' ? 'sm' : 'md'} />
        </div>
        {showSlogan && (
          <p className="text-[8px] sm:text-[9px] tracking-[0.18em] text-tech-destaque uppercase font-bold mt-1 max-w-xs drop-shadow-[0_0_6px_rgba(0,255,102,0.4)]">
            TECNOLOGIA QUE CONECTA. SOLUÇÕES QUE TRANSFORMAM.
          </p>
        )}
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div className={`flex items-center gap-2.5 ${className}`}>
        <HenizaEmblem size={size === 'sm' ? 28 : size === 'md' ? 36 : 44} />
        <div>
          <div className="flex items-center gap-1.5">
            <HenizaWordmark size={size === 'sm' ? 'sm' : 'md'} />
            <span className="text-[10px] font-black tracking-wider text-tech-destaque bg-tech-destaque/15 px-1.5 py-0.5 rounded border border-tech-destaque/30">
              TECH
            </span>
          </div>
          {showSlogan && (
            <p className="text-[7.5px] tracking-[0.16em] text-slate-400 uppercase font-semibold mt-0.5 font-mono hidden sm:block">
              TECNOLOGIA QUE CONECTA • SOLUÇÕES QUE TRANSFORMAM
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-col sm:flex-row items-center gap-3 ${className}`}>
      <div className="relative">
        <HenizaEmblem size={size === 'sm' ? 36 : size === 'md' ? 48 : 64} />
        <div className="absolute inset-0 bg-tech-destaque/20 blur-xl rounded-full -z-10" />
      </div>

      <div className="text-center sm:text-left">
        <div className="flex items-center justify-center sm:justify-start gap-2">
          <HenizaWordmark size={size} />
          <span className="text-[11px] font-black tracking-widest text-tech-destaque bg-tech-destaque/15 px-2 py-0.5 rounded border border-tech-destaque/40 shadow-[0_0_10px_rgba(0,255,102,0.25)]">
            TECH
          </span>
          <span className="text-[9px] font-bold text-slate-400 border border-slate-700/60 px-1.5 py-0.5 rounded bg-slate-900/60 font-mono hidden md:inline">
            HOLDING HENIZA
          </span>
        </div>

        {showSlogan && (
          <div className="mt-1 flex items-center justify-center sm:justify-start gap-2">
            <span className="h-[1px] w-3 bg-tech-destaque/40 hidden sm:inline-block" />
            <p className="text-[8px] sm:text-[9.5px] tracking-[0.2em] text-slate-300 uppercase font-bold drop-shadow-[0_0_8px_rgba(0,255,102,0.3)] hidden sm:block">
              TECNOLOGIA QUE CONECTA. SOLUÇÕES QUE TRANSFORMAM.
            </p>
            <span className="h-[1px] w-3 bg-tech-destaque/40 hidden sm:inline-block" />
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Ecossistema TrindIA™ — logos e cores dos produtos HENIZA.
 * Cada produto tem emblema SVG próprio e cor oficial, sobre a base
 * dark tech da holding (#060907 / #0C130F).
 */
export type HenizaProductId = 'oficia' | 'oricia' | 'predicia' | 'glassia';

export interface HenizaProduct {
  id: HenizaProductId;
  name: string;
  tagline: string;
  description: string;
  color: string;
}

export const HENIZA_PRODUCTS: HenizaProduct[] = [
  {
    id: 'oficia',
    name: 'OficIA',
    tagline: 'Oficina • Diagnóstico • Orçamento',
    description: 'Do sintoma ao orçamento: causa provável, teste, peças, custo e aprovação para oficinas e frotas.',
    color: '#00FF66',
  },
  {
    id: 'oricia',
    name: 'OricIA',
    tagline: 'Oráculo • Conhecimento',
    description: 'O conhecimento de toda a rede: manuais, fóruns e esquemas elétricos via RAG.',
    color: '#00E5FF',
  },
  {
    id: 'predicia',
    name: 'PredicIA',
    tagline: 'Score • Previsão',
    description: 'IA preditiva que associa o score mecânico à agenda de vida do proprietário.',
    color: '#A78BFA',
  },
  {
    id: 'glassia',
    name: 'GlassIA',
    tagline: 'Hardware • Campo Visual',
    description: 'Estende todos os sistemas para o campo visual do técnico, sem usar as mãos.',
    color: '#F59E0B',
  },
];

/**
 * Vitrine pública: OricIA, PredicIA e GlassIA são engrenagens internas/
 * projetos privados e ficam fora da apresentação pública. O catálogo
 * completo acima continua para área privada/rotas diretas; só OficIA aparece.
 */
export const HENIZA_PUBLIC_PRODUCTS: HenizaProduct[] = HENIZA_PRODUCTS.filter(
  (product) => product.id === 'oficia',
);

export const ProductEmblem: React.FC<{ id: HenizaProductId; size?: number; className?: string }> = ({
  id,
  size = 48,
  className = '',
}) => {
  const product = HENIZA_PRODUCTS.find((p) => p.id === id) ?? HENIZA_PRODUCTS[0];
  const c = product.color;
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 64 64',
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    className: `shrink-0 ${className}`,
    'aria-hidden': true as const,
  };

  if (id === 'oficia') {
    // Engrenagem + núcleo: oficina conectada
    return (
      <svg {...common}>
        <circle cx="32" cy="32" r="26" stroke={c} strokeWidth="2" opacity="0.35" strokeDasharray="4 5" />
        <path d="M32 10v8M32 46v8M10 32h8M46 32h8M16.5 16.5l5.6 5.6M41.9 41.9l5.6 5.6M47.5 16.5l-5.6 5.6M22.1 41.9l-5.6 5.6" stroke={c} strokeWidth="4" strokeLinecap="round" />
        <circle cx="32" cy="32" r="10" stroke={c} strokeWidth="3" fill="#0C130F" />
        <circle cx="32" cy="32" r="4" fill={c} />
      </svg>
    );
  }

  if (id === 'oricia') {
    // Olho-oráculo sobre livro aberto: conhecimento
    return (
      <svg {...common}>
        <path d="M8 44c8-4 16-4 24 2 8-6 16-6 24-2v10c-8-4-16-4-24 2-8-6-16-6-24-2V44Z" stroke={c} strokeWidth="2.5" strokeLinejoin="round" fill="#0C130F" />
        <path d="M10 26c6-8 13-12 22-12s16 4 22 12c-6 8-13 12-22 12S16 34 10 26Z" stroke={c} strokeWidth="3" strokeLinejoin="round" />
        <circle cx="32" cy="26" r="7" stroke={c} strokeWidth="3" fill="#0C130F" />
        <circle cx="32" cy="26" r="3" fill={c} />
      </svg>
    );
  }

  if (id === 'predicia') {
    // Curva de previsão com ponto futuro
    return (
      <svg {...common}>
        <path d="M10 54h44" stroke={c} strokeWidth="2" opacity="0.4" strokeLinecap="round" />
        <path d="M12 46c8 0 10-14 18-14 6 0 8 6 12 4" stroke={c} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M42 36c4-1 7-5 9-11" stroke={c} strokeWidth="3.5" strokeLinecap="round" strokeDasharray="1 6" />
        <circle cx="52" cy="22" r="5" stroke={c} strokeWidth="3" fill="#0C130F" />
        <circle cx="52" cy="22" r="2" fill={c} />
        <circle cx="30" cy="32" r="3.5" fill={c} />
      </svg>
    );
  }

  // GlassIA — óculos / campo visual
  return (
    <svg {...common}>
      <path d="M6 26h52" stroke={c} strokeWidth="3" strokeLinecap="round" />
      <rect x="8" y="26" width="20" height="16" rx="7" stroke={c} strokeWidth="3" fill="#0C130F" />
      <rect x="36" y="26" width="20" height="16" rx="7" stroke={c} strokeWidth="3" fill="#0C130F" />
      <path d="M28 32h8" stroke={c} strokeWidth="3" strokeLinecap="round" />
      <circle cx="18" cy="34" r="3" fill={c} />
      <circle cx="46" cy="34" r="3" fill={c} opacity="0.55" />
      <path d="M14 52h36" stroke={c} strokeWidth="2" opacity="0.4" strokeLinecap="round" strokeDasharray="2 5" />
    </svg>
  );
};

export const ProductLogo: React.FC<{ id: HenizaProductId; size?: number; className?: string }> = ({
  id,
  size = 44,
  className = '',
}) => {
  const product = HENIZA_PRODUCTS.find((p) => p.id === id) ?? HENIZA_PRODUCTS[0];
  const base = product.name.replace(/IA$/, '');
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`} aria-label={product.name} title={product.name}>
      <ProductEmblem id={id} size={size} />
      <span className="font-black tracking-tight text-white text-xl leading-none">
        {base}
        <span style={{ color: product.color, textShadow: `0 0 18px ${product.color}88` }}>IA</span>
        <span
          className="align-super ml-1 text-[9px] font-mono px-1 py-0.5 rounded border"
          style={{ color: product.color, borderColor: `${product.color}66`, background: `${product.color}1a` }}
        >
          TM
        </span>
      </span>
    </span>
  );
};

/** Símbolo do Ecossistema TrindIA™: três nós (OficIA, OricIA, PredicIA) ligados. */
export const TrindIAEmblem: React.FC<{ size?: number; className?: string }> = ({ size = 48, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 ${className}`}
    aria-hidden="true"
  >
    <path d="M32 14 14 46h36L32 14Z" stroke="#F8FAFC" strokeWidth="1.6" opacity="0.45" strokeLinejoin="round" />
    <circle cx="32" cy="14" r="7" stroke="#00FF66" strokeWidth="3" fill="#0C130F" />
    <circle cx="14" cy="46" r="7" stroke="#00E5FF" strokeWidth="3" fill="#0C130F" />
    <circle cx="50" cy="46" r="7" stroke="#A78BFA" strokeWidth="3" fill="#0C130F" />
    <circle cx="32" cy="14" r="2.6" fill="#00FF66" />
    <circle cx="14" cy="46" r="2.6" fill="#00E5FF" />
    <circle cx="50" cy="46" r="2.6" fill="#A78BFA" />
    <circle cx="32" cy="36" r="3" fill="#F59E0B" />
  </svg>
);

/**
 * HENIZA Holding e suas filhas: Tech, Cult, Art, SANTÉ e EDUCA.
 * A Holding é a página principal (heniza.com); cada filha vive no
 * seu subdomínio (tech./cult./Art.heniza.com), com logo e cor próprios.
 */
export type HenizaDaughterId = 'tech' | 'cult' | 'art' | 'sante' | 'educa';

export interface HenizaDaughter {
  id: HenizaDaughterId;
  name: string;
  label: string;
  headline: string;
  description: string;
  color: string;
  url: string;
  email: string;
}

export const HENIZA_DAUGHTERS: HenizaDaughter[] = [
  {
    id: 'tech',
    name: 'HENIZA Tech',
    label: 'Tech',
    headline: 'Soluções que funcionam',
    description:
      'OficIA e tecnologia aplicada à manutenção: diagnóstico, prova da peça e operação da oficina.',
    color: '#00FF66',
    url: 'https://tech.heniza.com',
    email: 'tech@heniza.com',
  },
  {
    id: 'cult',
    name: 'HENIZA Cult',
    label: 'Cult',
    headline: 'Conteúdo que conecta',
    description: 'Produtora e gravadora. Música e livros que ficam.',
    color: '#E879F9',
    url: 'https://cult.heniza.com',
    email: 'cult@heniza.com',
  },
  {
    id: 'art',
    name: 'HENIZA Art',
    label: 'Art',
    headline: 'Expressão que transforma',
    description: 'Em desenvolvimento. Artesanatos e correlatos, peças com história, técnica e presença.',
    color: '#FB923C',
    url: 'https://Art.heniza.com',
    email: 'art@heniza.com',
  },
  {
    id: 'sante',
    name: 'HENIZA SANTÉ',
    label: 'SANTÉ',
    headline: 'Sistema para clínicas e consultórios',
    description:
      'À venda: ficha por profissão, agenda, contrato, página própria e catálogo. R$ 49/mês nos 3 primeiros meses, depois R$ 99/mês.',
    color: '#2DD4BF',
    url: 'https://sante.heniza.com',
    email: 'contato@heniza.com',
  },
  {
    id: 'educa',
    name: 'HENIZA EDUCA',
    label: 'EDUCA',
    headline: 'Formar gente é o negócio',
    description:
      'Forma, treina e certifica no padrão HENIZA — para todas as portas e para quem vem de fora.',
    color: '#FACC15',
    url: 'https://educa.heniza.com',
    email: 'contato@heniza.com',
  },
];

export const DaughterEmblem: React.FC<{ id: HenizaDaughterId; size?: number; className?: string }> = ({
  id,
  size = 48,
  className = '',
}) => {
  const daughter = HENIZA_DAUGHTERS.find((d) => d.id === id) ?? HENIZA_DAUGHTERS[0];
  const c = daughter.color;
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 64 64',
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    className: `shrink-0 ${className}`,
    'aria-hidden': true as const,
  };

  if (id === 'tech') {
    // Chip com núcleo: tecnologia
    return (
      <svg {...common}>
        <rect x="16" y="16" width="32" height="32" rx="7" stroke={c} strokeWidth="3" fill="#0C130F" />
        <path d="M24 16V8M32 16V8M40 16V8M24 56v-8M32 56v-8M40 56v-8M16 24H8M16 32H8M16 40H8M56 24h-8M56 32h-8M56 40h-8" stroke={c} strokeWidth="3" strokeLinecap="round" />
        <circle cx="32" cy="32" r="6" stroke={c} strokeWidth="3" />
        <circle cx="32" cy="32" r="2.4" fill={c} />
      </svg>
    );
  }

  if (id === 'cult') {
    // Onda sonora virando página: música e livros
    return (
      <svg {...common}>
        <path d="M14 44V24M24 50V18M34 44V24M44 52V16M54 42V26" stroke={c} strokeWidth="5" strokeLinecap="round" />
        <path d="M10 56c8-3 16-3 22 1 6-4 14-4 22-1" stroke={c} strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
      </svg>
    );
  }

  if (id === 'sante') {
    // Pulso vital dentro de um círculo: saúde e dados
    return (
      <svg {...common}>
        <circle cx="32" cy="32" r="24" stroke={c} strokeWidth="3" fill="#0C130F" />
        <path d="M16 32h9l4-10 6 20 4-10h9" stroke={c} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="32" cy="32" r="2.4" fill={c} />
      </svg>
    );
  }

  if (id === 'educa') {
    // Livro aberto com estrela: formar e certificar
    return (
      <svg {...common}>
        <path d="M10 16c7-3 15-3 22 2 7-5 15-5 22-2v34c-7-3-15-3-22 2-7-5-15-5-22-2V16Z" stroke={c} strokeWidth="3" strokeLinejoin="round" fill="#0C130F" />
        <path d="M32 18v34" stroke={c} strokeWidth="2.5" />
        <path d="M32 26l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7L32 26Z" fill={c} />
      </svg>
    );
  }

  // Art — pincel sobre paleta
  return (
    <svg {...common}>
      <path d="M32 10a22 22 0 1 0 14 38c3-2 2-7 6-9 5-2 4-9 1-13C47 16 40 10 32 10Z" stroke={c} strokeWidth="3" strokeLinejoin="round" fill="#0C130F" />
      <circle cx="24" cy="24" r="3.4" fill={c} />
      <circle cx="38" cy="20" r="3.4" fill={c} opacity="0.65" />
      <circle cx="20" cy="38" r="3.4" fill={c} opacity="0.45" />
      <path d="M44 44l10-10" stroke={c} strokeWidth="4" strokeLinecap="round" />
      <path d="M54 34l3-7-7 3 4 4Z" fill={c} />
    </svg>
  );
};

export const DaughterLogo: React.FC<{ id: HenizaDaughterId; size?: number; className?: string }> = ({
  id,
  size = 44,
  className = '',
}) => {
  const daughter = HENIZA_DAUGHTERS.find((d) => d.id === id) ?? HENIZA_DAUGHTERS[0];
  return (
    <span className={`notranslate inline-flex items-center gap-2.5 ${className}`} translate="no" aria-label={daughter.name} title={daughter.name}>
      <DaughterEmblem id={id} size={size} />
      <span className="font-black tracking-tight text-white text-xl leading-none">
        HENIZA{' '}
        <span style={{ color: daughter.color, textShadow: `0 0 18px ${daughter.color}88` }}>{daughter.label}</span>
      </span>
    </span>
  );
};
