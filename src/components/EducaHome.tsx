import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Award, BookOpen, Menu, Users, X } from 'lucide-react';
import { DaughterLogo, HenizaEmblem } from './HenizaBrand';
import { EDUCA_SEGMENTS } from './EducaSegments';

/**
 * HENIZA EDUCA — filha da Holding dedicada a formar pessoas.
 * Não é universidade formal nem emite diploma: forma, treina e
 * certifica no padrão HENIZA. A entrada é organizada por segmento/
 * profissão (Oficina mecânico, Oficina gestor/recepção, IA, Música,
 * Arte, Santé, Infantil, Finanças), sem misturar vitrines.
 */





const DOORS = [
  { label: 'Introduções gratuitas', href: '/introducoes' },
  { label: 'Turma Fundadora OficIA', href: '/turma-fundadora' },
  { label: 'Cursos', href: '/cursos' },
  { label: 'Portal do aluno', href: '/aluno' },
  { label: 'Portal do professor / revisor', href: '/professor' },
  { label: 'Portal da empresa', href: '/empresa' },
  { label: 'Radar, Lab e Conexões', href: '/oportunidades' },
  { label: 'HENIZA Holding', href: 'https://www.heniza.com' },
];


function FundoHLivro() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <svg className="absolute inset-0 h-full w-full opacity-[0.16]" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none">
        <path d="M720 150 C560 70 330 60 120 110 L120 780 C330 730 560 740 720 820 C880 740 1110 730 1320 780 L1320 110 C1110 60 880 70 720 150 Z" stroke="#00FF66" strokeWidth="3" />
        <path d="M720 150 L720 820" stroke="#FACC15" strokeWidth="2" strokeDasharray="6 10" />
        <path d="M180 220 C360 180 540 190 660 250 M180 330 C360 290 540 300 660 360 M180 440 C360 400 540 410 660 470 M780 250 C900 190 1080 180 1260 220 M780 360 C900 300 1080 290 1260 330 M780 470 C900 410 1080 400 1260 440" stroke="#00FF66" strokeWidth="1.5" opacity="0.7" />
        <path d="M60 450 H300 M1140 450 H1380 M720 40 V150 M720 820 V880" stroke="#00FF66" strokeWidth="1.5" />
        <circle cx="60" cy="450" r="5" fill="#00FF66" /><circle cx="1380" cy="450" r="5" fill="#00FF66" />
        <circle cx="720" cy="40" r="5" fill="#FACC15" /><circle cx="180" cy="220" r="4" fill="#FACC15" /><circle cx="1260" cy="220" r="4" fill="#FACC15" />
      </svg>
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.13]">
        <HenizaEmblem size={920} />
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(0,0,0,0.55)_100%)]" />
    </div>
  );
}

function SideMenu() {
  const [open, setOpen] = useState(false);
  const links = (
    <nav aria-label="Portas da EDUCA" className="flex flex-col gap-1.5">
      {DOORS.map((d) => (
        <a key={d.href} href={d.href} onClick={() => setOpen(false)} className="flex min-h-[48px] items-center rounded-xl border border-slate-700/60 px-4 py-3 text-sm font-bold text-slate-200 transition hover:border-[#FACC15]/60 hover:text-white">
          {d.label}
        </a>
      ))}
    </nav>
  );
  return (
    <>
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-800 bg-tech-fundo/95 px-4 py-3 backdrop-blur lg:hidden">
        <span className="text-sm font-black tracking-wide text-white">HENIZA EDUCA</span>
        <button type="button" aria-label={open ? 'Fechar menu' : 'Abrir menu'} aria-expanded={open} onClick={() => setOpen(!open)} className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-600 px-4 py-2 text-sm font-black text-white">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />} Menu
        </button>
      </div>
      {open && <div className="border-b border-slate-800 bg-tech-fundo px-4 py-4 lg:hidden">{links}</div>}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col gap-6 overflow-y-auto border-r border-slate-800 bg-tech-fundo/95 p-6 lg:flex">
        <div className="flex items-center gap-3">
          <DaughterLogo id="educa" size={44} />
          <div>
            <p className="text-base font-black leading-tight text-white">HENIZA EDUCA</p>
            <p className="text-xs text-slate-400">Formar gente é o negócio</p>
          </div>
        </div>
        {links}
        <p className="mt-auto text-xs leading-relaxed text-slate-500">Introduções gratuitas sem login. Mesmo login HENIZA para quem já é da rede.</p>
      </aside>
    </>
  );
}

