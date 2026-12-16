import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Car, CheckCircle2, Lock, Plus, Users } from 'lucide-react';
import { authHeaders } from '../services/onlineSession';

export const SECTORS = ['recepcao', 'triagem', 'diagnostico', 'orcamento', 'execucao', 'entrega'] as const;
export type Sector = (typeof SECTORS)[number];
export const SECTOR_LABELS: Record<string, string> = {
  recepcao: 'Recepção', triagem: 'Triagem', diagnostico: 'Diagnóstico',
  orcamento: 'Orçamento', execucao: 'Execução', entrega: 'Entrega / Pós', gestor: 'Gestor',
};
export const STAGES = ['recepcao','diagnostico','orcamento','aprovacao','execucao','pagamento','entrega'] as const;
export const STAGE_LABELS: Record<string, string> = {
  recepcao: 'Recepção', diagnostico: 'Diagnóstico', orcamento: 'Orçamento',
  aprovacao: 'Aprovação do cliente', execucao: 'Execução', pagamento: 'Pagamento', entrega: 'Entrega',
};

type OsItem = {
  id: string; plate: string; vehicle: string; customer: string; symptom: string;
  priority: string; sector: Sector; stage?: string; status: string; blockedReason?: string;
  history: { at: string; by: string; sector: string; action: string; reason?: string }[];
  updatedAt: string;
};
type ShopUser = { id: string; name: string; email: string; sector: string; active: boolean };

export function normalizeSector(raw?: string, isAdmin?: boolean): string {
  if (isAdmin) return 'gestor';
  const v = String(raw || '').toLowerCase();
  return (SECTORS as readonly string[]).includes(v) || v === 'gestor' ? v : 'diagnostico';
}

