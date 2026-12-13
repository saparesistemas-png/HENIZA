import React, { useCallback, useEffect, useState } from 'react';
import { GraduationCap, RotateCcw } from 'lucide-react';
import { authHeaders } from '../services/onlineSession';

type Stats = {
  totalCases: number; returnedCount: number; returnRate: number;
  topCodes: { name: string; count: number }[];
  topCauses: { name: string; count: number }[];
  recent: any[];
};

type Props = {
  diagnosis?: any;
  make?: string; model?: string; year?: string; symptom?: string;
  setSuccessToast: (msg: string | null) => void;
};

const inputCls = 'w-full rounded-lg bg-tech-fundo border border-tech-borda px-3 py-2 text-sm text-white';

export default function ShopLearningPanel({ diagnosis, make, model, year, symptom, setSuccessToast }: Props) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [cause, setCause] = useState('');
  const [solution, setSolution] = useState('');
  const [cost, setCost] = useState('');
  const [timeText, setTimeText] = useState('');
  const [saving, setSaving] = useState(false);
  const [closed, setClosed] = useState(false);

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

  const closeCase = async () => {
    if (!cause.trim()) { setSuccessToast('Conta o que era de verdade para a oficina aprender.'); return; }
    setSaving(true);
    try {
      const res = await fetch('/api/learning', {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({
          make, model, year, symptom,
          realCause: cause.trim(), solution: solution.trim(),
          costBrl: cost ? Number(cost.replace(',', '.')) : undefined,
          timeText: timeText.trim(),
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

      {memory?.headline && (
        <p className="rounded-lg border border-tech-destaque/30 bg-tech-destaque/5 p-3 text-sm text-slate-200">
          {memory.headline}
        </p>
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
          <button type="button" disabled={saving} onClick={closeCase}
            className="w-full py-3 rounded-xl bg-tech-destaque text-tech-fundo text-sm font-black disabled:opacity-60">
            {saving ? 'Guardando...' : 'Fechar caso e ensinar a oficina'}
          </button>
        </div>
      )}
      {closed && <p className="text-sm text-emerald-300">Caso guardado na memória da oficina. ✓</p>}

      <div className="border-t border-tech-borda pt-3 space-y-2">
        <p className="text-xs font-black uppercase tracking-wide text-slate-400">O que a oficina já aprendeu</p>
        {!stats ? (
          <p className="text-xs text-slate-500">Carregando a memória...</p>
        ) : stats.totalCases === 0 ? (
          <p className="text-xs text-slate-400">Nenhum caso fechado ainda. Começa limpo: feche o primeiro carro e a contagem nasce daí, sem número inventado.</p>
        ) : (
          <>
            <p className="text-sm text-slate-200">
              <strong className="text-white">{stats.totalCases}</strong> {stats.totalCases === 1 ? 'caso fechado' : 'casos fechados'}
              {' · '}retorno <strong className="text-white">{stats.returnRate}%</strong> ({stats.returnedCount})
            </p>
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
