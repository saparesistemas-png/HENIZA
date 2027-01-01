import React, { useEffect, useState } from 'react';
import { ArrowLeft, FlaskConical, Globe2, Radar, ShieldCheck, Users } from 'lucide-react';
import { DaughterLogo } from './HenizaBrand';

/**
 * HENIZA EDUCA — Radar, Lab, Conexões e internacional (autorizado
 * pelo Tael em 2027-01-01). Uma plataforma integrada e um único
 * Banco Integrado de Oportunidades: o sinal do Radar, o desejo do
 * aluno e a demanda da empresa vivem no mesmo banco. Sinal não é
 * demanda comprovada, não vira curso sozinho, piloto do Lab só com
 * revisor real e Conexões só depois de demanda verificada, com
 * decisão humana. Sem promessa de emprego ou habilitação. Gratuito.
 */

type Lang = 'pt-BR' | 'es' | 'en';
const inputCls =
  'w-full rounded-2xl border border-tech-borda bg-black/40 px-4 py-3 text-base text-white placeholder:text-slate-500 outline-none focus:border-[#FACC15]';
const labelCls = 'block text-xs font-black uppercase tracking-widest text-slate-400';
const cardCls = 'rounded-3xl border border-tech-borda bg-tech-cartao/70 p-5 sm:p-6';

