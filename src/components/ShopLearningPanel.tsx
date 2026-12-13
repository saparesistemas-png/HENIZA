import React, { useCallback, useEffect, useState } from 'react';
import { GraduationCap, RotateCcw } from 'lucide-react';
import { authHeaders } from '../services/onlineSession';
import { proofSummary, type PartProofItem } from '../services/partProof';

type Stats = {
  totalCases: number; returnedCount: number; returnRate: number;
  partsTotal?: number; partsWithProof?: number;
  proofRate?: number | null; proofAccuracy?: number | null; proofKnownCount?: number;
  reverse?: { total: number; awaiting: number; settled: number; correctRate: number | null; creditMonthBrl: number } | null;
  videos?: { total: number; month: number } | null;
  topCodes: { name: string; count: number }[];
  topCauses: { name: string; count: number }[];
  recent: any[];
};

type Props = {
  diagnosis?: any;
  partsProof?: PartProofItem[];
  make?: string; model?: string; year?: string; symptom?: string;
  setSuccessToast: (msg: string | null) => void;
};

const inputCls = 'w-full rounded-lg bg-tech-fundo border border-tech-borda px-3 py-2 text-sm text-white';

export default function ShopLearningPanel({ diagnosis, partsProof, make, model, year, symptom, setSuccessToast }: Props) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [cause, setCause] = useState('');
  const [solution, setSolution] = useState('');
  const [cost, setCost] = useState('');
  const [timeText, setTimeText] = useState('');
  const [saving, setSaving] = useState(false);
  const [closed, setClosed] = useState(false);
  const [resolved, setResolved] = useState<'sim' | 'nao' | ''>('');
  const [confirmNoOld, setConfirmNoOld] = useState(false);
  const proof = partsProof?.length ? proofSummary(partsProof) : null;

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/learning', { headers: authHeaders() });
      const json = await res.json();
      if (json?.ok) setStats(json.data);
    } catch { /* painel some sem login/rede */ }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => { setClosed(false); setCause(''); }, [diagnosis]);

  const suggested: string[] = (diagnosis?.likelyCauses || [])
    .map((c: any) => String(c?.cause || c || '').trim()).filter(Boolean).slice(0, 4);
  const memory = diagnosis?.shopMemory;
  // Fontes do diagnóstico, sem misturar: memória da própria oficina ×
  // rede OficIA (casos anonimizados de outras oficinas). Consumo
  // defensivo dos nomes que o backend pode usar.
  const networkMemory =
    diagnosis?.platformMemory || diagnosis?.networkMemory || diagnosis?.redeMemory ||
    diagnosis?.networkCases || null;
  // exposed === false: base da rede ainda pequena p/ este caso — não
  // mostra número nem headline (privacidade do agregado).
  const networkExposed = networkMemory?.exposed !== false;
  const networkCases: number | null = (() => {
    if (!networkExposed) return null;
    const raw =
      networkMemory?.similarCount ?? networkMemory?.cases ?? networkMemory?.totalCases ??
      networkMemory?.count ?? diagnosis?.networkCasesCount;
    return typeof raw === 'number' && raw > 0 ? raw : null;
  })();
  const networkHeadline: string | null = !networkExposed
    ? null
    : (typeof networkMemory?.headline === 'string' && networkMemory.headline) ||
      (typeof networkMemory === 'string' && networkMemory) ||
      null;
  const ownCases: number | null = (() => {
    const raw = memory?.similarCount ?? memory?.cases ?? memory?.totalCases ?? memory?.count;
    return typeof raw === 'number' && raw > 0 ? raw : null;
  })();

  const closeCase = async () => {
    if (!cause.trim()) { setSuccessToast('Conta o que era de verdade para a oficina aprender.'); return; }
    if (proof && proof.oldMissing > 0 && !confirmNoOld) {
      setSuccessToast('Tem peça trocada sem foto/destino da velha. Registra lá em cima ou confirma consciente aqui.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/learning', {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({
          make, model, year, symptom,
          realCause: cause.trim(), solution: solution.trim(),
          costBrl: cost ? Number(cost.replace(',', '.')) : undefined,
          timeText: timeText.trim(),
          partProof: proof ? {
            total: proof.total,
            condemned: proof.condemned,
            withProof: proof.condemned,
            resolved: resolved === '' ? null : resolved === 'sim',
            oldRegistered: proof.replaced > 0 ? proof.oldMissing === 0 : undefined,
          } : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) throw new Error(json?.error || 'Não deu para fechar o caso.');
      setStats(json.stats || stats);
      setClosed(true);
      setSuccessToast('Caso fechado. O próximo diagnóstico já aprende com esse carro.');
    } catch (e) {
      setSuccessToast(e instanceof Error ? e.message : 'Não deu para fechar o caso.');
    } finally { setSaving(false); }
  };

  const toggleReturn = async (item: any) => {
    try {
      const res = await fetch('/api/learning', {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ action: 'return', id: item.id, returned: !item.returned }),
      });
      const json = await res.json();
      if (json?.ok) { setSuccessToast(item.returned ? 'Retorno desmarcado.' : 'Marcado como retorno. Isso pesa no próximo diagnóstico.'); void load(); }
    } catch { setSuccessToast('Não deu para marcar o retorno agora.'); }
  };

  return (
    <section className="bg-tech-cartao border border-tech-borda rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center gap-2 text-tech-destaque">
        <GraduationCap className="w-4 h-4" />
        <h3 className="text-xs font-black uppercase tracking-wide">Memória da oficina</h3>
      </div>

      {(memory?.headline || ownCases) && (
        <div className="rounded-lg border border-tech-destaque/30 bg-tech-destaque/5 p-3">
          <span className="mb-1.5 inline-block rounded-full bg-tech-destaque/15 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-tech-destaque">
            Na sua oficina{ownCases ? ` (${ownCases} ${ownCases === 1 ? 'caso' : 'casos'})` : ''}
          </span>
          {memory?.headline && <p className="text-sm text-slate-200">{memory.headline}</p>}
        </div>
      )}

      {(networkHeadline || networkCases) && (
        <div className="rounded-lg border border-cyan-400/30 bg-cyan-400/5 p-3">
          <span className="mb-1.5 inline-block rounded-full bg-cyan-400/15 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-cyan-300">
            Na rede OficIA{networkCases ? ` (${networkCases} ${networkCases === 1 ? 'caso' : 'casos'})` : ''}
          </span>
          {networkHeadline && <p className="text-sm text-slate-200">{networkHeadline}</p>}
          <p className="mt-1 text-[11px] text-slate-400">
            Casos anonimizados de outras oficinas — sem placa, cliente ou nome da oficina.
          </p>
        </div>
      )}

      {diagnosis && !closed && (
        <div className="space-y-3">
          <p className="text-sm font-bold text-white">O que era de verdade?</p>
          {suggested.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {suggested.map((s) => (
                <button key={s} type="button" onClick={() => setCause(s)}
                  className={`rounded-full border px-3 py-1.5 text-xs ${cause === s ? 'bg-tech-destaque text-tech-fundo border-tech-destaque font-bold' : 'border-tech-borda text-slate-300'}`}>
                  {s}
                </button>
              ))}
            </div>
          )}
          <input value={cause} onChange={(e) => setCause(e.target.value)}
            placeholder="Causa real confirmada no carro (ex.: aterramento do motor)" className={inputCls} />
          <input value={solution} onChange={(e) => setSolution(e.target.value)}
            placeholder="O que resolveu (peça/serviço)" className={inputCls} />
          <div className="grid grid-cols-2 gap-3">
            <input value={cost} onChange={(e) => setCost(e.target.value.replace(/[^0-9.,]/g, ''))}
              placeholder="Custo real R$" inputMode="decimal" className={inputCls} />
            <input value={timeText} onChange={(e) => setTimeText(e.target.value)}
              placeholder="Tempo (ex.: 2h)" className={inputCls} />
          </div>
          {proof && (
            <div className="space-y-2 rounded-lg border border-tech-borda bg-tech-fundo/50 p-3">
              <p className="text-[11px] text-slate-300">
                Prova da peça: <b className="text-white">{proof.condemned} de {proof.total}</b> condenada(s) com prova
                {proof.replaced > 0 ? ` · peça velha registrada em ${proof.oldRegistered} de ${proof.replaced} troca(s)` : ''}.
              </p>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                <span>A troca resolveu?</span>
                {(['sim', 'nao'] as const).map((v) => (
                  <button key={v} type="button" onClick={() => setResolved(resolved === v ? '' : v)}
                    className={`rounded-full border px-3 py-1 ${resolved === v ? 'bg-tech-destaque text-tech-fundo border-tech-destaque font-bold' : 'border-tech-borda text-slate-300'}`}>
                    {v === 'sim' ? 'Resolveu' : 'Não resolveu'}
                  </button>
                ))}
              </div>
              {proof.oldMissing > 0 && (
                <label className="flex items-start gap-2 text-[11px] text-amber-200">
                  <input type="checkbox" checked={confirmNoOld} onChange={(e) => setConfirmNoOld(e.target.checked)} className="mt-0.5" />
                  Confirmo fechar sem foto/destino da peça velha ({proof.oldMissing} troca(s)) — sei que isso enfraquece a prova.
                </label>
              )}
            </div>
          )}
          <button type="button" disabled={saving} onClick={closeCase}
            className="w-full py-3 rounded-xl bg-tech-destaque text-tech-fundo text-sm font-black disabled:opacity-60">
            {saving ? 'Guardando...' : 'Fechar caso e ensinar a oficina'}
          </button>
        </div>
      )}
      {closed && (
        <p className="text-sm text-emerald-300">
          Caso guardado na memória da oficina. ✓ Se a oficina autorizou contribuir, ele também
          entra anonimizado na Universidade OficIA para ensinar a rede.
        </p>
      )}

      <div className="border-t border-tech-borda pt-3 space-y-2">
        <p className="text-xs font-black uppercase tracking-wide text-slate-400">O que a oficina já aprendeu</p>
        {!stats ? (
          <p className="text-xs text-slate-500">Carregando a memória...</p>
        ) : stats.totalCases === 0 ? (
          <>
            <p className="text-xs text-slate-400">Nenhum caso fechado ainda. Começa limpo: feche o primeiro carro e a contagem nasce daí, sem número inventado.</p>
            {stats.reverse && stats.reverse.total > 0 && (
              <p className="text-xs text-slate-400">
                ♻️ Peças usadas: <strong className="text-white">{stats.reverse.awaiting}</strong> aguardando coleta
                {stats.reverse.creditMonthBrl > 0 ? ` · crédito de cascos no mês ${stats.reverse.creditMonthBrl.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}` : ''}
              </p>
            )}
            {stats.videos && stats.videos.total > 0 && (
              <p className="text-xs text-slate-400">🎬 Vídeos gerados: <strong className="text-white">{stats.videos.total}</strong></p>
            )}
          </>
        ) : (
          <>
            <p className="text-sm text-slate-200">
              <strong className="text-white">{stats.totalCases}</strong> {stats.totalCases === 1 ? 'caso fechado' : 'casos fechados'}
              {' · '}retorno <strong className="text-white">{stats.returnRate}%</strong> ({stats.returnedCount})
            </p>
            {stats.proofRate != null && (
              <p className="text-xs text-slate-400">
                Peças condenadas com prova: <strong className="text-white">{stats.proofRate}%</strong> ({stats.partsWithProof} de {stats.partsTotal})
                {stats.proofAccuracy != null ? ` · prova que resolveu: ${stats.proofAccuracy}% (${stats.proofKnownCount} caso(s))` : ''}
              </p>
            )}
            {stats.reverse && stats.reverse.total > 0 && (
              <p className="text-xs text-slate-400">
                ♻️ Peças usadas: <strong className="text-white">{stats.reverse.awaiting}</strong> aguardando coleta
                {stats.reverse.correctRate != null ? ` · destino correto ${stats.reverse.correctRate}%` : ''}
                {stats.reverse.creditMonthBrl > 0 ? ` · crédito de cascos no mês ${stats.reverse.creditMonthBrl.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}` : ''}
              </p>
            )}
            {stats.videos && stats.videos.total > 0 && (
              <p className="text-xs text-slate-400">🎬 Vídeos gerados: <strong className="text-white">{stats.videos.total}</strong>{stats.videos.month > 0 ? ` (${stats.videos.month} este mês)` : ''}</p>
            )}
            {stats.topCodes.length > 0 && (
              <p className="text-xs text-slate-400">Códigos que mais aparecem: {stats.topCodes.map((c) => `${c.name} (${c.count})`).join(' · ')}</p>
            )}
            {stats.topCauses.length > 0 && (
              <p className="text-xs text-slate-400">Causas que mais se confirmam: {stats.topCauses.map((c) => `${c.name} (${c.count})`).join(' · ')}</p>
            )}
            <ul className="space-y-1.5">
              {stats.recent.map((item: any) => (
                <li key={item.id} className="flex items-center justify-between gap-2 rounded-lg bg-tech-fundo px-3 py-2 text-xs text-slate-300">
                  <span className="min-w-0 truncate">
                    {[item.model, (item.dtcCodes || []).join(' ')].filter(Boolean).join(' · ')}
                    {item.model || item.dtcCodes?.length ? ' — ' : ''}{item.realCause}
                    {item.returned ? ' · voltou' : ''}
                  </span>
                  <button type="button" onClick={() => toggleReturn(item)}
                    className="shrink-0 inline-flex items-center gap-1 text-slate-400 underline">
                    <RotateCcw className="w-3 h-3" />{item.returned ? 'desmarcar retorno' : 'voltou depois'}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
