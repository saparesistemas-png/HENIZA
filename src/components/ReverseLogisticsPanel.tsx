import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Recycle } from 'lucide-react';
import { authHeaders } from '../services/onlineSession';
import { categoryLabel, compressPhoto, OLD_PART_DESTINATIONS } from '../services/partProof';
import { fetchSuppliers, type Supplier } from '../services/suppliers';

type Item = {
  id: string; label: string; partName: string; category: string; destination: string;
  supplier?: string; creditBrl?: number; creditConfirmed: boolean; creditOwner?: string;
  dueDate?: string; status: 'prevista' | 'aguardando' | 'baixada' | 'cancelada'; receiptPhoto?: string;
  supplierId?: string;
  settledAt?: string; createdAt: string;
};
type Stats = { total: number; awaiting: number; planned?: number; settled: number; correctRate: number | null; creditMonthBrl: number };

const destLabel = (key: string) => OLD_PART_DESTINATIONS.find((d) => d.key === key)?.label || key;
const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export default function ReverseLogisticsPanel({ setSuccessToast }: { setSuccessToast: (m: string | null) => void }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [creditDraft, setCreditDraft] = useState<Record<string, string>>({});
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const receiptTarget = useRef<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/reverse-logistics', { headers: authHeaders() });
      const json = await res.json();
      if (json?.ok) { setItems(json.items); setStats(json.stats); }
    } catch { /* some sem login/rede */ }
  }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { void fetchSuppliers('reverse').then((list) => setSuppliers(list.filter((s) => s.active))); }, []);

  const assign = async (item: Item, supplierId: string) => {
    const supplier = suppliers.find((s) => s.id === supplierId);
    try {
      const res = await fetch('/api/reverse-logistics', {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({
          action: 'assign', id: item.id,
          supplierId: supplierId || undefined,
          supplier: supplier?.name,
          destination: supplier ? (item.category === 'casco' ? 'casco_fornecedor' : 'coletor') : undefined,
        }),
      });
      const json = await res.json();
      if (!json?.ok) throw new Error(json?.error || 'Não deu para atribuir.');
      setSuccessToast(supplier ? `${item.label} vai para ${supplier.name}.` : 'Fornecedor removido da peça.');
      void load();
    } catch (e) {
      setSuccessToast(e instanceof Error ? e.message : 'Não deu para atribuir agora.');
    }
  };

  const supplierSelect = (item: Item) => {
    const options = suppliers.filter((s) => s.categories.includes(item.category) || s.categories.includes('geral'));
    return (
      <select value={item.supplierId || ''} onChange={(e) => void assign(item, e.target.value)}
        className="rounded-lg bg-tech-cartao border border-tech-borda px-2.5 py-1.5 text-xs text-white max-w-full">
        <option value="">{item.supplier ? `Fornecedor: ${item.supplier} (texto livre)` : 'Escolher fornecedor de coleta…'}</option>
        {options.map((s) => (
          <option key={s.id} value={s.id}>{s.name}{s.city ? ` · ${s.city}` : ''}</option>
        ))}
      </select>
    );
  };

  const settle = async (item: Item, receiptPhoto?: string) => {
    try {
      const credit = creditDraft[item.id];
      const res = await fetch('/api/reverse-logistics', {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({
          action: 'settle', id: item.id, receiptPhoto,
          creditBrl: credit ? Number(credit.replace(',', '.')) : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) throw new Error(json?.error || 'Não deu para dar baixa.');
      setSuccessToast(`Baixa feita: ${item.label} entregue${receiptPhoto ? ' com comprovante' : ''}. Rastreio encerrado.`);
      void load();
    } catch (e) {
      setSuccessToast(e instanceof Error ? e.message : 'Não deu para dar baixa agora.');
    }
  };

  const onReceipt = async (file?: File | null) => {
    const id = receiptTarget.current;
    if (!file || !id) return;
    const item = items?.find((i) => i.id === id);
    if (!item) return;
    try {
      const dataUrl = await compressPhoto(file);
      await settle(item, dataUrl);
    } catch { setSuccessToast('Não deu para ler essa foto do comprovante.'); }
  };

  if (!items) return null;
  const awaiting = items.filter((i) => i.status === 'aguardando');
  const planned = items.filter((i) => i.status === 'prevista');
  const today = new Date().toISOString().slice(0, 10);
  const groups = new Map<string, Item[]>();
  for (const item of awaiting) {
    const key = `${destLabel(item.destination)}${item.supplier ? ` · ${item.supplier}` : ''}`;
    groups.set(key, [...(groups.get(key) || []), item]);
  }

  return (
    <section className="bg-tech-cartao border border-tech-borda rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex items-center gap-2 text-emerald-300">
        <Recycle className="w-4 h-4" />
        <h3 className="text-xs font-black uppercase tracking-wide">Logística reversa · peças usadas</h3>
      </div>
      {stats && (
        <p className="text-xs text-slate-400">
          <strong className="text-white">{stats.awaiting}</strong> aguardando destino
          {stats.planned ? <> · <strong className="text-white">{stats.planned}</strong> prevista(s) de troca aprovada</> : ''}
          {stats.correctRate != null ? ` · destino correto em ${stats.correctRate}% das baixas` : ''}
          {stats.creditMonthBrl > 0 ? ` · crédito de cascos confirmado no mês: ${brl(stats.creditMonthBrl)}` : ''}
        </p>
      )}
      {planned.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-black uppercase tracking-wide text-sky-300">A aplicar logística reversa · troca aprovada, aguardando retirar a velha</p>
          {planned.map((item) => (
            <div key={item.id} className="rounded-lg border border-sky-500/40 bg-sky-500/5 px-3 py-2.5 text-xs">
              <p className="text-slate-200">
                <b className="text-white">{item.label}</b> · {item.partName} · {categoryLabel(item.category)}
                <span className="text-slate-400"> · entrada automática da aprovação — quando trocar, registra a velha na Prova da peça e ela assume esta entrada</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-2">{supplierSelect(item)}</div>
            </div>
          ))}
        </div>
      )}
      {awaiting.length === 0 && planned.length === 0 ? (
        <p className="text-xs text-slate-400">
          Fila vazia. Quando o cliente aprovar a troca, a peça entra aqui sozinha como prevista; ao trocar, a velha ganha destino e rastreio até a baixa.
        </p>
      ) : awaiting.length === 0 ? null : (
        Array.from(groups.entries()).map(([group, groupItems]) => (
          <div key={group} className="space-y-1.5">
            <p className="text-[11px] font-black uppercase tracking-wide text-slate-500">{group}</p>
            {groupItems.map((item) => {
              const overdue = item.dueDate && item.dueDate < today;
              const dueSoon = item.dueDate && !overdue && item.dueDate <= new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
              return (
                <div key={item.id} className={`rounded-lg border px-3 py-2.5 text-xs ${overdue ? 'border-red-500/50 bg-red-500/10' : dueSoon ? 'border-amber-500/50 bg-amber-500/10' : 'border-tech-borda bg-tech-fundo'}`}>
                  <p className="text-slate-200">
                    <b className="text-white">{item.label}</b> · {item.partName} · {categoryLabel(item.category)}
                    {item.creditBrl ? ` · crédito ${item.creditConfirmed ? 'confirmado' : 'estimado'} ${brl(item.creditBrl)}${item.creditOwner ? ` (${item.creditOwner === 'cliente' ? 'abate p/ cliente' : 'fica na oficina'})` : ''}` : ''}
                  </p>
                  {item.dueDate && (
                    <p className={overdue ? 'text-red-300 font-bold' : 'text-slate-400'}>
                      {overdue ? '⚠️ Prazo vencido' : 'Prazo'}: {item.dueDate.split('-').reverse().join('/')}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-2">
                    {supplierSelect(item)}
                    <input className="w-36 rounded-lg bg-tech-cartao border border-tech-borda px-2.5 py-1.5 text-xs text-white"
                      placeholder="Crédito confirmado R$" inputMode="decimal"
                      value={creditDraft[item.id] || ''}
                      onChange={(e) => setCreditDraft((prev) => ({ ...prev, [item.id]: e.target.value.replace(/[^0-9.,]/g, '') }))} />
                    <button type="button" onClick={() => { receiptTarget.current = item.id; fileRef.current?.click(); }}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 font-bold text-emerald-200">
                      <Camera className="w-3.5 h-3.5" /> Baixa com foto do comprovante
                    </button>
                    <button type="button" onClick={() => void settle(item)}
                      className="rounded-lg border border-tech-borda px-3 py-1.5 text-slate-300">
                      Baixa sem foto
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ))
      )}
      <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden"
        onChange={(e) => { void onReceipt(e.target.files?.[0]); e.target.value = ''; }} />
    </section>
  );
}
