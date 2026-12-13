import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  GraduationCap,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  fetchEscola,
  formatProofAccuracy,
  type EscolaLesson,
  type EscolaStats,
  type EscolaTrack,
} from '../services/platform';
import { fieldCls } from './WorkshopFormFields';

/**
 * Escola OficIA: lições curtas nascidas de casos reais fechados e
 * anonimizados da rede (sem placa, cliente ou nome da oficina).
 * Visível para todo usuário logado, atrás de um botão no topo —
 * não polui a tela do setor.
 */

const STEP_LABELS = ['Sintoma', 'Teste', 'Prova', 'Causa'];

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function LessonCard({ lesson }: { lesson: EscolaLesson }) {
  return (
    <article className="rounded-2xl border border-tech-borda bg-tech-fundo/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h4 className="min-w-0 flex-1 text-base font-black leading-snug text-white">
          {lesson.title}
        </h4>
        {typeof lesson.cases === 'number' && lesson.cases > 0 && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-tech-destaque/40 bg-tech-destaque/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-tech-destaque">
            <ShieldCheck className="h-3.5 w-3.5" />
            Baseado em {lesson.cases} {lesson.cases === 1 ? 'caso real' : 'casos reais'} anonimizados
          </span>
        )}
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold">
        {lesson.system && (
          <span className="rounded-full bg-tech-destaque/15 px-2.5 py-1 uppercase tracking-wide text-tech-destaque">
            {lesson.system}
          </span>
        )}
        {lesson.dtc && (
          <span className="rounded-full border border-tech-borda bg-tech-cartao px-2.5 py-1 font-mono text-slate-200">
            {lesson.dtc}
          </span>
        )}
        {lesson.model && (
          <span className="rounded-full border border-tech-borda bg-tech-cartao px-2.5 py-1 text-slate-300">
            {lesson.model}
          </span>
        )}
      </div>

      {lesson.summary && (
        <p className="mt-3 text-sm leading-relaxed text-slate-300">{lesson.summary}</p>
      )}

      {lesson.steps.length > 0 && (
        <ol className="mt-3 space-y-2">
          {lesson.steps.map((step, i) => (
            <li key={i} className="flex items-start gap-3 text-sm text-slate-200">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-tech-destaque text-[11px] font-black text-tech-fundo">
                {i + 1}
              </span>
              <span className="leading-relaxed">
                {STEP_LABELS[i] && lesson.steps.length <= STEP_LABELS.length && (
                  <strong className="text-tech-destaque">{STEP_LABELS[i]}: </strong>
                )}
                {step}
              </span>
            </li>
          ))}
        </ol>
      )}

      {lesson.commonMistake && (
        <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm leading-relaxed text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>Erro comum:</strong> {lesson.commonMistake}
          </span>
        </p>
      )}
    </article>
  );
}

