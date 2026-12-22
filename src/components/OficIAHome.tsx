import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BarChart3, ClipboardList, Play, Users, Wallet, Wrench } from 'lucide-react';
import { authHeaders } from '../services/onlineSession';

export type OficiaScreen = 'home' | 'oficina' | 'recepcao' | 'financeiro' | 'equipe' | 'gestao';

type SectorCard = {
  id: OficiaScreen;
  name: string;
  agent: string;
  phrase: string;
  icon: React.ReactNode;
  ready: boolean;
  countKey?: 'oficina' | 'recepcao' | 'financeiro' | 'equipe' | 'gestao';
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
    id: 'equipe', name: 'Equipe', agent: 'PES', ready: true, countKey: 'equipe',
    phrase: 'Quem está em cada setor, cobertura da fila e logins',
    icon: <Users className="h-7 w-7" />,
    countLabel: (n) => (n === 1 ? '1 pessoa com login ativo' : `${n} pessoas com login ativo`),
  },
  {
    id: 'gestao', name: 'Gestão', agent: 'GES', ready: true, countKey: 'gestao',
    phrase: 'A oficina inteira, gráficos e gargalos',
    countLabel: (n) => (n === 1 ? '1 carro no pátio' : `${n} carros no pátio`),
    icon: <BarChart3 className="h-7 w-7" />,
  },
];

const SCREEN_OF_STAGE: Record<string, 'oficina' | 'recepcao' | 'financeiro'> = {
  recepcao: 'recepcao', entrega: 'recepcao',
  diagnostico: 'oficina', execucao: 'oficina',
  orcamento: 'financeiro', aprovacao: 'financeiro', pagamento: 'financeiro',
};

type Props = {
  workshopName?: string | null;
  userName?: string;
  onOpen: (screen: OficiaScreen) => void;
  /** Voltar à página da plataforma HENIZA TECH (só gestor vê esta tela). */
  onBackToTech?: () => void;
};

/**
 * Tela principal da OficIA: os setores em botões grandes, sem poluição.
 * Só o gestor/dono vê o mapa completo — quem é de um setor cai direto
 * na tela dele. Equipe/PES e Gestão/GES no ar, só para o gestor.
 */
