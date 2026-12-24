import React, { useEffect, useRef, useState } from 'react';
import { Camera, ShieldCheck, TriangleAlert } from 'lucide-react';
import {
  compressPhoto,
  newOldPartLabel,
  partStatus,
  proofSummary,
  suggestOldPartCategory,
  OLD_PART_CATEGORIES,
  OLD_PART_DESTINATIONS,
  type CheapCheck,
  type PartProofItem,
} from '../services/partProof';
import { authHeaders } from '../services/onlineSession';
import { fetchSuppliers, maskPlateShort, supplierWhatsappLink, type Supplier } from '../services/suppliers';

type Props = {
  parts: PartProofItem[];
  setParts: React.Dispatch<React.SetStateAction<PartProofItem[]>>;
  cheapChecks: CheapCheck[];
  setCheapChecks: React.Dispatch<React.SetStateAction<CheapCheck[]>>;
  setSuccessToast: (msg: string | null) => void;
  vehicleLabel?: string;
  plate?: string;
};

const inputCls = 'w-full rounded-lg bg-tech-fundo border border-tech-borda px-3 py-2 text-sm text-white';

export default function PartProofPanel({ parts, setParts, cheapChecks, setCheapChecks, setSuccessToast, vehicleLabel, plate }: Props) {
  const [draft, setDraft] = useState<Record<number, { measured: string; expected: string; note: string }>>({});
  const photoTarget = useRef<{ part: number; kind: 'proof' | 'old' } | null>(null);
  const [partsSuppliers, setPartsSuppliers] = useState<Supplier[]>([]);
  const [quoteFor, setQuoteFor] = useState<number | null>(null);
  useEffect(() => { void fetchSuppliers('parts').then((list) => setPartsSuppliers(list.filter((s) => s.active))); }, []);

  const quoteText = (part: PartProofItem) =>
    `Olá! Preciso cotar: ${part.name}${vehicleLabel ? ` para ${vehicleLabel}` : ''}${plate ? ` (placa ${maskPlateShort(plate)})` : ''}. ` +
    `Tem em estoque? Qual o preço, prazo de entrega e se aceita o casco da peça velha com crédito? Obrigado!`;
  const fileRef = useRef<HTMLInputElement>(null);

  if (!parts.length) return null;
  const summary = proofSummary(parts);
  const cheapPending = cheapChecks.filter((c) => c.state === 'pendente');
  const expensiveSuspected = parts.some((p) => partStatus(p) === 'suspeita' && (p.estimatedCost || 0) >= 300);

  const update = (idx: number, fn: (p: PartProofItem) => PartProofItem) =>
    setParts((prev) => prev.map((p, i) => (i === idx ? fn(p) : p)));

  const getDraft = (idx: number) => draft[idx] || { measured: '', expected: '', note: '' };
  const setField = (idx: number, field: string, value: string) =>
    setDraft((prev) => ({ ...prev, [idx]: { ...getDraft(idx), [field]: value } }));

  const addMeasurement = (idx: number) => {
    const d = getDraft(idx);
    if (!d.measured.trim() || !d.expected.trim()) {
      setSuccessToast('Prova de medição precisa do valor medido e do esperado (ex.: 12,1V × 13,8–14,4V).');
      return;
    }
    update(idx, (p) => ({
      ...p,
      proofs: [...p.proofs, { kind: 'medicao', measured: d.measured.trim(), expected: d.expected.trim(), at: new Date().toISOString() }],
    }));
    setField(idx, 'measured', ''); setField(idx, 'expected', '');
    setSuccessToast('Medição registrada — peça condenada com prova.');
  };

  const addTest = (idx: number) => {
    const d = getDraft(idx);
    if (d.note.trim().length < 8) {
      setSuccessToast('Descreve o teste e o resultado (ex.: troquei a bobina de cilindro e a falha acompanhou).');
      return;
    }
    update(idx, (p) => ({ ...p, proofs: [...p.proofs, { kind: 'teste', note: d.note.trim(), at: new Date().toISOString() }] }));
    setField(idx, 'note', '');
    setSuccessToast('Teste registrado — peça condenada com prova.');
  };

  const pickPhoto = (part: number, kind: 'proof' | 'old') => {
    photoTarget.current = { part, kind };
    fileRef.current?.click();
  };

  const onPhoto = async (file?: File | null) => {
    const target = photoTarget.current;
    if (!file || !target) return;
    try {
      const dataUrl = await compressPhoto(file);
      if (target.kind === 'proof') {
        update(target.part, (p) => ({ ...p, proofs: [...p.proofs, { kind: 'foto', photo: dataUrl, at: new Date().toISOString() }] }));
        setSuccessToast('Foto do dano registrada — peça condenada com prova.');
      } else {
        update(target.part, (p) => ({
          ...p,
          replaced: true,
          oldPart: { label: p.oldPart?.label || newOldPartLabel(), ...p.oldPart, photo: dataUrl, at: new Date().toISOString() },
        }));
        setSuccessToast('Peça velha fotografada e etiquetada.');
      }
    } catch {
      setSuccessToast('Não deu para ler essa foto. Tenta outra.');
    }
  };

  const registerQueue = async (idx: number) => {
    const part = parts[idx];
    const old = part.oldPart;
    if (!old?.label) return;
    try {
      const res = await fetch('/api/reverse-logistics', {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({
          label: old.label, partName: part.name,
          category: old.category || suggestOldPartCategory(part.name),
          destination: old.destination || 'guardada',
          supplier: old.supplier, creditBrl: old.creditBrl,
          creditConfirmed: old.creditConfirmed, creditOwner: old.creditOwner,
          dueDate: old.keepUntil,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) throw new Error(json?.error || 'Não deu para registrar na fila.');
      update(idx, (p) => ({ ...p, oldPart: { ...p.oldPart!, queueId: json.item.id } }));
      setSuccessToast(`Peça ${old.label} na fila de logística reversa — baixa com comprovante quando entregar.`);
    } catch (e) {
      setSuccessToast(e instanceof Error ? e.message : 'Não deu para registrar na fila agora.');
    }
  };

  const cycleCheap = (key: string) =>
    setCheapChecks((prev) =>
      prev.map((c) =>
        c.key === key
          ? { ...c, state: c.state === 'pendente' ? 'feito' : c.state === 'feito' ? 'nao_aplica' : 'pendente' }
          : c
      )
    );

  return (
    <section className="bg-tech-cartao rounded-2xl border border-amber-500/30 overflow-hidden">
      <div className="px-4 py-3 flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-amber-300" />
        <div>
          <p className="text-xs font-black text-white uppercase tracking-wide">Prova da peça</p>
          <p className="text-[10px] text-slate-400">
            Peça só é condenada com medição, foto ou teste. Sem prova, é suspeita — e o cliente vê assim.
          </p>
        </div>
      </div>

      <div className="px-4 pb-4 space-y-4 border-t border-tech-borda/60 pt-3">
        <div>
          <p className="text-xs font-bold text-white mb-2">Antes de condenar peça cara — causas baratas primeiro</p>
          <div className="flex flex-wrap gap-2">
            {cheapChecks.map((c) => (
              <button key={c.key} type="button" onClick={() => cycleCheap(c.key)}
                className={`rounded-full border px-3 py-1.5 text-[11px] ${
                  c.state === 'feito'
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 font-bold'
                    : c.state === 'nao_aplica'
                      ? 'border-tech-borda text-slate-500 line-through'
                      : 'border-amber-500/40 text-amber-200'
                }`}>
                {c.state === 'feito' ? '✓ ' : c.state === 'nao_aplica' ? '— ' : ''}{c.label}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-slate-500 mt-1">Toca para marcar: feito → não se aplica → pendente.</p>
          {cheapPending.length > 0 && (summary.condemned > 0 || expensiveSuspected) && (
            <p className="mt-2 flex items-start gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
              <TriangleAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              Ainda falta descartar: {cheapPending.map((c) => c.label.toLowerCase()).join(', ')}. Causa barata não descartada vira peça trocada à toa.
            </p>
          )}
        </div>

        {parts.map((part, idx) => {
          const status = partStatus(part);
          const d = getDraft(idx);
          return (
            <article key={`${part.name}-${idx}`} className="rounded-xl border border-tech-borda bg-tech-fundo/50 p-3 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-bold text-white">
                  {part.name}
                  {part.estimatedCost != null && <span className="text-slate-400 font-normal"> · R$ {part.estimatedCost.toFixed(2).replace('.', ',')}</span>}
                </p>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black ${
                  status === 'condenada' ? 'bg-red-500/20 text-red-300 border border-red-500/40' : 'bg-amber-500/15 text-amber-300 border border-amber-500/40'
                }`}>
                  {status === 'condenada' ? 'CONDENADA COM PROVA' : 'SUSPEITA — CONFIRMAR'}
                </span>
              </div>

              {part.proofs.length > 0 && (
                <ul className="space-y-1.5 text-[11px] text-slate-300">
                  {part.proofs.map((proof, pi) => (
                    <li key={pi} className="rounded-lg bg-tech-cartao px-2.5 py-2">
                      {proof.kind === 'medicao' && <>📏 Medido <b className="text-white">{proof.measured}</b> — o certo é <b className="text-white">{proof.expected}</b></>}
                      {proof.kind === 'teste' && <>🔧 Teste: {proof.note}</>}
                      {proof.kind === 'foto' && proof.photo && (
                        <span className="block">📷 Foto do dano/desgaste<img src={proof.photo} alt="Prova da peça" className="mt-1.5 w-full max-w-xs rounded-lg border border-tech-borda" /></span>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setQuoteFor(quoteFor === idx ? null : idx)}
                  className="text-[11px] px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-500/40 text-sky-200 font-bold">
                  🔩 Cotar com fornecedor de peças
                </button>
                {quoteFor === idx && partsSuppliers.length === 0 && (
                  <span className="text-[11px] text-slate-400">Nenhum fornecedor de peças cadastrado — cadastra no painel Fornecedores abaixo.</span>
                )}
              </div>
              {quoteFor === idx && partsSuppliers.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {partsSuppliers.map((supplier) => {
                    const link = supplierWhatsappLink(supplier, quoteText(part));
                    return link ? (
                      <a key={supplier.id} href={link} target="_blank" rel="noreferrer"
                        className="text-[11px] px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 font-bold">
                        WhatsApp · {supplier.name}
                      </a>
                    ) : (
                      <button key={supplier.id} type="button"
                        onClick={() => { void navigator.clipboard.writeText(quoteText(part)).then(() => setSuccessToast(`Mensagem de cotação copiada para ${supplier.name} (sem WhatsApp cadastrado).`)).catch(() => setSuccessToast('Não consegui copiar a cotação. Segura o dedo na mensagem para copiar na mão.')); }}
                        className="text-[11px] px-3 py-1.5 rounded-lg border border-tech-borda text-slate-300">
                        Copiar cotação · {supplier.name}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <input className={inputCls} placeholder="Medido (ex.: 12,1V)" value={d.measured} onChange={(e) => setField(idx, 'measured', e.target.value)} />
                <input className={inputCls} placeholder="Esperado (13,8–14,4V)" value={d.expected} onChange={(e) => setField(idx, 'expected', e.target.value)} />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => addMeasurement(idx)} className="text-[11px] px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-200 font-bold">
                  Registrar medição
                </button>
                <button type="button" onClick={() => pickPhoto(idx, 'proof')} className="text-[11px] px-3 py-1.5 rounded-lg border border-tech-borda text-slate-300 inline-flex items-center gap-1">
                  <Camera className="w-3.5 h-3.5" /> Foto do dano
                </button>
              </div>
              <div className="flex gap-2">
                <input className={inputCls} placeholder="Teste feito e resultado (ex.: falha acompanhou a bobina)" value={d.note} onChange={(e) => setField(idx, 'note', e.target.value)} />
                <button type="button" onClick={() => addTest(idx)} className="shrink-0 text-[11px] px-3 rounded-lg border border-tech-borda text-slate-300 font-bold">
                  Registrar teste
                </button>
              </div>

              <div className="border-t border-tech-borda/60 pt-2.5 space-y-2">
                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <input type="checkbox" checked={Boolean(part.replaced)}
                    onChange={(e) => update(idx, (p) => ({
                      ...p,
                      replaced: e.target.checked,
                      oldPart: e.target.checked ? { label: p.oldPart?.label || newOldPartLabel(), ...p.oldPart } : p.oldPart,
                    }))} />
                  Peça trocada — registrar a velha
                </label>
                {part.replaced && (
                  <div className="space-y-2">
                    <p className="text-[11px] text-slate-400">
                      Etiqueta da peça velha: <b className="text-white">{part.oldPart?.label}</b>
                      {part.oldPart?.photo ? ' · foto registrada ✓' : ' · sem foto ainda'}
                    </p>
                    {part.oldPart?.photo && <img src={part.oldPart.photo} alt="Peça velha removida" className="w-full max-w-xs rounded-lg border border-tech-borda" />}
                    <div>
                      <p className="text-[11px] font-bold text-slate-300 mb-1.5">
                        O que é essa peça velha? <span className="font-normal text-slate-500">(sugestão pelo nome — confirma num toque)</span>
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {OLD_PART_CATEGORIES.map((cat) => {
                          const active = (part.oldPart?.category || suggestOldPartCategory(part.name)) === cat.key;
                          return (
                            <button key={cat.key} type="button" title={cat.hint}
                              onClick={() => update(idx, (p) => ({ ...p, oldPart: { label: p.oldPart?.label || newOldPartLabel(), ...p.oldPart, category: cat.key } }))}
                              className={`text-[11px] px-2.5 py-1.5 rounded-full border ${active ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 font-bold' : 'border-tech-borda text-slate-400'}`}>
                              {cat.label}
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1">
                        {OLD_PART_CATEGORIES.find((c) => c.key === (part.oldPart?.category || suggestOldPartCategory(part.name)))?.hint}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => pickPhoto(idx, 'old')} className="text-[11px] px-3 py-1.5 rounded-lg border border-tech-borda text-slate-300 inline-flex items-center gap-1">
                        <Camera className="w-3.5 h-3.5" /> Foto da peça velha
                      </button>
                      {OLD_PART_DESTINATIONS.map((dest) => (
                        <button key={dest.key} type="button"
                          onClick={() => update(idx, (p) => ({ ...p, oldPart: { label: p.oldPart?.label || newOldPartLabel(), ...p.oldPart, destination: dest.key, at: new Date().toISOString() } }))}
                          className={`text-[11px] px-3 py-1.5 rounded-lg border ${part.oldPart?.destination === dest.key ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 font-bold' : 'border-tech-borda text-slate-300'}`}>
                          {dest.label}
                        </button>
                      ))}
                    </div>
                    {(part.oldPart?.destination === 'casco_fornecedor' || part.oldPart?.destination === 'coletor' || part.oldPart?.destination === 'guardada') && (
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <input className={inputCls} placeholder="Fornecedor/coletor (quem recebe)"
                            value={part.oldPart?.supplier || ''}
                            onChange={(e) => update(idx, (p) => ({ ...p, oldPart: { ...p.oldPart!, supplier: e.target.value } }))} />
                          <input type="date" className={inputCls} value={part.oldPart?.keepUntil || ''} title="Prazo de coleta/entrega"
                            onChange={(e) => update(idx, (p) => ({ ...p, oldPart: { ...p.oldPart!, keepUntil: e.target.value } }))} />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input className={inputCls} placeholder="Crédito estimado do casco R$" inputMode="decimal"
                            value={part.oldPart?.creditBrl != null ? String(part.oldPart.creditBrl).replace('.', ',') : ''}
                            onChange={(e) => update(idx, (p) => ({ ...p, oldPart: { ...p.oldPart!, creditBrl: e.target.value ? Number(e.target.value.replace(',', '.')) : undefined } }))} />
                          <div className="flex gap-1.5">
                            {([['cliente', 'Crédito abate p/ cliente'], ['oficina', 'Crédito fica na oficina']] as const).map(([owner, label]) => (
                              <button key={owner} type="button"
                                onClick={() => update(idx, (p) => ({ ...p, oldPart: { ...p.oldPart!, creditOwner: owner } }))}
                                className={`flex-1 text-[10px] px-2 py-1.5 rounded-lg border ${part.oldPart?.creditOwner === owner ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 font-bold' : 'border-tech-borda text-slate-400'}`}>
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <label className="flex items-center gap-2 text-[11px] text-slate-400">
                          <input type="checkbox" checked={Boolean(part.oldPart?.creditConfirmed)}
                            onChange={(e) => update(idx, (p) => ({ ...p, oldPart: { ...p.oldPart!, creditConfirmed: e.target.checked } }))} />
                          Crédito já confirmado pelo fornecedor (só aí abate no link do cliente)
                        </label>
                      </div>
                    )}
                    <button type="button" onClick={() => void registerQueue(idx)}
                      className="text-[11px] px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 font-bold">
                      {part.oldPart?.queueId ? `✓ Na fila de logística reversa (${part.oldPart.label}) — atualizar` : '♻️ Registrar na fila de logística reversa'}
                    </button>
                    {!part.oldPart?.photo && !part.oldPart?.destination && (
                      <p className="text-[11px] text-amber-300">Sem foto nem destino, o fechamento do caso vai pedir confirmação consciente.</p>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}

        <p className="text-[11px] text-slate-400">
          {summary.condemned} de {summary.total} {summary.total === 1 ? 'peça condenada' : 'peças condenadas'} com prova
          {summary.suspected > 0 ? ` · ${summary.suspected} suspeita${summary.suspected > 1 ? 's' : ''} — o cliente vê “confirmar antes de trocar”` : ' · nenhuma no palpite'}.
        </p>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden"
          onChange={(e) => { void onPhoto(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
    </section>
  );
}
