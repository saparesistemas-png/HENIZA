import React, { useEffect, useState } from 'react';
import { ArrowRight, BarChart3, ClipboardList, Users, Wallet, Wrench } from 'lucide-react';
import { authHeaders } from '../services/onlineSession';

export type OficiaScreen = 'home' | 'oficina' | 'recepcao' | 'financeiro';

type SectorCard = {
  id: OficiaScreen | 'equipe' | 'gestao';
  name: string;
  agent: string;
  phrase: string;
  icon: React.ReactNode;
  ready: boolean;
  countKey?: 'oficina' | 'recepcao' | 'financeiro';
  countLabel?: (n: number) => string;
};

const CARDS: SectorCard[] = [
  {
    id: 'recepcao', name: 'Recepção', agent: 'REC', ready: true, countKey: 'recepcao',
    phrase: 'Recebe o carro e o relato do cliente',
    icon: <ClipboardList className="h-7 w-7" />,
    countLabel: (n) => (n === 1 ? '1 carro no pátio' : `${n} carros no pátio`),
  },
  {
    id: 'oficina', name: 'Oficina', agent: 'OFI', ready: true, countKey: 'oficina',
    phrase: 'O mecânico mostra o problema, o OFI diagnostica',
    icon: <Wrench className="h-7 w-7" />,
    countLabel: (n) => (n === 1 ? '1 carro na fila' : `${n} carros na fila`),
  },
  {
    id: 'financeiro', name: 'Financeiro', agent: 'FIN', ready: true, countKey: 'financeiro',
    phrase: 'Orçamento, aprovação do cliente e cobrança',
    icon: <Wallet className="h-7 w-7" />,
    countLabel: (n) => (n === 1 ? '1 orçamento em aberto' : `${n} orçamentos em aberto`),
  },
  {
    id: 'equipe', name: 'Equipe', agent: 'PES', ready: false,
    phrase: 'Escala, férias e treinamento das pessoas',
    icon: <Users className="h-7 w-7" />,
  },
  {
    id: 'gestao', name: 'Gestão', agent: 'GES', ready: false,
    phrase: 'A oficina inteira, gráficos e gargalos',
    icon: <BarChart3 className="h-7 w-7" />,
  },
];

const SCREEN_OF_SECTOR: Record<string, 'oficina' | 'recepcao' | 'financeiro'> = {
  recepcao: 'recepcao', entrega: 'recepcao',
  triagem: 'oficina', diagnostico: 'oficina', execucao: 'oficina',
  orcamento: 'financeiro',
};

type Props = {
  workshopName?: string | null;
  userName?: string;
  onOpen: (screen: OficiaScreen) => void;
};

/**
 * Tela principal da OficIA: os setores em botões grandes, sem poluição.
 * Só o gestor/dono vê o mapa completo — quem é de um setor cai direto
 * na tela dele. Equipe e Gestão aparecem honestos, como "em breve".
 */
export default function OficIAHome({ workshopName, userName, onOpen }: Props) {
  const [counts, setCounts] = useState<Record<string, number> | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/sectors', { headers: authHeaders() });
        const json = await res.json().catch(() => null);
        if (cancelled || !res.ok || !json?.ok) return;
        const next: Record<string, number> = { oficina: 0, recepcao: 0, financeiro: 0 };
        for (const item of json.items || []) {
          if (item.status === 'entregue') continue;
          const screen = SCREEN_OF_SECTOR[item.sector];
          if (screen) next[screen] += 1;
        }
        setCounts(next);
      } catch {
        /* sem número inventado: se não carregou, o cartão fica sem contagem */
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const firstName = (userName || '').trim().split(' ')[0];

  return (
    <div className="mx-auto max-w-3xl animate-fadeIn px-1 pb-6 pt-2 sm:pt-6">
      <div className="text-center">
        <p className="text-[11px] font-black uppercase tracking-[0.3em] text-tech-destaque">
          {workshopName?.trim() || 'Sua oficina'}
        </p>
        <h1 className="mt-2 text-4xl font-black text-white sm:text-5xl">
          Ofic<span className="text-tech-destaque">IA</span>
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-400">
          {firstName ? `Olá, ${firstName}. ` : ''}Cada setor com sua tela e seu agente.
          Toque onde o carro está.
        </p>
      </div>

      <nav aria-label="Setores da oficina" className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {CARDS.map((card) => {
          const count = card.countKey && counts ? counts[card.countKey] : null;
          const inner = (
            <>
              <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border ${
                card.ready
                  ? 'border-tech-destaque/40 bg-tech-destaque/10 text-tech-destaque'
                  : 'border-tech-borda bg-tech-fundo text-slate-500'
              }`}>
                {card.icon}
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="flex flex-wrap items-center gap-2">
                  <span className={`text-lg font-black ${card.ready ? 'text-white' : 'text-slate-400'}`}>
                    {card.name}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-black tracking-widest ${
                    card.ready ? 'bg-tech-destaque/15 text-tech-destaque' : 'bg-tech-fundo text-slate-500'
                  }`}>
                    {card.agent}
                  </span>
                  {!card.ready && (
                    <span className="rounded-full border border-tech-borda px-2 py-0.5 text-[10px] font-bold text-slate-400">
                      em breve
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block text-sm leading-snug text-slate-400">{card.phrase}</span>
                {card.ready && count !== null && card.countLabel && (
                  <span className="mt-1 block text-xs font-bold text-tech-destaque">
                    {count === 0 ? 'Nenhum carro agora' : card.countLabel(count)}
                  </span>
                )}
              </span>
              {card.ready && <ArrowRight className="h-5 w-5 shrink-0 text-slate-500" />}
            </>
          );
          const cls = 'flex items-center gap-4 rounded-3xl border p-5 text-left transition';
          return card.ready ? (
            <button
              key={card.id}
              type="button"
              onClick={() => onOpen(card.id as OficiaScreen)}
              className={`${cls} border-tech-borda bg-tech-cartao hover:border-tech-destaque/50 hover:bg-tech-destaque/5 active:scale-[0.99]`}
            >
              {inner}
            </button>
          ) : (
            <div key={card.id} aria-disabled="true" className={`${cls} border-tech-borda/60 bg-tech-cartao/50 opacity-70`}>
              {inner}
            </div>
          );
        })}
      </nav>

      <p className="mt-8 text-center text-xs text-slate-500">
        O carro anda de setor em setor: Recepção → Oficina → Financeiro → entrega.
      </p>
    </div>
  );
}