const COPY: Record<Lang, Record<string, string>> = {
  'pt-BR': {
    title: 'Radar, Lab e Conexões', sub: 'HENIZA EDUCA · oportunidades e competências',
    intro: 'A EDUCA não é só catálogo de cursos: ela escuta o que pessoas querem aprender, o que empresas precisam e quais ofícios estão pouco atendidos — tudo no mesmo Banco Integrado de Oportunidades.',
    radar: 'Radar HENIZA', radarText: 'Envie um sinal: ofício pouco atendido, competência nova, problema de empresa ou lacuna de treinamento, com país, região e fonte quando tiver. Sinal entra para investigação — não é demanda comprovada e não vira curso sozinho.',
    lab: 'Lab HENIZA', labText: 'Sinal forte vira hipótese e piloto pequeno, medido antes de ampliar. Formação só abre com evidência, revisor real da profissão e decisão da HENIZA. Nada é vendido antes de estar pronto.',
    conexoes: 'Conexões HENIZA', conexoesText: 'Empresa verificada e gente querendo aprender só se encontram pela HENIZA, com decisão humana. Não é vaga pública, nenhum contato é compartilhado sozinho e não há promessa de emprego ou contratação.',
    intl: 'Internacional', intlText: 'Português, espanhol e inglês. Cada sinal guarda país, região e idioma original; demanda de um país não é transportada automaticamente para outro e a lei de cada lugar é respeitada.',
    formTitle: 'Enviar um sinal para o Radar (grátis)',
    name: 'Seu nome *', email: 'E-mail de resposta *', signalTitle: 'Título do sinal *',
    type: 'Tipo de sinal *', country: 'País (sigla) *', region: 'Região / cidade',
    language: 'Idioma original *', tags: 'Competências relacionadas * (separadas por vírgula)',
    desc: 'Descreva o sinal *', evidence: 'Evidência (o que você viu, onde e quando)',
    source: 'Link da fonte (opcional)',
    consent: 'Autorizo a HENIZA EDUCA a guardar este sinal em privado, investigar e responder pelo e-mail informado. Entendi que sinal não é demanda comprovada, não vira curso sozinho e não promete emprego.',
    send: 'Enviar sinal (grátis)', sending: 'Enviando…', received: 'Sinal recebido ✓',
    learn: 'Quero aprender um ofício', company: 'Sou empresa ou gestor', specialist: 'Sou profissional da área',
    back: 'Voltar à EDUCA', fail: 'Não deu para enviar agora. Nada foi confirmado; tente de novo.',
    offline: 'Servidor indisponível agora. Nada foi confirmado; confira a internet e tente de novo.',
  },
  es: {
    title: 'Radar, Lab y Conexiones', sub: 'HENIZA EDUCA · oportunidades y competencias',
    intro: 'EDUCA no es solo un catálogo de cursos: escucha lo que las personas quieren aprender, lo que las empresas necesitan y qué oficios están poco atendidos — todo en el mismo Banco Integrado de Oportunidades.',
    radar: 'Radar HENIZA', radarText: 'Envía una señal: oficio poco atendido, competencia nueva, problema de empresa o brecha de formación, con país, región y fuente cuando la tengas. La señal entra para investigación — no es demanda comprobada y no se convierte en curso por sí sola.',
    lab: 'Lab HENIZA', labText: 'Una señal fuerte se vuelve hipótesis y piloto pequeño, medido antes de ampliar. La formación solo abre con evidencia, revisor real de la profesión y decisión de HENIZA. Nada se vende antes de estar listo.',
    conexoes: 'Conexiones HENIZA', conexoesText: 'Empresa verificada y personas que quieren aprender solo se encuentran por medio de HENIZA, con decisión humana. No es una vacante pública, ningún contacto se comparte solo y no hay promesa de empleo o contratación.',
    intl: 'Internacional', intlText: 'Portugués, español e inglés. Cada señal guarda país, región e idioma original; la demanda de un país no se transporta automáticamente a otro y se respeta la ley de cada lugar.',
    formTitle: 'Enviar una señal al Radar (gratis)',
    name: 'Tu nombre *', email: 'Correo de respuesta *', signalTitle: 'Título de la señal *',
    type: 'Tipo de señal *', country: 'País (sigla) *', region: 'Región / ciudad',
    language: 'Idioma original *', tags: 'Competencias relacionadas * (separadas por coma)',
    desc: 'Describe la señal *', evidence: 'Evidencia (qué viste, dónde y cuándo)',
    source: 'Enlace de la fuente (opcional)',
    consent: 'Autorizo a HENIZA EDUCA a guardar esta señal en privado, investigarla y responder al correo informado. Entiendo que una señal no es demanda comprobada, no se convierte en curso por sí sola y no promete empleo.',
    send: 'Enviar señal (gratis)', sending: 'Enviando…', received: 'Señal recibida ✓',
    learn: 'Quiero aprender un oficio', company: 'Soy empresa o gestor', specialist: 'Soy profesional del área',
    back: 'Volver a EDUCA', fail: 'No se pudo enviar ahora. Nada fue confirmado; inténtalo de nuevo.',
    offline: 'Servidor no disponible ahora. Nada fue confirmado; revisa internet e inténtalo de nuevo.',
  },
  en: {
    title: 'Radar, Lab and Connections', sub: 'HENIZA EDUCA · opportunities and skills',
    intro: 'EDUCA is not just a course catalogue: it listens to what people want to learn, what companies need and which trades are underserved — all in the same Integrated Opportunity Bank.',
    radar: 'HENIZA Radar', radarText: 'Send a signal: an underserved trade, a new skill, a company problem or a training gap, with country, region and source when you have one. A signal enters investigation — it is not proven demand and does not become a course by itself.',
    lab: 'HENIZA Lab', labText: 'A strong signal becomes a hypothesis and a small pilot, measured before scaling. Training only opens with evidence, a real reviewer from the profession and a HENIZA decision. Nothing is sold before it is ready.',
    conexoes: 'HENIZA Connections', conexoesText: 'A verified company and people who want to learn only meet through HENIZA, with a human decision. It is not a public job posting, no contact is shared automatically and there is no promise of a job or hiring.',
    intl: 'International', intlText: 'Portuguese, Spanish and English. Every signal keeps its country, region and original language; demand from one country is not automatically carried to another and local law is respected.',
    formTitle: 'Send a signal to the Radar (free)',
    name: 'Your name *', email: 'Reply e-mail *', signalTitle: 'Signal title *',
    type: 'Signal type *', country: 'Country (code) *', region: 'Region / city',
    language: 'Original language *', tags: 'Related skills * (comma-separated)',
    desc: 'Describe the signal *', evidence: 'Evidence (what you saw, where and when)',
    source: 'Source link (optional)',
    consent: 'I authorize HENIZA EDUCA to keep this signal private, investigate it and reply to the e-mail provided. I understand a signal is not proven demand, does not become a course by itself and does not promise a job.',
    send: 'Send signal (free)', sending: 'Sending…', received: 'Signal received ✓',
    learn: 'I want to learn a trade', company: 'I am a company or manager', specialist: 'I am a professional in the field',
    back: 'Back to EDUCA', fail: 'Could not send now. Nothing was confirmed; please try again.',
    offline: 'Server unavailable now. Nothing was confirmed; check your connection and try again.',
  },
};