export default function OficIAHome({ workshopName, userName, onOpen, onBackToTech }: Props) {
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [trial, setTrial] = useState<{ active: boolean; daysRemaining: number; endsAt?: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/platform', { headers: authHeaders() });
        const json = await res.json().catch(() => null);
        if (!cancelled && res.ok && json?.ok && json.trial?.isTrial) setTrial(json.trial);
      } catch { /* sem banner inventado */ }
    })();
    return () => { cancelled = true; };
  }, []);
  const [playing, setPlaying] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const playVideo = async () => {
    setPlaying(true);
    if (videoUrl) return;
    const { OFICIA_VIDEO_BASE64 } = await import('./oficiaVideoData');
    const bytes = Uint8Array.from(atob(OFICIA_VIDEO_BASE64), (c) => c.charCodeAt(0));
    setVideoUrl(URL.createObjectURL(new Blob([bytes], { type: 'video/mp4' })));
  };

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/sectors', { headers: authHeaders() });
        const json = await res.json().catch(() => null);
        if (cancelled || !res.ok || !json?.ok) return;
        const next: Record<string, number> = { oficina: 0, recepcao: 0, financeiro: 0, equipe: 0, gestao: 0 };
        for (const item of json.items || []) {
          if (item.status === 'entregue') continue;
          const screen = SCREEN_OF_STAGE[item.stage || item.sector];
          if (screen) next[screen] += 1;
          next.gestao += 1;
        }
        try {
          const usersRes = await fetch('/api/users', { headers: authHeaders() });
          const usersJson = await usersRes.json().catch(() => null);
          if (!cancelled && usersRes.ok && usersJson?.ok) {
            next.equipe = (usersJson.items || []).filter((u: { active?: boolean }) => u.active).length;
          }
        } catch { /* sem número inventado */ }
        if (!cancelled) setCounts(next);
      } catch {
        /* sem número inventado: se não carregou, o cartão fica sem contagem */
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const firstName = (userName || '').trim().split(' ')[0];

  return (
    <div className="mx-auto max-w-3xl animate-fadeIn px-1 pb-6 pt-2 sm:pt-6">
      {onBackToTech && (
        <button
          type="button"
          onClick={onBackToTech}
          className="mb-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-tech-borda bg-tech-cartao px-4 py-2 text-sm font-black text-slate-200 hover:border-tech-destaque/50"
        >
          <ArrowLeft className="h-4 w-4 text-tech-destaque" /> HENIZA TECH
        </button>
      )}
      <div className="text-center">
        <p className="text-[11px] font-black uppercase tracking-[0.3em] text-tech-destaque">
          {workshopName?.trim() || 'Sua oficina'}
        </p>
        <h1 className="mt-2 text-4xl font-black text-white sm:text-5xl">
          Ofic<span className="text-tech-destaque">IA</span>
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-400">
          {firstName ? `Olá, ${firstName}. ` : ''}A OficIA é o gestor comercial do
          ecossistema TrindIA nesta operação — a oficina. Cada setor tem sua tela e seu
          agente especialista — OFI, REC, FIN, PES e GES — e o carro passa por diagnóstico,
          orçamento, aprovação do cliente, execução e pagamento até a entrega, com cada
          pessoa vendo só o que interessa ao setor dela.
        </p>
      </div>

      {trial && (
        <div role="status" className="mx-auto mt-6 max-w-lg rounded-3xl border border-tech-destaque/40 bg-tech-destaque/10 p-4 text-center">
          {trial.active ? (
            <p className="text-sm leading-relaxed text-slate-200">
              <strong className="text-tech-destaque">Teste grátis: {trial.daysRemaining} {trial.daysRemaining === 1 ? 'dia restante' : 'dias restantes'}</strong>
              {trial.endsAt ? ` (até ${new Date(trial.endsAt).toLocaleDateString('pt-BR')})` : ''}.
              Durante o teste os 2% não são cobrados. Depois, sem mensalidade e sem cartão:
              2% só da OS aprovada, paga e entregue. Seus dados ficam.
            </p>
          ) : (
            <p className="text-sm leading-relaxed text-slate-200">
              <strong className="text-tech-destaque">Seu teste grátis de 7 dias terminou.</strong>{' '}
              Nada foi apagado e nada é cobrado automaticamente: você continua sem
              mensalidade, pagando 2% só da OS aprovada, paga e entregue, pelo extrato.
            </p>
          )}
        </div>
      )}

      {/* Vídeo institucional: só carrega quando a pessoa toca — não pesa a abertura */}
      <div className="mx-auto mt-7 max-w-lg overflow-hidden rounded-3xl border border-tech-borda bg-tech-cartao">
        {playing && videoUrl ? (
          <video src={videoUrl} controls autoPlay playsInline className="aspect-video w-full" />
        ) : (
          <button type="button" onClick={() => void playVideo()} className="group relative block w-full" aria-label="Assistir ao vídeo institucional da OficIA">
            <span className="flex aspect-video w-full flex-col items-center justify-center bg-gradient-to-br from-tech-fundo via-[#0a2417] to-tech-fundo px-6 text-center">
              <span className="text-3xl font-black text-white">Ofic<span className="text-tech-destaque">IA</span></span>
              <span className="mt-1 text-xs font-bold uppercase tracking-[0.25em] text-slate-400">gestão da oficina por setores</span>
            </span>
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-tech-destaque text-tech-fundo shadow-[0_0_30px_rgba(0,255,102,0.45)] transition group-hover:scale-105">
                <Play className="ml-1 h-7 w-7" fill="currentColor" />
              </span>
            </span>
            <span className="absolute bottom-3 left-0 right-0 text-center text-xs font-bold text-white/90">
              Conheça a OficIA em 18 segundos
            </span>
          </button>
        )}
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
                    {count === 0
                      ? (card.countKey === 'equipe' ? 'Nenhuma pessoa com login ainda' : 'Nenhum carro agora')
                      : card.countLabel(count)}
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
        Etapas do carro, na ordem: Recepção → Diagnóstico → Orçamento → Aprovação do cliente → Execução → Pagamento → Entrega.
      </p>
      <p className="mt-2 text-center text-[11px] font-bold uppercase tracking-[0.25em] text-slate-600">
        OficIA · um produto HENIZA TECH
      </p>
      <p className="mt-3 text-center text-xs text-slate-500">
        Treinamento da equipe:{' '}
        <a
          href="https://educa.heniza.com"
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-[#FACC15] hover:underline"
        >
          HENIZA EDUCA ↗
        </a>
      </p>
    </div>
  );
}
