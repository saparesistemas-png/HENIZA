import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Wrench,
  BookOpen,
  ArrowLeft,
  Copy,
  Check,
  RotateCcw,
} from 'lucide-react';
import ConfidenceLayers from './ConfidenceLayers';

type DiagnosisData = {
  problemName?: string;
  severity?: string;
  diagnosticNotes?: string;
  originBadge?: string;
  source?: string;
  correctiveChecklist?: string[];
  preventivePlan?: {
    items?: Array<{ name: string; dueReason?: string }>;
  };
  budgetItems?: Array<{ item: string; category: string; estimatedCost: number }>;
  networkNotes?: string;
  networkHits?: Array<{ title: string; url?: string; snippet?: string }>;
  mechanicOverride?: string;
  likelyCauses?: Array<{ cause: string; why?: string; confidence?: string }>;
  confirmationTests?: Array<{ test: string; expected?: string; ifFails?: string }>;
  probableParts?: string[];
  estimatedTime?: string;
  drivingRisk?: string;
  uncertainty?: string;
  customerMessage?: string;
  rentalMessage?: string;
  faultEvents?: Array<{ id: string; title: string; severity: string; message?: string }>;
  liveObd?: unknown[];
};

type Props = {
  data: DiagnosisData;
  vehicleLabel: string;
  plate?: string;
  chassis?: string;
  whatsappShareUrl?: string;
  setSuccessToast: (msg: string | null) => void;
  onNewDiagnosis: () => void;
  onConfirmBudget: (
    items: Array<{ item: string; category: string; estimatedCost: number }>,
    total: number
  ) => void;
  onOverrideSubmit: (mechanicNotes: string) => void;
};