export default function SectorBoard({
  mySector, onSelectCar, setSuccessToast,
}: {
  mySector: string;
  onSelectCar?: (os: OsItem) => void;
  setSuccessToast: (m: string | null) => void;
}) {
  const [items, setItems] = useState<OsItem[]>([]);
  const [filter, setFilter] = useState<string>(mySector === 'gestor' ? 'todos' : mySector);
  const [plate, setPlate] = useState(''); const [vehicle, setVehicle] = useState('');
  const [customer, setCustomer] = useState(''); const [symptom, setSymptom] = useState('');
  const [users, setUsers] = useState<ShopUser[]>([]);
  const [showTeam, setShowTeam] = useState(false);
  const [uName, setUName] = useState(''); const [uEmail, setUEmail] = useState('');
  const [uSector, setUSector] = useState('recepcao'); const [uPass, setUPass] = useState('');
  const [openHistory, setOpenHistory] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/sectors', { headers: authHeaders() });
      const j = await r.json();
      if (j?.ok) setItems(j.items || []);
    } catch { /* mantém tela */ }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const loadUsers = useCallback(async () => {
    try {
      const r = await fetch('/api/users', { headers: authHeaders() });
      const j = await r.json();
      if (j?.ok) setUsers(j.items || []);
    } catch { /* */ }
  }, []);
  useEffect(() => { if (mySector === 'gestor') void loadUsers(); }, [mySector, loadUsers]);

  const post = async (body: Record<string, unknown>, okMsg: string) => {
    const r = await fetch('/api/sectors', { method: 'POST', headers: authHeaders(), body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j?.ok) { setSuccessToast(j?.error || 'Não deu para movimentar.'); return false; }
    setItems(j.items || []); setSuccessToast(okMsg); return true;
  };

  const createCar = async () => {
    if (await post({ action: 'create', plate, vehicle, customer, symptom }, 'Carro entrou na Recepção.')) {
      setPlate(''); setVehicle(''); setCustomer(''); setSymptom('');
    }
  };

  const saveUser = async (extra: Record<string, unknown> = {}) => {
    const r = await fetch('/api/users', {
      method: 'POST', headers: authHeaders(),
      body: JSON.stringify({ name: uName, email: uEmail, sector: uSector, password: uPass, ...extra }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j?.ok) { setSuccessToast(j?.error || 'Não deu para salvar o usuário.'); return; }
    setUsers(j.items || []); setUName(''); setUEmail(''); setUPass('');
    setSuccessToast('Usuário salvo. Ele entra com e-mail e senha próprios.');
  };

  const visible = items.filter((o) => filter === 'todos' ? o.status !== 'entregue' : (o.stage || o.sector) === filter && o.status !== 'entregue');
  const count = (s: string) => items.filter((o) => (o.stage || o.sector) === s && o.status !== 'entregue').length;
  const inputCls = 'w-full rounded-lg bg-tech-fundo border border-tech-borda px-3 py-2.5 text-sm text-white';

  return (
    <section className="bg-tech-cartao border border-tech-borda rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="text-sm font-black text-white flex items-center gap-2">
          <Car className="w-4 h-4 text-tech-destaque" /> Pátio por etapas
          <span className="text-[10px] font-mono text-slate-400">você: {SECTOR_LABELS[mySector] || mySector}</span>
        </h3>
        {mySector === 'gestor' && (
          <button type="button" onClick={() => setShowTeam(!showTeam)} className="text-xs font-bold text-tech-destaque border border-tech-destaque/40 rounded-lg px-3 py-2 flex items-center gap-1">
            <Users className="w-3.5 h-3.5" /> Equipe e logins
          </button>
        )}
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {mySector === 'gestor' && (
          <button type="button" onClick={() => setFilter('todos')} className={`shrink-0 rounded-lg px-3 py-2 text-xs font-black ${filter === 'todos' ? 'bg-tech-destaque text-tech-fundo' : 'bg-tech-fundo text-slate-300 border border-tech-borda'}`}>
            Pátio inteiro
          </button>
        )}
        {STAGES.map((s, i) => (
          <button key={s} type="button" onClick={() => setFilter(s)}
            className={`shrink-0 rounded-lg px-3 py-2 text-xs font-black ${filter === s ? 'bg-tech-destaque text-tech-fundo' : 'bg-tech-fundo text-slate-300 border border-tech-borda'} ${s === mySector ? 'ring-1 ring-tech-destaque' : ''}`}>
            {i + 1}. {STAGE_LABELS[s]} ({count(s)})
          </button>
        ))}
      </div>
      <p className="text-[11px] text-slate-400">Etapas na ordem: Recepção → Diagnóstico → Orçamento → Aprovação do cliente → Execução → Pagamento → Entrega. Nenhuma etapa se pula sem registro.</p>

      {(mySector === 'recepcao' || mySector === 'gestor') && (
        <div className="rounded-xl border border-tech-borda bg-tech-fundo/60 p-3 space-y-2">
          <p className="text-xs font-black text-white">Carro novo entra aqui</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <input value={plate} onChange={(e) => setPlate(e.target.value.toUpperCase())} placeholder="Placa" className={inputCls} />
            <input value={vehicle} onChange={(e) => setVehicle(e.target.value)} placeholder="Carro (Onix 2020)" className={inputCls} />
            <input value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Cliente" className={inputCls} />
            <input value={symptom} onChange={(e) => setSymptom(e.target.value)} placeholder="Relato / sintoma" className={inputCls} />
          </div>
          <button type="button" onClick={createCar} className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-tech-destaque text-tech-fundo text-sm font-black flex items-center justify-center gap-1">
            <Plus className="w-4 h-4" /> Registrar entrada
          </button>
        </div>
      )}

      {visible.length === 0 && <p className="text-sm text-slate-400 py-4 text-center">Nenhum carro nesta fila agora.</p>}
      <div className="space-y-2">
        {visible.map((os) => {
          const mine = mySector === 'gestor' || mySector === os.sector;
          return (
            <article key={os.id} className={`rounded-xl border p-3 space-y-2 ${os.status === 'travado' ? 'border-red-500/50 bg-red-500/5' : 'border-tech-borda bg-tech-fundo/60'}`}>
              <button type="button" onClick={() => onSelectCar?.(os)} className="w-full text-left">
                <span className="flex items-center justify-between gap-2 flex-wrap">
                  <strong className="text-white text-sm">{os.plate} {os.vehicle && <span className="text-slate-300 font-semibold">· {os.vehicle}</span>}</strong>
                  <span className="text-[10px] font-mono text-tech-destaque">{STAGE_LABELS[os.stage || ''] || SECTOR_LABELS[os.sector]}{os.status === 'travado' ? ' · TRAVADO' : os.status === 'em_andamento' ? ' · em andamento' : ' · na fila'}</span>
                </span>
                {(os.customer || os.symptom) && <span className="block text-xs text-slate-400 mt-0.5">{[os.customer, os.symptom].filter(Boolean).join(' — ')}</span>}
                {os.blockedReason && <span className="block text-xs text-red-300 mt-0.5">Travado: {os.blockedReason}</span>}
              </button>
              {mine ? (
                <div className="flex gap-2 flex-wrap">
                  {os.stage === 'entrega' ? (
                    <button type="button" onClick={() => post({ id: os.id, action: 'next' }, 'Carro entregue ao cliente.')}
                      className="flex-1 min-w-[160px] py-2.5 rounded-xl bg-tech-destaque text-tech-fundo text-sm font-black flex items-center justify-center gap-1">
                      Entregar ao cliente <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <p className="flex-1 min-w-[160px] text-[11px] text-slate-400">
                      Etapa {STAGE_LABELS[os.stage || ''] || ''}: conclui pela ação da etapa na tela do setor, com registro.
                    </p>
                  )}
                  {os.stage !== 'recepcao' && (
                    <button type="button" onClick={() => { const r = window.prompt('Motivo da devolução:'); if (r) void post({ id: os.id, action: 'back', reason: r }, 'Carro devolvido com motivo.'); }}
                      className="py-2.5 px-3 rounded-xl border border-tech-borda text-slate-300 text-xs font-bold flex items-center gap-1">
                      <ArrowLeft className="w-3.5 h-3.5" /> Devolver
                    </button>
                  )}
                  {os.status !== 'travado' ? (
                    <button type="button" onClick={() => { const r = window.prompt('Por que travou? (peça, aprovação, etc.)'); if (r) void post({ id: os.id, action: 'block', reason: r }, 'Marcado como travado.'); }}
                      className="py-2.5 px-3 rounded-xl border border-red-500/40 text-red-300 text-xs font-bold">Travou</button>
                  ) : (
                    <button type="button" onClick={() => post({ id: os.id, action: 'unblock' }, 'Destravado.')}
                      className="py-2.5 px-3 rounded-xl border border-tech-destaque/40 text-tech-destaque text-xs font-bold">Destravar</button>
                  )}
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 flex items-center gap-1"><Lock className="w-3 h-3" /> Com {SECTOR_LABELS[os.sector]} — você acompanha, quem movimenta é esse setor.</p>
              )}
              <button type="button" onClick={() => setOpenHistory(openHistory === os.id ? null : os.id)} className="text-[11px] text-slate-400 underline">
                Histórico do carro ({os.history.length})
              </button>
              {openHistory === os.id && (
                <ul className="text-[11px] text-slate-400 space-y-1 border-t border-tech-borda pt-2">
                  {[...os.history].reverse().map((h, i) => (
                    <li key={i}>{new Date(h.at).toLocaleString('pt-BR')} · <strong className="text-slate-300">{h.by}</strong> ({SECTOR_LABELS[h.sector] || h.sector}): {h.action}{h.reason ? ` — ${h.reason}` : ''}</li>
                  ))}
                </ul>
              )}
            </article>
          );
        })}
      </div>

      {showTeam && mySector === 'gestor' && (
        <div className="rounded-xl border border-tech-destaque/30 bg-tech-fundo/60 p-3 space-y-3">
          <p className="text-xs font-black text-white flex items-center gap-1"><Users className="w-4 h-4 text-tech-destaque" /> Equipe — um login por pessoa, cada um no seu setor</p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <input value={uName} onChange={(e) => setUName(e.target.value)} placeholder="Nome" className={inputCls} />
            <input value={uEmail} onChange={(e) => setUEmail(e.target.value)} placeholder="E-mail de login" className={inputCls} />
            <select value={uSector} onChange={(e) => setUSector(e.target.value)} className={inputCls}>
              {[...SECTORS, 'gestor'].map((s) => <option key={s} value={s}>{SECTOR_LABELS[s]}</option>)}
            </select>
            <input value={uPass} onChange={(e) => setUPass(e.target.value)} placeholder="Senha (6+)" type="password" className={inputCls} />
            <button type="button" onClick={() => saveUser()} className="py-2.5 rounded-xl bg-tech-destaque text-tech-fundo text-sm font-black">Salvar</button>
          </div>
          <ul className="space-y-1.5">
            {users.map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-2 text-xs text-slate-300 border border-tech-borda rounded-lg px-3 py-2 flex-wrap">
                <span><strong className="text-white">{u.name}</strong> · {u.email} · {SECTOR_LABELS[u.sector] || u.sector}{u.active ? '' : ' · DESATIVADO'}</span>
                <span className="flex gap-2">
                  <button type="button" className="underline text-slate-400" onClick={() => { const p = window.prompt(`Nova senha para ${u.name} (6+):`); if (p) { setUName(u.name); setUEmail(u.email); setUSector(u.sector); setUPass(p); void saveUser({ name: u.name, email: u.email, sector: u.sector, password: p }); } }}>Redefinir senha</button>
                  <button type="button" className="underline text-slate-400" onClick={() => saveUser({ name: u.name, email: u.email, sector: u.sector, password: '', active: !u.active })}>
                    {u.active ? 'Desativar' : 'Reativar'}
                  </button>
                </span>
              </li>
            ))}
            {users.length === 0 && <li className="text-xs text-slate-500">Nenhum usuário cadastrado ainda — você entra como gestor pelo login atual.</li>}
          </ul>
          <p className="text-[11px] text-slate-500 flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-tech-destaque" /> Cada passagem de setor fica registrada com o nome de quem fez.</p>
        </div>
      )}
    </section>
  );
}
