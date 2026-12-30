import React from 'react';
import { ArrowLeft, ArrowRight, Award, BookOpen, GraduationCap, Users } from 'lucide-react';
import { DaughterLogo } from './HenizaBrand';

/**
 * HENIZA EDUCA — filha da Holding dedicada a formar pessoas.
 * Não é universidade formal nem emite diploma: forma, treina e
 * certifica no padrão HENIZA. A entrada é organizada por trilhas:
 * Tech (Oficina e IA), Cult, Art e SANTÉ. Material específico de
 * uma porta fica dentro da própria trilha, sem itens soltos.
 */


const TRAILS = [
  {
    door: 'Tech · Oficina e IA',
    color: '#00FF66',
    ready: true,
    badge: 'OficIA e IA Tech à venda',
    text: 'OficIA em três opções — técnica R$ 97, gestão sem técnica R$ 97, completa R$ 179 promocional — e a escada IA Tech R$ 67/97/127 no Pix ou cartão em até 3x, com introdução gratuita aberta.',
  },
  {
    door: 'Cult · Música, Teoria e instrumentos',
    badge: 'no padrão HENIZA',
    color: '#E879F9',
    ready: true,
    text: 'Música, teoria e a família de instrumentos da madeira ao som: violão, cavaquinho, piano e viola caipira.',
  },
  {
    door: 'Art · Pintura, Fotografia, Bordado e Crochê',
    badge: 'à venda no Pix e cartão',
    color: '#FB923C',
    ready: true,
    text: 'Pintura, fotografia, bordado e crochê: técnica, acabamento, precificação e venda.',
  },
  {
    door: 'SANTÉ · Curso base + trilhas por profissão',
    badge: 'em desenvolvimento',
    color: '#2DD4BF',
    ready: true,
    text: 'Introdução gratuita e lista de espera. Venda só depois de revisor real nomeado de cada área, sem preço por enquanto.',
  },
];

export default function EducaHome({ onEnter }: { onEnter: () => void }) {
  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-tech-fundo font-sans text-tech-texto">
      <div className="h-1 bg-gradient-to-r from-[#FACC15] via-slate-300 to-[#FACC15] shadow-[0_0_12px_#FACC15]" />
      <main className="mx-auto max-w-4xl animate-fadeIn px-3 py-6 sm:px-4 sm:py-10">
        <a
          href="https://www.heniza.com"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-mono font-bold text-slate-400 hover:text-white transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> HENIZA Holding
        </a>

        <section className="mt-4 text-center">
          <div className="flex justify-center">
            <DaughterLogo id="educa" size={56} />
          </div>
          <h1 className="mt-5 text-4xl font-black tracking-tight text-white font-display sm:text-5xl">
            Formar gente é o <span className="text-[#FACC15]">negócio</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            A HENIZA EDUCA é a filha da Holding que forma pessoas para todas as portas —
            Tech, Cult, Art e SANTÉ — e também para quem vem de fora. Ela forma, treina e
            certifica no padrão HENIZA. Não é universidade formal e não emite diploma:
            entrega aperfeiçoamento com certificado de conclusão verificável.
          </p>
          <button
            type="button"
            onClick={onEnter}
            className="mt-6 inline-flex min-h-[52px] items-center gap-2 rounded-2xl bg-[#FACC15] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-black shadow-[0_0_30px_rgba(250,204,21,0.35)] transition hover:opacity-90"
          >
            <GraduationCap className="h-5 w-5" /> Entrar na EDUCA
          </button>
          <div className="mt-3">
            <a
              href="/introducoes"
              className="inline-flex min-h-[52px] items-center gap-2 rounded-2xl border border-[#FACC15]/60 px-6 py-3.5 text-sm font-black uppercase tracking-wider text-[#FACC15] transition hover:bg-[#FACC15]/10"
            >
              <BookOpen className="h-5 w-5" /> Introduções gratuitas
            </a>
          </div>
          <div className="mt-3">
            <a
              href="/turma-fundadora"
              className="inline-flex min-h-[52px] items-center gap-2 rounded-2xl bg-[#00FF66] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-black shadow-[0_0_30px_rgba(0,255,102,0.30)] transition hover:opacity-90"
            >
              OficIA promocional: separadas R$ 97 · completa R$ 179
            </a>
          </div>
          <div className="mt-3">
            <a
              href="/cursos"
              className="inline-flex min-h-[52px] items-center gap-2 rounded-2xl border border-[#00FF66]/60 px-6 py-3.5 text-sm font-black uppercase tracking-wider text-[#00FF66] transition hover:bg-[#00FF66]/10"
            >
              Cursos e combos · a partir de R$ 47
            </a>
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <a
              href="/aluno"
              className="inline-flex min-h-[52px] items-center gap-2 rounded-2xl border border-slate-500/60 px-5 py-3 text-sm font-black uppercase tracking-wider text-white transition hover:bg-white/10"
            >
              Portal do aluno
            </a>
            <a
              href="/professores"
              className="inline-flex min-h-[52px] items-center gap-2 rounded-2xl border border-slate-500/60 px-5 py-3 text-sm font-black uppercase tracking-wider text-white transition hover:bg-white/10"
            >
              Professores
            </a>
            <a
              href="/professor"
              className="inline-flex min-h-[52px] items-center gap-2 rounded-2xl border border-slate-500/60 px-5 py-3 text-sm font-black uppercase tracking-wider text-white transition hover:bg-white/10"
            >
              Área do professor
            </a>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Introduções gratuitas sem login. Quem já é da rede entra com o mesmo login HENIZA.
            Cursos atualizáveis: atualizações incluídas nos 12 meses de acesso.
          </p>
        </section>

        <section aria-label="Trilhas por porta" className="mt-10">
          <h2 className="text-center text-xl font-black text-white font-display">Trilhas por porta</h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {TRAILS.map((t) => (
              <article
                key={t.door}
                className={`rounded-3xl border bg-tech-cartao/80 p-5 ${t.ready ? '' : 'opacity-75'}`}
                style={{ borderColor: `${t.color}55` }}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-black text-white">{t.door}</h3>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-widest"
                    style={{ color: t.color, background: `${t.color}1a` }}
                  >
                    {t.badge || (t.ready ? 'no ar' : 'em breve')}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{t.text}</p>
                {t.ready && (
                  <a
                    href={`/cursos?trilha=${encodeURIComponent(t.door.split(' ·')[0])}`}
                    className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-black text-[#FACC15] hover:underline"
                  >
                    Ver na trilha <ArrowRight className="h-4 w-4" />
                  </a>
                )}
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
              da casa, escolhendo a trilha Tech, Cult, Art ou SANTÉ.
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
