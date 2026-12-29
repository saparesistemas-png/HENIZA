import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Award, BookOpen, GraduationCap, Users } from 'lucide-react';
import { DaughterLogo } from './HenizaBrand';
import QuadroBrancoVideo from './QuadroBrancoVideo';
import { BrandModelLibrary } from './BrandModels';
import { isCourseRebuilding, REBUILDING_LABEL } from '../../api/_lib/courseStatus';
import { findEducaProduct, formatBRL } from '../../api/_lib/educaPrices';

/**
 * HENIZA EDUCA — filha da Holding dedicada a formar pessoas.
 * Não é universidade formal nem emite diploma: forma, treina e
 * certifica no padrão HENIZA. A entrada é organizada por trilhas:
 * Tech (Oficina e IA), Cult, Art e SANTÉ. Material específico de
 * uma porta fica dentro da própria trilha, sem itens soltos.
 */

const FREE_INTROS = [
  { trail: 'Tech', title: 'OficIA — da recepção à entrega', slug: 'diagnostico-automotivo-essencial' },
  { trail: 'Tech', title: 'IA Tech — começando sem mito', slug: 'ia-tech-comecando-sem-mito' },
  { trail: 'Tech', title: 'IA Tech — do prompt ao projeto', slug: 'ia-tech-do-prompt-ao-projeto' },
  { trail: 'Tech', title: 'IA Tech — arquitetura e governança', slug: 'ia-tech-arquitetura-e-governanca' },
  { trail: 'Cult', title: 'Música Cult — da ideia ao lançamento', slug: 'musica-cult-da-ideia-ao-lancamento' },
  { trail: 'Cult', title: 'Teoria Musical Cult — do som ao arranjo', slug: 'teoria-musical-cult-do-som-ao-arranjo' },
  { trail: 'Cult', title: 'Violão Cult — da madeira ao som', slug: 'violao-cult-da-madeira-ao-som' },
  { trail: 'Cult', title: 'Cavaquinho Cult — da madeira à roda', slug: 'cavaquinho-cult-da-madeira-a-roda' },
  { trail: 'Cult', title: 'Piano Cult — da madeira ao som', slug: 'piano-cult-da-madeira-ao-som' },
  { trail: 'Cult', title: 'Viola Caipira Cult — da madeira ao som', slug: 'viola-caipira-cult-da-madeira-ao-som' },
  { trail: 'Art', title: 'Pintura Art — do olhar à obra', slug: 'pintura-art-do-olhar-a-obra' },
  { trail: 'Art', title: 'Fotografia Art — do olhar ao portfólio', slug: 'fotografia-art-do-olhar-ao-portfolio' },
  { trail: 'Art', title: 'Bordado Art — do risco à peça', slug: 'bordado-art-do-risco-a-peca' },
  { trail: 'Art', title: 'Crochê Art — do fio à peça', slug: 'croche-art-do-fio-a-peca' },
  { trail: 'SANTÉ', title: 'SANTÉ — curso base + trilhas por profissão', slug: 'gestao-clinicas-estetica-sante-do-portao-ao-lixo' },
];

const TRAILS = [
  {
    door: 'Tech · Oficina e IA',
    color: '#00FF66',
    ready: true,
    badge: 'OficIA e IA Tech à venda',
    text: 'OficIA | Gestão & Operação, curso livre complementar para sua empresa mecânica, está no ar no padrão HENIZA (aperfeiçoamento em método e processo de oficina, 16,7h de conteúdo online, carga registrada no certificado após a prova final, + prática guiada evidenciada à parte). A escada IA Tech (começando sem mito, do prompt ao projeto, arquitetura e governança) foi reconstruída para o mesmo padrão e está à venda no Pix, com introdução gratuita aberta.',
  },
  {
    door: 'Cult · Música, Teoria e instrumentos',
    badge: 'no padrão HENIZA',
    color: '#E879F9',
    ready: true,
    text: 'Seis cursos livres no padrão HENIZA: Música Cult — da ideia ao lançamento e Teoria Musical Cult — do som ao arranjo, com laboratório de ouvido que escuta você cantar; e a família de instrumentos da madeira ao som — Violão, Cavaquinho, Piano e Viola Caipira — que ensina madeira, peças, encordoamento e manutenção dentro do método de tocar, com mapa clicável, afinação que escuta corda a corda no aparelho, acordes conferidos e ritmos brasileiros tocáveis. Apostila com arte realista por seção, avaliação por seção, prova final e certificado de conclusão. Sonora segue em desenvolvimento, sem promessa de distribuição automática.',
  },
  {
    door: 'Art · Pintura, Fotografia, Bordado e Crochê',
    badge: 'à venda no Pix',
    color: '#FB923C',
    ready: true,
    text: 'Quatro cursos livres reconstruídos no padrão HENIZA, à venda no Pix (cena 3D, esquemático, apostila desenhada e didática aprofundada): Pintura Art — do olhar à obra, Fotografia Art — do olhar ao portfólio, Bordado Art — do risco à peça e Crochê Art — do fio à peça. Técnica, acabamento, fotografia da peça, precificação, venda e direitos, com prova final e certificado de conclusão.',
  },
  {
    door: 'SANTÉ · Curso base + trilhas por profissão',
    badge: 'em desenvolvimento',
    color: '#2DD4BF',
    ready: true,
    text: 'Um curso livre só, em duas partes: base comum (agenda com horário livre já confirmado, ficha e anamnese antes do atendimento, documentos e consentimento, histórico, agente de dúvidas sem diagnosticar e gestão) + trilha da sua profissão — estética, beleza, médicos, odonto, psicologia, fisioterapia, fonoaudiologia, terapia ocupacional, nutrição, terapias, podologia e personal. A trilha de estética (Gestão para Clínicas de Estética SANTÉ — do portão ao lixo) já roda no AVA; as demais estão em desenvolvimento e cada uma só entra à venda depois de revisor real nomeado da área. Sem preço e sem promessa de venda por enquanto: introdução gratuita e lista de espera. Não habilita procedimento nem substitui responsável técnico, conselho ou licença.',
  },
];

