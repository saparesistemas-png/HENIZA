import React, { useEffect, useMemo, useState } from 'react';
import { authHeaders } from '../services/onlineSession';

type VehicleContext = { plate: string; chassis: string; make: string; model: string };

type Props = {
  lang: 'pt' | 'en' | 'es';
  setSuccessToast: (msg: string | null) => void;
  vehicle: VehicleContext;
};

type Citation = {
  n: number;
  id: string;
  sourceId: string;
  title: string;
  origin: string;
  section: string;
  excerpt: string;
};

type Source = {
  id: string;
  kind: 'licao' | 'apostila';
  title: string;
  origin: string;
  section?: string;
  lessonNumber?: number;
};

type Notebook = {
  id: string;
  title: string;
  description: string;
  lessonCount: number;
  sourceCount: number;
};

type Tab = 'perguntar' | 'fontes' | 'resumo';

const SUGGESTIONS = [
  'Alternador inteligente com bateria AGM: o que testar antes de condenar?',
  'Luz de bateria acesa com 12,1V: qual o primeiro teste?',
  'Como provar a peça antes de orçar para o cliente?',
  'Qual o torque do cabeçote?',
];

export default function OricIAConsole({ setSuccessToast, vehicle }: Props) {
  const [tab, setTab] = useState<Tab>('perguntar');
  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [sources, setSources] = useState<Source[]>([]);
  const [summary, setSummary] = useState<{ text: string; citations: Citation[] } | null>(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [mode, setMode] = useState('');
  const [citations, setCitations] = useState<Citation[]>([]);
  const [openCitation, setOpenCitation] = useState<number | null>(null);
  const [sourceFilter, setSourceFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch('/api/oricia', { headers: authHeaders() });
        const payload = await response.json();
        if (!response.ok || !payload?.ok) throw new Error(payload?.error || 'OricIA indisponível.');
        if (cancelled) return;
        setNotebook(payload.notebook || null);
        setSources(Array.isArray(payload.sources) ? payload.sources : []);
        setSummary(payload.summary || null);
      } catch (error) {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : 'Não foi possível abrir o caderno.');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const ask = async (raw?: string) => {
    const message = (raw ?? question).trim();
    if (message.length < 2 || loading) return;
    setQuestion(message);
    setLoading(true);
    setAnswer('');
    setMode('');
    setCitations([]);
    setOpenCitation(null);
    try {
      const response = await fetch('/api/oricia', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ question: message }),
      });
      const payload = await response.json();
      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error || 'OricIA indisponível.');
      }
      setAnswer(String(payload.answer || 'A OricIA não retornou resposta.'));
      setMode(String(payload.mode || ''));
      setCitations(Array.isArray(payload.citations) ? payload.citations : []);
      setSuccessToast(
        payload.mode === 'nao-sei'
          ? 'OricIA: sem fonte para isso — ela disse “não sei”.'
          : 'OricIA respondeu com fonte citada.'
      );
    } catch (error) {
      setAnswer(error instanceof Error ? error.message : 'Não foi possível consultar a OricIA.');
      setMode('erro');
    } finally {
      setLoading(false);
    }
  };

  const filteredSources = useMemo(() => {
    const term = sourceFilter.trim().toLowerCase();
    if (!term) return sources;
    return sources.filter((s) =>
      `${s.title} ${s.section || ''} ${s.origin}`.toLowerCase().includes(term)
    );
  }, [sources, sourceFilter]);

  const vehicleLabel = [vehicle.make, vehicle.model].filter(Boolean).join(' ');
  const modeLabel =
    mode === 'ia-com-fonte'
      ? 'Resposta só das fontes, com citação'
      : mode === 'sem-ia'
        ? 'OricIA sem IA — só trechos das fontes'
        : mode === 'nao-sei'
          ? 'Sem fonte no caderno'
          : '';

  const renderAnswer = (text: string, cites: Citation[]) => {
    const parts = text.split(/(\[\d+\])/g);
    return parts.map((part, index) => {
      const match = part.match(/^\[(\d+)\]$/);
      if (!match) return <span key={index}>{part}</span>;
      const n = Number(match[1]);
      const citation = cites.find((c) => c.n === n);
      if (!citation) return <span key={index}>{part}</span>;
      return (
        <button
          key={index}
          type="button"
          onClick={() => setOpenCitation(openCitation === n ? null : n)}
          aria-label={`Ver fonte ${n}: ${citation.title}`}
          className="mx-0.5 inline-flex min-h-6 min-w-6 items-center justify-center rounded-full border border-tech-destaque/60 bg-tech-destaque/15 px-1.5 align-baseline text-[11px] font-black text-tech-destaque"
        >
          {n}
        </button>
      );
    });
  };

  const citationCard = (citation: Citation) => (
    <div
      key={citation.id}
      className="rounded-xl border border-tech-destaque/40 bg-tech-fundo p-3"
    >
      <p className="text-xs font-black text-tech-destaque">
        [{citation.n}] {citation.title}
      </p>
      <p className="mt-0.5 text-[11px] text-slate-400">{citation.origin}</p>
      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-200">
        {citation.excerpt}
      </p>
    </div>
  );

  const tabButton = (id: Tab, label: string) => (
    <button
      type="button"
      onClick={() => setTab(id)}
      aria-pressed={tab === id}
      className={`flex-1 rounded-xl px-3 py-3 text-sm font-black ${
        tab === id
          ? 'bg-tech-destaque text-tech-fundo'
          : 'border border-tech-borda bg-tech-fundo text-slate-300'
      }`}
    >
      {label}
    </button>
  );

  return (
    <section className="mx-auto w-full max-w-5xl space-y-4 overflow-x-hidden">
      <header className="rounded-2xl border border-tech-borda bg-tech-cartao p-4 sm:p-5">
        <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-tech-destaque">
          TrindIA · Memória com fonte
        </p>
        <h2 className="mt-1 break-words text-xl font-black text-white">
          OricIA — Caderno {notebook?.title || 'EDUCA — OficIA'}
        </h2>
        <p className="mt-2 break-words text-sm leading-6 text-slate-400">
          {notebook?.description ||
            'Responde só com base nas lições do curso OficIA e na apostila, citando a fonte. Sem fonte, diz “não sei”.'}
        </p>
        {notebook && (
          <p className="mt-3 text-xs font-bold text-slate-300">
            {notebook.lessonCount} lições + apostila · {notebook.sourceCount} fontes ligadas
          </p>
        )}
        {vehicleLabel && (
          <p className="mt-2 text-xs text-slate-400">
            Contexto do veículo: <strong className="text-slate-200">{vehicleLabel}</strong>
          </p>
        )}
        {loadError && <p className="mt-3 text-sm font-bold text-red-300">{loadError}</p>}
      </header>

      <nav className="flex gap-2" aria-label="Abas do caderno OricIA">
        {tabButton('perguntar', 'Perguntar')}
        {tabButton('fontes', 'Fontes')}
        {tabButton('resumo', 'Resumo')}
      </nav>

      {tab === 'perguntar' && (
        <>
          <div className="space-y-3 rounded-2xl border border-tech-borda bg-tech-cartao p-4 sm:p-5">
            <label className="block text-xs font-bold text-slate-300" htmlFor="oricia-question">
              Pergunte ao caderno EDUCA
            </label>
            <textarea
              id="oricia-question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              rows={3}
              maxLength={600}
              placeholder="Ex.: alternador inteligente com bateria AGM, o que testar antes de condenar?"
              className="w-full rounded-xl border border-tech-borda bg-tech-fundo p-3 text-base text-white outline-none focus:border-tech-destaque"
            />
            <button
              type="button"
              onClick={() => void ask()}
              disabled={loading || question.trim().length < 2}
              className="w-full rounded-xl bg-tech-destaque px-4 py-3.5 text-base font-black text-tech-fundo disabled:opacity-50"
            >
              {loading ? 'Consultando as fontes...' : 'Perguntar à OricIA'}
            </button>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => void ask(suggestion)}
                  disabled={loading}
                  className="max-w-full break-words rounded-full border border-tech-borda bg-tech-fundo px-3 py-2 text-left text-xs font-bold text-slate-300 disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

          {answer && (
            <article className="rounded-2xl border border-tech-borda bg-tech-cartao p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-tech-borda pb-3">
                <h3 className="text-sm font-black text-tech-destaque">Resposta da OricIA</h3>
                {modeLabel && <span className="text-[11px] font-bold text-slate-400">{modeLabel}</span>}
              </div>
              <div className="whitespace-pre-wrap break-words pt-4 text-base leading-7 text-slate-200">
                {renderAnswer(answer, citations)}
              </div>
              {citations.length > 0 && (
                <p className="mt-3 text-xs text-slate-400">
                  Toque no selo numerado para abrir o trecho exato da fonte.
                </p>
              )}
              <div className="mt-3 space-y-2">
                {citations
                  .filter((c) => openCitation === c.n)
                  .map((citation) => citationCard(citation))}
              </div>
            </article>
          )}
        </>
      )}

      {tab === 'fontes' && (
        <div className="space-y-3 rounded-2xl border border-tech-borda bg-tech-cartao p-4 sm:p-5">
          <label className="block text-xs font-bold text-slate-300" htmlFor="oricia-source-filter">
            Fontes ligadas neste caderno ({filteredSources.length})
          </label>
          <input
            id="oricia-source-filter"
            value={sourceFilter}
            onChange={(event) => setSourceFilter(event.target.value)}
            placeholder="Buscar lição ou seção..."
            className="w-full rounded-xl border border-tech-borda bg-tech-fundo p-3 text-base text-white outline-none focus:border-tech-destaque"
          />
          <ul className="space-y-2">
            {filteredSources.map((source) => (
              <li
                key={source.id}
                className="break-words rounded-xl border border-tech-borda bg-tech-fundo p-3"
              >
                <p className="text-sm font-bold text-slate-100">{source.title}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">{source.origin}</p>
              </li>
            ))}
          </ul>
          {filteredSources.length === 0 && (
            <p className="text-sm text-slate-400">Nenhuma fonte com esse nome neste caderno.</p>
          )}
        </div>
      )}

      {tab === 'resumo' && (
        <article className="rounded-2xl border border-tech-borda bg-tech-cartao p-4 sm:p-5">
          <h3 className="text-sm font-black text-tech-destaque">Resumo do caderno</h3>
          <div className="whitespace-pre-wrap break-words pt-3 text-base leading-7 text-slate-200">
            {summary?.text || 'Carregando o resumo das fontes...'}
          </div>
          {summary && summary.citations.length > 0 && (
            <div className="mt-4 space-y-2">
              {summary.citations.map((citation) => citationCard(citation))}
            </div>
          )}
        </article>
      )}

      <p className="break-words text-[11px] leading-relaxed text-slate-500">
        A OricIA aconselha com base nas fontes do caderno e não executa nada sozinha. Ela não
        substitui o manual do fabricante, medições no veículo nem a validação do profissional.
        Especificação de modelo — torque, medida e limite — é sempre do manual.
      </p>
    </section>
  );
}
