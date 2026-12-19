import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pencil, Plus, Trash2, Truck, Upload } from 'lucide-react';
import { authHeaders } from '../services/onlineSession';
import {
  fetchSuppliers,
  REVERSE_SUPPLIER_TYPES,
  SUPPLIER_TYPE_LABELS,
  type Supplier,
  type SupplierKind,
  type SupplierType,
} from '../services/suppliers';

const inputCls = 'w-full rounded-lg bg-tech-fundo border border-tech-borda px-3 py-2 text-sm text-white';

type Draft = Partial<Supplier> & { categoriesText?: string };

export default function SuppliersPanel({ setSuccessToast }: { setSuccessToast: (m: string | null) => void }) {
  const [kind, setKind] = useState<SupplierKind>('reverse');
  const [items, setItems] = useState<Supplier[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Importação em lote: arquivo JSON (array de fornecedores no formato da
  // API). Entra um por um com a sessão logada; quem já existe (mesmo nome
  // ou mesmo WhatsApp) é pulado, então importar de novo não duplica.
  const importFile = async (file: File) => {
    setImporting(true);
    try {
      const parsed = JSON.parse(await file.text());
      const rows: Array<Record<string, unknown>> = Array.isArray(parsed) ? parsed : parsed?.items;
      if (!Array.isArray(rows) || rows.length === 0) throw new Error('Arquivo sem lista de fornecedores.');
      const existing = await fetchSuppliers(kind);
      const seenNames = new Set(existing.map((s) => s.name.trim().toLowerCase()));
      const seenPhones = new Set(existing.map((s) => String(s.whatsapp || '').replace(/\D/g, '')).filter(Boolean));
      let created = 0; let skipped = 0; let failed = 0;
      for (const row of rows) {
        const name = String(row?.name || '').trim();
        const phone = String(row?.whatsapp || '').replace(/\D/g, '');
        if (!name || seenNames.has(name.toLowerCase()) || (phone && seenPhones.has(phone))) { skipped += 1; continue; }
        try {
          const res = await fetch('/api/suppliers', {
            method: 'POST', headers: authHeaders(),
            body: JSON.stringify({ ...row, kind, id: undefined }),
          });
          const json = await res.json();
          if (!res.ok || !json?.ok) throw new Error(json?.error || 'falhou');
          created += 1;
          seenNames.add(name.toLowerCase());
          if (phone) seenPhones.add(phone);
        } catch { failed += 1; }
      }
      setSuccessToast(`Importação: ${created} cadastrado(s), ${skipped} pulado(s) (já existia ou sem nome)${failed ? `, ${failed} falhou(aram)` : ''}.`);
      void load(kind);
    } catch (e) {
      setSuccessToast(e instanceof Error ? e.message : 'Não deu para importar esse arquivo.');
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const load = useCallback(async (k: SupplierKind) => {
    setItems(await fetchSuppliers(k));
  }, []);
  useEffect(() => { void load(kind); setDraft(null); }, [kind, load]);

  const save = async () => {
    if (!draft?.name?.trim()) { setSuccessToast('Informe o nome do fornecedor.'); return; }
    setSaving(true);
    try {
      const categories = kind === 'reverse'
        ? draft.categories || []
        : (draft.categoriesText || '').split(',').map((c) => c.trim()).filter(Boolean);
      const res = await fetch('/api/suppliers', {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({
          ...draft, kind, categories,
          ...(kind === 'parts' ? { supplierType: draft.supplierType || 'outro' } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) throw new Error(json?.error || 'Não deu para salvar.');
      setSuccessToast(`Fornecedor salvo: ${json.item.name}.`);
      setDraft(null);
      void load(kind);
    } catch (e) {
      setSuccessToast(e instanceof Error ? e.message : 'Não deu para salvar agora.');
    } finally { setSaving(false); }
  };

  const remove = async (item: Supplier) => {
    try {
      const res = await fetch('/api/suppliers', {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ action: 'delete', id: item.id }),
      });
      const json = await res.json();
      if (!json?.ok) throw new Error(json?.error || 'Não deu para excluir.');
      setSuccessToast(`Fornecedor excluído: ${item.name}.`);
      void load(kind);
    } catch (e) {
      setSuccessToast(e instanceof Error ? e.message : 'Não deu para excluir agora.');
    }
  };

  const toggleActive = async (item: Supplier) => {
    const res = await fetch('/api/suppliers', {
      method: 'POST', headers: authHeaders(),
      body: JSON.stringify({ ...item, active: !item.active }),
    });
    const json = await res.json();
    if (json?.ok) { setSuccessToast(`${item.name} ${item.active ? 'desativado' : 'ativado'}.`); void load(kind); }
  };

  const toggleCategory = (key: string) =>
    setDraft((d) => {
      const current = d?.categories || [];
      return { ...d, categories: current.includes(key) ? current.filter((c) => c !== key) : [...current, key] };
    });

  return (
    <section className="bg-tech-cartao border border-tech-borda rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex items-center gap-2 text-emerald-300">
        <Truck className="w-4 h-4" />
        <h3 className="text-xs font-black uppercase tracking-wide">Fornecedores</h3>
      </div>
      <div className="flex gap-2">
        {([['reverse', '♻️ Logística reversa'], ['parts', '🔩 Peças']] as const).map(([k, label]) => (
          <button key={k} type="button" onClick={() => setKind(k)}
            className={`flex-1 rounded-lg border px-3 py-2 text-xs font-bold ${kind === k ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200' : 'border-tech-borda text-slate-400'}`}>
            {label}
          </button>
        ))}
      </div>
      <p className="text-[11px] text-slate-500">
        {kind === 'reverse'
          ? 'Quem coleta cada tipo de descarte. As referências nacionais já vêm cadastradas — preenche o contato local de cada uma.'
          : 'Quem vende peça para a oficina. No Financeiro, a cotação por link chama distribuidora, autopeças e concessionária para responder preço, prazo e disponibilidade — o fornecedor vê só a peça e o veículo. Na peça do orçamento, o botão “Cotar” também monta a mensagem de WhatsApp.'}
      </p>

      <div className="space-y-2">
        {items.map((item) => (
          <div key={item.id} className={`rounded-lg border px-3 py-2.5 text-xs ${item.active ? 'border-tech-borda bg-tech-fundo' : 'border-tech-borda bg-tech-fundo opacity-50'}`}>
            <p className="text-slate-200">
              <b className="text-white">{item.name}</b>
              {kind === 'parts' && item.supplierType && (
                <span className="ml-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                  {SUPPLIER_TYPE_LABELS[item.supplierType]}
                </span>
              )}
              {item.isReference && <span className="ml-2 rounded-full border border-sky-500/40 bg-sky-500/10 px-2 py-0.5 text-[10px] font-bold text-sky-300">referência nacional</span>}
              {!item.active && <span className="ml-2 text-slate-500">desativado</span>}
            </p>
            <p className="text-slate-400 mt-0.5">
              {kind === 'reverse'
                ? item.categories.map((c) => REVERSE_SUPPLIER_TYPES.find((t) => t.key === c)?.label || c).join(' · ') || 'tipo não marcado'
                : item.categories.join(' · ') || 'marcas/linhas não marcadas'}
              {item.pickupMode ? ` · ${item.pickupMode === 'coleta' ? 'coleta no local' : item.pickupMode === 'entrega' ? 'oficina entrega' : 'coleta ou entrega'}` : ''}
              {item.city ? ` · ${item.city}` : ''}{item.area ? ` (${item.area})` : ''}
              {item.leadTime ? ` · prazo: ${item.leadTime}` : ''}
            </p>
            {(item.whatsapp || item.email) && (
              <p className="text-slate-400">{item.whatsapp ? `WhatsApp ${item.whatsapp}` : ''}{item.whatsapp && item.email ? ' · ' : ''}{item.email || ''}</p>
            )}
            {item.terms && <p className="text-slate-400">Condições: {item.terms}</p>}
            {item.notes && <p className="text-slate-500">{item.notes}</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => setDraft({ ...item, categoriesText: item.categories.join(', ') })}
                className="inline-flex items-center gap-1 rounded-lg border border-tech-borda px-2.5 py-1.5 text-slate-300">
                <Pencil className="w-3.5 h-3.5" /> Editar
              </button>
              <button type="button" onClick={() => void toggleActive(item)}
                className="rounded-lg border border-tech-borda px-2.5 py-1.5 text-slate-300">
                {item.active ? 'Desativar' : 'Ativar'}
              </button>
              <button type="button" onClick={() => void remove(item)}
                className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 px-2.5 py-1.5 text-red-300">
                <Trash2 className="w-3.5 h-3.5" /> Excluir
              </button>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-xs text-slate-400">
            {kind === 'parts' ? 'Nenhum fornecedor de peças cadastrado ainda — cadastra o primeiro abaixo.' : 'Carregando fornecedores…'}
          </p>
        )}
      </div>

      {draft ? (
        <div className="rounded-xl border border-emerald-500/30 bg-tech-fundo/60 p-3 space-y-2">
          <p className="text-xs font-bold text-white">{draft.id ? 'Editar fornecedor' : 'Novo fornecedor'} {kind === 'reverse' ? 'de logística reversa' : 'de peças'}</p>
          <input className={inputCls} placeholder="Nome do fornecedor" value={draft.name || ''}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          {kind === 'reverse' ? (
            <div>
              <p className="text-[11px] text-slate-400 mb-1.5">O que ele coleta?</p>
              <div className="flex flex-wrap gap-1.5">
                {REVERSE_SUPPLIER_TYPES.map((t) => {
                  const active = (draft.categories || []).includes(t.key);
                  return (
                    <button key={t.key} type="button" onClick={() => toggleCategory(t.key)}
                      className={`text-[11px] px-2.5 py-1.5 rounded-full border ${active ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 font-bold' : 'border-tech-borda text-slate-400'}`}>
                      {t.label}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-1.5 mt-2">
                {([['coleta', 'Coleta no local'], ['entrega', 'Oficina entrega'], ['ambos', 'Os dois']] as const).map(([mode, label]) => (
                  <button key={mode} type="button" onClick={() => setDraft({ ...draft, pickupMode: mode })}
                    className={`flex-1 text-[11px] px-2 py-1.5 rounded-lg border ${draft.pickupMode === mode ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 font-bold' : 'border-tech-borda text-slate-400'}`}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <label className="block text-[11px] text-slate-400">
                Tipo de fornecedor (para a cotação por link no Financeiro)
                <select
                  className={`${inputCls} mt-1 min-h-[48px]`}
                  value={draft.supplierType || 'outro'}
                  onChange={(e) => setDraft({ ...draft, supplierType: e.target.value as SupplierType })}
                >
                  {(Object.entries(SUPPLIER_TYPE_LABELS) as [SupplierType, string][]).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <input className={inputCls} placeholder="Marcas/linhas que atende (separa por vírgula)" value={draft.categoriesText || ''}
                onChange={(e) => setDraft({ ...draft, categoriesText: e.target.value })} />
              <input className={inputCls} placeholder="Condições: crédito de casco, desconto, pagamento" value={draft.terms || ''}
                onChange={(e) => setDraft({ ...draft, terms: e.target.value })} />
            </>
          )}
          <div className="grid grid-cols-2 gap-2">
            <input className={inputCls} placeholder="WhatsApp (DDD + número)" inputMode="tel" value={draft.whatsapp || ''}
              onChange={(e) => setDraft({ ...draft, whatsapp: e.target.value })} />
            <input className={inputCls} placeholder="E-mail" inputMode="email" value={draft.email || ''}
              onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
            <input className={inputCls} placeholder="Cidade" value={draft.city || ''}
              onChange={(e) => setDraft({ ...draft, city: e.target.value })} />
            <input className={inputCls} placeholder={kind === 'reverse' ? 'Área que atende' : 'Prazo de entrega típico'}
              value={kind === 'reverse' ? draft.area || '' : draft.leadTime || ''}
              onChange={(e) => setDraft(kind === 'reverse' ? { ...draft, area: e.target.value } : { ...draft, leadTime: e.target.value })} />
          </div>
          {kind === 'reverse' && (
            <input className={inputCls} placeholder="Prazo típico de coleta (ex.: toda sexta)" value={draft.leadTime || ''}
              onChange={(e) => setDraft({ ...draft, leadTime: e.target.value })} />
          )}
          <textarea className={inputCls} placeholder={kind === 'reverse' ? 'Observações / licença ambiental' : 'Observações'} rows={2}
            value={draft.notes || ''} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
          <div className="flex gap-2">
            <button type="button" disabled={saving} onClick={() => void save()}
              className="flex-1 rounded-lg bg-emerald-500/20 border border-emerald-500/50 px-3 py-2 text-xs font-bold text-emerald-200 disabled:opacity-50">
              {saving ? 'Salvando…' : 'Salvar fornecedor'}
            </button>
            <button type="button" onClick={() => setDraft(null)}
              className="rounded-lg border border-tech-borda px-3 py-2 text-xs text-slate-300">Cancelar</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setDraft({ kind, categories: [], active: true })}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-200">
            <Plus className="w-3.5 h-3.5" /> Cadastrar fornecedor {kind === 'reverse' ? 'de coleta' : 'de peças'}
          </button>
          <button type="button" disabled={importing} onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs font-bold text-sky-200 disabled:opacity-50">
            <Upload className="w-3.5 h-3.5" /> {importing ? 'Importando…' : 'Importar lista (JSON)'}
          </button>
          <input ref={fileRef} type="file" accept=".json,application/json" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void importFile(f); }} />
        </div>
      )}
    </section>
  );
}