export default function EducaHome({ onEnter }: { onEnter: () => void }) {
  const [techMaterialOpen, setTechMaterialOpen] = useState(false);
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
              <BookOpen className="h-5 w-5" /> Introduções gratuitas dos 15 cursos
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
              Todos os cursos e combos · a partir de R$ 47 no Pix
            </a>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Introduções gratuitas sem login. Quem já é da rede entra com o mesmo login HENIZA.
            Cursos atualizáveis: atualizações incluídas nos 12 meses de acesso.
          </p>
        </section>

        <section aria-label="Introduções gratuitas" className="mt-10 rounded-3xl border border-[#FACC15]/30 bg-[#FACC15]/5 p-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-black text-white font-display">Comece sem login</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-300">
                Cada curso tem uma introdução gratuita com amostra real, carga honesta,
                limites do curso e lista de novidades por e-mail. Os cursos marcados
                “em reconstrução” ainda não estão no padrão novo — a introdução é real,
                a promessa é só a que já funciona.
              </p>
            </div>
            <a href="/introducoes" className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-black text-[#FACC15] hover:underline">
              Ver todas <ArrowRight className="h-4 w-4" />
            </a>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {FREE_INTROS.map((intro) => (
              <a
                key={intro.slug}
                href={`/introducoes/${intro.slug}`}
                className="flex min-h-[52px] items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-left transition hover:border-[#FACC15]/50"
              >
                <span>
                  <span className="block text-[10px] font-black uppercase tracking-widest text-slate-500">{intro.trail}</span>
                  <span className="block text-sm font-black leading-snug text-white">{intro.title}</span>
                  {(() => {
                    const product = findEducaProduct(intro.slug)
                      || (intro.slug === 'diagnostico-automotivo-essencial'
                        ? findEducaProduct('turma-fundadora') : null);
                    return product?.sellable ? (
                      <span className="mt-1 block text-xs font-black text-[#00FF66]">
                        Curso completo {formatBRL(product.priceCents)} no Pix
                      </span>
                    ) : (
                      <span className="mt-1 block text-xs font-bold text-slate-400">
                        Venda abre após reconstrução e revisão
                      </span>
                    );
                  })()}
                  {isCourseRebuilding(intro.slug) && (
                    <span className="mt-1 inline-block rounded-full border border-amber-400/60 bg-amber-400/10 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-amber-200">
                      🏗️ {REBUILDING_LABEL}
                    </span>
                  )}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#FACC15]" />
              </a>
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            A SANTÉ aparece como introdução gratuita e lista de espera: o curso de gestão já roda no AVA da rede logada, mas a venda pública ainda não abriu — falta a revisão real nomeada, sem promessa de venda nesta página.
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
                    href="/introducoes"
                    className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-black text-[#FACC15] hover:underline"
                  >
                    Ver introduções gratuitas <ArrowRight className="h-4 w-4" />
                  </a>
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
          <a href="https://x.com/henizaholding" target="_blank" rel="noopener noreferrer" className="underline">X @henizaholding</a>
          {' · '}
          <a href="https://www.instagram.com/heniza_holding/" target="_blank" rel="noopener noreferrer" className="underline">Instagram @heniza_holding</a>
          <a href="https://facebook.com/61594076441522" target="_blank" rel="noopener noreferrer" className="underline">Facebook Heniza Holding</a>
          <a href="https://www.tiktok.com/@user4720623505784" target="_blank" rel="noopener noreferrer" className="underline">TikTok HENIZA</a>
        </p>
      </main>
    </div>
  );
}