export default function DiagnosisResultFlow({
  data,
  vehicleLabel,
  plate,
  whatsappShareUrl,
  setSuccessToast,
  onNewDiagnosis,
  onConfirmBudget,
  onOverrideSubmit,
}: Props) {
  const [step, setStep] = useState<'result' | 'budget' | 'override'>('result');
  const [copied, setCopied] = useState(false);
  const [overrideText, setOverrideText] = useState('');

  const severity = data.severity || 'Média';
  const budgetItems = data.budgetItems || [];
  const total = useMemo(
    () => budgetItems.reduce((s, i) => s + (Number(i.estimatedCost) || 0), 0),
    [budgetItems]
  );

  const copyLaudo = async () => {
    const text = [
      `OficIA — ${vehicleLabel}`,
      plate ? `Placa: ${plate}` : '',
      `Diagnóstico: ${data.problemName || ''}`,
      `Urgência: ${severity}`,
      data.diagnosticNotes || '',
      data.networkNotes || '',
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setSuccessToast('Resumo copiado.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setSuccessToast('Não foi possível copiar.');
    }
  };

  if (step === 'budget') {
    return (
      <section className="bg-tech-cartao border border-tech-borda rounded-2xl p-4 sm:p-5 space-y-4">
        <button type="button" onClick={() => setStep('result')} className="text-xs text-slate-400 flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" /> Voltar ao diagnóstico
        </button>
        <style>{`
          @media print {
            body * { visibility: hidden !important; }
            #oficia-budget-print, #oficia-budget-print * { visibility: visible !important; }
            #oficia-budget-print { display: block !important; position: absolute; left: 0; top: 0; width: 100%; padding: 32px; background: #fff !important; color: #111 !important; }
          }
        `}</style>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-black text-white">Peças, mão de obra e total</h3>
          <button type="button" onClick={() => window.print()} className="rounded-lg border border-tech-destaque/40 px-3 py-2 text-xs font-bold text-tech-destaque">
            Imprimir / Salvar PDF
          </button>
        </div>
        <section id="oficia-budget-print" className="hidden print:block">
          <header style={{ borderBottom: '2px solid #111', paddingBottom: 16, marginBottom: 20 }}>
            <h1 style={{ fontSize: 22, fontWeight: 800 }}>HENIZA TECH · OficIA</h1>
            <p style={{ fontSize: 12 }}>Orçamento de serviços e peças</p>
          </header>
          <p><strong>Veículo:</strong> {vehicleLabel}</p>
          <p><strong>Placa:</strong> {plate || 'Não informada'}</p>
          <p><strong>Emissão:</strong> {new Date().toLocaleDateString('pt-BR')}</p>
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 20 }}>
            <thead><tr><th style={{ textAlign: 'left', borderBottom: '1px solid #999', padding: 8 }}>Item</th><th style={{ textAlign: 'left', borderBottom: '1px solid #999', padding: 8 }}>Categoria</th><th style={{ textAlign: 'right', borderBottom: '1px solid #999', padding: 8 }}>Valor</th></tr></thead>
            <tbody>{budgetItems.map((item, index) => (
              <tr key={index}><td style={{ padding: 8, borderBottom: '1px solid #ddd' }}>{item.item}</td><td style={{ padding: 8, borderBottom: '1px solid #ddd' }}>{item.category}</td><td style={{ padding: 8, textAlign: 'right', borderBottom: '1px solid #ddd' }}>R$ {Number(item.estimatedCost).toFixed(2)}</td></tr>
            ))}</tbody>
          </table>
          <h2 style={{ textAlign: 'right', marginTop: 20, fontSize: 18 }}>Total: R$ {total.toFixed(2)}</h2>
          <p style={{ marginTop: 28, fontSize: 10 }}>Documento comercial de orçamento. Não é nota fiscal nem comprova autorização fiscal.</p>
        </section>
        <ul className="space-y-2">
          {budgetItems.map((b, i) => (
            <li key={i} className="flex justify-between text-sm border border-tech-borda rounded-lg px-3 py-2">
              <span className="text-slate-200">
                {b.item} <span className="text-[10px] text-slate-500">{b.category}</span>
              </span>
              <span className="text-tech-destaque font-bold">R$ {Number(b.estimatedCost).toFixed(2)}</span>
            </li>
          ))}
        </ul>
        <p className="text-right text-white font-black">Total R$ {total.toFixed(2)}</p>
        <button
          type="button"
          onClick={() => {
            onConfirmBudget(budgetItems, total);
            setSuccessToast('Aprovação registrada.');
          }}
          className="w-full py-3 rounded-xl bg-emerald-500 text-tech-fundo text-xs font-black"
        >
          Cliente aprovou — registrar
        </button>
      </section>
    );
  }

  if (step === 'override') {
    return (
      <section className="bg-tech-cartao border border-tech-borda rounded-2xl p-4 sm:p-5 space-y-3">
        <button type="button" onClick={() => setStep('result')} className="text-xs text-slate-400 flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" /> Voltar
        </button>
        <h3 className="text-sm font-black text-white">Correção do mecânico</h3>
        <textarea
          value={overrideText}
          onChange={(e) => setOverrideText(e.target.value)}
          rows={4}
          className="w-full rounded-lg bg-tech-fundo border border-tech-borda px-3 py-2 text-sm text-white"
          placeholder="O que você mediu no carro e qual é a causa confirmada…"
        />
        <button
          type="button"
          onClick={() => {
            onOverrideSubmit(overrideText);
            setStep('result');
            setSuccessToast('Correção do mecânico registrada.');
          }}
          className="w-full py-3 rounded-xl bg-tech-destaque text-tech-fundo text-xs font-black"
        >
          Salvar e voltar
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      <section className="bg-tech-cartao border border-tech-borda rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Wrench className="w-4 h-4 text-tech-destaque" />
          <p className="text-[11px] font-black uppercase tracking-wider text-tech-destaque">
            1 · O que o carro tem
          </p>
        </div>
        <h3 className="text-base font-black text-white leading-snug">{data.problemName}</h3>
        <p className="text-[11px] text-slate-400">
          Urgência: <span className="text-white font-bold">{severity}</span>
          {data.originBadge ? ` · ${data.originBadge}` : ''}
        </p>
        <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">{data.diagnosticNotes}</p>

        {(data.likelyCauses?.length || 0) > 0 && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-black uppercase tracking-wider text-tech-destaque">Causas prováveis, nesta ordem</p>
            {data.likelyCauses!.slice(0, 4).map((c, i) => (
              <p key={i} className="text-sm text-slate-200">
                <strong className="text-white">{i + 1}. {c.cause}</strong>
                {c.confidence ? <span className="text-slate-400"> · chance {c.confidence}</span> : null}
                {c.why ? <span className="block text-xs text-slate-400">{c.why}</span> : null}
              </p>
            ))}
          </div>
        )}

        {(data.confirmationTests?.length || 0) > 0 && (
          <div className="space-y-1.5 border-t border-tech-borda pt-3">
            <p className="text-[11px] font-black uppercase tracking-wider text-amber-300">Medir / testar para confirmar</p>
            {data.confirmationTests!.slice(0, 5).map((t, i) => (
              <p key={i} className="text-sm text-slate-200">
                {t.test}
                {t.expected ? <span className="block text-xs text-emerald-300">Esperado: {t.expected}</span> : null}
                {t.ifFails ? <span className="block text-xs text-slate-400">Se não bater: {t.ifFails}</span> : null}
              </p>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          {(data.probableParts?.length || 0) > 0 && (
            <p className="rounded-lg border border-tech-borda p-2.5 text-slate-300">
              <strong className="block text-white">Peças prováveis</strong>
              {data.probableParts!.slice(0, 5).join(' · ')}
            </p>
          )}
          {data.estimatedTime && (
            <p className="rounded-lg border border-tech-borda p-2.5 text-slate-300">
              <strong className="block text-white">Tempo de serviço</strong>
              {data.estimatedTime}
            </p>
          )}
          {data.drivingRisk && (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-2.5 text-amber-100">
              <strong className="block text-white">Pode rodar assim?</strong>
              {data.drivingRisk}
            </p>
          )}
        </div>

        {data.uncertainty && (
          <p className="text-[11px] text-slate-400 border border-tech-borda rounded-lg p-2.5">
            <strong className="text-slate-200">Ponto a confirmar:</strong> {data.uncertainty}
          </p>
        )}

        {data.customerMessage && (
          <div className="border border-emerald-500/30 bg-emerald-500/5 rounded-lg p-3 space-y-1">
            <p className="text-[11px] font-black uppercase tracking-wider text-emerald-300">Texto pronto para o cliente</p>
            <p className="text-sm text-slate-100 whitespace-pre-wrap leading-relaxed">{data.customerMessage}</p>
          </div>
        )}

        <ConfidenceLayers data={data} />

        {(data.faultEvents?.length || 0) > 0 && (
          <div className="text-[11px] space-y-1">
            <p className="font-bold text-amber-200">Alertas da leitura do scanner</p>
            {data.faultEvents!.map((f) => (
              <p key={f.id} className="text-slate-300">
                [{f.severity}] {f.title}
                {f.message ? ` — ${f.message}` : ''}
              </p>
            ))}
          </div>
        )}

        {(data.networkHits?.length || 0) > 0 && (
          <div className="text-[11px] space-y-1 border-t border-tech-borda pt-2">
            <p className="font-bold text-cyan-200">Referências consultadas</p>
            {data.networkHits!.slice(0, 5).map((h, i) => (
              <p key={i} className="text-slate-400">
                • {h.title}
              </p>
            ))}
          </div>
        )}

        {data.mechanicOverride && (
          <p className="text-[11px] text-emerald-200 border border-emerald-500/30 rounded-lg p-2">
            Profissional: {data.mechanicOverride}
          </p>
        )}
      </section>

      <section className="bg-tech-cartao border border-tech-borda rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 text-amber-300">
          <AlertTriangle className="w-4 h-4" />
          <p className="text-[11px] font-black uppercase tracking-wider">2 · Confirmar no carro antes de trocar peça</p>
        </div>
        <ul className="space-y-1.5 text-sm text-slate-200">
          {(data.correctiveChecklist || ['Validar códigos no scanner', 'Confirmar massa e alimentação']).map(
            (c, i) => (
              <li key={i} className="flex gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                {c}
              </li>
            )
          )}
        </ul>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
          <button
            type="button"
            onClick={() => setStep('budget')}
            className="py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-xs font-black text-emerald-200 flex items-center justify-center gap-1"
          >
            <Check className="w-3.5 h-3.5" /> Ver peças e custo
          </button>
          <button
            type="button"
            onClick={() => setStep('override')}
            className="py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs font-black text-amber-200 flex items-center justify-center gap-1"
          >
            <XCircle className="w-3.5 h-3.5" /> Não bateu — corrigir
          </button>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => void copyLaudo()}
            className="text-[10px] px-2 py-1 rounded border border-tech-borda text-slate-300 flex items-center gap-1"
          >
            {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            Copiar resumo
          </button>
          {whatsappShareUrl && (
            <a
              href={whatsappShareUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[10px] px-2 py-1 rounded border border-tech-borda text-slate-300"
            >
              Mandar no WhatsApp
            </a>
          )}
          <button
            type="button"
            onClick={onNewDiagnosis}
            className="text-[10px] px-2 py-1 rounded border border-tech-borda text-slate-300 flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" /> Novo
          </button>
        </div>
        {(data.preventivePlan?.items?.length || 0) > 0 && (
          <div className="border-t border-tech-borda pt-3 space-y-1">
            <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase">
              <BookOpen className="w-3 h-3" /> Aproveitar que o carro está aqui
            </div>
            {data.preventivePlan!.items!.slice(0, 6).map((it, i) => (
              <p key={i} className="text-[11px] text-slate-300">
                • {it.name}
                {it.dueReason ? ` — ${it.dueReason}` : ''}
              </p>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
