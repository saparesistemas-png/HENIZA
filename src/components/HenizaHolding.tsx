import React from 'react';
import { ArrowRight, ArrowLeft, Mail, Cpu, Music, Palette, HeartPulse, GraduationCap } from 'lucide-react';
import { HenizaEmblem, HENIZA_DAUGHTERS, DaughterLogo, HenizaDaughterId } from './HenizaBrand';

/**
 * HENIZA Holding — página principal (heniza.com).
 * Apresenta as cinco filhas Tech, Cult, Art, SANTÉ e EDUCA, cada uma no seu
 * subdomínio. O portal operacional não aparece na vitrine pública: é acesso
 * interno, só do fundador e futuramente da equipe (portal.heniza.com, login).
 */

const PRINCIPLES = [
  {
    num: '01',
    title: 'Ferramentas próprias',
    body: 'Desenvolvemos nossos sistemas e conteúdos para depender menos de terceiros e manter o controle sobre qualidade, dados e evolução.',
  },
  {
    num: '02',
    title: 'Conhecimento conectado',
    body: 'O que uma frente aprende fortalece as outras: a tecnologia alimenta a formação, e a prática devolve conhecimento para o produto.',
  },
  {
    num: '03',
    title: 'Transparência de estágio',
    body: 'Dizemos o que está no ar, o que está em desenvolvimento e quais são os limites de cada entrega. Confiança também é infraestrutura.',
  },
];

export function HoldingHome() {
  // Método só abre no toque do botão. A âncora antiga
  // (#como-construimos, de links/abas anteriores) não abre nada:
  // é removida da URL para a seção nunca nascer solta na fachada.
  const [metodoAberto, setMetodoAberto] = React.useState(false);
  React.useEffect(() => {
    if (window.location.hash === '#como-construimos') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      window.scrollTo({ top: 0 });
    }
  }, []);
  return (
    <div className="mx-auto w-full max-w-6xl overflow-x-clip px-2 py-3 animate-fadeIn sm:px-4 sm:py-6 md:py-8">
      {/* Hero */}
      <section className="flex flex-col gap-8 py-4 sm:py-6">

        <div
          className="relative h-[min(84svh,880px)] min-h-[540px] w-full overflow-hidden rounded-[28px] border border-tech-destaque/30 bg-[radial-gradient(120%_90%_at_50%_0%,#14532d_0%,#0a2e1a_45%,#04120a_100%)] shadow-[0_30px_80px_rgba(0,0,0,0.45)] sm:min-h-[600px]"
          aria-label="H verde grande da HENIZA: Tech e Cult no topo, EDUCA no centro, Art e Santé embaixo"
        >
          {/* Desenhos 3D tecnológicos em transparência no fundo verde */}
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.22]" viewBox="0 0 400 520" preserveAspectRatio="xMidYMid slice" fill="none">
            {/* cubos wireframe 3D */}
            <g stroke="#86efac" strokeWidth="1.2">
              <path d="M42 96l34-18 34 18v38l-34 18-34-18zM42 96l34 18 34-18M76 114v38" />
              <path d="M292 66l28-15 28 15v32l-28 15-28-15zM292 66l28 15 28-15M320 81v32" />
              <path d="M316 404l30-16 30 16v34l-30 16-30-16zM316 404l30 16 30-16M346 420v34" />
              <path d="M30 392l26-14 26 14v30l-26 14-26-14zM30 392l26 14 26-14M56 406v30" />
            </g>
            {/* hexágonos e anéis */}
            <g stroke="#4ade80" strokeWidth="1.1">
              <path d="M200 34l26 15v30l-26 15-26-15V49zM200 52l12 7v14l-12 7-12-7V59z" />
              <circle cx="200" cy="462" r="30" strokeDasharray="5 7" />
              <circle cx="200" cy="462" r="17" />
              <circle cx="58" cy="258" r="24" strokeDasharray="4 6" />
              <circle cx="344" cy="258" r="24" strokeDasharray="4 6" />
            </g>
            {/* circuitos saindo dos cantos do H */}
            <g stroke="#00FF66" strokeWidth="1.5">
              <path d="M0 128h52l20-20h34M400 118h-50l-20-20h-34M0 398h54l20 20h32M400 408h-52l-20 20h-32M0 260h62M400 260h-62" />
            </g>
            <g fill="#00FF66">
              <circle cx="52" cy="128" r="3.5" /><circle cx="350" cy="118" r="3.5" />
              <circle cx="54" cy="398" r="3.5" /><circle cx="348" cy="408" r="3.5" />
              <circle cx="62" cy="260" r="3" /><circle cx="338" cy="260" r="3" />
            </g>
            <circle cx="106" cy="108" r="3" fill="#FACC15" /><circle cx="296" cy="98" r="3" fill="#E879F9" />
            <circle cx="106" cy="418" r="3" fill="#FB923C" /><circle cx="296" cy="428" r="3" fill="#2DD4BF" />
            {/* grade de pontos */}
            <g fill="#bbf7d0" opacity="0.55">
              {Array.from({ length: 9 }).map((_, r) =>
                Array.from({ length: 13 }).map((_, c) => (
                  <circle key={`${r}-${c}`} cx={24 + c * 30} cy={30 + r * 58} r="1.3" />
                )),
              )}
            </g>
          </svg>
          <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[70%] w-[80%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-tech-destaque/15 blur-3xl" />

          {/* H grande tomando a tela: dois pilares e a barra do meio */}
          <div aria-hidden="true" className="absolute inset-0">
            <div className="absolute bottom-[13%] left-[15%] top-[13%] w-[19%] rounded-[22px] border border-emerald-200/35 bg-gradient-to-b from-emerald-300/45 via-emerald-500/40 to-emerald-800/55 shadow-[inset_0_2px_18px_rgba(255,255,255,0.25),inset_-14px_0_24px_rgba(0,0,0,0.35),0_24px_50px_rgba(0,0,0,0.4)] backdrop-blur-[2px]" />
            <div className="absolute bottom-[13%] right-[15%] top-[13%] w-[19%] rounded-[22px] border border-emerald-200/35 bg-gradient-to-b from-emerald-300/45 via-emerald-500/40 to-emerald-800/55 shadow-[inset_0_2px_18px_rgba(255,255,255,0.25),inset_14px_0_24px_rgba(0,0,0,0.35),0_24px_50px_rgba(0,0,0,0.4)] backdrop-blur-[2px]" />
            <div className="absolute left-[15%] right-[15%] top-[41%] h-[18%] rounded-[22px] border border-emerald-200/35 bg-gradient-to-r from-emerald-500/40 via-emerald-300/45 to-emerald-500/40 shadow-[inset_0_2px_18px_rgba(255,255,255,0.25),inset_0_-14px_24px_rgba(0,0,0,0.35),0_24px_50px_rgba(0,0,0,0.4)] backdrop-blur-[2px]" />
            {/* ícones em transparência dentro do H */}
            <Cpu className="absolute left-[25.5%] top-[24%] h-9 w-9 -translate-x-1/2 text-emerald-100/45 sm:h-12 sm:w-12" />
            <Music className="absolute right-[25.5%] top-[24%] h-9 w-9 translate-x-1/2 text-emerald-100/45 sm:h-12 sm:w-12" />
            <Palette className="absolute bottom-[22%] left-[25.5%] h-9 w-9 -translate-x-1/2 text-emerald-100/45 sm:h-12 sm:w-12" />
            <HeartPulse className="absolute bottom-[22%] right-[25.5%] h-9 w-9 translate-x-1/2 text-emerald-100/45 sm:h-12 sm:w-12" />
          </div>

          {/* Nomes clicáveis: cantos e centro, como no esboço */}
          {HENIZA_DAUGHTERS.map((d) => {
            const pos: Record<string, string> = {
              tech: 'left-[15%] top-[4.5%] w-[19%] min-w-[92px] max-w-[220px] -translate-x-[12%] sm:translate-x-0',
              cult: 'right-[15%] top-[4.5%] w-[19%] min-w-[92px] max-w-[220px] translate-x-[12%] sm:translate-x-0',
              art: 'bottom-[4.5%] left-[15%] w-[19%] min-w-[92px] max-w-[220px] -translate-x-[12%] sm:translate-x-0',
              sante: 'bottom-[4.5%] right-[15%] w-[19%] min-w-[92px] max-w-[220px] translate-x-[12%] sm:translate-x-0',
              educa: 'left-1/2 top-1/2 min-w-[132px] -translate-x-1/2 -translate-y-1/2 px-5',
            };
            return (
              <a
                key={d.id}
                href={d.url}
                aria-label={`Entrar na ${d.name} (${d.id}.heniza.com)`}
                className={`absolute ${pos[d.id]} z-10 inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full border border-emerald-100/40 bg-[#04120a]/85 py-3 text-xs font-black tracking-widest text-white shadow-[0_10px_28px_rgba(0,0,0,0.45)] backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:bg-[#0a2e1a]/95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tech-destaque active:scale-90 sm:text-sm ${d.id === 'educa' ? 'hover:-translate-x-1/2 hover:-translate-y-[54%]' : ''}`}
                style={{ boxShadow: `0 0 0 1px ${d.color}66, 0 0 26px ${d.color}44, 0 10px 28px rgba(0,0,0,0.45)` }}
              >
                {d.id === 'educa' && <GraduationCap aria-hidden="true" className="h-4 w-4 shrink-0" style={{ color: d.color }} />}
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full motion-safe:animate-pulse"
                  style={{ backgroundColor: d.color, boxShadow: `0 0 10px ${d.color}` }}
                />
                {d.label.toUpperCase()}
                <span aria-hidden="true" style={{ color: d.color }}>›</span>
              </a>
            );
          })}
          <p className="absolute inset-x-4 bottom-1 text-center text-[9px] uppercase tracking-[0.18em] text-emerald-100/70 sm:text-[11px]">
            Uma identidade · cinco frentes conectadas — toque num sinal para entrar
          </p>
        </div>
        <div className="mx-auto w-full max-w-3xl text-center">
          <p className="flex items-center justify-center gap-2.5 text-[11px] font-black uppercase tracking-[0.28em] text-tech-destaque">
            <span className="h-px w-8 bg-tech-destaque shadow-[0_0_10px_rgba(0,255,102,0.8)]" />
            HENIZA Holding
          </p>
          <h1 className="mt-4 font-display text-5xl font-black leading-[0.98] tracking-tight text-white sm:text-6xl lg:text-7xl">
            Conectar para{' '}
            <span className="text-tech-destaque drop-shadow-[0_0_30px_rgba(0,255,102,0.5)]">Transformar</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
            A <strong className="text-white">HENIZA</strong> é uma holding brasileira em estruturação que reúne{' '}
            <strong className="text-white">tecnologia, cultura, arte, saúde e educação</strong> sob uma mesma
            identidade. Cada empresa do grupo desenvolve soluções próprias, conectadas por conhecimento, método e
            responsabilidade.
          </p>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
            Estamos construindo esse ecossistema passo a passo: produtos, conteúdos e ferramentas criados dentro de
            casa, com transparência sobre o que já está no ar e o que ainda está em desenvolvimento.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setMetodoAberto((aberto) => !aberto)}
              aria-expanded={metodoAberto}
              aria-controls="como-construimos"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-tech-destaque px-5 py-3 text-sm font-black text-black shadow-[0_0_28px_rgba(0,255,102,0.3)] transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-95"
            >
              Como construímos{' '}
              <ArrowRight className={`h-4 w-4 transition-transform duration-300 ${metodoAberto ? 'rotate-90' : ''}`} />
            </button>
          </div>
      {/* Método — dentro do botão “Como construímos”, fechado por padrão */}
      {metodoAberto && (
      <section id="como-construimos" aria-label="Método HENIZA" className="mt-6 text-left animate-fadeIn">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.26em] text-tech-destaque">Método HENIZA</p>
            <h2 className="mt-2 font-display text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl">
              Construir com
              <br />
              responsabilidade.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-slate-400">
            Sem pressa e sem fachada: cada frente nasce de uma necessidade real, ganha ferramenta própria e só é
            apresentada como pronta quando pode ser conferida.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {PRINCIPLES.map((p) => (
            <article key={p.num} className="rounded-3xl border border-tech-borda bg-tech-cartao/70 p-6">
              <span className="font-mono text-xs font-black tracking-[0.18em] text-tech-destaque">{p.num}</span>
              <h3 className="mt-3 font-display text-lg font-black text-white">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{p.body}</p>
            </article>
          ))}
        </div>
      </section>
      )}
        </div>
      </section>

      {/* Contato da Holding */}
      <section aria-label="Contato da HENIZA Holding" className="py-8">
        <div className="rounded-3xl border border-tech-destaque/30 bg-gradient-to-br from-[#101b13] to-[#050a07] p-6 text-center sm:p-8">
          <p className="text-[11px] font-black uppercase tracking-[0.26em] text-tech-destaque">Contato</p>
          <h2 className="mt-2 font-display text-2xl font-black text-white sm:text-3xl">Falar com a HENIZA Holding</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-400">
            Para entrar numa frente, toque num sinal no topo. Para falar com a Holding, escreva para:
          </p>
          <a href="mailto:contato@heniza.com" className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-tech-destaque px-5 py-3 text-sm font-black text-black shadow-[0_0_28px_rgba(0,255,102,0.3)] transition hover:-translate-y-0.5">
            <Mail className="h-4 w-4" /> contato@heniza.com
          </a>
        </div>
      </section>
    </div>
  );
}

