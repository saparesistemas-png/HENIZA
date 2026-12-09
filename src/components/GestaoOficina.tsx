import React, { useEffect, useState } from 'react';

type Supplier = {
  id: string;
  name: string;
  category: string;
  contact: string;
  phone: string;
  city: string;
  status: 'Ativo' | 'Em revisão' | 'Pendente' | 'Suspenso';
  notes: string;
};

type ActionPlan = {
  id: string;
  supplierId: string;
  title: string;
  description: string;
  correctiveAction: string;
  responsible: string;
  dueDate: string;
  priority: 'Alta' | 'Média' | 'Baixa';
  status: 'Pendente' | 'Em andamento' | 'Concluído';
};

const SUPPLIERS_KEY = 'oficia_suppliers_v1';
const ACTIONS_KEY = 'oficia_supplier_actions_v1';

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function readLocal<T>(key: string): T[] {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) as T[] : [];
  } catch {
    return [];
  }
}

export default function GestaoOficina({ setSuccessToast }: { setSuccessToast: (msg: string | null) => void }) {
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<'suppliers' | 'actions'>('suppliers');
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [actions, setActions] = useState<ActionPlan[]>([]);
  const [supplierForm, setSupplierForm] = useState({ name: '', category: 'Peças', contact: '', phone: '', city: '', notes: '' });
  const [actionForm, setActionForm] = useState({ supplierId: '', title: '', description: '', correctiveAction: '', responsible: '', dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10), priority: 'Média' as ActionPlan['priority'] });

  useEffect(() => {
    setSuppliers(readLocal<Supplier>(SUPPLIERS_KEY));
    setActions(readLocal<ActionPlan>(ACTIONS_KEY));
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(SUPPLIERS_KEY, JSON.stringify(suppliers));
  }, [ready, suppliers]);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(ACTIONS_KEY, JSON.stringify(actions));
  }, [ready, actions]);

  const addSupplier = (event: React.FormEvent) => {
    event.preventDefault();
    if (!supplierForm.name.trim()) return;
    const supplier: Supplier = {
      id: makeId('supplier'),
      ...supplierForm,
      name: supplierForm.name.trim(),
      status: 'Ativo',
    };
    setSuppliers((current) => [supplier, ...current]);
    setSupplierForm({ name: '', category: 'Peças', contact: '', phone: '', city: '', notes: '' });
    setSuccessToast('Fornecedor cadastrado neste dispositivo.');
  };

  const addAction = (event: React.FormEvent) => {
    event.preventDefault();
    if (!actionForm.title.trim() || !actionForm.correctiveAction.trim()) return;
    const action: ActionPlan = {
      id: makeId('action'),
      ...actionForm,
      title: actionForm.title.trim(),
      description: actionForm.description.trim(),
      correctiveAction: actionForm.correctiveAction.trim(),
      responsible: actionForm.responsible.trim(),
      status: 'Pendente',
    };
    setActions((current) => [action, ...current]);
    setActionForm({ supplierId: '', title: '', description: '', correctiveAction: '', responsible: '', dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10), priority: 'Média' });
    setSuccessToast('Plano de ação registrado.');
  };

  const updateSupplierStatus = (id: string, status: Supplier['status']) => {
    setSuppliers((current) => current.map((item) => item.id === id ? { ...item, status } : item));
  };

  const updateActionStatus = (id: string, status: ActionPlan['status']) => {
    setActions((current) => current.map((item) => item.id === id ? { ...item, status } : item));
  };

  const supplierName = (id: string) => suppliers.find((item) => item.id === id)?.name || 'Fornecedor não vinculado';

  return (
    <section className="max-w-5xl mx-auto space-y-4">
      <header className="rounded-2xl border border-tech-borda bg-tech-cartao p-4 sm:p-5">
        <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-tech-destaque">Gest_for · Gestão</p>
        <h2 className="mt-1 text-xl font-black text-white">Fornecedores e planos de ação</h2>
        <p className="mt-2 text-sm text-slate-400">Cadastro operacional, acompanhamento de pendências e tratativas com fornecedores.</p>
      </header>

      <div className="flex gap-2">
        <button type="button" onClick={() => setTab('suppliers')} className={`rounded-lg px-4 py-2 text-xs font-bold ${tab === 'suppliers' ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda text-slate-300'}`}>Fornecedores ({suppliers.length})</button>
        <button type="button" onClick={() => setTab('actions')} className={`rounded-lg px-4 py-2 text-xs font-bold ${tab === 'actions' ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda text-slate-300'}`}>Planos de ação ({actions.length})</button>
      </div>

      {tab === 'suppliers' ? (
        <>
          <form onSubmit={addSupplier} className="grid grid-cols-1 gap-3 rounded-2xl border border-tech-borda bg-tech-cartao p-4 sm:grid-cols-2">
            <h3 className="text-sm font-black text-white sm:col-span-2">Novo fornecedor</h3>
            <input required value={supplierForm.name} onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })} placeholder="Nome / razão social" className="rounded-lg border border-tech-borda bg-tech-fundo p-3 text-sm text-white" />
            <select value={supplierForm.category} onChange={(e) => setSupplierForm({ ...supplierForm, category: e.target.value })} className="rounded-lg border border-tech-borda bg-tech-fundo p-3 text-sm text-white">
              <option>Peças</option><option>Serviços técnicos</option><option>Logística</option><option>Usinagem</option><option>Outros</option>
            </select>
            <input value={supplierForm.contact} onChange={(e) => setSupplierForm({ ...supplierForm, contact: e.target.value })} placeholder="Pessoa de contato" className="rounded-lg border border-tech-borda bg-tech-fundo p-3 text-sm text-white" />
            <input value={supplierForm.phone} onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })} placeholder="Telefone" className="rounded-lg border border-tech-borda bg-tech-fundo p-3 text-sm text-white" />
            <input value={supplierForm.city} onChange={(e) => setSupplierForm({ ...supplierForm, city: e.target.value })} placeholder="Cidade / UF" className="rounded-lg border border-tech-borda bg-tech-fundo p-3 text-sm text-white sm:col-span-2" />
            <textarea value={supplierForm.notes} onChange={(e) => setSupplierForm({ ...supplierForm, notes: e.target.value })} placeholder="Observações" rows={2} className="rounded-lg border border-tech-borda bg-tech-fundo p-3 text-sm text-white sm:col-span-2" />
            <button type="submit" className="rounded-xl bg-tech-destaque px-4 py-3 text-sm font-black text-tech-fundo sm:col-span-2">Cadastrar fornecedor</button>
          </form>

          <div className="space-y-2">
            {suppliers.map((supplier) => (
              <article key={supplier.id} className="rounded-xl border border-tech-borda bg-tech-cartao p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><h3 className="font-bold text-white">{supplier.name}</h3><p className="text-xs text-slate-400">{supplier.category} · {supplier.city || 'Local não informado'}</p><p className="mt-1 text-xs text-slate-400">{supplier.contact} {supplier.phone && `· ${supplier.phone}`}</p></div>
                  <select value={supplier.status} onChange={(e) => updateSupplierStatus(supplier.id, e.target.value as Supplier['status'])} className="rounded-lg border border-tech-borda bg-tech-fundo px-2 py-1 text-xs text-white">
                    <option>Ativo</option><option>Em revisão</option><option>Pendente</option><option>Suspenso</option>
                  </select>
                </div>
                {supplier.notes && <p className="mt-2 text-xs text-slate-400">{supplier.notes}</p>}
              </article>
            ))}
            {!suppliers.length && <p className="rounded-xl border border-dashed border-tech-borda p-5 text-center text-sm text-slate-400">Nenhum fornecedor cadastrado. Os registros serão mantidos neste dispositivo.</p>}
          </div>
        </>
      ) : (
        <>
          <form onSubmit={addAction} className="grid grid-cols-1 gap-3 rounded-2xl border border-tech-borda bg-tech-cartao p-4 sm:grid-cols-2">
            <h3 className="text-sm font-black text-white sm:col-span-2">Novo plano de ação</h3>
            <input required value={actionForm.title} onChange={(e) => setActionForm({ ...actionForm, title: e.target.value })} placeholder="Título da pendência" className="rounded-lg border border-tech-borda bg-tech-fundo p-3 text-sm text-white sm:col-span-2" />
            <select value={actionForm.supplierId} onChange={(e) => setActionForm({ ...actionForm, supplierId: e.target.value })} className="rounded-lg border border-tech-borda bg-tech-fundo p-3 text-sm text-white">
              <option value="">Sem fornecedor vinculado</option>{suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
            </select>
            <select value={actionForm.priority} onChange={(e) => setActionForm({ ...actionForm, priority: e.target.value as ActionPlan['priority'] })} className="rounded-lg border border-tech-borda bg-tech-fundo p-3 text-sm text-white"><option>Alta</option><option>Média</option><option>Baixa</option></select>
            <textarea value={actionForm.description} onChange={(e) => setActionForm({ ...actionForm, description: e.target.value })} placeholder="Descrição" rows={2} className="rounded-lg border border-tech-borda bg-tech-fundo p-3 text-sm text-white sm:col-span-2" />
            <textarea required value={actionForm.correctiveAction} onChange={(e) => setActionForm({ ...actionForm, correctiveAction: e.target.value })} placeholder="Ação corretiva / próximo passo" rows={2} className="rounded-lg border border-tech-borda bg-tech-fundo p-3 text-sm text-white sm:col-span-2" />
            <input value={actionForm.responsible} onChange={(e) => setActionForm({ ...actionForm, responsible: e.target.value })} placeholder="Responsável" className="rounded-lg border border-tech-borda bg-tech-fundo p-3 text-sm text-white" />
            <input type="date" value={actionForm.dueDate} onChange={(e) => setActionForm({ ...actionForm, dueDate: e.target.value })} className="rounded-lg border border-tech-borda bg-tech-fundo p-3 text-sm text-white" />
            <button type="submit" className="rounded-xl bg-tech-destaque px-4 py-3 text-sm font-black text-tech-fundo sm:col-span-2">Registrar plano</button>
          </form>

          <div className="space-y-2">
            {actions.map((action) => (
              <article key={action.id} className="rounded-xl border border-tech-borda bg-tech-cartao p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><h3 className="font-bold text-white">{action.title}</h3><p className="text-xs text-slate-400">{supplierName(action.supplierId)} · Prioridade {action.priority}</p><p className="mt-2 text-sm text-slate-300">{action.correctiveAction}</p><p className="mt-1 text-xs text-slate-500">Prazo: {new Date(action.dueDate + 'T12:00:00').toLocaleDateString('pt-BR')} {action.responsible && `· ${action.responsible}`}</p></div>
                  <select value={action.status} onChange={(e) => updateActionStatus(action.id, e.target.value as ActionPlan['status'])} className="rounded-lg border border-tech-borda bg-tech-fundo px-2 py-1 text-xs text-white"><option>Pendente</option><option>Em andamento</option><option>Concluído</option></select>
                </div>
              </article>
            ))}
            {!actions.length && <p className="rounded-xl border border-dashed border-tech-borda p-5 text-center text-sm text-slate-400">Nenhum plano de ação registrado.</p>}
          </div>
        </>
      )}

      <p className="text-[11px] leading-relaxed text-slate-500">Dados locais por dispositivo nesta primeira integração. A sincronização multiusuário será ligada ao backend seguro em etapa própria.</p>
    </section>
  );
}
