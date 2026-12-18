import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Award, BookOpen, GraduationCap, Users } from 'lucide-react';
import { DaughterLogo } from './HenizaBrand';
import QuadroBrancoVideo from './QuadroBrancoVideo';
import { BrandModelLibrary } from './BrandModels';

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
    text: 'Quatro cursos livres: OficIA — da recepção à entrega (aperfeiçoamento em método e processo de oficina, 16,7h online certificadas + prática guiada evidenciada à parte) e a escada de inteligência artificial IA Tech — começando sem mito (iniciante), do prompt ao projeto (intermediário) e arquitetura e governança (avançado), com prova final e certificado de conclusão.',
  },
  {
    door: 'Cult · Música e Teoria',
    color: '#E879F9',
    ready: true,
    text: 'Dois cursos livres: Música Cult — da ideia ao lançamento (harmonia, letra, arranjo humanizado, produção no Sonora, voz, mix/master, direitos e carreira) e Teoria Musical Cult — do som ao arranjo (notas, ritmo, intervalos, escalas, acordes, cadências, leitura, ouvido e harmonia brasileira aplicada ao Sonora), com prova final e certificado de conclusão.',
  },
  {
    door: 'Art · Pintura, Fotografia, Bordado e Crochê',
    color: '#FB923C',
    ready: true,
    text: 'Quatro cursos livres: Pintura Art — do olhar à obra, Fotografia Art — do olhar ao portfólio, Bordado Art — do risco à peça e Crochê Art — do fio à peça. Técnica, acabamento, fotografia da peça, precificação, venda e direitos, com prova final e certificado de conclusão.',
  },
  {
    door: 'SANTÉ · Gestão de clínicas de estética',
    color: '#2DD4BF',
    ready: true,
    text: 'Um curso livre: Gestão para Clínicas de Estética SANTÉ — do portão ao lixo (chegada e acessibilidade, agenda, triagem e anamnese, prontuário e LGPD, salas e biossegurança, estoque, equipe e escopos, precificação, marketing ético, intercorrências, pós-atendimento, resíduos e PGRSS, licenças e indicadores), com prova final e certificado de conclusão. Não habilita procedimento nem substitui responsável técnico ou licença.',
  },
];

export default function EducaHome({ onEnter }: { onEnter: () => void }) {
  const [techMaterialOpen, setTechMaterialOpen] = useState(false);
  return (
    <div className="relative isolate min-h-screen bg-tech-fundo font-sans text-tech-texto">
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
          <p className="mt-2 text-xs text-slate-500">
            Quem já é da rede entra com o mesmo login HENIZA.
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
                    {t.ready ? 'no ar' : 'em breve'}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{t.text}</p>
                {t.ready && (
                  <button
                    type="button"
                    onClick={onEnter}
                    className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-black text-[#FACC15] hover:underline"
                  >
                    Ver cursos da trilha <ArrowRight className="h-4 w-4" />
                  </button>
                )}
                {t.door.startsWith('Tech') && (
                  <div className="mt-2 border-t border-white/10 pt-2">
                    <button
                      type="button"
                      onClick={() => setTechMaterialOpen((v) => !v)}
                      aria-expanded={techMaterialOpen}
                      className="inline-flex min-h-[44px] items-center gap-1.5 text-left text-xs font-black uppercase tracking-wide text-slate-300 hover:text-white"
                    >
                      Material complementar da Oficina {techMaterialOpen ? '−' : '+'}
                    </button>
                    {techMaterialOpen && (
                      <div className="mt-2 space-y-4 text-left">
                        <p className="text-xs leading-relaxed text-slate-400">
                          Dentro da trilha Tech · Oficina: em quadro branco, com narração, como o carro
                          passa pelas 7 etapas da oficina até a entrega, e observações de bancada por marca.
                        </p>
                        <QuadroBrancoVideo />
                        <BrandModelLibrary />
                      </div>
                    )}
                  </div>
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
              Cada trilha organiza seus cursos, práticas e avaliações no mesmo padrão:
              perspectiva por seção, prova final e certificado só no final.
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
      </main>
    </div>
  );
}