const DAUGHTER_PAGES: Record<'cult' | 'art' | 'sante', { lead: string; sections: { title: string; body: React.ReactNode }[]; cta: string }> = {
  cult: {
    lead: 'Produtora · Gravadora. Música e livros que ficam.',
    sections: [
      {
        title: 'O que fazemos',
        body: 'Criamos e registramos arte sonora e literária: álbuns publicados no Spotify e livros na Amazon. O Sonora, nosso estúdio de música com IA, está em desenvolvimento e ainda não publica nas plataformas. Do estúdio ao ouvinte. Da página ao leitor.',
      },
    ],
    cta: 'Falar com a Cult',
  },
  art: {
    lead: 'Em desenvolvimento. Artesanatos e correlatos. Peças com história, técnica e presença.',
    sections: [
      {
        title: 'O que oferecemos',
        body: 'Selecionamos e desenvolvemos objetos artesanais e correlatos com rigor de qualidade. Cada peça carrega intenção, matéria e tempo.',
      },
      { title: 'Em desenvolvimento', body: 'A HENIZA Art está em desenvolvimento. Catálogo e coleções serão anunciados quando estiverem prontos.' },
    ],
    cta: 'Falar com a Art',
  },
  sante: {
    lead: 'Ficha, agenda, contrato e página própria para a sua clínica ou consultório — num sistema só.',
    sections: [],
    cta: 'Falar com a HENIZA Santé',
  },
};

/** Página de uma filha (Cult, Art ou SANTÉ) no seu subdomínio. */
export function DaughterPage({ id }: { id: 'cult' | 'art' | 'sante' }) {
  const daughter = HENIZA_DAUGHTERS.find((d) => d.id === id)!;
  const page = DAUGHTER_PAGES[id];
  if (id === 'sante') return <SantePage color={daughter.color} email={daughter.email} />;
  return (
    <div className="max-w-3xl mx-auto overflow-x-clip py-6 sm:py-10 px-2 sm:px-4 animate-fadeIn space-y-8">
      <a href="https://www.heniza.com" className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-slate-400 hover:text-white transition">
        <ArrowLeft className="w-3.5 h-3.5" /> HENIZA Holding
      </a>

      <section className="relative">
        <div
          className="absolute -top-10 left-0 w-72 h-72 rounded-full blur-3xl pointer-events-none -z-10"
          style={{ backgroundColor: `${daughter.color}22` }}
        />
        <DaughterLogo id={id} size={56} />
        <h1 className="mt-5 text-4xl sm:text-5xl font-black tracking-tight text-white font-display">{daughter.headline}</h1>
        <p className="mt-3 text-base sm:text-lg text-slate-300 max-w-xl">{page.lead}</p>
        <p className="mt-2 text-[10px] font-mono uppercase tracking-widest" style={{ color: daughter.color }}>
          {daughter.name} • filha da HENIZA Holding • <span className="normal-case">{id === 'art' ? 'Art' : id}.heniza.com</span>
        </p>
      </section>

      {page.sections.map((s) => (
        <section key={s.title} className="border-t border-tech-borda pt-6">
          <h2 className="text-xl font-black text-white font-display">{s.title}</h2>
          <p className="mt-2 text-sm sm:text-base text-slate-300 leading-relaxed">{s.body}</p>
        </section>
      ))}

      {id === 'cult' && <CultCatalog color={daughter.color} />}
      {id === 'art' && <ArtCourses color={daughter.color} />}

      <a
        href={`mailto:${daughter.email}`}
        className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-black text-black transition hover:opacity-90"
        style={{ backgroundColor: daughter.color, boxShadow: `0 0 24px ${daughter.color}66` }}
      >
        <Mail className="w-4 h-4" /> {page.cta} — {daughter.email}
      </a>
    </div>
  );
}