const TYPES: Record<Lang, [string, string][]> = {
  'pt-BR': [
    ['research_signal', 'Sinal de pesquisa / tendência'], ['occupation', 'Ocupação ou profissão pouco atendida'],
    ['practical_trade', 'Ofício prático'], ['task', 'Atividade difícil de preencher'],
    ['competency', 'Competência nova exigida'], ['business_problem', 'Problema de empresa sem formação adequada'],
    ['training_gap', 'Lacuna de treinamento'],
  ],
  es: [
    ['research_signal', 'Señal de investigación / tendencia'], ['occupation', 'Ocupación o profesión poco atendida'],
    ['practical_trade', 'Oficio práctico'], ['task', 'Actividad difícil de cubrir'],
    ['competency', 'Competencia nueva exigida'], ['business_problem', 'Problema de empresa sin formación adecuada'],
    ['training_gap', 'Brecha de formación'],
  ],
  en: [
    ['research_signal', 'Research / trend signal'], ['occupation', 'Underserved occupation or profession'],
    ['practical_trade', 'Practical trade'], ['task', 'Hard-to-fill activity'],
    ['competency', 'New skill required'], ['business_problem', 'Company problem without suitable training'],
    ['training_gap', 'Training gap'],
  ],
};

export default function EducaOportunidades() {
  const initial = (new URLSearchParams(window.location.search).get('lang') || 'pt-BR') as Lang;
  const [lang, setLang] = useState<Lang>(COPY[initial] ? initial : 'pt-BR');
  const c = COPY[lang];
  const [form, setForm] = useState({
    name: '', email: '', title: '', recordType: 'research_signal', country: 'BR',
    region: '', language: 'pt-BR', competencyTags: '', description: '',
    evidence: '', evidenceUrl: '', website: '',
  });
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => { document.title = `${c.title} · HENIZA EDUCA`; }, [c.title]);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));
  const pickLang = (next: Lang) => {
    setLang(next);
    setForm((f) => ({ ...f, language: next, country: next === 'pt-BR' ? 'BR' : f.country }));
    const url = new URL(window.location.href);
    url.searchParams.set('lang', next);
    window.history.replaceState(null, '', url);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMsg(c.sending);
    try {
      const res = await fetch('/api/course-intros?action=radar-signal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, consent }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) { setMsg(json?.error || c.fail); return; }
      setDone(true);
      setMsg(json.message || c.received);
    } catch {
      setMsg(c.offline);
    } finally {
      setBusy(false);
    }
  };

  const modules = [
    [Radar, c.radar, c.radarText], [FlaskConical, c.lab, c.labText],
    [Users, c.conexoes, c.conexoesText], [Globe2, c.intl, c.intlText],
  ] as const;

  return (
    <main className="min-h-screen overflow-x-clip bg-tech-fundo px-4 py-8 font-sans text-white">
      <div className="mx-auto w-full max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <a href="/" className="inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-slate-300 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> {c.back}
          </a>
          <div className="flex gap-1.5" role="group" aria-label="Idioma / Idioma / Language">
            {(['pt-BR', 'es', 'en'] as Lang[]).map((l) => (
              <button key={l} type="button" onClick={() => pickLang(l)} aria-pressed={lang === l}
                className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-black ${lang === l ? 'bg-[#FACC15] text-black' : 'border border-slate-600 text-slate-200'}`}>
                {l === 'pt-BR' ? 'PT' : l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <DaughterLogo id="educa" size={52} />
          <div>
            <h1 className="text-2xl font-black sm:text-3xl">{c.title}</h1>
            <p className="text-sm text-slate-400">{c.sub}</p>
          </div>
        </div>
        <p className="mt-5 text-sm leading-relaxed text-slate-300 sm:text-base">{c.intro}</p>

        <section className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {modules.map(([Icon, title, text]) => (
            <article key={title} className={cardCls}>
              <h2 className="flex items-center gap-2 text-base font-black">
                <Icon className="h-5 w-5 shrink-0 text-[#FACC15]" /> {title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{text}</p>
            </article>
          ))}
        </section>

        <nav className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3" aria-label={c.title}>
          <a href="/cursos" className="inline-flex min-h-[52px] items-center justify-center rounded-2xl border border-[#00FF66]/60 px-4 py-3 text-center text-sm font-black text-[#00FF66]">{c.learn}</a>
          <a href="/empresa" className="inline-flex min-h-[52px] items-center justify-center rounded-2xl border border-[#FACC15]/60 px-4 py-3 text-center text-sm font-black text-[#FACC15]">{c.company}</a>
          <a href="/professor?cadastro=revisor" className="inline-flex min-h-[52px] items-center justify-center rounded-2xl border border-slate-500/60 px-4 py-3 text-center text-sm font-black text-white">{c.specialist}</a>
        </nav>

        {done ? (
          <section role="status" className="mt-4 rounded-3xl border border-[#00FF66]/50 bg-[#00FF66]/10 p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-black text-[#00FF66]">
              <ShieldCheck className="h-5 w-5" /> {c.received}
            </h2>
            <p className="mt-2 break-words text-sm leading-relaxed text-slate-200">{msg}</p>
          </section>
        ) : (
          <form onSubmit={submit} className={`${cardCls} mt-4 space-y-4`}>
            <h2 className="text-base font-black">{c.formTitle}</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="radar-name" className={labelCls}>{c.name}</label>
                <input id="radar-name" required value={form.name} onChange={set('name')} autoComplete="name"
                  className={`${inputCls} mt-1.5`} placeholder="—" />
              </div>
              <div>
                <label htmlFor="radar-email" className={labelCls}>{c.email}</label>
                <input id="radar-email" type="email" required value={form.email} onChange={set('email')} autoComplete="email"
                  className={`${inputCls} mt-1.5`} placeholder="voce@email.com" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="radar-title" className={labelCls}>{c.signalTitle}</label>
                <input id="radar-title" required value={form.title} onChange={set('title')}
                  className={`${inputCls} mt-1.5`} placeholder="Ex.: reparo de bateria de veículo elétrico" />
              </div>
              <div>
                <label htmlFor="radar-type" className={labelCls}>{c.type}</label>
                <select id="radar-type" value={form.recordType} onChange={set('recordType')} className={`${inputCls} mt-1.5`}>
                  {TYPES[lang].map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="radar-lang" className={labelCls}>{c.language}</label>
                <select id="radar-lang" value={form.language} onChange={set('language')} className={`${inputCls} mt-1.5`}>
                  <option value="pt-BR">Português (Brasil)</option>
                  <option value="es">Español</option>
                  <option value="en">English</option>
                </select>
              </div>
              <div>
                <label htmlFor="radar-country" className={labelCls}>{c.country}</label>
                <input id="radar-country" required maxLength={2} value={form.country} onChange={set('country')}
                  className={`${inputCls} mt-1.5 uppercase`} placeholder="BR" autoComplete="country" />
              </div>
              <div>
                <label htmlFor="radar-region" className={labelCls}>{c.region}</label>
                <input id="radar-region" value={form.region} onChange={set('region')}
                  className={`${inputCls} mt-1.5`} placeholder="Ex.: Caraguatatuba/SP" />
              </div>
            </div>
            <div>
              <label htmlFor="radar-tags" className={labelCls}>{c.tags}</label>
              <input id="radar-tags" required value={form.competencyTags} onChange={set('competencyTags')}
                className={`${inputCls} mt-1.5`} placeholder="Ex.: baterias, diagnóstico, segurança" />
            </div>
            <div>
              <label htmlFor="radar-desc" className={labelCls}>{c.desc}</label>
              <textarea id="radar-desc" required rows={5} value={form.description} onChange={set('description')}
                className={`${inputCls} mt-1.5`} placeholder="O que está faltando, para quem, e o que mudaria se essa competência existisse?" />
            </div>
            <div>
              <label htmlFor="radar-evidence" className={labelCls}>{c.evidence}</label>
              <textarea id="radar-evidence" rows={3} value={form.evidence} onChange={set('evidence')}
                className={`${inputCls} mt-1.5`} placeholder="Fonte, data e limite do que você viu — sem inventar número." />
            </div>
            <div>
              <label htmlFor="radar-source" className={labelCls}>{c.source}</label>
              <input id="radar-source" type="url" value={form.evidenceUrl} onChange={set('evidenceUrl')}
                className={`${inputCls} mt-1.5`} placeholder="https://…" />
            </div>
            <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true"
              value={form.website} onChange={set('website')}
              className="absolute -left-[9999px] h-0 w-0 opacity-0" />
            <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-black/30 p-4 text-sm leading-relaxed text-slate-300">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 accent-[#FACC15]" />
              <span>{c.consent}</span>
            </label>
            {msg && (
              <p role="status" className="break-words rounded-2xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-4 py-3 text-sm font-bold text-[#FACC15]">{msg}</p>
            )}
            <button type="submit" disabled={busy}
              className="inline-flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-[#FACC15] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-black transition hover:opacity-90 disabled:opacity-60">
              {busy ? c.sending : c.send}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