export default function EducaHome({ onEnter: _onEnter }: { onEnter: () => void }) {
  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-tech-fundo font-sans text-tech-texto">
      <FundoHLivro />
      <div className="h-1 bg-gradient-to-r from-[#FACC15] via-slate-300 to-[#FACC15] shadow-[0_0_12px_#FACC15]" />
      <SideMenu />
      <main className="mx-auto w-full max-w-6xl animate-fadeIn px-4 py-6 sm:px-6 sm:py-10 lg:pl-[20rem] lg:pr-10 lg:py-14">

        <section className="mt-4 text-center">
          <div className="flex justify-center">
            <DaughterLogo id="educa" size={56} />
          </div>
          <h1 className="mt-5 text-4xl font-black tracking-tight text-white font-display sm:text-5xl lg:text-6xl">
            Formar gente é o <span className="text-[#FACC15]">negócio</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base lg:text-lg">
            A HENIZA EDUCA é a filha da Holding que forma pessoas por segmento e profissão —
            oficina, IA, música, arte, Santé, infantil e finanças — e também para quem vem de fora. Ela forma, treina e
            certifica no padrão HENIZA. Não é universidade formal e não emite diploma:
            entrega aperfeiçoamento com certificado de conclusão verificável.
          </p>
          <div className="mx-auto mt-8 flex max-w-2xl flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <a href="/introducoes" className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-[#FACC15] px-7 py-3.5 text-sm font-black uppercase tracking-wider text-black shadow-[0_0_30px_rgba(250,204,21,0.35)] transition hover:opacity-90">
              <BookOpen className="h-5 w-5" /> Introduções gratuitas
            </a>
            <a href="/cursos" className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border border-[#00FF66]/60 px-7 py-3.5 text-sm font-black uppercase tracking-wider text-[#00FF66] transition hover:bg-[#00FF66]/10">
              Cursos — catálogo completo
            </a>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Introduções gratuitas sem login. Quem já é da rede entra com o mesmo login HENIZA.
            Cursos atualizáveis: atualizações incluídas nos 12 meses de acesso.
          </p>
        </section>

        <section aria-label="Portas de entrada" className="mt-10">
          <h2 className="text-center text-xl font-black text-white font-display">Por onde você entra?</h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              ['Quero aprender um ofício', 'Formações práticas por profissão, do curso pronto ao ofício que está chegando.', '/cursos'],
              ['Quero descobrir oportunidades', 'Radar, Lab e Conexões: envie um sinal de ofício pouco atendido e vote no que quer aprender.', '/oportunidades'],
              ['Sou profissional da área', 'Revise conteúdo da sua profissão, com nome e formação no curso e 20% das vendas do que revisar.', '/professor?cadastro=revisor'],
              ['Sou empresa ou gestor', 'Cadastre a demanda de formação da sua empresa: privada, verificada pela HENIZA, sem vaga pública nem promessa de contratação.', '/empresa'],
            ].map(([title, desc, href]) => (
              <a key={title} href={href} className="rounded-3xl border border-[#FACC15]/40 bg-tech-cartao/80 p-5 transition hover:border-[#FACC15]">
                <h3 className="text-base font-black text-white">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{desc}</p>
                <span className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-black text-[#FACC15]">
                  Entrar <ArrowRight className="h-4 w-4" />
                </span>
              </a>
            ))}
          </div>
        </section>

        <section aria-label="Segmentos por profissão" className="mt-10">
          <h2 className="text-center text-xl font-black text-white font-display">Escolha seu segmento</h2>
          <p className="mt-1 text-center text-sm text-slate-400">Cada profissão tem sua vitrine, sem misturar.</p>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-5">
            {EDUCA_SEGMENTS.map((seg) => (
              <article
                key={seg.slug}
                className="rounded-3xl border bg-tech-cartao/80 p-5"
                style={{ borderColor: `${seg.color}55` }}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-black text-white">{seg.label}</h3>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-widest"
                    style={{ color: seg.color, background: `${seg.color}1a` }}
                  >
                    {seg.badge}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{seg.audience}</p>
                <a
                  href={`/cursos?segmento=${seg.slug}`}
                  className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-black text-[#FACC15] hover:underline"
                >
                  Ver este segmento <ArrowRight className="h-4 w-4" />
                </a>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-3xl border border-tech-borda bg-tech-cartao/60 p-5">
            <BookOpen className="h-6 w-6 text-[#FACC15]" />
            <h3 className="mt-2 text-sm font-black text-white">Conhecimento que alimenta</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-400">
              O padrão da casa é perspectiva por seção, cena 3D e esquemático interativo,
              apostila desenhada, prova final e certificado só no final. Curso que ainda
              não chegou lá aparece marcado “em reconstrução”, sem maquiagem.
            </p>
          </div>
          <div className="rounded-3xl border border-tech-borda bg-tech-cartao/60 p-5">
            <Users className="h-6 w-6 text-[#FACC15]" />
            <h3 className="mt-2 text-sm font-black text-white">Para quem é</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-400">
              Equipes das portas HENIZA e gente de fora que quer se aperfeiçoar no padrão
              da casa, escolhendo o segmento da sua profissão.
            </p>
          </div>
          <div className="rounded-3xl border border-tech-borda bg-tech-cartao/60 p-5">
            <Award className="h-6 w-6 text-[#FACC15]" />
            <h3 className="mt-2 text-sm font-black text-white">Certificado honesto</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-400">
              Certificado de conclusão de curso livre, verificável por código. Sem promessa
              de diploma técnico nem reconhecimento que não existe.
            </p>
          </div>
        </section>

        <p className="mt-10 text-center text-[11px] font-bold uppercase tracking-[0.25em] text-slate-600">
          HENIZA EDUCA · uma filha da HENIZA Holding · educa.heniza.com
        </p>
        <p className="mt-3 text-center text-xs text-slate-400">
          <a href="https://www.heniza.com/privacidade.html" className="underline">Privacidade</a>
          {' · '}
          <a href="https://www.heniza.com/termos.html" className="underline">Termos</a>
          {' · '}
          {' · '}
          <a href="https://www.instagram.com/heniza_holding/" target="_blank" rel="noopener noreferrer" className="underline">Instagram @heniza_holding</a>
          {' · '}
          <a href="https://facebook.com/61594076441522" target="_blank" rel="noopener noreferrer" className="underline">Facebook Heniza Holding</a>
          {' · '}
          <a href="https://www.tiktok.com/@user4720623505784" target="_blank" rel="noopener noreferrer" className="underline">TikTok HENIZA</a>
        </p>
      </main>
    </div>
  );
}
