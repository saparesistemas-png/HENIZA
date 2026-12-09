import React, { useEffect, useState } from 'react';
import { getVehicleTimeline, type CodeRecurrence } from '../services/vehicleMemory';
import type { DiagnosisEventRow, PidBaselineRow, VehicleProfileRow } from '../db/henizaDb';

type Props = {
  plate: string;
  chassis: string;
};

type Timeline = {
  profile: VehicleProfileRow | null;
  events: DiagnosisEventRow[];
  recurrence: CodeRecurrence[];
  baselines: PidBaselineRow[];
};

const emptyTimeline: Timeline = { profile: null, events: [], recurrence: [], baselines: [] };

export default function PredicIAInsights({ plate, chassis }: Props) {
  const [timeline, setTimeline] = useState<Timeline>(emptyTimeline);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    if (!plate && !chassis) {
      setTimeline(emptyTimeline);
      return;
    }
    setLoading(true);
    void getVehicleTimeline(plate, chassis, 30)
      .then((data) => { if (active) setTimeline(data); })
      .catch(() => { if (active) setTimeline(emptyTimeline); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [plate, chassis]);

  const recurring = timeline.recurrence.filter((item) => item.recurring);
  const enoughHistory = timeline.events.length >= 2;

  return (
    <section className="max-w-5xl mx-auto space-y-4">
      <header className="rounded-2xl border border-tech-borda bg-tech-cartao p-4 sm:p-5">
        <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-tech-destaque">TrindIA · Estatística</p>
        <h2 className="mt-1 text-xl font-black text-white">PredicIA — Histórico e tendências</h2>
        <p className="mt-2 text-sm text-slate-400">
          Análise baseada nos registros reais deste veículo: recorrência de falhas, quilometragem e leituras OBD armazenadas.
        </p>
      </header>

      {loading ? (
        <div className="rounded-xl border border-tech-borda bg-tech-cartao p-5 text-sm text-slate-300">Lendo histórico local...</div>
      ) : !plate && !chassis ? (
        <div className="rounded-xl border border-tech-borda bg-tech-cartao p-5 text-sm text-slate-300">
          Informe a placa ou o chassi na aba OficIA para consultar a análise estatística.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-tech-borda bg-tech-cartao p-4">
              <p className="text-[10px] uppercase text-slate-400">Registros de diagnóstico</p>
              <p className="mt-2 text-2xl font-black text-white">{timeline.events.length}</p>
            </div>
            <div className="rounded-xl border border-tech-borda bg-tech-cartao p-4">
              <p className="text-[10px] uppercase text-slate-400">Códigos reincidentes</p>
              <p className="mt-2 text-2xl font-black text-amber-300">{recurring.length}</p>
            </div>
            <div className="rounded-xl border border-tech-borda bg-tech-cartao p-4">
              <p className="text-[10px] uppercase text-slate-400">Visitas registradas</p>
              <p className="mt-2 text-2xl font-black text-white">{timeline.profile?.visitCount ?? 0}</p>
            </div>
          </div>

          <div className="rounded-xl border border-tech-borda bg-tech-cartao p-4 sm:p-5">
            <h3 className="text-sm font-black text-tech-destaque">Reincidência observada</h3>
            {recurring.length ? (
              <ul className="mt-3 space-y-3">
                {recurring.map((item) => (
                  <li key={item.code} className="flex flex-wrap items-center justify-between gap-2 border-b border-tech-borda pb-3 last:border-0">
                    <div>
                      <p className="font-mono text-sm font-bold text-white">{item.code}</p>
                      <p className="text-xs text-slate-400">
                        {item.count} registros · primeira ocorrência {new Date(item.firstAt).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <div className="text-right text-xs text-slate-300">
                      {item.kmBetween != null ? <p>{item.kmBetween.toLocaleString('pt-BR')} km entre registros</p> : <p>Quilometragem insuficiente</p>}
                      {item.daysBetween != null && <p>{item.daysBetween} dias no intervalo</p>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-slate-400">Nenhum código DTC reincidente registrado para este veículo.</p>
            )}
          </div>

          <div className="rounded-xl border border-tech-borda bg-tech-cartao p-4 sm:p-5">
            <h3 className="text-sm font-black text-tech-destaque">Baseline OBD deste veículo</h3>
            {timeline.baselines.length ? (
              <div className="mt-3 space-y-2">
                {timeline.baselines.map((item) => (
                  <div key={item.id} className="grid grid-cols-2 gap-2 border-b border-tech-borda pb-2 text-xs sm:grid-cols-4">
                    <span className="font-semibold text-white">{item.pidName}</span>
                    <span className="text-slate-300">Média: {item.mean.toFixed(2)} {item.unit || ''}</span>
                    <span className="text-slate-400">Faixa: {item.min.toFixed(2)}–{item.max.toFixed(2)}</span>
                    <span className="text-slate-400">{item.samples} amostras</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-400">Ainda não há amostras OBD suficientes armazenadas.</p>
            )}
          </div>

          <div className="rounded-xl border border-tech-borda bg-tech-cartao p-4 sm:p-5">
            <h3 className="text-sm font-black text-tech-destaque">Últimos registros</h3>
            {timeline.events.length ? (
              <ul className="mt-3 space-y-2">
                {timeline.events.slice(0, 8).map((event) => (
                  <li key={event.id} className="border-b border-tech-borda pb-2 last:border-0">
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="text-sm font-semibold text-white">{event.problemName}</span>
                      <span className="text-[11px] text-slate-400">{new Date(event.at).toLocaleString('pt-BR')}</span>
                    </div>
                    <p className="text-xs text-slate-400">
                      {event.codes.length ? event.codes.join(', ') : 'Sem DTC'}{event.odometerKm != null ? ` · ${event.odometerKm.toLocaleString('pt-BR')} km` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-slate-400">O primeiro diagnóstico ainda não foi registrado.</p>
            )}
          </div>

          {!enoughHistory && (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-200">
              Amostra insuficiente para estimar tendências. A PredicIA exibirá estatísticas mais úteis conforme novos diagnósticos e leituras forem registrados.
            </p>
          )}
        </>
      )}

      <p className="text-[11px] leading-relaxed text-slate-500">
        Esta versão apresenta frequência e tendências observadas, não probabilidades calibradas nem previsão garantida de falha.
      </p>
    </section>
  );
}