export default function EscolaOficIA() {
  const [lessons, setLessons] = useState<EscolaLesson[]>([]);
  const [backendTracks, setBackendTracks] = useState<EscolaTrack[] | undefined>(undefined);
  const [stats, setStats] = useState<EscolaStats | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [searchedQuery, setSearchedQuery] = useState('');
  const [trail, setTrail] = useState<string>('todas');

  const load = useCallback(async (q: string) => {
    setLoading(true);
    const result = await fetchEscola(q);
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError('');
    setLessons(result.data.lessons);
    setBackendTracks(result.data.tracks);
    if (result.data.stats) setStats(result.data.stats);
    setSearchedQuery(q.trim());
  }, []);

  useEffect(() => {
    void load('');
  }, [load]);

  // Trilhas por sistema: as do backend quando vierem; senão derivadas
  // das lições. Só sistema com lição aparece (sem trilha vazia inventada).
  const trails = useMemo(() => {
    if (backendTracks?.length) {
      return backendTracks.map((track) => ({ system: track.label, count: track.lessons }));
    }
    const bySystem = new Map<string, number>();
    for (const lesson of lessons) {
      if (!lesson.system) continue;
      bySystem.set(lesson.system, (bySystem.get(lesson.system) || 0) + 1);
    }
    return [...bySystem.entries()]
      .map(([system, count]) => ({ system, count }))
      .sort((a, b) => b.count - a.count || a.system.localeCompare(b.system));
  }, [lessons, backendTracks]);

  const visibleLessons = useMemo(
    () =>
      trail === 'todas'
        ? lessons
        : lessons.filter(
            (lesson) => lesson.system && normalizeText(lesson.system) === normalizeText(trail),
          ),
    [lessons, trail],
  );

  const proofAccuracy = formatProofAccuracy(stats?.proofAccuracy);

  return (
    <section
      aria-label="Escola OficIA"
      className="rounded-2xl border border-tech-destaque/30 bg-tech-cartao p-4 shadow-lg sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-tech-destaque/40 bg-tech-fundo text-tech-destaque">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-white">Escola OficIA</h3>
            <p className="text-xs text-slate-400">
              Lições de casos reais fechados na rede, anonimizados — sem placa, cliente ou nome da
              oficina.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void load(searchedQuery)}
          disabled={loading}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-tech-borda bg-tech-fundo px-4 py-2.5 text-xs font-bold text-slate-200 transition hover:border-tech-destaque/50 hover:text-white disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Atualizar
        </button>
      </div>

      {stats && (stats.totalCases !== undefined || stats.codes !== undefined || proofAccuracy) && (
        <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold text-slate-300">
          {stats.totalCases !== undefined && (
            <span className="rounded-full border border-tech-borda bg-tech-fundo px-3 py-1.5">
              <strong className="text-tech-destaque">{stats.totalCases}</strong> casos anonimizados
              na base
            </span>
          )}
          {stats.codes !== undefined && (
            <span className="rounded-full border border-tech-borda bg-tech-fundo px-3 py-1.5">
              <strong className="text-tech-destaque">{stats.codes}</strong> códigos de falha
            </span>
          )}
          {proofAccuracy && (
            <span className="rounded-full border border-tech-borda bg-tech-fundo px-3 py-1.5">
              Prova da peça que resolveu: <strong className="text-tech-destaque">{proofAccuracy}</strong>
            </span>
          )}
        </div>
      )}

      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setTrail('todas');
          void load(query);
        }}
      >
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por código (ex.: P0300), modelo ou sintoma"
            aria-label="Buscar lição por código, modelo ou sintoma"
            className={`${fieldCls} pl-11`}
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-xl bg-tech-destaque px-5 py-3 text-sm font-black text-tech-fundo transition hover:bg-tech-destaque/90 disabled:opacity-50"
        >
          <Search className="h-4 w-4" /> Buscar
        </button>
      </form>

      {trails.length > 0 && (
        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1" aria-label="Trilhas por sistema">
          <button
            type="button"
            onClick={() => setTrail('todas')}
            aria-pressed={trail === 'todas'}
            className={`min-h-[44px] shrink-0 rounded-lg px-3.5 py-2 text-xs font-black ${
              trail === 'todas'
                ? 'bg-tech-destaque text-tech-fundo'
                : 'border border-tech-borda bg-tech-fundo text-slate-300'
            }`}
          >
            Todas as trilhas ({lessons.length})
          </button>
          {trails.map(({ system, count }) => (
            <button
              key={system}
              type="button"
              onClick={() => setTrail(system)}
              aria-pressed={trail === system}
              className={`min-h-[44px] shrink-0 rounded-lg px-3.5 py-2 text-xs font-black ${
                trail === system
                  ? 'bg-tech-destaque text-tech-fundo'
                  : 'border border-tech-borda bg-tech-fundo text-slate-300'
              }`}
            >
              {system} ({count})
            </button>
          ))}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-500/50 bg-red-950/60 p-3.5 text-sm font-semibold text-red-200"
        >
          {error}
        </div>
      )}

      {loading && lessons.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-400">Carregando as lições…</p>
      ) : visibleLessons.length === 0 && !error ? (
        <div className="mt-4 rounded-2xl border border-tech-borda bg-tech-fundo/60 p-5 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-tech-destaque" />
          <p className="mt-3 text-sm font-semibold leading-relaxed text-slate-200">
            {searchedQuery
              ? `Nenhuma lição para “${searchedQuery}” ainda.`
              : 'A escola aprende com casos fechados — feche o primeiro caso com causa real.'}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Cada carro fechado com a causa de verdade vira lição para a rede inteira, sem expor
            placa, cliente ou oficina.
          </p>
          {searchedQuery && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                void load('');
              }}
              className="mt-4 inline-flex min-h-[44px] items-center rounded-xl border border-tech-destaque/40 px-4 py-2.5 text-xs font-black text-tech-destaque"
            >
              Ver todas as lições
            </button>
          )}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
          {visibleLessons.map((lesson) => (
            <div key={lesson.id} className="min-w-0">
              <LessonCard lesson={lesson} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