/**
 * Foto da fachada/portas da Santé. As imagens vivem em
 * public/home/sante-*.svg (JPEG embutido) e o build publica o
 * .jpg de verdade. Se a foto falhar, fica o fundo verde/dourado
 * com o H — nunca um buraco quebrado na tela.
 */
function SanteFoto({ src, alt, className }: { src: string; alt: string; className: string }) {
  const [falhou, setFalhou] = React.useState(false);
  if (falhou) {
    return (
      <div
        aria-hidden="true"
        className={`grid place-items-center ${className}`}
        style={{
          background:
            'radial-gradient(circle at 50% 38%, rgba(0,255,102,0.28), transparent 58%), linear-gradient(150deg,#123524,#060907 72%)',
        }}
      >
        <HenizaEmblem size={84} />
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" onError={() => setFalhou(true)} className={className} />;
}


/**
 * Demonstração tocável (Tael, 27/12/2026): passo a passo no início
 * da apresentação em Sistemas — cliente agenda, sistema envia as
 * fichas, profissional recebe antes, atendimento. Dados fictícios
 * rotulados como exemplo, nada é enviado de verdade e sem promessa
 * de WhatsApp automático (avisos são por e-mail).
 */
function SanteDemo({ color }: { color: string }) {
  const passos = [
    {
      titulo: '1. A cliente agenda pelo celular',
      texto: 'Ela abre a página da clínica, escolhe o serviço e um horário livre. Horário livre já nasce confirmado, sem a profissional precisar confirmar nada.',
      foto: '/home/sante-clinica.jpg',
      alt: 'Recepção de clínica moderna em verde e dourado',
      cartao: ['Clínica Exemplo', 'Avaliação — amanhã, 10h', '✅ Horário confirmado'],
    },
    {
      titulo: '2. O sistema envia as fichas necessárias',
      texto: 'Logo depois do agendamento, a cliente recebe o link da ficha da especialidade — anamnese, contrato e consentimento — para preencher em casa, com calma, e assinar com o dedo.',
      foto: '/home/sante-cursos.jpg',
      alt: 'Profissional estudando com caderno e tablet',
      cartao: ['Ficha de anamnese (exemplo)', 'Saúde, medicamentos, alergias', '✍️ Assinatura no celular'],
    },
    {
      titulo: '3. A profissional recebe tudo antes',
      texto: 'A ficha preenchida e o agendamento chegam na área da profissional, com aviso por e-mail. Ela lê antes, já sabe o que esperar e nada fica para a recepção.',
      foto: '/home/sante-sistemas.jpg',
      alt: 'Profissional organizando o dia no computador',
      cartao: ['Área da profissional (exemplo)', 'Maria Exemplo — ficha recebida ✓', 'Amanhã, 10h · Avaliação'],
    },
    {
      titulo: '4. Atendimento sem papelada',
      texto: 'A cliente chega, a profissional já tem ficha, contrato e histórico na mão e só atende. Depois, registra a sessão e o próximo retorno na mesma área.',
      foto: '/home/sante-clinica.jpg',
      alt: 'Recepção de clínica moderna em verde e dourado',
      cartao: ['Atendimento (exemplo)', 'Ficha lida antes ✓', 'Sessão registrada no histórico'],
    },
  ];
  const [passo, setPasso] = React.useState(0);
  const atual = passos[passo];
  return (
    <section aria-label="Demonstração: como funciona, passo a passo" className="overflow-hidden rounded-3xl border" style={{ borderColor: 'rgba(212,175,55,0.55)', background: 'linear-gradient(160deg, rgba(0,255,102,0.10), rgba(6,9,7,0.92) 62%)' }}>
      <div className="p-4 sm:p-6">
        <p className="text-[10px] font-mono uppercase tracking-widest" style={{ color }}>Demonstração interativa · dados fictícios de exemplo</p>
        <h2 className="mt-2 text-2xl font-black text-white font-display">Como funciona, passo a passo</h2>
        <p className="mt-1 text-sm text-slate-300">Toque em Próximo e veja a jornada inteira. Nada aqui envia de verdade.</p>
      </div>
      <SanteFoto src={atual.foto} alt={atual.alt} className="h-44 w-full object-cover sm:h-56" />
      <div className="p-4 sm:p-6">
        <div className="mx-auto max-w-sm rounded-2xl border border-white/15 bg-black/50 p-4" aria-label="Tela de exemplo">
          <p className="text-[10px] font-mono uppercase tracking-widest" style={{ color }}>Exemplo</p>
          <p className="mt-1 font-black text-white">{atual.cartao[0]}</p>
          <p className="mt-1 text-sm text-slate-300">{atual.cartao[1]}</p>
          <p className="mt-2 inline-block rounded-full px-3 py-1 text-xs font-black text-black" style={{ backgroundColor: '#00FF66' }}>{atual.cartao[2]}</p>
        </div>
        <h3 className="mt-5 text-xl font-black text-white font-display">{atual.titulo}</h3>
        <p className="mt-2 text-sm sm:text-base leading-relaxed text-slate-300">{atual.texto}</p>
        <div className="mt-4 flex items-center justify-center gap-2" role="group" aria-label="Passos da demonstração">
          {passos.map((p, i) => (
            <button key={p.titulo} type="button" aria-label={`Ir para o passo ${i + 1}`} aria-current={i === passo}
              onClick={() => setPasso(i)}
              className="h-3 rounded-full transition-all"
              style={{ width: i === passo ? 28 : 12, backgroundColor: i === passo ? '#00FF66' : 'rgba(255,255,255,0.35)' }} />
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button type="button" disabled={passo === 0} onClick={() => setPasso(passo - 1)}
            className="min-h-12 rounded-full border px-4 py-3 text-sm font-black text-white transition disabled:opacity-35"
            style={{ borderColor: 'rgba(212,175,55,0.7)' }}>
            ← Anterior
          </button>
          {passo < passos.length - 1 ? (
            <button type="button" onClick={() => setPasso(passo + 1)}
              className="min-h-12 rounded-full px-4 py-3 text-sm font-black text-black transition hover:-translate-y-0.5"
              style={{ backgroundColor: '#00FF66', boxShadow: '0 0 24px rgba(0,255,102,0.35)' }}>
              Próximo passo →
            </button>
          ) : (
            <a href="https://sante.heniza.com/cadastrar"
              className="inline-flex min-h-12 items-center justify-center rounded-full px-4 py-3 text-center text-sm font-black text-black transition hover:-translate-y-0.5"
              style={{ backgroundColor: '#00FF66', boxShadow: '0 0 24px rgba(0,255,102,0.35)' }}>
              Quero esse sistema na minha clínica
            </a>
          )}
        </div>
        <p className="mt-3 text-center text-xs text-slate-400">Passo {passo + 1} de {passos.length} · avisos automáticos por e-mail</p>
      </div>
    </section>
  );
}

/**
 * HENIZA Santé (Tael, 27/12/2026): a tela inicial é a fachada de
 * entrada — bonita, limpa e apresentável, só com as portas.
 * Clicou em Sistemas, abre a tela de Sistemas (Santé Clínica em
 * Estéticas, Agenda Beleza em Beleza, categorias, preço e
 * cadastro). Clicou em Cursos, abre a tela de Cursos (base +
 * trilhas, lista de espera até revisor real nomeado). Nada de
 * conteúdo de Sistemas/Cursos solto na fachada.
 */
function SantePage({ color, email }: { color: string; email: string }) {
  const [tela, setTela] = React.useState<'fachada' | 'sistemas' | 'cursos'>('fachada');
  const abrir = (t: 'fachada' | 'sistemas' | 'cursos') => {
    setTela(t);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
  };
  if (tela === 'sistemas') {
    return (
      <div className="max-w-3xl mx-auto overflow-x-clip py-6 sm:py-10 px-2 sm:px-4 animate-fadeIn space-y-8">
        <button type="button" onClick={() => abrir('fachada')} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-slate-300 hover:text-white">
          <ArrowLeft className="w-4 h-4" /> Voltar para a entrada da Santé
        </button>
        <section>
          <p className="text-[10px] font-mono uppercase tracking-widest" style={{ color }}>HENIZA Santé • Sistemas</p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight text-white font-display">Sistema para clínicas e consultórios</h1>
          <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
            Ficha por profissão preenchida antes do atendimento, agenda com horário livre já confirmado e
            avisos por e-mail, contrato e consentimento, página própria sante.heniza.com/seu-nome com sua
            logomarca e seus dados, área isolada com sua senha e presença no catálogo HENIZA Santé.
          </p>
        </section>
        <SanteDemo color={color} />
        <SantePreco color={color} />
        <SanteProfissoes color={color} />
        <p className="text-sm text-slate-400">
          Dúvidas e suporte: <a href={`mailto:${email}`} className="font-bold text-slate-200 hover:text-white">{email}</a>
          {' · '}<a href="https://www.heniza.com" className="font-bold text-slate-200 hover:text-white">HENIZA Holding</a>
        </p>
      </div>
    );
  }
  if (tela === 'cursos') {
    return (
      <div className="max-w-3xl mx-auto overflow-x-clip py-6 sm:py-10 px-2 sm:px-4 animate-fadeIn space-y-8">
        <button type="button" onClick={() => abrir('fachada')} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-slate-300 hover:text-white">
          <ArrowLeft className="w-4 h-4" /> Voltar para a entrada da Santé
        </button>
        <section>
          <p className="text-[10px] font-mono uppercase tracking-widest" style={{ color }}>HENIZA Santé • Cursos</p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight text-white font-display">Cursos da Santé</h1>
        </section>
        <SanteCourse color={color} />
        <p className="text-sm text-slate-400">
          Dúvidas: <a href={`mailto:${email}`} className="font-bold text-slate-200 hover:text-white">{email}</a>
          {' · '}<a href="https://www.heniza.com" className="font-bold text-slate-200 hover:text-white">HENIZA Holding</a>
        </p>
      </div>
    );
  }
  return (
    <div className="relative max-w-3xl mx-auto overflow-x-clip py-5 sm:py-8 px-2 sm:px-4 animate-fadeIn">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-80 w-[34rem] max-w-none -translate-x-1/2 rounded-full blur-3xl"
        style={{ background: 'radial-gradient(closest-side, rgba(0,255,102,0.20), rgba(212,175,55,0.10), transparent)' }}
      />
      <a href="https://www.heniza.com" className="inline-flex min-h-11 items-center gap-1.5 text-xs font-mono font-bold text-slate-400 hover:text-white transition">
        <ArrowLeft className="w-3.5 h-3.5" /> HENIZA Holding
      </a>
      <section className="relative mt-3 overflow-hidden rounded-[2rem] border text-center shadow-[0_30px_80px_rgba(0,0,0,0.55)]" style={{ borderColor: 'rgba(212,175,55,0.45)', background: 'linear-gradient(180deg,#0C1A11,#060907)' }}>
        <div className="relative">
          <SanteFoto
            src="/home/sante-clinica.jpg"
            alt="Recepção de clínica moderna em verde e dourado, com plantas e luz natural"
            className="h-60 w-full object-cover sm:h-80"
          />
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#08130C] via-[#08130C]/55 to-transparent" />
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/35 to-transparent" />
        </div>
        <div className="relative px-5 pb-7 sm:px-8">
          <div className="mx-auto -mt-14 grid h-28 w-28 place-items-center rounded-full border-2 bg-[#060907] shadow-[0_0_36px_rgba(0,255,102,0.35)]" style={{ borderColor: 'rgba(212,175,55,0.75)' }}>
            <HenizaEmblem size={92} />
          </div>
          <p className="notranslate mt-4 font-display text-2xl font-black tracking-[0.08em] text-white" translate="no">
            HENIZA <span style={{ color: '#00FF66', textShadow: '0 0 18px rgba(0,255,102,0.55)' }}>SANTÉ</span>
          </p>
          <div aria-hidden="true" className="mx-auto mt-3 h-px w-24" style={{ background: 'linear-gradient(90deg,transparent,#D4AF37,transparent)' }} />
          <h1 className="mt-4 text-4xl sm:text-5xl font-black tracking-tight text-white font-display">Sistema para clínicas e consultórios</h1>
          <p className="mx-auto mt-3 max-w-xl text-base sm:text-lg text-slate-200">
            Ficha, agenda, contrato e página própria para a sua clínica ou consultório — num sistema só.
          </p>
        </div>
      </section>
      <nav aria-label="Entradas da HENIZA Santé" className="mx-auto mt-5 grid max-w-2xl gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => abrir('sistemas')}
          className="group overflow-hidden rounded-3xl border-2 bg-[#0C130F] text-left transition hover:-translate-y-0.5"
          style={{ borderColor: 'rgba(0,255,102,0.65)', boxShadow: '0 18px 44px rgba(0,0,0,0.45), 0 0 26px rgba(0,255,102,0.18)' }}
        >
          <SanteFoto
            src="/home/sante-sistemas.jpg"
            alt="Profissional de saúde organizando o dia no computador, em consultório verde e dourado"
            className="h-36 w-full object-cover sm:h-40"
          />
          <span className="block px-5 py-4">
            <span className="flex items-center justify-between gap-3">
              <span className="text-2xl font-black font-display text-white">Sistemas</span>
              <ArrowRight className="h-6 w-6 shrink-0 transition group-hover:translate-x-1" style={{ color: '#00FF66' }} />
            </span>
            <span className="mt-1 block text-sm font-bold text-slate-300">Para clínicas e consultórios: ficha, agenda e página própria</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => abrir('cursos')}
          className="group overflow-hidden rounded-3xl border-2 bg-[#0C130F] text-left transition hover:-translate-y-0.5"
          style={{ borderColor: 'rgba(212,175,55,0.65)', boxShadow: '0 18px 44px rgba(0,0,0,0.45), 0 0 26px rgba(212,175,55,0.16)' }}
        >
          <SanteFoto
            src="/home/sante-cursos.jpg"
            alt="Profissional de saúde estudando com caderno e tablet, em ambiente verde e dourado"
            className="h-36 w-full object-cover sm:h-40"
          />
          <span className="block px-5 py-4">
            <span className="flex items-center justify-between gap-3">
              <span className="text-2xl font-black font-display text-white">Cursos</span>
              <ArrowRight className="h-6 w-6 shrink-0 transition group-hover:translate-x-1" style={{ color: '#D4AF37' }} />
            </span>
            <span className="mt-1 block text-sm font-bold text-slate-300">Base + trilhas por profissão, na HENIZA EDUCA</span>
          </span>
        </button>
        <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
          <a href="https://sante.heniza.com/cadastrar" className="inline-flex min-h-12 items-center justify-center rounded-full px-5 py-3 text-center text-sm font-black text-black transition hover:-translate-y-0.5" style={{ backgroundColor: '#00FF66', boxShadow: '0 0 24px rgba(0,255,102,0.35)' }}>
            Quero entrar / cadastrar minha clínica
          </a>
          <a href="https://sante.heniza.com/catalogo" className="inline-flex min-h-12 items-center justify-center rounded-full border px-5 py-3 text-center text-sm font-black text-white transition hover:-translate-y-0.5" style={{ borderColor: 'rgba(212,175,55,0.7)' }}>
            Ver catálogo
          </a>
        </div>
      </nav>
      <p className="mt-8 text-center text-sm text-slate-400">
        <a href={`mailto:${email}`} className="font-bold text-slate-200 hover:text-white">{email}</a>
        <span className="mt-1 block text-[10px] font-mono uppercase tracking-widest" style={{ color }}>filha da HENIZA Holding • sante.heniza.com</span>
      </p>
    </div>
  );
}

function SantePreco({ color }: { color: string }) {
  return (
    <div className="rounded-2xl border-2 bg-tech-cartao/80 p-5" style={{ borderColor: `${color}99` }}>
      <p className="text-[10px] font-mono uppercase tracking-widest" style={{ color }}>Preço — sem taxa de instalação</p>
      <p className="mt-2 text-2xl font-black text-white font-display">R$ 49/mês <span className="text-base font-bold text-slate-300">nos 3 primeiros meses, depois R$ 99/mês</span></p>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
        Ou anual com 25% de desconto: <strong className="text-white">R$ 891 em 3x de R$ 297</strong>, vale 12 meses.
        Pix ou cartão, os dois com cobrança automática. Sem fidelidade no mensal: cancele pelo contato@heniza.com.
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <a href="https://sante.heniza.com/cadastrar" className="inline-flex min-h-12 items-center justify-center rounded-full px-5 py-3 text-center text-sm font-black text-black" style={{ backgroundColor: color }}>
          Quero entrar / cadastrar minha clínica
        </a>
        <a href="https://sante.heniza.com/catalogo" className="inline-flex min-h-12 items-center justify-center rounded-full border px-5 py-3 text-center text-sm font-black text-white" style={{ borderColor: `${color}99` }}>
          Ver catálogo
        </a>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-slate-400">
        Dúvidas e suporte: contato@heniza.com. A chave pix@heniza.com é somente a chave Pix do pagamento.
      </p>
    </div>
  );
}


/**
 * Cursos da HENIZA Art na EDUCA: pintura, fotografia, bordado e
 * crochê, cursos livres em reconstrução (Onda 0) com prova final.
 * Catálogo de peças continua em desenvolvimento, sem peça inventada.
 */
function ArtCourses({ color }: { color: string }) {
  const courses = [
    {
      title: 'Curso de pintura',
      name: 'Pintura Art — do olhar à obra',
      slug: 'pintura-art-do-olhar-a-obra',
      text: 'Curso livre em reconstrução na HENIZA EDUCA: olhar e desenho, materiais baratos e segurança, cor, luz e valor, composição, pincelada, aquarela, acrílica, óleo, paisagem, natureza-morta, retrato, fotografia da obra, precificação, venda, exposição e direitos.',
    },
    {
      title: 'Curso de fotografia',
      name: 'Fotografia Art — do olhar ao portfólio',
      slug: 'fotografia-art-do-olhar-ao-portfolio',
      text: 'Curso livre em reconstrução na HENIZA EDUCA: olhar e composição, luz, celular e câmera, exposição e foco, retrato, rua e documental, foto de produto para oficina e artesanato, edição honesta, cor, narrativa, portfólio, direitos de imagem, precificação e venda.',
    },
    {
      title: 'Curso de bordado',
      name: 'Bordado Art — do risco à peça',
      slug: 'bordado-art-do-risco-a-peca',
      text: 'Curso livre em reconstrução na HENIZA EDUCA: materiais, risco e desenho, pontos essenciais, bordado livre, ponto cruz, cor e linha, acabamento, peças vendáveis, fotografia da peça, precificação, encomenda e direitos.',
    },
    {
      title: 'Curso de crochê',
      name: 'Crochê Art — do fio à peça',
      slug: 'croche-art-do-fio-a-peca',
      text: 'Curso livre em reconstrução na HENIZA EDUCA: materiais, fios e agulhas, correntinha e pontos base, leitura de receita e gráfico, aumentos e diminuições, peças planas e circulares, amigurumi, acabamento, precificação, encomenda e fotografia da peça.',
    },
  ];
  return (
    <section className="border-t border-tech-borda pt-6">
      <h2 className="text-xl font-black text-white font-display">Cursos da Art na EDUCA</h2>
      {courses.map((c) => (
        <div
          key={c.name}
          className="mt-3 rounded-2xl border-2 bg-tech-cartao/80 p-5"
          style={{ borderColor: `${color}66` }}
        >
          <p className="text-base font-black text-white font-display">
            {c.title} <span style={{ color }}>Art</span>
          </p>
          <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
            {c.name}: {c.text} Prova final e certificado de conclusão — curso livre, sem diploma.
            Em reconstrução para o padrão HENIZA (cena 3D, esquemático, apostila desenhada e
            didática aprofundada); introdução gratuita aberta e acesso de aluno mantido.
          </p>
          <p className="mt-3 text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
            HENIZA EDUCA • trilha Art • 🏗️ em reconstrução
          </p>
          <a
            href={`https://educa.heniza.com/introducoes/${c.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-black text-black"
            style={{ backgroundColor: color }}
          >
            Ver introdução gratuita — educa.heniza.com
          </a>
        </div>
      ))}
    </section>
  );
}

/**
 * Uma plataforma para cada profissão, na mesma base da Santé Clínica —
 * ficha/anamnese preenchida antes do atendimento, agenda com
 * horário livre já confirmado, documentos/consentimento, histórico
 * e agente de dúvidas sem diagnosticar — com a ficha própria de
 * cada profissão. À venda: R$ 49/mês nos 3 primeiros meses, depois
 * R$ 99/mês. Cada clínica/profissional sobe a própria
 * logomarca e os próprios dados e ganha sante.heniza.com/<nome>,
 * com agenda e fichas só dela (pedido do Tael em 27/12/2026).
 */
function SanteProfissoes({ color }: { color: string }) {
  const platforms = [
    {
      name: 'Santé Clínica', category: 'Estéticas', specialties: ['Facial', 'Corporal', 'Pós-operatório', 'Criolipólise'], ficha: 'facial', agenda: '1',
      group: 'Estética e beleza',
      who: 'Para clínicas e estéticas.',
      body: 'Santé Clínica: o sistema para clínicas e consultórios de estética — anamnese e documentos, agenda, boneco 3D e agente de estética, tudo um só.',
    },
    {
      name: 'Agenda Beleza', category: 'Beleza', specialties: ['Cabeleireiros', 'Manicures', 'Pedicures', 'Barbearias', 'Sobrancelha e maquiagem'], ficha: 'beleza', agenda: 'beleza',
      group: 'Estética e beleza',
      who: 'Para cabeleireiros, manicures, barbearias e afins.',
      body: 'Agenda Beleza: somente agenda, sem anamnese, para cabeleireiros, manicures, barbearias e afins.',
    },
    {
      name: 'Santé Médicos', category: 'Médicos', specialties: ['Clínica geral', 'Pediatria', 'Ginecologia', 'Cardiologia', 'Dermatologia', 'Ortopedia'], ficha: 'medicos', agenda: 'medicos',
      group: 'Consultório e clínica',
      who: 'Para consultórios médicos.',
      body: 'Anamnese pré-consulta preenchida antes: queixa, medicamentos, alergias, doenças, cirurgias e foto de exames. Chega e só atende, sem ficha na recepção.',
    },
    {
      name: 'Santé Odonto', category: 'Dentistas', specialties: ['Clínica geral odontológica', 'Ortodontia', 'Implantes', 'Endodontia', 'Odontopediatria', 'Prótese'], ficha: 'odonto', agenda: 'odonto',
      group: 'Consultório e clínica',
      who: 'Para dentistas e clínicas odontológicas.',
      body: 'Anamnese odontológica antes: dor, sangramento, anticoagulante, alergia a anestésico, diabetes, gestação e tratamentos anteriores, com consentimento e histórico.',
    },
    {
      name: 'Santé Psicologia', category: 'Psicologia', specialties: ['Adultos', 'Crianças e adolescentes', 'Casais e família', 'Avaliação psicológica'], ficha: 'psicologia', agenda: 'psicologia',
      group: 'Saúde mental e reabilitação',
      who: 'Para psicólogos.',
      body: 'Ficha inicial de acolhimento, agenda de sessões, contrato terapêutico e histórico de presença, com sigilo. Agente só para dúvidas administrativas, sem terapia nem diagnóstico.',
    },
    {
      name: 'Santé Fisioterapia', category: 'Fisioterapia', specialties: ['Ortopédica', 'Neurológica', 'Respiratória', 'Pélvica', 'Esportiva'], ficha: 'fisioterapia', agenda: 'fisioterapia',
      group: 'Saúde mental e reabilitação',
      who: 'Para fisioterapeutas.',
      body: 'Anamnese da dor e da limitação, cirurgias e foto de exames antes da primeira sessão, agenda de sessões e histórico de evolução.',
    },
    {
      name: 'Santé Nutrição', category: 'Nutrição', specialties: ['Nutrição clínica', 'Nutrição esportiva', 'Materno-infantil', 'Restrições alimentares'], ficha: 'nutricao', agenda: 'nutricao',
      group: 'Corpo e bem-estar',
      who: 'Para nutricionistas.',
      body: 'Anamnese alimentar, rotina, alergias e restrições, medicamentos e foto de exames antes da consulta, agenda de retornos e histórico.',
    },
    {
      name: 'Santé Terapias', category: 'Terapias', specialties: ['Massoterapia', 'Acupuntura', 'Quiropraxia', 'Drenagem', 'Reflexologia'], ficha: 'terapias', agenda: 'terapias',
      group: 'Corpo e bem-estar',
      who: 'Para terapeutas, massoterapeutas, acupuntura e quiropraxia.',
      body: 'Ficha de contraindicações, áreas de atenção, gestação e medicamentos antes da sessão, agenda, consentimento e histórico.',
    },
    {
      name: 'Santé Fonoaudiologia', category: 'Fonoaudiologia', specialties: ['Voz', 'Fala e linguagem', 'Audição', 'Deglutição', 'Motricidade orofacial'], ficha: 'fonoaudiologia', agenda: 'fonoaudiologia',
      group: 'Saúde mental e reabilitação',
      who: 'Para fonoaudiólogos.',
      body: 'Ficha de voz, fala, audição e deglutição, foto de exames e dados do responsável quando é menor, agenda e histórico de evolução.',
    },
    {
      name: 'Santé Terapia Ocupacional', category: 'Terapia ocupacional', specialties: ['Infantil', 'Adulto', 'Idoso', 'Reabilitação física', 'Saúde mental'], ficha: 'terapia-ocupacional', agenda: 'terapia-ocupacional',
      group: 'Saúde mental e reabilitação',
      who: 'Para terapeutas ocupacionais.',
      body: 'Ficha de rotina e autonomia, dados do responsável, agenda de sessões e histórico das metas de cada atendimento.',
    },
    {
      name: 'Santé Podologia', category: 'Podologia', specialties: ['Unhas', 'Calosidades', 'Pé diabético', 'Podologia preventiva'], ficha: 'podologia', agenda: 'podologia',
      group: 'Corpo e bem-estar',
      who: 'Para podólogos.',
      body: 'Ficha com diabetes, circulação, anticoagulante e alergias, foto do pé opcional antes, agenda, consentimento e histórico.',
    },
    {
      name: 'Santé Personal', category: 'Personal', specialties: ['Musculação', 'Pilates', 'Treino funcional', 'Corrida', 'Treino para idosos'], ficha: 'personal', agenda: 'personal',
      group: 'Corpo e bem-estar',
      who: 'Para personal trainers, pilates e educadores físicos.',
      body: 'Ficha de prontidão para o exercício, lesões e medicamentos antes do primeiro treino, agenda de treinos e histórico de evolução, sem promessa de resultado.',
    },
  ];
  const [category, setCategory] = React.useState(platforms[0].category);
  const [specialty, setSpecialty] = React.useState(platforms[0].specialties[0]);
  const current = platforms.find((p) => p.category === category) ?? platforms[0];
  return (
    <section className="border-t border-tech-borda pt-6">
      <h2 className="text-xl font-black text-white font-display">Sistemas por categoria</h2>
      <p className="mt-2 text-sm sm:text-base text-slate-300 leading-relaxed">
        Sistema para clínicas e consultórios, com ficha e agenda por profissão: a pessoa preenche a ficha antes, agenda o horário livre já confirmado e o profissional só atende.
      </p>
      <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
        Toque numa categoria — dentistas, médicos, estéticas e as demais — e dentro dela escolha a especialidade.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Categorias">
        {platforms.map((p) => (
          <button
            key={p.category}
            type="button"
            aria-pressed={category === p.category}
            onClick={() => { setCategory(p.category); setSpecialty(p.specialties[0]); }}
            className="min-h-11 rounded-full border px-3 py-2 text-sm font-black transition"
            style={category === p.category
              ? { backgroundColor: color, borderColor: color, color: '#000' }
              : { borderColor: `${color}99`, color: '#fff' }}
          >
            {p.category}
          </button>
        ))}
      </div>
      <div
        className="mt-4 rounded-2xl border-2 bg-tech-cartao/80 p-5"
        style={{ borderColor: `${color}66` }}
      >
        <p className="text-base font-black text-white font-display">{current.name}</p>
        <p className="mt-1 text-sm font-bold" style={{ color }}>{current.who}</p>
        <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">{current.body}</p>
        {current.category === 'Estéticas' && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              { title: 'Anamnese e documentos', body: 'Fichas facial, corporal, pós-operatório e criolipólise, contrato, consentimento e histórico da cliente.' },
              { title: 'Agenda', body: 'Cliente agenda pelo link e o horário livre já entra confirmado, com aviso e lembrete automáticos por e-mail.' },
              { title: 'Boneco 3D', body: 'Avaliação pós-atendimento com regiões clicáveis, girando para todos os lados.' },
              { title: 'Agente de estética', body: 'Responde dúvidas num campo só, sem diagnosticar nem prometer resultado; a profissional aprova, ajusta ou recusa.' },
            ].map((part) => (
              <div key={part.title} className="rounded-xl border border-tech-borda bg-tech-fundo/60 p-4">
                <p className="text-sm font-black text-white font-display">{part.title}</p>
                <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">{part.body}</p>
              </div>
            ))}
          </div>
        )}
        {current.category === 'Beleza' && (
          <p className="mt-3 text-sm text-slate-300 leading-relaxed">
            Agenda Beleza é só agenda — sem anamnese — para cabeleireiros, manicures, barbearias e afins:
            a cliente agenda pelo link, o horário livre já entra confirmado e o aviso e o lembrete vão automáticos por e-mail.
          </p>
        )}
        <p className="mt-4 text-sm font-black text-white font-display">Especialidades</p>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Especialidades">
          {current.specialties.map((sp) => (
            <button
              key={sp}
              type="button"
              aria-pressed={specialty === sp}
              onClick={() => setSpecialty(sp)}
              className="min-h-11 rounded-full border px-3 py-2 text-xs font-bold transition"
              style={specialty === sp
                ? { backgroundColor: color, borderColor: color, color: '#000' }
                : { borderColor: `${color}99`, color: '#fff' }}
            >
              {sp}
            </button>
          ))}
        </div>
        <p className="mt-3 text-sm text-slate-300 leading-relaxed">
          A ficha e a agenda são as da categoria escolhida; a especialidade entra no seu cadastro e no catálogo.
        </p>
        <p className="mt-3 flex flex-wrap gap-2">
          <a href={`https://anamnese.heniza.com/?ficha=${current.ficha}`} className="inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-sm font-bold text-white" style={{ borderColor: `${color}99` }}>Ver a ficha de exemplo</a>
          <a href={`https://anamnese.heniza.com/?agendar=${current.agenda}`} className="inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-sm font-bold text-white" style={{ borderColor: `${color}99` }}>Ver a agenda de exemplo</a>
          <a href="https://sante.heniza.com/cadastrar" className="inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm font-black text-black" style={{ backgroundColor: color }}>Quero entrar / cadastrar minha clínica</a>
        </p>
        <p className="mt-3 text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
          À venda • R$ 49/mês nos 3 primeiros meses, depois R$ 99/mês
        </p>
      </div>
      <h3 className="mt-8 text-base font-black text-white font-display">Catálogo de profissionais por especialidade</h3>
      <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
        Este catálogo é da HENIZA Santé e reúne os profissionais e clínicas clientes que forem entrando — médicos, dentistas, terapeutas, estética, beleza e mais. Cada clínica é uma cliente da plataforma, com logomarca, dados, endereço e agenda próprios; nenhuma clínica é dona do catálogo.
      </p>
      <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
        Mesma base em todas: ficha própria da profissão, agenda, documentos e consentimento, histórico e agente de dúvidas sem diagnosticar.
      </p>
      <p className="mt-4 flex flex-wrap gap-2">
        <a href="https://sante.heniza.com/catalogo" className="inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-sm font-bold text-white" style={{ borderColor: `${color}99` }}>Ver catálogo</a>
        <a href="https://sante.heniza.com/cadastrar" className="inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm font-black text-black" style={{ backgroundColor: color }}>Quero entrar / cadastrar minha clínica</a>
        <a href="https://sante.heniza.com/estetica_renata_frenhan" className="inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-sm font-bold text-white" style={{ borderColor: `${color}99` }}>Ver uma página de cliente: Estética Renata Frenhan</a>
      </p>
      <p className="mt-3 text-sm text-slate-300 leading-relaxed">
        Quem se cadastra sobe a própria logomarca e os próprios dados e ganha o endereço sante.heniza.com/seu-nome: a página é dela, e a agenda e as fichas ficam só na área dela, com a senha dela. Conforme os profissionais forem entrando, o cliente procura o seu na lista por nome, especialidade ou cidade e agenda direto na página dele.
      </p>
    </section>
  );
}

/**
 * Curso da HENIZA SANTÉ na EDUCA, reestruturado em 26/12/2026 por
 * decisão do Tael: um curso base comum + trilhas por profissão.
 * A trilha de estética é a que já roda no AVA; as demais estão em
 * desenvolvimento e só vendem depois de revisor real da área.
 * Sem preço e sem promessa de venda.
 */
function SanteCourse({ color }: { color: string }) {
  const base = [
    'Agenda: horário livre já confirmado, confirmação e lembrete automáticos',
    'Ficha e anamnese antes: a pessoa preenche em casa e chega só para atender',
    'Documentos: contrato, consentimento, prontuário e LGPD',
    'Histórico de atendimento por cliente, com busca por nome e CPF',
    'Agente de dúvidas: rascunho para aprovar, sem diagnosticar nem prometer resultado',
    'Gestão: equipe e escopos, precificação, marketing ético, licenças e indicadores',
  ];
  const tracks = [
    'Estética — a trilha que já roda no AVA: Gestão para Clínicas de Estética SANTÉ, do portão ao lixo',
    'Beleza — cabeleireiros, manicures e barbearias: agenda, falta e remarcação sem virar secretária do WhatsApp',
    'Médicos — anamnese pré-consulta, medicamentos, alergias e foto de exames',
    'Odonto — dor, anticoagulante, alergia a anestésico e gestação antes da cadeira',
    'Psicologia — acolhimento, contrato terapêutico e sigilo; agente só administrativo',
    'Fisioterapia — dor, lesão, cirurgia e medicamentos, com histórico de evolução',
    'Fonoaudiologia — voz, fala, audição e deglutição, com responsável quando é menor',
    'Terapia ocupacional — rotina, autonomia e metas de cada atendimento',
    'Nutrição — hábitos, restrições, exames e histórico, sem promessa de resultado',
    'Terapias — massoterapia, acupuntura e quiropraxia: contraindicações antes da sessão',
    'Podologia — diabetes, circulação, anticoagulante e alergias antes do atendimento',
    'Personal — prontidão para o exercício, lesões e histórico de evolução',
  ];
  return (
    <section className="border-t border-tech-borda pt-6">
      <h2 className="text-xl font-black text-white font-display">Curso da SANTÉ na EDUCA: base + trilhas por profissão</h2>
      <p className="mt-2 text-sm sm:text-base text-slate-300 leading-relaxed">
        Um curso só, em duas partes: a base comum que serve para todas as profissões e a
        trilha da sua profissão por cima. Não é um curso diferente para cada frente nem um
        curso genérico que não serve para ninguém.
      </p>
      <div
        className="mt-3 rounded-2xl border-2 bg-tech-cartao/80 p-5"
        style={{ borderColor: `${color}66` }}
      >
        <p className="text-base font-black text-white font-display">
          Base comum <span style={{ color }}>SANTÉ</span>
        </p>
        <ul className="mt-2 space-y-1.5 text-sm text-slate-300 leading-relaxed">
          {base.map((item) => (
            <li key={item}>• {item}</li>
          ))}
        </ul>
        <p className="mt-4 text-base font-black text-white font-display">Trilhas por profissão</p>
        <ul className="mt-2 space-y-1.5 text-sm text-slate-300 leading-relaxed">
          {tracks.map((item) => (
            <li key={item}>• {item}</li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-slate-300 leading-relaxed">
          Cada trilha só entra à venda depois da revisão de um profissional real e nomeado
          daquela área — avaliação simulada não assina revisão. Curso livre, sem diploma,
          sem habilitar procedimento e sem substituir responsável técnico, conselho
          profissional ou licença. Por enquanto, introdução gratuita e lista de espera.
        </p>
        <p className="mt-3 text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
          HENIZA EDUCA • curso base + trilhas • em desenvolvimento • ainda não está à venda
        </p>
        <a
          href="https://educa.heniza.com/introducoes/gestao-clinicas-estetica-sante-do-portao-ao-lixo"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-black text-black"
          style={{ backgroundColor: color }}
        >
          Ver introdução gratuita e entrar na lista
        </a>
      </div>
    </section>
  );
}

/**
 * Catálogo da HENIZA Cult: Sonora (produto), músicas e livros de Tael Strong.
 * Links de álbuns conferidos no Spotify; livros na Amazon.
 */
const CULT_ALBUMS = [
  { title: 'A vida como ela é', year: '2026', url: 'https://open.spotify.com/album/0HX68ukxU5Fa173Y65ioWH', cover: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e027cdcd8047915a594e842827a' },
  { title: 'Expectativas', year: '2026', url: 'https://open.spotify.com/album/0vEdjEDLaH6E8Q3EPagZnn', cover: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e02bee724edf66ff1d9c34f8f23' },
  { title: 'Fases', year: '2026', url: 'https://open.spotify.com/album/5OUhHqrZ1LJlpGHBrMcHG7', cover: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e025a3999c1f9daccc5a1647160' },
  { title: 'Estórias', year: '2026', url: 'https://open.spotify.com/album/63HHhXiZUQMzVFZks0bcRj', cover: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e02dd4e36b7eea9db4bb68d6e5d' },
  { title: 'Lider & Liderado', year: '2026', url: 'https://open.spotify.com/album/45srlQ6o6aU1H6URXnwxdX', cover: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e024bfdb445b80ed8da97544042' },
];

const CULT_BOOKS = [
  {
    title: 'Vai: Não fique parado ...vai!',
    note: 'Livro de Tael Strong na Amazon',
    url: 'https://a.co/d/0gU5NvPn',
    cover: '/covers/vai.jpg',
  },
  {
    title: 'Líder & Liderado',
    note: 'Livro de Tael Strong na Amazon',
    url: 'https://a.co/d/0hrMr9NT',
    cover: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e024bfdb445b80ed8da97544042',
  },
];

function CultCatalog({ color }: { color: string }) {
  return (
    <>
      <section className="border-t border-tech-borda pt-6">
        <h2 className="text-xl font-black text-white font-display">Sonora</h2>
        <div
          className="mt-3 rounded-2xl border-2 bg-tech-cartao/80 p-5"
          style={{ borderColor: `${color}66` }}
        >
          <p className="text-base font-black text-white font-display">
            Sonora <span style={{ color }}>AI Studio</span>
          </p>
          <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
            O estúdio de música da HENIZA Cult está <strong>em desenvolvimento</strong> e
            ainda não está aberto ao público: não gera música por enquanto, não está
            à venda e não tem lista de espera. É aqui dentro da Cult que o Sonora vive.
          </p>
          <p className="mt-3 text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
            Produto HENIZA Cult • em desenvolvimento
          </p>
          <a
            href="https://sonora.heniza.com"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-black text-black"
            style={{ backgroundColor: color }}
          >
            Sonora — em desenvolvimento
          </a>
        </div>
        <div
          className="mt-3 rounded-2xl border-2 bg-tech-cartao/80 p-5"
          style={{ borderColor: `${color}66` }}
        >
          <p className="text-base font-black text-white font-display">
            Curso de música <span style={{ color }}>Cult</span>
          </p>
          <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
            Música Cult — da ideia ao lançamento: curso livre na HENIZA EDUCA, R$ 97 no Pix ou cartão em até 3x,
            com ouvido, harmonia, letra, arranjo humanizado, produção musical, voz,
            mix/master, direitos e carreira. Prova final e certificado de conclusão.
          </p>
          <p className="mt-3 text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
            HENIZA EDUCA • trilha Cult • à venda no Pix ou cartão
          </p>
          <a
            href="https://educa.heniza.com/introducoes/musica-cult-da-ideia-ao-lancamento"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-black text-black"
            style={{ backgroundColor: color }}
          >
            Ver introdução gratuita — educa.heniza.com
          </a>
        </div>
        <div
          className="mt-3 rounded-2xl border-2 bg-tech-cartao/80 p-5"
          style={{ borderColor: `${color}66` }}
        >
          <p className="text-base font-black text-white font-display">
            Curso de teoria musical <span style={{ color }}>Cult</span>
          </p>
          <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
            Teoria Musical Cult — do som ao arranjo: curso livre, R$ 97 no Pix ou cartão em até 3x, separado
            do Música Cult prático, na HENIZA EDUCA, com som e notas, ritmo, intervalos,
            escalas, acordes, cadências, melodia, leitura essencial, ouvido e harmonia
            brasileira aplicada ao arranjo. Prova final e certificado de conclusão.
          </p>
          <p className="mt-3 text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
            HENIZA EDUCA • trilha Cult • à venda no Pix ou cartão
          </p>
          <a
            href="https://educa.heniza.com/introducoes/teoria-musical-cult-do-som-ao-arranjo"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-black text-black"
            style={{ backgroundColor: color }}
          >
            Ver introdução gratuita — educa.heniza.com
          </a>
        </div>
        <div
          className="mt-3 rounded-2xl border-2 bg-tech-cartao/80 p-5"
          style={{ borderColor: `${color}66` }}
        >
          <p className="text-base font-black text-white font-display">
            Violão Cult — da madeira ao som
          </p>
          <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
            Curso livre na HENIZA EDUCA, R$ 127 no Pix ou cartão em até 3x. Madeira, nylon ou aço, encordoamento, troca de cordas, afinação que escuta corda a corda, acordes sonoros e ritmos brasileiros. Prova final e certificado de conclusão.
          </p>
          <p className="mt-3 text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
            HENIZA EDUCA • trilha Cult • à venda no Pix ou cartão
          </p>
          <a
            href="https://educa.heniza.com/introducoes/violao-cult-da-madeira-ao-som"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-black text-black"
            style={{ backgroundColor: color }}
          >
            Ver introdução gratuita — educa.heniza.com
          </a>
        </div>
        <div
          className="mt-3 rounded-2xl border-2 bg-tech-cartao/80 p-5"
          style={{ borderColor: `${color}66` }}
        >
          <p className="text-base font-black text-white font-display">
            Cavaquinho Cult — da madeira à roda
          </p>
          <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
            Curso livre na HENIZA EDUCA, R$ 127 no Pix ou cartão em até 3x. Afinação D-G-B-D que escuta, palhetada que não para, levadas de samba e pagode e harmonia por função. Prova final e certificado de conclusão.
          </p>
          <p className="mt-3 text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
            HENIZA EDUCA • trilha Cult • à venda no Pix ou cartão
          </p>
          <a
            href="https://educa.heniza.com/introducoes/cavaquinho-cult-da-madeira-a-roda"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-black text-black"
            style={{ backgroundColor: color }}
          >
            Ver introdução gratuita — educa.heniza.com
          </a>
        </div>
        <div
          className="mt-3 rounded-2xl border-2 bg-tech-cartao/80 p-5"
          style={{ borderColor: `${color}66` }}
        >
          <p className="text-base font-black text-white font-display">
            Piano Cult — da madeira ao som
          </p>
          <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
            Curso livre na HENIZA EDUCA, R$ 127 no Pix ou cartão em até 3x. Anatomia, acústico ou digital com critério, teclado tocável que confere, duas mãos sem travar e ritmos brasileiros. Prova final e certificado de conclusão.
          </p>
          <p className="mt-3 text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
            HENIZA EDUCA • trilha Cult • à venda no Pix ou cartão
          </p>
          <a
            href="https://educa.heniza.com/introducoes/piano-cult-da-madeira-ao-som"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-black text-black"
            style={{ backgroundColor: color }}
          >
            Ver introdução gratuita — educa.heniza.com
          </a>
        </div>
        <div
          className="mt-3 rounded-2xl border-2 bg-tech-cartao/80 p-5"
          style={{ borderColor: `${color}66` }}
        >
          <p className="text-base font-black text-white font-display">
            Viola Caipira Cult — da madeira ao som
          </p>
          <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
            Curso livre na HENIZA EDUCA, R$ 127 no Pix ou cartão em até 3x. Todas as afinações num curso só com mapa vivo: cebolão, rio abaixo, boiadeira e afinação que escuta as dez cordas. Prova final e certificado de conclusão.
          </p>
          <p className="mt-3 text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
            HENIZA EDUCA • trilha Cult • à venda no Pix ou cartão
          </p>
          <a
            href="https://educa.heniza.com/introducoes/viola-caipira-cult-da-madeira-ao-som"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-black text-black"
            style={{ backgroundColor: color }}
          >
            Ver introdução gratuita — educa.heniza.com
          </a>
        </div>
      </section>

      <section className="border-t border-tech-borda pt-6">
        <h2 className="text-xl font-black text-white font-display">Músicas de Tael Strong</h2>
        <p className="mt-2 text-sm text-slate-300">
          Tael Strong é o nome artístico de Natanael Souza. Crédito legal dos álbuns e livros nas plataformas: Natanael Souza.
        </p>
        <p className="mt-2 text-sm text-slate-300">
          Álbuns no Spotify.{' '}
          <a
            href="https://open.spotify.com/artist/4Zvqhe107N6aRjzn7apvYt"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold hover:underline"
            style={{ color }}
          >
            Perfil do artista
          </a>
        </p>
        <a
          href="/radio"
          className="mt-3 inline-block rounded-xl border px-4 py-2.5 text-sm font-black hover:underline"
          style={{ color, borderColor: `${color}55` }}
        >
          Ouvir a Rádio HENIZA — blues, jazz e soul
        </a>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {CULT_ALBUMS.map((album) => (
            <a
              key={album.url}
              href={album.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-2xl border bg-tech-cartao/80 p-4 transition hover:-translate-y-0.5"
              style={{ borderColor: `${color}55` }}
            >
              <img
                src={album.cover}
                alt={`Capa do álbum ${album.title}`}
                loading="lazy"
                className="mb-3 aspect-square w-full rounded-xl object-cover"
              />
              <span className="block text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
                Álbum • {album.year} • Spotify
              </span>
              <span className="mt-1 block text-base font-black text-white font-display">{album.title}</span>
              <span className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-mono font-bold group-hover:translate-x-1 transition" style={{ color }}>
                Ouvir <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="border-t border-tech-borda pt-6">
        <h2 className="text-xl font-black text-white font-display">Livros de Tael Strong</h2>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {CULT_BOOKS.map((book) => (
            <a
              key={book.title}
              href={book.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-2xl border bg-tech-cartao/80 p-4 transition hover:-translate-y-0.5"
              style={{ borderColor: `${color}55` }}
            >
              {book.cover && (
                <img
                  src={book.cover}
                  alt={`Capa do livro ${book.title}`}
                  loading="lazy"
                  className="mb-3 aspect-[2/3] w-full rounded-xl object-cover"
                />
              )}
              <span className="block text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
                Livro • Amazon
              </span>
              <span className="mt-1 block text-base font-black text-white font-display">{book.title}</span>
              <span className="mt-1 block text-xs text-slate-400">{book.note}</span>
              <span className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-mono font-bold group-hover:translate-x-1 transition" style={{ color }}>
                Ver na Amazon <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
