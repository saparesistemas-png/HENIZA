import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { findEducaProduct, formatBRL } from '../../api/_lib/educaPrices';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Mail,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { DaughterLogo } from './HenizaBrand';
import { EDUCA_SEGMENTS, segmentForIntro } from './EducaSegments';

type FreeIntro = {
  id: string;
  slug: string;
  trail: 'Tech' | 'Cult' | 'Art' | 'SANTÉ';
  color: string;
  title: string;
  subtitle?: string;
  system: string;
  objective: string;
  audience: string;
  prerequisite: string;
  onlineHours: number;
  practiceHours: number;
  sections: number;
  lessons: number;
  sectionTitles: string[];
  sample: {
    sectionTitle: string;
    lessonTitle: string;
    paragraphs: string[];
    checklist: string[];
  };
  notThisCourse: string[];
  reviewNote?: string;
  rebuilding?: boolean;
  rebuildingNote?: string;
  statusLabel: string;
  waitlistLabel: string;
};



const formatHours = (hours: number) => `${String(hours).replace('.', ',')}h`;

function WaitlistForm({ intro }: { intro: FreeIntro }) {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (status === 'sending') return;
    setStatus('sending');
    setMessage('');
    try {
      const response = await fetch('/api/course-intros', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, courseId: intro.id, consent, website }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        throw new Error(data.error || 'Não deu para entrar na lista agora.');
      }
      setStatus('done');
      setMessage(data.message || 'Você entrou na lista.');
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'Não deu para entrar na lista agora.');
    }
  };

  if (status === 'done') {
    return (
      <div role="status" className="rounded-3xl border border-tech-destaque/40 bg-tech-destaque/10 p-5">
        <CheckCircle2 className="h-7 w-7 text-tech-destaque" />
        <h2 className="mt-2 text-lg font-black text-white">Lista confirmada</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-200">{message}</p>
        <p className="mt-2 text-xs leading-relaxed text-slate-400">
          Nenhuma cobrança foi feita ao entrar na lista.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-3xl border border-[#FACC15]/35 bg-[#FACC15]/5 p-5">
      <Mail className="h-7 w-7 text-[#FACC15]" />
      <h2 className="mt-2 text-lg font-black text-white">{intro.waitlistLabel}</h2>
      <p className="mt-1 text-sm leading-relaxed text-slate-300">
        Deixe o e-mail para receber o aviso. Entrar na lista não cria obrigação de compra.
      </p>

      <label className="mt-4 block text-xs font-black uppercase tracking-wider text-slate-300" htmlFor={`waitlist-email-${intro.id}`}>
        Seu e-mail
      </label>
      <input
        id={`waitlist-email-${intro.id}`}
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="voce@exemplo.com"
        className="mt-1.5 min-h-[52px] w-full rounded-2xl border border-tech-borda bg-black/40 px-4 text-base text-white outline-none placeholder:text-slate-600 focus:border-[#FACC15]"
      />

      {/* Campo invisível anti-robô; pessoa não precisa preencher. */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={website}
        onChange={(event) => setWebsite(event.target.value)}
        className="hidden"
      />

      <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-slate-200">
        <input
          type="checkbox"
          required
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          className="mt-1 h-5 w-5 shrink-0 accent-[#FACC15]"
        />
        <span>
          Autorizo a HENIZA EDUCA a usar este e-mail só para avisar sobre este curso e
          próximas aulas gratuitas.
        </span>
      </label>

      {status === 'error' && (
        <p role="alert" className="mt-3 rounded-2xl border border-red-500/40 bg-red-950/40 p-3 text-sm text-red-100">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={status === 'sending'}
        className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#FACC15] px-5 py-3 text-sm font-black uppercase tracking-wider text-black transition hover:opacity-90 disabled:cursor-wait disabled:opacity-60 sm:w-auto"
      >
        {status === 'sending' ? 'Entrando na lista…' : 'Quero entrar na lista'}
        <ArrowRight className="h-4 w-4" />
      </button>
      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Sem spam: só aviso deste curso e das próximas aulas gratuitas. Você pode pedir a remoção do e-mail quando quiser.
      </p>
    </form>
  );
}

function IntroCard({ intro }: { intro: FreeIntro }) {
  return (
    <article
      className="flex h-full flex-col rounded-3xl border bg-tech-cartao/80 p-5"
      style={{ borderColor: `${intro.color}55` }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          className="rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-widest"
          style={{ color: intro.color, background: `${intro.color}1a` }}
        >
          {segmentForIntro(intro.id)?.label || intro.trail}
        </span>
        <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
          {intro.statusLabel}
        </span>
        {intro.rebuilding && (
          <span className="rounded-full border border-amber-400/60 bg-amber-400/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-amber-200">
            🏗️ Em reconstrução
          </span>
        )}
      </div>
      <h3 className="mt-3 text-lg font-black leading-snug text-white">{intro.title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-300">{intro.objective}</p>
      <p className="mt-3 text-xs font-bold text-slate-400">
        {formatHours(intro.onlineHours)} online · {intro.lessons} lições · {intro.sections} seções
      </p>
      <a
        href={`/introducoes/${intro.slug}`}
        className="mt-4 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#FACC15]/50 px-4 py-3 text-sm font-black text-[#FACC15] transition hover:bg-[#FACC15]/10"
      >
        Abrir introdução gratuita <ArrowRight className="h-4 w-4" />
      </a>
    </article>
  );
}

function IntroDetail({ intro }: { intro: FreeIntro }) {
  return (
    <article>
      <a
        href="/introducoes"
        className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-mono font-bold text-slate-400 transition hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Todas as introduções gratuitas
      </a>

      <section className="mt-4 rounded-[2rem] border bg-tech-cartao/80 p-5 sm:p-8" style={{ borderColor: `${intro.color}55` }}>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest"
            style={{ color: intro.color, background: `${intro.color}1a` }}
          >
            {segmentForIntro(intro.id)?.label || intro.trail}
          </span>
          <span className="rounded-full bg-white/5 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-slate-300">
            {intro.statusLabel}
          </span>
          {intro.rebuilding && (
            <span className="rounded-full border border-amber-400/60 bg-amber-400/10 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-amber-200">
              🏗️ Em reconstrução
            </span>
          )}
        </div>
        <h1 className="mt-4 text-3xl font-black leading-tight tracking-tight text-white font-display sm:text-5xl">
          {intro.title}
        </h1>
        {intro.subtitle && <p className="mt-2 text-sm font-bold text-slate-400">{intro.subtitle}</p>}
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-200">{intro.objective}</p>
        {intro.rebuilding && intro.rebuildingNote && (
          <p className="mt-4 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 text-sm leading-relaxed text-amber-100">
            🏗️ {intro.rebuildingNote}
          </p>
        )}

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
            <Clock3 className="h-5 w-5 text-[#FACC15]" />
            <p className="mt-2 text-sm font-black text-white">Carga honesta</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-300">
              {formatHours(intro.onlineHours)} de conteúdo online no curso completo, carga registrada no certificado após a prova final
              {intro.practiceHours > 0
                ? ` + até ${formatHours(intro.practiceHours)} de prática guiada à parte, não somadas à carga online.`
                : '.'}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
            <BookOpen className="h-5 w-5 text-[#FACC15]" />
            <p className="mt-2 text-sm font-black text-white">Tamanho do curso</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-300">
              {intro.lessons} lições em {intro.sections} seções, com avaliações e prova final no curso completo.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
            <Users className="h-5 w-5 text-[#FACC15]" />
            <p className="mt-2 text-sm font-black text-white">Para quem é</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-300">{intro.audience}</p>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-300">
          <strong className="text-white">Pré-requisito:</strong> {intro.prerequisite}
        </p>
      </section>

      <section className="mt-6 rounded-3xl border border-tech-borda bg-tech-cartao/60 p-5 sm:p-7">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-[#FACC15]">Amostra de verdade</p>
        <h2 className="mt-2 text-2xl font-black text-white">{intro.sample.lessonTitle}</h2>
        <p className="mt-1 text-xs font-bold uppercase tracking-wide text-slate-500">
          Primeira seção: {intro.sample.sectionTitle}
        </p>
        <div className="mt-4 space-y-3">
          {intro.sample.paragraphs.map((paragraph) => (
            <p key={paragraph} className="text-base leading-relaxed text-slate-200">{paragraph}</p>
          ))}
        </div>
        {intro.sample.checklist.length > 0 && (
          <div className="mt-5 rounded-2xl border border-white/10 bg-black/25 p-4">
            <h3 className="text-sm font-black text-white">Na prática, você confere:</h3>
            <ul className="mt-2 space-y-2">
              {intro.sample.checklist.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm leading-relaxed text-slate-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-tech-destaque" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="mt-4 text-xs leading-relaxed text-slate-500">
          Isto é só o começo da primeira lição. A introdução mostra o método sem entregar o curso inteiro.
        </p>
      </section>

      <section className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-3xl border border-tech-borda bg-tech-cartao/60 p-5 sm:p-7">
          <GraduationCap className="h-7 w-7 text-[#FACC15]" />
          <h2 className="mt-2 text-xl font-black text-white">O que você aprende</h2>
          <ol className="mt-4 space-y-3">
            {intro.sectionTitles.map((title, index) => (
              <li key={title} className="flex items-start gap-3 text-sm leading-relaxed text-slate-200">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/5 text-xs font-black text-[#FACC15]">
                  {index + 1}
                </span>
                <span>{title}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="space-y-4">
          <div className="rounded-3xl border border-amber-500/30 bg-amber-500/5 p-5 sm:p-7">
            <ShieldCheck className="h-7 w-7 text-amber-300" />
            <h2 className="mt-2 text-xl font-black text-white">O que este curso não é</h2>
            <ul className="mt-3 space-y-2">
              {intro.notThisCourse.map((item) => (
                <li key={item} className="text-sm leading-relaxed text-slate-200">• {item}</li>
              ))}
            </ul>
            {intro.reviewNote && (
              <p className="mt-4 rounded-2xl border border-white/10 bg-black/25 p-3 text-xs leading-relaxed text-slate-300">
                {intro.reviewNote}
              </p>
            )}
          </div>

          <div className="rounded-3xl border border-tech-borda bg-tech-cartao/60 p-5 sm:p-7">
            <Award className="h-7 w-7 text-[#FACC15]" />
            <h2 className="mt-2 text-xl font-black text-white">Certificado honesto</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              A introdução gratuita não emite certificado. No curso completo, o certificado de
              conclusão de curso livre só sai após lições e prova final aprovada, com código de
              verificação. Não é diploma técnico nem reconhecimento do MEC.
            </p>
          </div>
        </div>
      </section>

      {(() => {
        const product = findEducaProduct(intro.id)
          || (intro.id === 'diagnostico-automotivo-essencial'
            ? findEducaProduct('turma-fundadora') : null);
        return product?.sellable ? (
          <section className="mt-6 rounded-3xl border border-[#00FF66]/50 bg-[#00FF66]/5 p-5 text-center">
            <p className="text-sm leading-relaxed text-slate-200">
              Curso completo por <strong className="text-white">{formatBRL(product.priceCents)} no Pix ou cartão em até 3x</strong>{' '}
              (preço de lançamento) · 12 meses de acesso com atualizações incluídas ·
              garantia de 7 dias · certificado de conclusão verificável, um só, no fim.
            </p>
            <a href={product.id === 'turma-fundadora' ? '/turma-fundadora' : `/cursos?curso=${product.id}`}
              className="mt-4 inline-flex min-h-[52px] items-center justify-center rounded-2xl bg-[#00FF66] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-black transition hover:opacity-90">
              Quero o curso completo
            </a>
          </section>
        ) : null;
      })()}
      <section className="mt-6">
        <WaitlistForm intro={intro} />
      </section>
    </article>
  );
}

export default function EducaFreeIntros({ slug }: { slug?: string }) {
  const [intros, setIntros] = useState<FreeIntro[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/course-intros', { headers: { Accept: 'application/json' } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok || !Array.isArray(data.intros)) {
        throw new Error(data.error || 'Não deu para carregar as introduções agora.');
      }
      setIntros(data.intros);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Não deu para carregar as introduções agora.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = useMemo(
    () => (slug ? intros.find((intro) => intro.slug === slug.toLowerCase()) : undefined),
    [intros, slug],
  );

  useEffect(() => {
    document.title = selected
      ? `${selected.title} — introdução gratuita | HENIZA EDUCA`
      : 'Introduções gratuitas | HENIZA EDUCA';
  }, [selected]);

  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-tech-fundo font-sans text-tech-texto">
      <div className="h-1 bg-gradient-to-r from-[#FACC15] via-slate-300 to-[#FACC15] shadow-[0_0_12px_#FACC15]" />
      <main className="mx-auto w-full max-w-6xl animate-fadeIn px-3 py-6 sm:px-4 sm:py-10">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <a href="/" className="inline-flex min-h-[44px] items-center gap-2 text-sm font-black text-white">
            <DaughterLogo id="educa" size={38} />
          </a>
          <a
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-2xl border border-tech-borda px-4 py-2 text-xs font-black uppercase tracking-wider text-slate-200 transition hover:border-[#FACC15]/60 hover:text-white"
          >
            Voltar à EDUCA
          </a>
        </header>

        {loading && (
          <section className="mx-auto mt-16 max-w-xl rounded-3xl border border-tech-borda bg-tech-cartao/70 p-6 text-center" role="status">
            <GraduationCap className="mx-auto h-8 w-8 text-[#FACC15]" />
            <h1 className="mt-3 text-xl font-black text-white">Carregando introduções gratuitas…</h1>
            <p className="mt-2 text-sm text-slate-400">Buscando os 15 cursos da HENIZA EDUCA.</p>
          </section>
        )}

        {!loading && error && (
          <section className="mx-auto mt-16 max-w-xl rounded-3xl border border-red-500/40 bg-red-950/30 p-6 text-center" role="alert">
            <h1 className="text-xl font-black text-white">As introduções não carregaram</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{error}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-4 inline-flex min-h-[48px] items-center justify-center rounded-2xl bg-[#FACC15] px-5 py-3 text-sm font-black uppercase tracking-wider text-black"
            >
              Tentar de novo
            </button>
          </section>
        )}

        {!loading && !error && slug && !selected && (
          <section className="mx-auto mt-16 max-w-xl rounded-3xl border border-tech-borda bg-tech-cartao/70 p-6 text-center">
            <h1 className="text-xl font-black text-white">Introdução não encontrada</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Este link não corresponde a um dos 15 cursos atuais da HENIZA EDUCA.
            </p>
            <a
              href="/introducoes"
              className="mt-4 inline-flex min-h-[48px] items-center justify-center rounded-2xl bg-[#FACC15] px-5 py-3 text-sm font-black uppercase tracking-wider text-black"
            >
              Ver todas as introduções
            </a>
          </section>
        )}

        {!loading && !error && selected && (
          <div className="mt-6">
            <IntroDetail intro={selected} />
          </div>
        )}

        {!loading && !error && !slug && (
          <>
            <section className="mx-auto mt-8 max-w-3xl text-center">
              <p className="text-xs font-black uppercase tracking-[0.25em] text-[#FACC15]">
                Sem login · sem preço · sem venda nesta página
              </p>
              <h1 className="mt-3 text-4xl font-black leading-tight tracking-tight text-white font-display sm:text-5xl">
                Introduções gratuitas dos 15 cursos
              </h1>
              <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-slate-300">
                Veja o que cada curso ensina, leia uma amostra de verdade, confira a carga
                honesta e entenda o que ele não é. Os cursos completos já estão à venda no Pix ou cartão em até 3x
                (SANTÉ ainda em reconstrução); entre na lista para ser avisado de novidades
                e das próximas aulas gratuitas.
              </p>
            </section>

            {EDUCA_SEGMENTS.map((seg) => {
              const segIntros = intros.filter((intro) => segmentForIntro(intro.id)?.slug === seg.slug);
              if (!segIntros.length) return null;
              return (
                <section key={seg.slug} className="mt-10" aria-label={`Segmento ${seg.label}`}>
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <h2 className="text-2xl font-black text-white font-display">{seg.label}</h2>
                      <p className="mt-1 max-w-2xl text-sm text-slate-400">{seg.audience}</p>
                    </div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {segIntros.length} {segIntros.length === 1 ? 'curso' : 'cursos'}
                    </p>
                  </div>
                  <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {segIntros.map((intro) => (
                      <React.Fragment key={intro.id}>
                        <IntroCard intro={intro} />
                      </React.Fragment>
                    ))}
                  </div>
                </section>
              );
            })}
          </>
        )}

        <p className="mt-12 text-center text-[11px] font-bold uppercase tracking-[0.25em] text-slate-600">
          HENIZA EDUCA · introduções gratuitas · educa.heniza.com/introducoes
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
