import React, { useState } from 'react';
import { AlertTriangle, ArrowRight, BarChart3, BookOpen, ChevronDown, Cpu, GraduationCap, Loader2, Network, Play, RotateCw, Smartphone, Wrench } from 'lucide-react';
import type { ModuleTab } from '../moduleRoutes';
import QuadroBrancoVideo from './QuadroBrancoVideo';
import { DaughterLogo } from './HenizaBrand';

type Props = {
  isLoggedIn?: boolean;
  onEnterProduct: (tab: ModuleTab) => void;
  onNavigate: (view: 'instrucoes') => void;
  onOpenInstallModal?: () => void;
};

/**
 * Página inicial da HENIZA TECH — plataforma filha da HENIZA.
 * Hierarquia: Holding → HENIZA TECH → Ecossistema TrindIA →
 * TrindIA Mecânica → OficIA. A tela principal mostra só a plataforma;
 * tudo da TrindIA fica dentro do botão Ecossistema TrindIA, deixando
 * espaço para outros ecossistemas no futuro.
 */
export default function TechHome({ isLoggedIn = false, onEnterProduct, onNavigate, onOpenInstallModal }: Props) {
  const [ecossistemaAberto, setEcossistemaAberto] = useState(false);
  const [mecanicaAberta, setMecanicaAberta] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoState, setVideoState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const playVideo = async () => {
    if (videoState === 'loading') return;
    if (videoUrl) {
      setVideoState('ready');
      return;
    }
    setVideoState('loading');
    try {
      const { OFICIA_VIDEO_BASE64 } = await import('./oficiaVideoData');
      const bytes = Uint8Array.from(atob(OFICIA_VIDEO_BASE64), (c) => c.charCodeAt(0));
      setVideoUrl(URL.createObjectURL(new Blob([bytes], { type: 'video/mp4' })));
      setVideoState('ready');
    } catch {
      setVideoState('error');
    }
  };

  return (
    <div className="mx-auto max-w-4xl animate-fadeIn px-1 pb-8 pt-2 sm:pt-6">
      {/* A plataforma se apresenta */}
      <section
        className="relative overflow-hidden rounded-[2rem] border border-slate-500/30 px-4 py-8 text-center sm:px-8 sm:py-10"
        style={{
          background:
            'linear-gradient(rgba(148,163,184,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.07) 1px, transparent 1px), radial-gradient(ellipse at 50% 0%, rgba(0,255,102,0.14), transparent 55%), linear-gradient(165deg, #111827, #0B1220 58%, #060907)',
          backgroundSize: '34px 34px, 34px 34px, 100% 100%, 100% 100%',
        }}
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-slate-300/70 to-transparent" />
        <div className="flex justify-center">
          <DaughterLogo id="tech" size={56} />
        </div>
        <p className="mt-4 text-[11px] font-black uppercase tracking-[0.3em] text-tech-destaque">
          HENIZA Holding · plataforma filha
        </p>
        <h1 className="mt-3 text-5xl font-black tracking-tight text-white sm:text-6xl">
          Soluções que <span className="text-tech-destaque drop-shadow-[0_0_14px_rgba(0,255,102,0.35)]">funcionam</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          A HENIZA TECH é a plataforma de tecnologia da HENIZA: ela constrói
          as ferramentas próprias do grupo, organizadas em ecossistemas —
          cada um com seus produtos, para quem trabalha neles todos os dias.
        </p>
      </section>

      {/* EDUCA · trilha Tech: escada de IA */}
      <section aria-label="Cursos de IA da HENIZA EDUCA" className="mt-10 rounded-3xl border border-tech-destaque/30 bg-tech-cartao/70 p-5 text-left sm:p-6">
        <p className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.25em] text-tech-destaque">
          <GraduationCap className="h-4 w-4" /> HENIZA EDUCA · trilha Tech
        </p>
        <h2 className="mt-2 text-2xl font-black text-white">Cursos livres de inteligência artificial</h2>
        <p className="mt-2 inline-block rounded-full border border-amber-400/60 bg-amber-400/10 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-amber-200">
          🏗️ Em reconstrução
        </p>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          Uma escada do primeiro uso à arquitetura, <strong className="text-amber-200">em reconstrução</strong> para
          o padrão HENIZA EDUCA (cena 3D, esquemático interativo, apostila desenhada e didática
          aprofundada). Introdução gratuita aberta na EDUCA; quem já tem acesso mantém o curso no AVA.
          Curso livre, sem diploma — sem promessa de padrão antes de ele estar no ar.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            ['Iniciante', 'IA Tech — começando sem mito', 'O que é IA, prompts que funcionam, texto, imagem, áudio, vídeo, privacidade e verificação.'],
            ['Intermediário', 'IA Tech — do prompt ao projeto', 'Avaliação de respostas, bases de conhecimento, agentes, APIs, custo, segurança e projeto aplicado.'],
            ['Avançado', 'IA Tech — arquitetura e governança', 'Arquitetura, evals, RAG avançado, guardrails, MLOps, segurança, produto e governança.'],
          ].map(([level, title, text]) => (
            <article key={title} className="rounded-2xl border border-tech-borda bg-tech-fundo/60 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-tech-destaque">{level}</p>
              <h3 className="mt-1 font-black leading-snug text-white">{title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">{text}</p>
            </article>
          ))}
        </div>
        <a href="https://educa.heniza.com" className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-tech-destaque px-5 py-3 text-sm font-black uppercase tracking-wider text-tech-fundo transition hover:bg-tech-destaque/90">
          Entrar na EDUCA <ArrowRight className="h-4 w-4" />
        </a>
      </section>

      {/* Ecossistema TrindIA: tudo da TrindIA fica dentro deste botão */}
      <div className="mt-10 text-center">
        <button
          type="button"
          onClick={() => setEcossistemaAberto((v) => !v)}
          aria-expanded={ecossistemaAberto}
          aria-controls="ecossistema-trindia"
          className="inline-flex min-h-[72px] w-full max-w-xl items-center justify-center gap-2 rounded-2xl border-2 border-tech-destaque/60 bg-tech-destaque/15 px-7 py-3 text-xl font-black text-white shadow-[0_0_16px_rgba(0,255,102,0.12)] transition hover:bg-tech-destaque/25"
        >
          <Network className="h-7 w-7 text-tech-destaque" />
          Ecossistema <span className="text-tech-destaque">TrindIA</span>
          <ChevronDown className={`h-5 w-5 text-tech-destaque transition-transform ${ecossistemaAberto ? 'rotate-180' : ''}`} />
        </button>
        <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-slate-500">
          {ecossistemaAberto
            ? 'Tudo da TrindIA está aqui dentro: os três papéis, o modelo de uso e a TrindIA Mecânica.'
            : 'Toque para abrir: tudo relacionado à TrindIA está dentro do Ecossistema TrindIA.'}
        </p>
        <p className="mx-auto mt-4 max-w-xl text-[11px] font-bold uppercase tracking-[0.2em] text-slate-600">
          Novos ecossistemas virão
        </p>
      </div>
      {ecossistemaAberto && (
      <div id="ecossistema-trindia" className="animate-fadeIn">
      <section aria-label="Ecossistema TrindIA" className="mt-8">
        <div className="text-center">
          <p className="text-[11px] font-black uppercase tracking-[0.3em] text-tech-destaque">
            HENIZA TECH · ecossistema
          </p>
          <h2 className="mt-1 text-2xl font-black text-white sm:text-3xl">
            Ecossistema <span className="text-tech-destaque">TrindIA</span>
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
            Três inteligências que trabalham juntas em qualquer área de
            operação: um gestor comercial flexível, que muda de nome
            conforme a operação; a OricIA, receptáculo que acumula o
            conhecimento adquirido e observável e alimenta o ecossistema; e
            a PredicIA, que age nas probabilidades e na estatística em prol
            do usuário e do ecossistema. A TrindIA opera em qualquer área
            mudando apenas o gestor comercial.
          </p>
        </div>
        <div className="mx-auto mt-6 grid max-w-2xl grid-cols-1 gap-2 text-left sm:grid-cols-3">
          {[
            ['Gestor comercial', 'Flexível: muda de nome conforme a operação'],
            ['Conhecimento acumulado', 'O receptáculo que alimenta o ecossistema'],
            ['Probabilidade a favor', 'Estatística trabalhando pelo usuário'],
          ].map(([title, text]) => (
            <div key={title} className="rounded-2xl border border-tech-borda bg-tech-cartao/70 px-4 py-3">
              <p className="text-xs font-black uppercase tracking-wider text-tech-destaque">{title}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TrindIA Mecânica: operação da TrindIA na mecânica, dentro do ecossistema */}
      <div className="mt-10 text-center">
        <button
          type="button"
          onClick={() => setMecanicaAberta((v) => !v)}
          aria-expanded={mecanicaAberta}
          aria-controls="trindia-mecanica"
          className="inline-flex min-h-[64px] w-full max-w-xl items-center justify-center gap-2 rounded-2xl border-2 border-tech-destaque/50 bg-tech-destaque/10 px-7 py-3 text-lg font-black text-white transition hover:bg-tech-destaque/20"
        >
          <Wrench className="h-6 w-6 text-tech-destaque" />
          TrindIA <span className="text-tech-destaque">Mecânica</span>
          <ChevronDown className={`h-5 w-5 text-tech-destaque transition-transform ${mecanicaAberta ? 'rotate-180' : ''}`} />
        </button>
        <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-slate-500">
          {mecanicaAberta
            ? 'Tudo da oficina está aqui dentro: OficIA, setores, agentes, vídeos e treinamento.'
            : 'Toque para abrir: a operação da TrindIA na mecânica, com tudo relacionado a oficina.'}
        </p>
      </div>
      {mecanicaAberta && (
      <section id="trindia-mecanica" aria-label="TrindIA Mecânica" className="mt-8 animate-fadeIn scroll-mt-6">
        <div className="text-center">
          <p className="text-[11px] font-black uppercase tracking-[0.3em] text-tech-destaque">
            HENIZA TECH · Ecossistema TrindIA · operação
          </p>
          <h2 className="mt-1 text-xl font-black text-white sm:text-2xl">
            TrindIA <span className="text-tech-destaque">Mecânica</span>
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
            A TrindIA pode operar em qualquer área mudando apenas o gestor
            comercial. Na mecânica, ele se chama OficIA — e dentro da
            TrindIA Mecânica ficam a OficIA, a OricIA, a PredicIA e a
            animação da passagem do carro pelas 7 etapas da oficina:
            Recepção → Diagnóstico → Orçamento → Aprovação do cliente →
            Execução → Pagamento → Entrega.
          </p>
        </div>

        {/* OficIA — produto em operação, em destaque */}
        <article className="mt-6 overflow-hidden rounded-3xl border-2 border-tech-destaque/40 bg-gradient-to-b from-[#111827] to-[#0B1220]">
          <div className="h-1 bg-gradient-to-r from-[#00FF66] via-slate-300 to-[#00FF66]" />
          <div className="grid gap-0 sm:grid-cols-2">
            <div className="p-5 sm:p-6">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-tech-destaque/30 bg-tech-destaque/15 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-tech-destaque">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-tech-destaque" />
                Gestor comercial · operação oficina
              </span>
              <h3 className="mt-3 flex items-center gap-2 text-3xl font-black text-white">
                <Wrench className="h-7 w-7 text-tech-destaque" />
                Ofic<span className="text-tech-destaque">IA</span>
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                O gestor comercial da TrindIA é flexível e muda de nome conforme
                a operação. Aqui ele se chama OficIA porque a operação é a
                oficina: Recepção, Oficina, Financeiro, Equipe e Gestão, cada
                setor com sua tela e seu agente especialista — REC, OFI, FIN, PES
                e GES — e o carro passando por
                diagnóstico, orçamento, aprovação do cliente, execução e
                pagamento até a entrega, sem pular etapa. Em outra área, outro nome, mesma função.
              </p>
              <button
                type="button"
                onClick={() => onEnterProduct('oficia')}
                className="mt-5 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-tech-destaque px-5 py-3 text-sm font-black uppercase tracking-wider text-tech-fundo shadow-[0_0_15px_rgba(0,255,102,0.3)] transition hover:bg-tech-destaque/90 sm:w-auto"
              >
                {isLoggedIn ? 'Entrar na OficIA' : 'Entrar na OficIA'}
                <ArrowRight className="h-4 w-4" />
              </button>
              <p className="mt-2 text-[11px] text-slate-500">
                Acesso com login da sua oficina, por setor.
              </p>
              <div className="mt-4 rounded-2xl border border-tech-destaque/30 bg-tech-destaque/5 p-4">
                <p className="text-base font-black text-white">
                  Sem mensalidade. <span className="text-tech-destaque">2% do que passar pela OficIA.</span>
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  <strong>Teste grátis de 7 dias aberto</strong> para oficinas, sem cartão e
                  sem cobrança automática: durante o teste os 2% não são cobrados. Depois,
                  só entra na conta a OS aprovada pelo cliente, paga e entregue, com teto
                  mensal por porte. Você recebe no Pix da sua oficina — a HENIZA não fica
                  com o dinheiro do serviço. No fim do mês, extrato transparente OS por OS.
                  Se não passar nada, não paga nada.
                </p>
              </div>
            </div>
            <div className="relative min-h-[200px] border-t border-tech-borda sm:border-l sm:border-t-0">
              {videoState === 'ready' && videoUrl ? (
                <video
                  src={videoUrl}
                  controls
                  autoPlay
                  playsInline
                  onError={() => setVideoState('error')}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : videoState === 'error' ? (
                <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-tech-fundo via-[#241a0a] to-tech-fundo px-6 text-center">
                  <AlertTriangle className="h-8 w-8 text-amber-300" aria-hidden="true" />
                  <p className="text-sm font-bold text-white">O vídeo não carregou</p>
                  <p className="text-xs leading-relaxed text-slate-400">
                    Confira a conexão e tente de novo.
                  </p>
                  <button
                    type="button"
                    onClick={() => void playVideo()}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-tech-destaque px-5 py-2.5 text-xs font-black uppercase tracking-wider text-tech-fundo transition hover:bg-tech-destaque/90"
                  >
                    <RotateCw className="h-4 w-4" aria-hidden="true" /> Tentar de novo
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void playVideo()}
                  disabled={videoState === 'loading'}
                  className="group absolute inset-0 block w-full disabled:cursor-wait"
                  aria-label="Assistir ao vídeo institucional da OficIA"
                >
                  <span className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-tech-fundo via-[#0a2417] to-tech-fundo px-6 text-center">
                    <span className="text-3xl font-black text-white">Ofic<span className="text-tech-destaque">IA</span></span>
                    <span className="mt-1 text-xs font-bold uppercase tracking-[0.25em] text-slate-400">
                      gestão da oficina por setores
                    </span>
                  </span>
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-tech-destaque text-tech-fundo shadow-[0_0_18px_rgba(0,255,102,0.28)] transition group-hover:scale-105">
                      {videoState === 'loading' ? (
                        <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
                      ) : (
                        <Play className="ml-1 h-7 w-7" fill="currentColor" />
                      )}
                    </span>
                  </span>
                  <span role="status" className="absolute bottom-3 left-0 right-0 text-center text-xs font-bold text-white/90">
                    {videoState === 'loading' ? 'Carregando o vídeo…' : 'Conheça a OficIA em 18 segundos'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </article>

        <div className="mt-6">
          <QuadroBrancoVideo />
        </div>

        {/* OricIA e PredicIA — módulos da plataforma, estado honesto */}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <article className="rounded-3xl border border-tech-borda bg-tech-cartao/80 p-5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-cyan-300">
              Receptáculo de conhecimento
            </span>
            <h3 className="mt-3 flex items-center gap-2 text-2xl font-black text-white">
              <BookOpen className="h-6 w-6 text-cyan-400" />
              Oric<span className="text-cyan-400">IA</span>
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              O receptáculo do ecossistema: acumula o conhecimento adquirido e
              observável da oficina e alimenta a TrindIA Mecânica com ele — procedimento,
              especificação e referência, com as fontes para conferir.
            </p>
            <button
              type="button"
              onClick={() => onEnterProduct('oricIA')}
              className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-cyan-400/40 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-cyan-300 transition hover:bg-cyan-500/10"
            >
              Abrir a OricIA <ArrowRight className="h-4 w-4" />
            </button>
          </article>

          <article className="rounded-3xl border border-tech-borda bg-tech-cartao/80 p-5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/10 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-violet-300">
              Probabilidades e estatística
            </span>
            <h3 className="mt-3 flex items-center gap-2 text-2xl font-black text-white">
              <BarChart3 className="h-6 w-6 text-violet-400" />
              Predic<span className="text-violet-400">IA</span>
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Age nas probabilidades e na estatística em prol do usuário e do
              ecossistema: lê os sinais da oficina para antecipar o que vem —
              e fica mais certeira com os dados reais.
            </p>
            <button
              type="button"
              onClick={() => onEnterProduct('predicia')}
              className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-violet-400/40 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-violet-300 transition hover:bg-violet-500/10"
            >
              Abrir a PredicIA <ArrowRight className="h-4 w-4" />
            </button>
          </article>
        </div>

        {/* Setores e agentes da oficina */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {[
            ['Recepção', 'REC'],
            ['Oficina', 'OFI'],
            ['Financeiro', 'FIN'],
            ['Equipe', 'PES'],
            ['Gestão', 'GES'],
          ].map(([setor, agente]) => (
            <div key={setor} className="rounded-2xl border border-tech-borda bg-tech-cartao/70 px-3 py-3 text-center">
              <p className="text-xs font-black uppercase tracking-wider text-white">{setor}</p>
              <p className="mt-0.5 text-[11px] font-black tracking-widest text-tech-destaque">agente {agente}</p>
            </div>
          ))}
        </div>
        <p className="mx-auto mt-2 max-w-2xl text-center text-xs leading-relaxed text-slate-500">
          Cada setor com sua tela e seu agente especialista — inclusive
          Equipe/PES, que cuida de quem está em cada setor e dos logins, e
          Gestão/GES, que lê a oficina inteira.
        </p>

        {/* OficIA sozinha + treinamento: também são da oficina, ficam aqui dentro */}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <article className="rounded-3xl border border-tech-borda bg-tech-cartao/80 p-5">
            <h3 className="flex items-center gap-2 text-lg font-black text-white">
              <Wrench className="h-5 w-5 text-tech-destaque" />
              Ofic<span className="text-tech-destaque">IA</span> sozinha
            </h3>
            <p className="mt-1 text-[11px] font-black uppercase tracking-widest text-slate-500">
              Administrar o negócio
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Recursos limitados e limite claro: sem IA — os agentes OFI,
              REC e FIN não entram — e sem diagnóstico. O que ela entrega é
              organização: as telas dos setores, Recepção, Oficina e
              Financeiro, cada pessoa na sua tela, e o carro passando por
              orçamento, aprovação do cliente, execução e pagamento até a entrega.
            </p>
          </article>
          <article className="rounded-3xl border border-tech-borda bg-tech-cartao/80 p-5">
            <h3 className="flex items-center gap-2 text-lg font-black text-white">
              <GraduationCap className="h-5 w-5 text-amber-300" />
              Treinamento da equipe
            </h3>
            <p className="mt-1 text-[11px] font-black uppercase tracking-widest text-slate-500">
              HENIZA EDUCA · trilha Tech/Oficina
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              A formação de quem trabalha na oficina fica na HENIZA EDUCA,
              filha da Holding: lições da recepção à entrega, com o
              conhecimento da OricIA alimentando o conteúdo.
            </p>
            <a
              href="https://educa.heniza.com"
              className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-amber-400/40 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-amber-300 transition hover:bg-amber-500/10"
            >
              Abrir a HENIZA EDUCA <ArrowRight className="h-4 w-4" />
            </a>
          </article>
        </div>
      </section>
      )}

      {/* Modelo comercial: TrindIA completa ou produtos separados */}
      <section aria-label="TrindIA completa ou produtos separados" className="mt-12">
        <div className="text-center">
          <p className="text-[11px] font-black uppercase tracking-[0.3em] text-tech-destaque">
            Como a empresa usa
          </p>
          <h2 className="mt-2 text-xl font-black text-white sm:text-2xl">
            Juntos, formam a <span className="text-tech-destaque">TrindIA</span>.
            Separados, também funcionam.
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
            O gestor comercial, a OricIA e a PredicIA juntos são o ecossistema completo, com
            todos os recursos e benefícios. Mas nada impede a empresa de
            querer um só — e completar depois, sem trocar de sistema.
          </p>
        </div>

        <article className="mt-6 rounded-3xl border-2 border-tech-destaque/40 bg-gradient-to-b from-[#111827] to-[#0B1220] p-5 sm:p-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-tech-destaque/30 bg-tech-destaque/15 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-tech-destaque">
            Ecossistema completo
          </span>
          <h3 className="mt-3 text-2xl font-black text-white">
            Trind<span className="text-tech-destaque">IA</span> completa
          </h3>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
            O gestor comercial administra a operação, com agentes
            especialistas por setor. E há o benefício que só existe no
            conjunto: o conhecimento acumulado pela OricIA alimenta as
            decisões, e a PredicIA avisa antes de o problema virar custo.
            É a operação inteira trabalhando com as três inteligências ao
            mesmo tempo — na mecânica, isso é a TrindIA Mecânica, logo acima, dentro deste ecossistema.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-black uppercase tracking-wider">
            <span className="rounded-full border border-tech-borda px-3 py-1 text-slate-300">Gestor comercial · gestão da operação</span>
            <span className="rounded-full border border-cyan-400/30 px-3 py-1 text-cyan-300">OricIA · conhecimento</span>
            <span className="rounded-full border border-violet-400/30 px-3 py-1 text-violet-300">PredicIA · probabilidade</span>
          </div>
        </article>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <article className="rounded-3xl border border-tech-borda bg-tech-cartao/80 p-5">
            <h3 className="flex items-center gap-2 text-lg font-black text-white">
              <Wrench className="h-5 w-5 text-tech-destaque" />
              Gestor comercial sozinho
            </h3>
            <p className="mt-1 text-[11px] font-black uppercase tracking-widest text-slate-500">
              Administrar o negócio
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Recursos limitados e limite claro: sem IA e sem os agentes
              especialistas. O que ele entrega é organização — as telas dos
              setores da operação, cada pessoa na sua tela, e o trabalho
              andando do início à entrega. Na mecânica, esse gestor se
              chama OficIA e está dentro da TrindIA Mecânica.
            </p>
          </article>

          <article className="rounded-3xl border border-tech-borda bg-tech-cartao/80 p-5">
            <h3 className="flex items-center gap-2 text-lg font-black text-white">
              <BookOpen className="h-5 w-5 text-cyan-400" />
              Oric<span className="text-cyan-400">IA</span> sozinha
            </h3>
            <p className="mt-1 text-[11px] font-black uppercase tracking-widest text-slate-500">
              Conselheira de negócio
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Um conselheiro que aprende com a empresa: documentos, casos e
              decisões viram conhecimento consultável, com as fontes para
              conferir. Ela aconselha com base no que a operação já
              aprendeu — quem decide e executa é a pessoa.
            </p>
          </article>

          <article className="rounded-3xl border border-tech-borda bg-tech-cartao/80 p-5">
            <h3 className="flex items-center gap-2 text-lg font-black text-white">
              <BarChart3 className="h-5 w-5 text-violet-400" />
              Predic<span className="text-violet-400">IA</span> sozinha
            </h3>
            <p className="mt-1 text-[11px] font-black uppercase tracking-widest text-slate-500">
              Antecipar com dados
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Probabilidades e estatística a favor da empresa: organizar
              rotas, usar a previsão do tempo para antecipar o impacto na
              operação, prever revés financeiro com base em dados e fatos.
              Previsão boa pede dado bom — por isso ela mostra a base e a
              confiança de cada previsão.
            </p>
          </article>
        </div>

        <p className="mx-auto mt-4 max-w-2xl text-center text-xs leading-relaxed text-slate-500">
          A empresa começa pelo que precisa hoje e soma os demais quando
          fizer sentido. Condições e implantação são combinadas caso a caso,
          conforme a operação.
        </p>
      </section>
      </div>
      )}

      {/* Caminhos secundários, sem poluir */}
      <div className="mt-8 flex flex-col items-center justify-center gap-2 sm:flex-row">
        {/* 'Seja um parceiro' saiu (regra 2026-12-22): formulário fingia envio. */}
        <button
          type="button"
          onClick={() => onNavigate('instrucoes')}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-tech-borda px-4 py-2.5 text-xs font-black uppercase tracking-wider text-slate-300 transition hover:border-tech-destaque/40 hover:text-white sm:w-auto"
        >
          <Cpu className="h-4 w-4 text-tech-destaque" /> Como usar
        </button>
        {onOpenInstallModal && (
          <button
            type="button"
            onClick={onOpenInstallModal}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-tech-borda px-4 py-2.5 text-xs font-black uppercase tracking-wider text-slate-300 transition hover:border-tech-destaque/40 hover:text-white sm:w-auto"
          >
            <Smartphone className="h-4 w-4 text-tech-destaque" /> Instalar a OficIA no celular
          </button>
        )}
      </div>

      <p className="mt-8 text-center text-[11px] font-mono text-slate-500">
        HENIZA TECH · tech.heniza.com · suporte e parcerias: <strong className="text-tech-destaque">tech@heniza.com</strong>
      </p>
    </div>
  );
}
