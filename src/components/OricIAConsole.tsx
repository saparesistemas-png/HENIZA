import React, { useState } from 'react';
import { authHeaders } from '../services/onlineSession';

type VehicleContext = { plate: string; chassis: string; make: string; model: string };

type Props = {
  lang: 'pt' | 'en' | 'es';
  setSuccessToast: (msg: string | null) => void;
  vehicle: VehicleContext;
};

type Source = { title: string; url?: string | null };

export default function OricIAConsole({ lang, setSuccessToast, vehicle }: Props) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [sources, setSources] = useState<Source[]>([]);
  const [knowledgeCount, setKnowledgeCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const ask = async () => {
    const message = question.trim();
    if (message.length < 2 || loading) return;
    setLoading(true);
    setAnswer('');
    setSources([]);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          message,
          domain: 'automotivo',
          mode: 'chat',
          make: vehicle.make,
          model: vehicle.model,
        }),
      });
      const payload = await response.json();
      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error || 'OricIA indisponível.');
      }
      setAnswer(String(payload.data?.answer || 'A IA não retornou uma resposta.'));
      setSources(Array.isArray(payload.meta?.sources) ? payload.meta.sources : []);
      setKnowledgeCount(Number(payload.meta?.knowledgeCount) || 0);
      setSuccessToast('OricIA concluiu a consulta.');
    } catch (error) {
      setAnswer(error instanceof Error ? error.message : 'Não foi possível consultar o OricIA.');
    } finally {
      setLoading(false);
    }
  };

  const vehicleLabel = [vehicle.make, vehicle.model].filter(Boolean).join(' ');

  return (
    <section className="max-w-5xl mx-auto space-y-4">
      <header className="rounded-2xl border border-tech-borda bg-tech-cartao p-4 sm:p-5">
        <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-tech-destaque">TrindIA · Oráculo</p>
        <h2 className="mt-1 text-xl font-black text-white">OricIA — Conhecimento técnico</h2>
        <p className="mt-2 text-sm text-slate-400">
          Consulta técnica com IA e, quando disponível, conhecimento interno revisado e aprovado.
        </p>
        {vehicleLabel && (
          <p className="mt-3 text-xs text-slate-300">Contexto do veículo: <strong>{vehicleLabel}</strong></p>
        )}
      </header>

      <div className="rounded-2xl border border-tech-borda bg-tech-cartao p-4 sm:p-5 space-y-3">
        <label className="block text-xs font-bold text-slate-300" htmlFor="oricia-question">
          {lang === 'en' ? 'Technical question' : lang === 'es' ? 'Pregunta técnica' : 'Pergunta técnica'}
        </label>
        <textarea
          id="oricia-question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          rows={4}
          maxLength={8000}
          placeholder="Descreva a dúvida, código DTC, sintoma ou procedimento que precisa validar..."
          className="w-full rounded-xl border border-tech-borda bg-tech-fundo p-3 text-sm text-white outline-none focus:border-tech-destaque"
        />
        <button
          type="button"
          onClick={() => void ask()}
          disabled={loading || question.trim().length < 2}
          className="w-full rounded-xl bg-tech-destaque px-4 py-3 text-sm font-black text-tech-fundo disabled:opacity-50"
        >
          {loading ? 'Consultando...' : 'Consultar OricIA'}
        </button>
      </div>

      {answer && (
        <article className="rounded-2xl border border-tech-borda bg-tech-cartao p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-tech-borda pb-3">
            <h3 className="text-sm font-black text-tech-destaque">Resposta técnica</h3>
            <span className="text-[10px] text-slate-400">
              {knowledgeCount > 0 ? `${knowledgeCount} fonte(s) interna(s) aprovada(s)` : 'Sem fonte interna aprovada vinculada'}
            </span>
          </div>
          <div className="whitespace-pre-wrap break-words pt-4 text-sm leading-7 text-slate-200">{answer}</div>
          {sources.length > 0 && (
            <div className="mt-4 border-t border-tech-borda pt-3">
              <h4 className="mb-2 text-xs font-bold text-slate-300">Fontes e referências para conferir</h4>
              <ul className="space-y-1">
                {sources.map((source, index) => (
                  <li key={index} className="text-xs text-slate-400">
                    {source.url ? (
                      <a href={source.url} target="_blank" rel="noreferrer" className="text-tech-destaque underline">
                        {source.title}
                      </a>
                    ) : source.title}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </article>
      )}

      <p className="text-[11px] leading-relaxed text-slate-500">
        O OricIA não substitui o manual do fabricante, medições no veículo nem a validação do profissional.
        Respostas sem fontes aprovadas são sugestões geradas por IA e precisam ser conferidas.
      </p>
    </section>
  );
}
