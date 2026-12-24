import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Car, Loader2, Plus, RefreshCw, Search, Send, X } from 'lucide-react';
import { authHeaders } from '../services/onlineSession';
import RecAgent, { type RecOrganized } from './RecAgent';
import FinAgent, { type FinDraft } from './FinAgent';
import GesAgent from './GesAgent';
import PesAgent, { type PesSuggestion } from './PesAgent';
import VisualDiagnosis from './VisualDiagnosis';
import SupplierQuotesPanel from './SupplierQuotesPanel';

/**
 * Telas por setor: Recepção abre o carro com o relato do cliente e
 * fotos de entrada e envia para a Oficina; Financeiro (Fase 2) monta
 * o orçamento do diagnóstico aprovado com o agente FIN, registra
 * aprovação do cliente, peça, pagamento e vencidos.
 * Cada pessoa só vê a tela do setor dela — quem decide é o login.
 */

export type BudgetItem = {
  description: string; kind: 'peca' | 'mao_de_obra' | 'outro'; qty: number; unitPrice: number;
  proofStatus?: 'suspeita' | 'condenada';
  proofs?: { kind: string; measured?: string; expected?: string; note?: string; at: string; by: string }[];
};
export type OsBudget = {
  items: BudgetItem[];
  status: string;
  dueDate?: string;
  notes?: string;
  clientDecision?: { decision: string; by: string; channel: string; at: string; recordedBy: string };
  payment?: { method: string; amount: number; at: string; recordedBy: string };
  version?: number; approvalId?: string; ceiling?: number; managerCheckedBy?: string;
  updatedBy: string;
  updatedAt: string;
};
export type OsItem = {
  id: string;
  plate: string;
  vehicle: string;
  customer: string;
  customerPhone?: string;
  symptom: string;
  priority: 'normal' | 'alta' | 'urgente';
  sector: string;
  stage?: string;
  status: string;
  blockedReason?: string;
  entryPhotos?: string[];
  promisedAt?: string;
  reception?: { km?: number; fuelLevel?: string; itemsLeft?: string[]; damageNote?: string; testDriveAuthorized?: boolean };
  deliveredAt?: string;
  returnInfo?: { at: string; reason: string; daysAfterDelivery?: number };
  diagnosis?: {
    problemName: string; probableParts: string[]; estimatedTime: string;
    budgetItems: { item: string; category: string; estimatedCost: number }[];
    approvedBy: string; approvedAt: string;
  };
  budget?: OsBudget;
  history: { at: string; by: string; sector: string; action: string; reason?: string }[];
  createdAt: string;
  updatedAt: string;
};

const SECTOR_SCREEN: Record<string, string> = {
  recepcao: 'Recepção',
  triagem: 'Oficina',
  diagnostico: 'Oficina',
  orcamento: 'Financeiro',
  execucao: 'Oficina',
  entrega: 'Recepção',
  gestor: 'Gestão',
};

export const STAGE_LABEL: Record<string, string> = {
  recepcao: 'Recepção', diagnostico: 'Diagnóstico', orcamento: 'Orçamento',
  aprovacao: 'Aprovação do cliente', execucao: 'Execução', pagamento: 'Pagamento',
  entrega: 'Entrega', entregue: 'Entregue',
};
const STATUS_LABEL: Record<string, string> = {
  na_fila: 'Aguardando',
  em_andamento: 'Em andamento',
  travado: 'Travado',
  entregue: 'Entregue',
};

async function fetchOs(): Promise<OsItem[]> {
  const res = await fetch('/api/sectors', { headers: authHeaders() });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) throw new Error(json?.error || 'Não consegui carregar os carros.');
  return (json.items || []) as OsItem[];
}

async function postOs(body: Record<string, unknown>): Promise<OsItem[]> {
  const res = await fetch('/api/sectors', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) throw new Error(json?.error || 'Não consegui salvar agora.');
  return (json.items || []) as OsItem[];
}

async function compressPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('foto'));
      image.src = url;
    });
    let maxSide = 1280;
    let quality = 0.78;
    let result = '';
    for (let i = 0; i < 4; i += 1) {
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('foto');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      result = canvas.toDataURL('image/jpeg', quality);
      if (result.length <= 650_000) break;
      maxSide = Math.round(maxSide * 0.72);
      quality = Math.max(0.5, quality - 0.1);
    }
    return result;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const inputCls =
  'w-full rounded-xl bg-tech-fundo border border-tech-borda px-3.5 py-3 text-base sm:text-sm text-white focus:border-tech-destaque focus:outline-none placeholder:text-slate-600';
const labelCls = 'block text-xs font-bold text-slate-300 space-y-1.5';

function CarCard({
  os,
  children,
}: {
  os: OsItem;
  children?: React.ReactNode;
  key?: React.Key;
}) {
  return (
    <article className="rounded-2xl border border-tech-borda bg-tech-cartao p-4 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-lg bg-tech-fundo border border-tech-destaque/40 px-2.5 py-1 font-mono text-sm font-black text-white">
          {os.plate}
        </span>
        <span className="text-sm font-bold text-white">{os.vehicle || 'Veículo'}</span>
        {os.priority !== 'normal' && (
          <span className="rounded-full bg-amber-500/15 border border-amber-500/40 px-2 py-0.5 text-[10px] font-black uppercase text-amber-300">
            {os.priority}
          </span>
        )}
        <span className="ml-auto text-xs font-bold text-tech-destaque">
          Etapa: {STAGE_LABEL[os.stage || ''] || SECTOR_SCREEN[os.sector] || os.sector} · {STATUS_LABEL[os.status] || os.status}
        </span>
      </div>
      {os.customer && (
        <p className="text-xs text-slate-400">
          {os.customer}
          {os.customerPhone ? ` · ${os.customerPhone}` : ''}
          {os.promisedAt ? ` · previsão ${os.promisedAt}` : ''}
        </p>
      )}
      {os.symptom && <p className="text-sm text-slate-200">“{os.symptom}”</p>}
      {os.status === 'travado' && os.blockedReason && (
        <p className="text-xs font-bold text-red-300">Travado: {os.blockedReason}</p>
      )}
      {Boolean(os.entryPhotos?.length) && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {os.entryPhotos!.map((src, i) => (
            <img
              key={i}
              src={src}
              alt={`Foto de entrada ${i + 1} do ${os.plate}`}
              className="h-20 w-28 shrink-0 rounded-lg object-cover border border-tech-borda"
            />
          ))}
        </div>
      )}
      {children}
    </article>
  );
}

type Props = { setSuccessToast: (msg: string | null) => void };

export function ReceptionScreen({ setSuccessToast }: Props) {
  const [items, setItems] = useState<OsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({
    plate: '',
    vehicle: '',
    customer: '',
    customerPhone: '',
    symptom: '',
    priority: 'normal',
    promisedAt: '',
    km: '', fuelLevel: '', itemsLeft: '', damageNote: '', testDriveAuthorized: false,
  });
  const [photos, setPhotos] = useState<string[]>([]);
  const photoRef = useRef<HTMLInputElement | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await fetchOs());
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Não consegui carregar os carros.');
    } finally {
      setLoading(false);
    }
  }, [setSuccessToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(
      (os) =>
        os.status !== 'entregue' &&
        (!q ||
          os.plate.toLowerCase().includes(q) ||
          os.customer.toLowerCase().includes(q) ||
          os.vehicle.toLowerCase().includes(q))
    );
  }, [items, search]);

  const addPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    try {
      const next = [...photos];
      for (const file of Array.from(files).slice(0, 4 - next.length)) {
        next.push(await compressPhoto(file));
      }
      setPhotos(next.slice(0, 4));
    } catch {
      setSuccessToast('Não consegui preparar essa foto. Tenta outra.');
    }
  };

  const openCar = async (sendToOficina: boolean) => {
    if (form.plate.replace(/[^A-Z0-9]/gi, '').length < 6) {
      setSuccessToast('Informe a placa do carro.');
      return;
    }
    if (!form.symptom.trim()) {
      setSuccessToast('Escreve o relato do cliente, nas palavras dele.');
      return;
    }
    setBusy(true);
    try {
      const { km, fuelLevel, itemsLeft, damageNote, testDriveAuthorized, ...rest } = form;
      const afterCreate = await postOs({
        action: 'create',
        ...rest,
        plate: form.plate.toUpperCase(),
        entryPhotos: photos,
        reception: {
          km: km ? Number(km) : undefined, fuelLevel: fuelLevel || undefined,
          itemsLeft: itemsLeft ? itemsLeft.split(',').map((x) => x.trim()).filter(Boolean) : [],
          damageNote: damageNote || undefined, testDriveAuthorized,
        },
      });
      const created = afterCreate.find(
        (os) => os.plate === form.plate.toUpperCase().replace(/[^A-Z0-9]/g, '') && os.sector === 'recepcao'
      );
      if (sendToOficina && created) {
        setItems(await postOs({ action: 'send-oficina', id: created.id }));
        setSuccessToast(`Carro ${created.plate} enviado para a Oficina com o relato do cliente.`);
      } else {
        setItems(afterCreate);
        setSuccessToast('Carro aberto na Recepção.');
      }
      setForm({ plate: '', vehicle: '', customer: '', customerPhone: '', symptom: '', priority: 'normal', promisedAt: '', km: '', fuelLevel: '', itemsLeft: '', damageNote: '', testDriveAuthorized: false });
      setPhotos([]);
      setShowForm(false);
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Não consegui abrir o carro agora.');
    } finally {
      setBusy(false);
    }
  };

  const send = async (os: OsItem) => {
    setBusy(true);
    try {
      setItems(await postOs({ action: 'send-oficina', id: os.id }));
      setSuccessToast(`Carro ${os.plate} enviado para a Oficina.`);
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Não consegui enviar agora.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto max-w-3xl space-y-4 px-1 sm:px-0">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-white">Recepção</h2>
          <p className="text-xs text-slate-400">Recebe o carro e o relato do cliente, acompanha e entrega.</p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-tech-borda bg-tech-cartao px-3.5 py-2 text-xs font-black text-slate-200"
        >
          <RefreshCw className="h-4 w-4" /> Atualizar
        </button>
      </header>

      <RecAgent
        cars={visible}
        setSuccessToast={setSuccessToast}
        onApplyOrganized={(organized: RecOrganized, photo: string | null) => {
          setForm((f) => ({
            plate: organized.plate || f.plate,
            vehicle: organized.vehicle || f.vehicle,
            customer: organized.customer || f.customer,
            customerPhone: organized.customerPhone || f.customerPhone,
            symptom: organized.relato || f.symptom,
            priority: ['alta', 'urgente'].includes(organized.priority) ? organized.priority : f.priority,
            promisedAt: organized.promisedAt || f.promisedAt,
          }));
          if (photo) setPhotos((prev) => [...prev, photo].slice(0, 4));
          setShowForm(true);
        }}
      />

      <button
        type="button"
        onClick={() => setShowForm((v) => !v)}
        className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-tech-destaque px-5 py-3.5 text-base font-black text-tech-fundo"
      >
        <Plus className="h-5 w-5" /> Abrir carro que chegou
      </button>

      {showForm && (
        <div className="space-y-3 rounded-2xl border border-tech-destaque/40 bg-tech-cartao p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className={labelCls}>
              <span>Placa *</span>
              <input
                value={form.plate}
                onChange={(e) => setForm({ ...form, plate: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7) })}
                placeholder="ABC1D23"
                autoCapitalize="characters"
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              <span>Veículo</span>
              <input
                value={form.vehicle}
                onChange={(e) => setForm({ ...form, vehicle: e.target.value })}
                placeholder="Ex.: Creta Platinum 2026"
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              <span>Nome do cliente</span>
              <input value={form.customer} onChange={(e) => setForm({ ...form, customer: e.target.value })} className={inputCls} />
            </label>
            <label className={labelCls}>
              <span>Telefone do cliente</span>
              <input
                value={form.customerPhone}
                onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                inputMode="tel"
                className={inputCls}
              />
            </label>
          </div>
          <label className={labelCls}>
            <span>Relato do cliente, nas palavras dele *</span>
            <textarea
              value={form.symptom}
              onChange={(e) => setForm({ ...form, symptom: e.target.value })}
              rows={3}
              placeholder="Ex.: faz um barulho quando vira o volante e a luz da injeção acendeu ontem"
              className={inputCls}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={labelCls}>
              <span>Prioridade</span>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className={inputCls}>
                <option value="normal">Normal</option>
                <option value="alta">Alta</option>
                <option value="urgente">Urgente</option>
              </select>
            </label>
            <label className={labelCls}>
              <span>Previsão prometida</span>
              <input
                value={form.promisedAt}
                onChange={(e) => setForm({ ...form, promisedAt: e.target.value })}
                placeholder="Ex.: hoje 17h"
                className={inputCls}
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className={labelCls}><span>KM na entrada</span>
              <input value={form.km} inputMode="numeric" onChange={(e) => setForm({ ...form, km: e.target.value.replace(/\D/g, '') })} className={inputCls} /></label>
            <label className={labelCls}><span>Combustível</span>
              <select value={form.fuelLevel} onChange={(e) => setForm({ ...form, fuelLevel: e.target.value })} className={inputCls}>
                <option value="">—</option><option>Reserva</option><option>1/4</option><option>1/2</option><option>3/4</option><option>Cheio</option>
              </select></label>
            <label className={labelCls}><span>Itens deixados no carro</span>
              <input value={form.itemsLeft} onChange={(e) => setForm({ ...form, itemsLeft: e.target.value })} placeholder="separar por vírgula" className={inputCls} /></label>
            <label className={labelCls}><span>Avarias já existentes</span>
              <input value={form.damageNote} onChange={(e) => setForm({ ...form, damageNote: e.target.value })} className={inputCls} /></label>
          </div>
          <label className="flex items-center gap-3 text-sm font-bold text-slate-200">
            <input type="checkbox" checked={form.testDriveAuthorized}
              onChange={(e) => setForm({ ...form, testDriveAuthorized: e.target.checked })}
              className="h-6 w-6 accent-[#00ff66]" />
            Cliente autorizou teste de rua
          </label>
          <div>
            <input
              ref={photoRef}
              type="file"
              accept="image/*"
              capture="environment"
              multiple
              hidden
              onChange={(e) => {
                void addPhotos(e.target.files);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => photoRef.current?.click()}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border border-tech-destaque/50 bg-tech-fundo px-4 py-3 text-sm font-black text-tech-destaque"
            >
              <Camera className="h-5 w-5" /> Fotos de entrada do carro ({photos.length}/4)
            </button>
            {photos.length > 0 && (
              <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                {photos.map((src, i) => (
                  <span key={i} className="relative shrink-0">
                    <img src={src} alt={`Foto de entrada ${i + 1}`} className="h-20 w-28 rounded-lg object-cover border border-tech-borda" />
                    <button
                      type="button"
                      aria-label="Remover foto"
                      onClick={() => setPhotos(photos.filter((_, j) => j !== i))}
                      className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void openCar(true)}
              className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-tech-destaque px-4 py-3 text-base font-black text-tech-fundo disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
              Abrir e enviar para a Oficina
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void openCar(false)}
              className="min-h-[56px] rounded-xl border border-tech-borda bg-tech-fundo px-4 py-3 text-sm font-black text-slate-200 disabled:opacity-50"
            >
              Só abrir, enviar depois
            </button>
          </div>
        </div>
      )}

      <label className="relative block">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por placa, cliente ou veículo"
          className={`${inputCls} pl-10`}
        />
      </label>

      {loading ? (
        <p className="flex items-center gap-2 text-sm text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando os carros...
        </p>
      ) : visible.length === 0 ? (
        <p className="rounded-2xl border border-tech-borda bg-tech-cartao p-5 text-center text-sm text-slate-400">
          Nenhum carro no pátio agora. Quando chegar um, toca em “Abrir carro que chegou”.
        </p>
      ) : (
        <div className="space-y-3">
          {visible.map((os) => (
            <CarCard key={os.id} os={os}>
              {os.stage === 'entrega' && (
                <button type="button" disabled={busy}
                  onClick={async () => { setBusy(true); try { setItems(await postOs({ action: 'deliver', id: os.id })); setSuccessToast(`Carro ${os.plate} entregue. Pós/garantia fica registrado aqui.`); } catch (e) { setSuccessToast(e instanceof Error ? e.message : 'Não entregou.'); } finally { setBusy(false); } }}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-black text-tech-fundo disabled:opacity-50">
                  Entregar carro ao cliente
                </button>
              )}
              {(os.stage === 'recepcao' || (!os.stage && os.sector === 'recepcao')) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void send(os)}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-tech-destaque px-4 py-3 text-sm font-black text-tech-fundo disabled:opacity-50"
                >
                  <Send className="h-4 w-4" /> Enviar para a Oficina
                </button>
              )}
            </CarCard>
          ))}
        </div>
      )}
      {items.some((os) => os.stage === 'entregue') && (
        <div className="space-y-3">
          <h3 className="text-sm font-black uppercase tracking-wide text-tech-destaque">Entregues · pós e garantia</h3>
          {items.filter((os) => os.stage === 'entregue').slice(0, 10).map((os) => (
            <CarCard key={os.id} os={os}>
              {os.returnInfo ? (
                <p className="text-sm font-bold text-amber-200">
                  Retorno registrado: {os.returnInfo.reason}
                  {os.returnInfo.daysAfterDelivery != null ? ` · ${os.returnInfo.daysAfterDelivery} dia(s) após a entrega` : ''}
                </p>
              ) : (
                <button type="button" disabled={busy}
                  onClick={async () => {
                    const reason = window.prompt(`Motivo do retorno do ${os.plate}?`);
                    if (!reason?.trim()) return;
                    setBusy(true);
                    try { setItems(await postOs({ action: 'return-recorded', id: os.id, reason })); setSuccessToast('Retorno registrado e medido no gate.'); }
                    catch (e) { setSuccessToast(e instanceof Error ? e.message : 'Não registrou.'); }
                    finally { setBusy(false); }
                  }}
                  className="min-h-[52px] w-full rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm font-black text-amber-200 disabled:opacity-50">
                  Registrar retorno / garantia
                </button>
              )}
            </CarCard>
          ))}
        </div>
      )}
    </section>
  );
}

const brl = (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`;
const budgetTotalOf = (os: OsItem) =>
  (os.budget?.items || []).reduce((sum, i) => sum + i.qty * i.unitPrice, 0);
const isOverdue = (os: OsItem) =>
  Boolean(
    os.budget && os.budget.status !== 'pago' && os.budget.dueDate &&
    Date.parse(os.budget.dueDate) < Date.now() && budgetTotalOf(os) > 0
  );

const BUDGET_STATUS_LABEL: Record<string, string> = {
  rascunho: 'Montando orçamento',
  aguardando_cliente: 'Aguardando cliente aprovar',
  aprovado: 'Aprovado — na Oficina',
  recusado: 'Cliente recusou',
  aguardando_peca: 'Aguardando peça',
  pronto_pagamento: 'Pronto — aguardando pagamento',
  pago: 'Pago',
};

/**
 * Extrato dos 2% da HENIZA: sem mensalidade, só OS aprovada, paga e
 * entregue. A oficina recebe no Pix dela; a HENIZA cobra no extrato.
 */
export function FeeStatementCard() {
  const [st, setSt] = useState<any>(null);
  const [error, setError] = useState('');
  const [competence, setCompetence] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  useEffect(() => {
    let alive = true;
    fetch(`/api/sectors?fee=1&competence=${competence}`, { headers: authHeaders() })
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!alive) return;
        if (res.ok && json?.ok) { setSt(json.statement); setError(''); }
        else setError(json?.error || 'Extrato indisponível agora.');
      })
      .catch(() => { if (alive) setError('Extrato indisponível agora.'); });
    return () => { alive = false; };
  }, [competence]);
  const money = (c: number) => brl((c || 0) / 100);
  return (
    <div className="space-y-3 rounded-2xl border border-tech-destaque/40 bg-tech-cartao p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-black uppercase tracking-wide text-tech-destaque">
          OficIA sem mensalidade · 2% do que passar
        </h3>
        <input
          type="month" value={competence} aria-label="Competência do extrato"
          onChange={(e) => e.target.value && setCompetence(e.target.value)}
          className="min-h-[44px] rounded-xl border border-tech-borda bg-tech-fundo px-3 py-2 text-sm font-bold text-white"
        />
      </div>
      <p className="text-xs leading-relaxed text-slate-400">
        Sem mensalidade. A HENIZA cobra 2% só da OS aprovada pelo cliente, paga e entregue
        pela OficIA, com teto mensal por porte. OS entregue durante o teste grátis de 7 dias
        entra no extrato com taxa zero. Você recebe no Pix da sua oficina — a HENIZA não fica
        com o dinheiro do serviço. No fim do mês, o extrato mostra cada OS e o total devido.
      </p>
      {error ? (
        <p className="text-sm text-amber-200">{error}</p>
      ) : !st ? (
        <p className="flex items-center gap-2 text-sm text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando extrato...
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-xl bg-tech-fundo p-3">
              <p className="text-[11px] font-bold text-slate-400">Passou pela OficIA</p>
              <p className="text-base font-black text-white">{money(st.baseCents)}</p>
            </div>
            <div className="rounded-xl bg-tech-fundo p-3">
              <p className="text-[11px] font-bold text-slate-400">2% do mês</p>
              <p className="text-base font-black text-white">{money(st.feeCents)}</p>
            </div>
            <div className="rounded-xl bg-tech-fundo p-3">
              <p className="text-[11px] font-bold text-slate-400">
                Devido{st.capApplied ? ' (teto aplicado)' : ''}
              </p>
              <p className="text-base font-black text-tech-destaque">{money(st.dueCents)}</p>
            </div>
            <div className="rounded-xl bg-tech-fundo p-3">
              <p className="text-[11px] font-bold text-slate-400">Status · vence {st.dueDate.split('-').reverse().join('/')}</p>
              <p className="text-base font-black text-white">
                {st.status === 'pago' ? 'Pago ✓' : st.status === 'fechado' ? 'Fechado' : 'Aberto'}
                {st.paidCents > 0 && st.status !== 'pago' ? ` · saldo ${money(st.balanceCents)}` : ''}
              </p>
            </div>
          </div>
          {st.entries.length === 0 ? (
            <p className="text-sm text-slate-400">
              Nenhuma OS cobrável nesta competência ainda. Só entra OS aprovada, paga e entregue.
            </p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {st.entries.map((e: any) => (
                <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl bg-tech-fundo px-3 py-2">
                  <span className={e.status === 'estornado' ? 'text-slate-500 line-through' : 'text-slate-200'}>
                    {e.plate || e.osId} · base {money(e.baseCents)}
                    <span className="text-slate-500"> (peças {money(e.partsCents)} · mão de obra {money(e.laborCents)})</span>
                    {e.status === 'estornado' ? ' · estornada' : ''}
                  </span>
                  <strong className="text-white">{money(e.feeCents)}</strong>
                </li>
              ))}
            </ul>
          )}
          {st.balanceCents > 0 && (
            st.pix ? (
              <p className="rounded-xl border border-tech-borda bg-tech-fundo p-3 text-sm text-slate-200">
                Para pagar a HENIZA: Pix <strong className="text-white">{st.pix.key}</strong>
                {st.pix.receiver ? <> · recebedor <strong className="text-white">{st.pix.receiver}</strong> — confere o nome no banco</> : null}
                {' '}· valor <strong className="text-tech-destaque">{money(st.balanceCents)}</strong> até {st.dueDate.split('-').reverse().join('/')}.
              </p>
            ) : (
              <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-100">
                Pix da HENIZA ainda aguardando configuração do administrador. Nada a pagar por aqui até aparecer a chave oficial.
              </p>
            )
          )}
          <p className="text-[11px] leading-relaxed text-slate-500">
            Condição de fundador, sem contrato escondido: cancelamento, recusa e retorno com
            garantia estornam a cobrança da OS. Este extrato é o registro da plataforma;
            documento fiscal, quando houver, segue o combinado com a HENIZA.
          </p>
        </>
      )}
    </div>
  );
}

export function FinanceiroScreen({ setSuccessToast }: Props) {
  const [items, setItems] = useState<OsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState('');
  const [draftItems, setDraftItems] = useState<BudgetItem[]>([]);
  const [dueDate, setDueDate] = useState('');
  const [channel, setChannel] = useState('telefone');
  const [waitingPart, setWaitingPart] = useState(false);
  const [payMethod, setPayMethod] = useState('Pix');
  const [payAmount, setPayAmount] = useState('');
  const [clientLink, setClientLink] = useState('');
  const [proofDraft, setProofDraft] = useState<Record<string, { measured: string; expected: string; note: string }>>({});

  const load = useCallback(async () => {
    try {
      setItems(await fetchOs());
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Não consegui carregar os carros.');
    } finally {
      setLoading(false);
    }
  }, [setSuccessToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (body: Record<string, unknown>, okMsg: string) => {
    setBusy(true);
    try {
      setItems(await postOs(body));
      setSuccessToast(okMsg);
      return true;
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Não consegui salvar agora.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const relevant = items.filter(
    (os) => os.status !== 'entregue' && os.stage !== 'entregue' &&
      ['orcamento', 'aprovacao', 'execucao', 'pagamento'].includes(os.stage || '')
  );
  const queues: { title: string; cars: OsItem[] }[] = [
    {
      title: 'Orçamento — montar e enviar',
      cars: relevant.filter((os) => os.stage === 'orcamento' && !isOverdue(os)),
    },
    {
      title: 'Aprovação — aguardando o cliente',
      cars: relevant.filter((os) => os.stage === 'aprovacao' && !isOverdue(os)),
    },
    {
      title: 'Execução — aguardando peça',
      cars: relevant.filter((os) => os.stage === 'execucao' && os.budget?.status === 'aguardando_peca'),
    },
    {
      title: 'Pagamento — prontos aguardando pagamento',
      cars: relevant.filter((os) => os.stage === 'pagamento' && !isOverdue(os)),
    },
    { title: 'Vencidos', cars: relevant.filter(isOverdue) },
  ];
  const aReceber = relevant
    .filter((os) => os.budget && os.budget.status !== 'pago' && os.budget.status !== 'recusado')
    .reduce((sum, os) => sum + budgetTotalOf(os), 0);
  const vencidoTotal = relevant.filter(isOverdue).reduce((sum, os) => sum + budgetTotalOf(os), 0);

  const openEditor = (os: OsItem, preset?: BudgetItem[]) => {
    setOpenId(os.id);
    setDraftItems(
      preset?.length
        ? preset
        : os.budget?.items?.length
          ? os.budget.items
          : (os.diagnosis?.budgetItems || []).map((x) => ({
              description: x.item,
              kind: (/m[aã]o de obra|servi[çc]o|diagn[óo]stico/i.test(x.category) ? 'mao_de_obra' : 'peca') as BudgetItem['kind'],
              qty: 1,
              unitPrice: x.estimatedCost || 0,
            }))
    );
    setDueDate(os.budget?.dueDate || '');
    setPayAmount(budgetTotalOf(os) ? String(budgetTotalOf(os)) : '');
  };

  const draftTotal = draftItems.reduce((sum, i) => sum + i.qty * i.unitPrice, 0);

  const editor = (os: OsItem) => (
    <div className="space-y-3 border-t border-tech-borda pt-3">
      {os.diagnosis?.problemName && (
        <p className="text-sm text-slate-200">
          <strong className="text-slate-400">Diagnóstico aprovado:</strong> {os.diagnosis.problemName}
          {os.diagnosis.estimatedTime ? ` · tempo ${os.diagnosis.estimatedTime}` : ''}
          {os.diagnosis.approvedBy ? ` · por ${os.diagnosis.approvedBy}` : ''}
        </p>
      )}
      <div className="space-y-2">
        {draftItems.map((item, i) => (
          <div key={i} className="grid grid-cols-[1fr_92px_84px_36px] items-end gap-2">
            <label className={labelCls}>
              <span>{i === 0 ? 'Item' : ''}</span>
              <input
                value={item.description}
                onChange={(e) => setDraftItems(draftItems.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))}
                placeholder="Peça ou serviço"
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              <span>{i === 0 ? 'Tipo' : ''}</span>
              <select
                value={item.kind}
                onChange={(e) => setDraftItems(draftItems.map((x, j) => (j === i ? { ...x, kind: e.target.value as BudgetItem['kind'] } : x)))}
                className={inputCls}
              >
                <option value="peca">Peça</option>
                <option value="mao_de_obra">Mão de obra</option>
                <option value="outro">Outro</option>
              </select>
            </label>
            <label className={labelCls}>
              <span>{i === 0 ? 'Preço R$' : ''}</span>
              <input
                value={item.unitPrice || ''}
                inputMode="decimal"
                onChange={(e) =>
                  setDraftItems(draftItems.map((x, j) => (j === i ? { ...x, unitPrice: Number(e.target.value.replace(',', '.')) || 0 } : x)))
                }
                placeholder="0,00"
                className={inputCls}
              />
            </label>
            <button
              type="button" aria-label="Remover item"
              onClick={() => setDraftItems(draftItems.filter((_, j) => j !== i))}
              className="flex min-h-[48px] items-center justify-center rounded-xl border border-tech-borda bg-tech-fundo text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setDraftItems([...draftItems, { description: '', kind: 'peca', qty: 1, unitPrice: 0 }])}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-tech-destaque/50 bg-tech-fundo px-4 py-2.5 text-sm font-black text-tech-destaque"
        >
          <Plus className="h-4 w-4" /> Adicionar item
        </button>
      </div>
      <p className="flex justify-between text-base font-black text-white">
        <span>Total do orçamento</span><span>{brl(draftTotal)}</span>
      </p>
      <div key={os.id}>
      <SupplierQuotesPanel
        osId={os.id}
        vehicle={os.vehicle}
        draftItems={draftItems}
        onApplyPrices={(prices) =>
          setDraftItems((prev) =>
            prev.map((item) => {
              const price = prices[item.description] ?? prices[item.description.trim()];
              return item.kind === 'peca' && price !== undefined
                ? { ...item, unitPrice: price }
                : item;
            })
          )
        }
        setSuccessToast={setSuccessToast}
      />
      </div>
      {draftItems.filter((i) => i.kind === 'peca' && i.description).map((item) => {
        const saved = os.budget?.items.find((x) => x.description === item.description);
        const condemned = saved?.proofStatus === 'condenada';
        const draft = proofDraft[item.description] || { measured: '', expected: '', note: '' };
        return (
          <div key={item.description} className="space-y-2 rounded-xl border border-tech-borda bg-tech-fundo p-3">
            <p className="text-sm font-black text-white">
              {item.description}{' '}
              <span className={condemned ? 'text-red-300' : 'text-amber-300'}>
                {condemned ? '· condenada com prova' : '· suspeita — confirmar antes de trocar'}
              </span>
            </p>
            {!condemned && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <input value={draft.measured} placeholder="Medido (ex.: 11,8 V)" className={inputCls}
                    onChange={(e) => setProofDraft({ ...proofDraft, [item.description]: { ...draft, measured: e.target.value } })} />
                  <input value={draft.expected} placeholder="Esperado (ex.: 13,8–14,4 V)" className={inputCls}
                    onChange={(e) => setProofDraft({ ...proofDraft, [item.description]: { ...draft, expected: e.target.value } })} />
                </div>
                <input value={draft.note} placeholder="Ou teste feito e resultado" className={inputCls}
                  onChange={(e) => setProofDraft({ ...proofDraft, [item.description]: { ...draft, note: e.target.value } })} />
                <button type="button" disabled={busy}
                  onClick={() => void act({ action: 'proof-record', id: os.id, description: item.description,
                    kind: draft.measured ? 'medicao' : 'teste', ...draft },
                    `Prova registrada: ${item.description} condenada com prova.`)}
                  className="min-h-[48px] w-full rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-2.5 text-sm font-black text-red-200 disabled:opacity-50">
                  Registrar prova e condenar peça
                </button>
              </>
            )}
          </div>
        );
      })}
      {draftItems.some((i) => i.description && i.unitPrice <= 0) && (
        <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-100">
          Tem item sem preço. Confere antes de enviar para o cliente.
        </p>
      )}
      <label className={labelCls}>
        <span>Vencimento (para cobrar se passar)</span>
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputCls} />
      </label>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button" disabled={busy}
          onClick={() => void act({ action: 'budget-save', id: os.id, items: draftItems, dueDate }, 'Orçamento salvo.')}
          className="min-h-[52px] rounded-xl border border-tech-borda bg-tech-fundo px-4 py-3 text-sm font-black text-slate-100 disabled:opacity-50"
        >
          Salvar orçamento
        </button>
        <button
          type="button" disabled={busy || draftTotal <= 0}
          onClick={async () => {
            const saved = await act(
              { action: 'budget-save', id: os.id, items: draftItems, dueDate, markSent: true },
              'Orçamento salvo. Gerando link do cliente…'
            );
            if (!saved) return;
            setBusy(true);
            try {
              const res = await fetch('/api/approval', {
                method: 'POST', headers: authHeaders(),
                body: JSON.stringify({ action: 'create', kind: 'cliente', osId: os.id }),
              });
              const json = await res.json().catch(() => null);
              if (!res.ok || !json?.ok) throw new Error(json?.error || 'Não gerou o link.');
              setClientLink(json.url);
              setSuccessToast('Link do cliente gerado da OS. Manda no WhatsApp dele.');
              await load();
            } catch (e) {
              setSuccessToast(e instanceof Error ? e.message : 'Não gerou o link.');
            } finally { setBusy(false); }
          }}
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-tech-destaque px-4 py-3 text-sm font-black text-tech-fundo disabled:opacity-50"
        >
          <Send className="h-4 w-4" /> Gerar link do cliente
        </button>
      </div>

      {clientLink && (
        <div className="space-y-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3">
          <p className="break-all text-xs text-emerald-100">{clientLink}</p>
          <button type="button" className="min-h-[48px] w-full rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-black text-tech-fundo"
            onClick={() => { void navigator.clipboard.writeText(clientLink).then(() => setSuccessToast('Link copiado.')).catch(() => setSuccessToast('Não consegui copiar. Segura o dedo no link para copiar na mão.')); }}>
            Copiar link do cliente
          </button>
        </div>
      )}
      {os.budget?.approvalId && (
        <p className="text-xs font-bold text-slate-300">
          Link ligado a esta OS · versão {os.budget.version || 1}
          {os.budget.ceiling ? ` · teto da oficina ${brl(os.budget.ceiling)}` : ''}
          {os.budget.managerCheckedBy ? ` · conferido por ${os.budget.managerCheckedBy}` : ''}
        </p>
      )}
      <VisualDiagnosis
        os={os}
        items={draftItems}
        total={draftTotal}
        dueDate={dueDate}
        busy={busy}
        channel={channel}
        setChannel={setChannel}
        waitingPart={waitingPart}
        setWaitingPart={setWaitingPart}
        setSuccessToast={setSuccessToast}
        onDecision={async (approved: boolean) => {
          // Salva como ENVIADO primeiro: a decisão só é registrada na
          // etapa Aprovação, com o orçamento enviado (regra do servidor).
          const saved = await act(
            { action: 'budget-save', id: os.id, items: draftItems, dueDate, markSent: true },
            'Orçamento enviado para aprovação.'
          );
          if (!saved) return;
          await act(
            approved
              ? { action: 'client-approved', id: os.id, channel, clientName: os.customer, waitingPart }
              : { action: 'client-refused', id: os.id, channel, clientName: os.customer },
            approved
              ? `Cliente aprovou: ${os.plate} liberado para execução na Oficina.`
              : `Cliente recusou: ${os.plate} voltou para a Recepção encerrar ou renegociar.`
          );
        }}
      />

      {os.budget?.status === 'aguardando_peca' && (
        <button
          type="button" disabled={busy}
          onClick={() => void act({ action: 'part-arrived', id: os.id }, `Peça do ${os.plate} chegou: Oficina liberada.`)}
          className="min-h-[52px] w-full rounded-xl bg-tech-destaque px-4 py-3 text-sm font-black text-tech-fundo disabled:opacity-50"
        >
          Peça chegou
        </button>
      )}
      {os.budget?.status === 'aprovado' && (
        <button
          type="button" disabled={busy}
          onClick={() => void act({ action: 'waiting-part', id: os.id }, `${os.plate} marcado como aguardando peça.`)}
          className="min-h-[52px] w-full rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm font-black text-amber-200 disabled:opacity-50"
        >
          Marcar aguardando peça
        </button>
      )}

      {os.budget?.status !== 'pago' && budgetTotalOf(os) > 0 && (
        <div className="space-y-2 rounded-xl bg-tech-fundo p-3">
          <p className="text-sm font-black text-white">Pagamento</p>
          <div className="grid grid-cols-2 gap-2">
            <label className={labelCls}>
              <span>Forma</span>
              <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className={inputCls}>
                <option>Pix</option>
                <option>Cartão</option>
                <option>Dinheiro</option>
                <option>Boleto</option>
                <option>Transferência</option>
              </select>
            </label>
            <label className={labelCls}>
              <span>Valor R$</span>
              <input
                value={payAmount} inputMode="decimal"
                onChange={(e) => setPayAmount(e.target.value)}
                placeholder={String(budgetTotalOf(os))}
                className={inputCls}
              />
            </label>
          </div>
          <button
            type="button" disabled={busy}
            onClick={() =>
              void act(
                { action: 'payment-recorded', id: os.id, method: payMethod, amount: Number(payAmount.replace(',', '.')) || budgetTotalOf(os) },
                `Pagamento do ${os.plate} registrado. Carro liberado para entrega.`
              )
            }
            className="min-h-[52px] w-full rounded-xl bg-emerald-500 px-4 py-3 text-sm font-black text-tech-fundo disabled:opacity-50"
          >
            Registrar pagamento
          </button>
          <p className="text-[11px] text-slate-500">
            Controle interno da oficina: não emite nota fiscal nem movimenta dinheiro.
          </p>
        </div>
      )}
      {os.budget?.payment && (
        <p className="text-sm font-bold text-emerald-300">
          Pago: {brl(os.budget.payment.amount)} via {os.budget.payment.method} em{' '}
          {new Date(os.budget.payment.at).toLocaleString('pt-BR')} (registrado por {os.budget.payment.recordedBy}).
        </p>
      )}
    </div>
  );

  return (
    <section className="mx-auto max-w-3xl space-y-4 px-1 sm:px-0">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-white">Financeiro</h2>
          <p className="text-xs text-slate-400">
            Orçamento do diagnóstico aprovado, aprovação do cliente registrada e dinheiro cobrado sem esquecimento.
          </p>
        </div>
        <button
          type="button" onClick={() => void load()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-tech-borda bg-tech-cartao px-3.5 py-2 text-xs font-black text-slate-200"
        >
          <RefreshCw className="h-4 w-4" /> Atualizar
        </button>
      </header>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl border border-tech-borda bg-tech-cartao p-4">
          <p className="text-xs font-bold text-slate-400">A receber</p>
          <p className="text-xl font-black text-white">{brl(aReceber)}</p>
        </div>
        <div className="rounded-2xl border border-tech-borda bg-tech-cartao p-4">
          <p className="text-xs font-bold text-slate-400">Vencido</p>
          <p className={`text-xl font-black ${vencidoTotal > 0 ? 'text-red-300' : 'text-white'}`}>{brl(vencidoTotal)}</p>
        </div>
      </div>

      <FeeStatementCard />

      <FinAgent
        cars={relevant}
        setSuccessToast={setSuccessToast}
        onApplyDraft={(osId: string, draft: FinDraft) => {
          const os = relevant.find((c) => c.id === osId);
          if (os) openEditor(os, draft.items);
        }}
      />

      {loading ? (
        <p className="flex items-center gap-2 text-sm text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando...
        </p>
      ) : relevant.length === 0 ? (
        <p className="rounded-2xl border border-tech-borda bg-tech-cartao p-5 text-center text-sm text-slate-400">
          <Car className="mx-auto mb-2 h-6 w-6 text-slate-500" />
          Nenhum carro no Financeiro agora. Quando o mecânico aprovar um diagnóstico, o carro cai aqui.
        </p>
      ) : (
        queues.map(
          (queue) =>
            queue.cars.length > 0 && (
              <div key={queue.title} className="space-y-3">
                <h3 className="text-sm font-black uppercase tracking-wide text-tech-destaque">
                  {queue.title} ({queue.cars.length})
                </h3>
                {queue.cars.map((os) => (
                  <CarCard key={os.id} os={os}>
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-bold text-slate-300">
                        {BUDGET_STATUS_LABEL[os.budget?.status || 'rascunho'] || os.budget?.status}
                      </span>
                      {budgetTotalOf(os) > 0 && (
                        <strong className={isOverdue(os) ? 'text-red-300' : 'text-white'}>
                          {brl(budgetTotalOf(os))}
                          {os.budget?.dueDate ? ` · vence ${os.budget.dueDate}` : ''}
                        </strong>
                      )}
                      <button
                        type="button"
                        onClick={() => (openId === os.id ? setOpenId('') : openEditor(os))}
                        className="ml-auto min-h-[48px] rounded-xl bg-tech-destaque px-4 py-2.5 text-sm font-black text-tech-fundo"
                      >
                        {openId === os.id ? 'Fechar' : 'Abrir orçamento'}
                      </button>
                    </div>
                    {openId === os.id && editor(os)}
                  </CarCard>
                ))}
              </div>
            )
        )
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Gestão (Fase 3): oficina inteira numa tela — onboarding, convites por
// setor (inclui Gestão), indicadores reais dos setores e o agente GES.
// Gestão lê agregado; não abre carro nem diagnostica no fluxo normal.
// ---------------------------------------------------------------------------

const STAGE_ORDER = ['recepcao', 'diagnostico', 'orcamento', 'aprovacao', 'execucao', 'pagamento', 'entrega'];
const INVITE_SCREENS = [
  { sector: 'recepcao', label: 'Recepção' },
  { sector: 'diagnostico', label: 'Oficina (mecânico)' },
  { sector: 'orcamento', label: 'Financeiro' },
  { sector: 'gestor', label: 'Gestão' },
];

function Bar({ label, value, max, suffix }: { label: string; value: number; max: number; suffix: string; key?: React.Key }) {
  const pct = max > 0 ? Math.max(2, Math.round((value / max) * 100)) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-bold text-slate-200">{label}</span>
        <strong className="text-white">{value}{suffix}</strong>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-tech-fundo" role="img" aria-label={`${label}: ${value}${suffix}`}>
        <div className="h-full rounded-full bg-tech-destaque" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function GestaoScreen({ setSuccessToast, workshopName }: Props & { workshopName?: string | null }) {
  const [items, setItems] = useState<OsItem[]>([]);
  const [users, setUsers] = useState<{ id: string; name: string; sector: string; active: boolean }[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteSector, setInviteSector] = useState('recepcao');
  const [inviteCode, setInviteCode] = useState<{ code: string; screen: string } | null>(null);
  const [inviting, setInviting] = useState(false);
  const [gate, setGate] = useState<any>(null);

  const load = useCallback(async () => {
    try {
      setItems(await fetchOs());
      const gateRes = await fetch('/api/sectors?gate=1', { headers: authHeaders() });
      const gateJson = await gateRes.json().catch(() => null);
      if (gateRes.ok && gateJson?.ok) setGate(gateJson.metrics);
      const res = await fetch('/api/users', { headers: authHeaders() });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) setUsers(json.items || []);
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Não consegui carregar a Gestão.');
    } finally {
      setLoading(false);
    }
  }, [setSuccessToast]);

  useEffect(() => { void load(); }, [load]);

  const now = Date.now();
  const ativos = items.filter((o) => o.stage !== 'entregue' && o.status !== 'entregue');
  const entregues = items.filter((o) => o.stage === 'entregue' || o.status === 'entregue');
  const stageSinceH = (o: OsItem) => {
    const last = o.history[o.history.length - 1];
    const t = Date.parse(last?.at || o.updatedAt || o.createdAt);
    return Number.isFinite(t) ? Math.max(0, (now - t) / 3600_000) : 0;
  };
  const porEtapa = STAGE_ORDER.map((stage) => {
    const cars = ativos.filter((o) => o.stage === stage);
    return {
      stage, label: STAGE_LABEL[stage], carros: cars.length,
      tempoMedio: cars.length
        ? Math.round((cars.reduce((s, o) => s + stageSinceH(o), 0) / cars.length) * 10) / 10
        : null,
    };
  });
  const decisoes = items.filter((o) => o.budget?.clientDecision);
  const aprovados = decisoes.filter((o) => o.budget!.clientDecision!.decision === 'aprovado').length;
  const recusados = decisoes.length - aprovados;
  const vencidos = ativos.filter(isOverdue);
  const aReceber = ativos
    .filter((o) => o.budget && !['pago', 'recusado'].includes(o.budget.status))
    .reduce((s, o) => s + budgetTotalOf(o), 0);
  const vencidoTotal = vencidos.reduce((s, o) => s + budgetTotalOf(o), 0);
  const pagos = items.filter((o) => o.budget?.payment && o.budget.payment.amount > 0);
  const ticketMedio = pagos.length
    ? pagos.reduce((s, o) => s + o.budget!.payment!.amount, 0) / pagos.length
    : null;
  const travados = ativos.filter((o) => o.status === 'travado');
  const equipeAtiva = users.filter((u) => u.active);
  const onboarding = [
    { done: Boolean(workshopName?.trim()), label: `Oficina identificada${workshopName ? `: ${workshopName}` : ''}` },
    { done: equipeAtiva.length > 1, label: equipeAtiva.length > 1
        ? `Equipe com login próprio (${equipeAtiva.length} pessoas)`
        : 'Convidar a equipe (cada pessoa cai na tela do setor dela)' },
    { done: items.length > 0, label: items.length > 0
        ? `Primeiro carro andando no fluxo (${items.length} registrado(s))`
        : 'Abrir o primeiro carro com a Recepção' },
    { done: entregues.length > 0, label: entregues.length > 0
        ? `Primeira entrega concluída (${entregues.length} no total)`
        : 'Levar um carro até a Entrega, sem pular etapa' },
  ];
  const onboardingDone = onboarding.every((s) => s.done);

  const createInvite = async () => {
    if (inviteSector === 'gestor' &&
      !window.confirm('Convite de Gestão cria outro gestor com acesso total à oficina. Gerar mesmo assim?')) return;
    setInviting(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ action: 'create-sector-invite', sector: inviteSector, confirmGestor: inviteSector === 'gestor' }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) throw new Error(json?.error || 'Não deu para gerar o convite agora.');
      setInviteCode({ code: json.invite.code, screen: json.invite.screen });
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Não deu para gerar o convite agora.');
    } finally {
      setInviting(false);
    }
  };

  const kpi = (label: string, value: string, alert = false) => (
    <div className="rounded-2xl border border-tech-borda bg-tech-cartao p-4">
      <p className="text-xs font-bold text-slate-400">{label}</p>
      <p className={`mt-1 text-xl font-black ${alert ? 'text-red-300' : 'text-white'}`}>{value}</p>
    </div>
  );

  return (
    <section className="mx-auto max-w-3xl space-y-4 px-1 sm:px-0">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-white">Gestão</h2>
          <p className="text-xs text-slate-400">
            A oficina inteira numa tela: carros por etapa, gargalos, dinheiro e o GES.
          </p>
        </div>
        <button
          type="button" onClick={() => void load()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-tech-borda bg-tech-cartao px-3.5 py-2 text-xs font-black text-slate-200"
        >
          <RefreshCw className="h-4 w-4" /> Atualizar
        </button>
      </header>

      {loading ? (
        <p className="flex items-center gap-2 text-sm text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando a oficina...
        </p>
      ) : (
        <>
          {gate && (
            <div className="space-y-3 rounded-2xl border border-tech-destaque/40 bg-tech-cartao p-4">
              <h3 className="text-sm font-black uppercase tracking-wide text-tech-destaque">
                Gate de entrada forte · últimos {gate.days} dias
              </h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {kpi('OS abertas', String(gate.osCreated))}
                {kpi('Aprovação', gate.approvalRate == null ? 'sem decisão' : `${gate.approvalRate}%`)}
                {kpi('Tempo p/ aprovar', gate.avgApprovalMinutes == null ? '—' : `${gate.avgApprovalMinutes} min`)}
                {kpi('Provas registradas', String(gate.proofRecorded))}
                {kpi('Pix confirmados', String(gate.pixConfirmed))}
                {kpi('Entregas', String(gate.delivered))}
                {kpi('Retornos', gate.returnRate == null ? String(gate.returns) : `${gate.returns} (${gate.returnRate}%)`)}
                {kpi('Falhas/cota IA', `${gate.aiFailures}/${gate.aiQuota}`)}
                {gate.fee && kpi('Passou pela OficIA', brl(gate.fee.volumeCents / 100))}
                {gate.fee && kpi('OS cobráveis (2%)', String(gate.fee.chargeableOs))}
                {gate.fee && kpi('Ticket médio cobrável',
                  gate.fee.avgTicketCents != null ? brl(gate.fee.avgTicketCents / 100) : '—')}
                {gate.fee && kpi('HENIZA a receber', brl(gate.fee.henizaDueCents / 100))}
                {gate.fee && kpi('HENIZA recebido', brl(gate.fee.henizaReceivedCents / 100))}
                {gate.fee && kpi('Estornos 2%', String(gate.fee.reversals))}
              </div>
              <p className="text-xs text-slate-400">
                Número real do servidor, sem placa nem nome de cliente. Gate abre com carro real repetindo sem erro de confiança.
              </p>
            </div>
          )}
          <FeeStatementCard />
          {!onboardingDone && (
            <div className="space-y-2 rounded-2xl border border-tech-destaque/40 bg-tech-cartao p-4">
              <h3 className="text-sm font-black uppercase tracking-wide text-tech-destaque">
                Primeiros passos da oficina
              </h3>
              {onboarding.map((step) => (
                <p key={step.label} className="flex items-start gap-2 text-sm text-slate-200">
                  <span aria-hidden className={step.done ? 'text-emerald-300' : 'text-slate-500'}>
                    {step.done ? '✓' : '○'}
                  </span>
                  <span className={step.done ? 'text-slate-400 line-through' : ''}>{step.label}</span>
                </p>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {kpi('Carros no pátio', String(ativos.length))}
            {kpi('Travados', String(travados.length), travados.length > 0)}
            {kpi('A receber', brl(aReceber))}
            {kpi('Vencido', brl(vencidoTotal), vencidoTotal > 0)}
            {kpi('Ticket médio', ticketMedio != null ? brl(ticketMedio) : 'ainda sem dados')}
            {kpi('Aprovação de orçamento',
              decisoes.length ? `${Math.round((aprovados / decisoes.length) * 100)}%` : 'ainda sem dados')}
            {kpi('Entregas (total)', String(entregues.length))}
            {kpi('Equipe com login', String(equipeAtiva.length))}
          </div>

          <GesAgent setSuccessToast={setSuccessToast} onApplied={() => void load()} />

          <div className="space-y-3 rounded-2xl border border-tech-borda bg-tech-cartao p-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-tech-destaque">
              Carros por etapa agora
            </h3>
            {ativos.length === 0 ? (
              <p className="text-sm text-slate-400">Ainda sem dados: nenhum carro no pátio.</p>
            ) : (
              porEtapa.map((e) => (
                <Bar key={e.stage} label={e.label} value={e.carros}
                  max={Math.max(...porEtapa.map((x) => x.carros))} suffix={e.carros === 1 ? ' carro' : ' carros'} />
              ))
            )}
          </div>

          <div className="space-y-3 rounded-2xl border border-tech-borda bg-tech-cartao p-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-tech-destaque">
              Tempo médio na etapa atual
            </h3>
            {ativos.length === 0 ? (
              <p className="text-sm text-slate-400">Ainda sem dados para medir tempo por etapa.</p>
            ) : (
              porEtapa.filter((e) => e.tempoMedio != null).map((e) => (
                <Bar key={e.stage} label={e.label} value={e.tempoMedio!}
                  max={Math.max(...porEtapa.map((x) => x.tempoMedio || 0))} suffix="h" />
              ))
            )}
            <p className="text-[11px] text-slate-500">
              Medido do último registro de cada carro até agora — número do sistema, sem estimativa inventada.
            </p>
          </div>

          <div className="space-y-3 rounded-2xl border border-tech-borda bg-tech-cartao p-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-tech-destaque">
              Orçamento: cliente aprovou × recusou
            </h3>
            {decisoes.length === 0 ? (
              <p className="text-sm text-slate-400">Ainda sem dados: nenhuma decisão de cliente registrada.</p>
            ) : (
              <>
                <Bar label="Aprovados" value={aprovados} max={Math.max(aprovados, recusados)} suffix="" />
                <Bar label="Recusados" value={recusados} max={Math.max(aprovados, recusados)} suffix="" />
              </>
            )}
          </div>

          {travados.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-black uppercase tracking-wide text-red-300">
                Travados — cobrar o gargalo certo ({travados.length})
              </h3>
              {travados.map((os) => <CarCard key={os.id} os={os} />)}
            </div>
          )}

          <div className="space-y-3 rounded-2xl border border-tech-borda bg-tech-cartao p-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-tech-destaque">
              Convidar pessoa da equipe
            </h3>
            <p className="text-xs leading-relaxed text-slate-400">
              Escolhe a tela da pessoa e gera o código de uso único (vale 7 dias). Ela abre a OficIA,
              toca em “Tenho convite”, cria o login dela e cai direto na tela do setor — inclusive Gestão.
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
              <select
                value={inviteSector}
                onChange={(e) => { setInviteSector(e.target.value); setInviteCode(null); }}
                className={`${inputCls} min-h-[52px]`}
                aria-label="Tela da pessoa convidada"
              >
                {INVITE_SCREENS.map((s) => (
                  <option key={s.sector} value={s.sector}>{s.label}</option>
                ))}
              </select>
              <button
                type="button" disabled={inviting} onClick={() => void createInvite()}
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-tech-destaque px-5 py-3 text-sm font-black text-tech-fundo disabled:opacity-50"
              >
                {inviting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Gerar convite
              </button>
            </div>
            {inviteCode && (
              <div className="rounded-xl border border-tech-destaque/40 bg-tech-fundo p-3">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  Código para a tela {inviteCode.screen} — aparece só agora, copia e manda para a pessoa
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <code className="break-all font-mono text-base font-black text-tech-destaque">{inviteCode.code}</code>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(inviteCode.code)
                        .then(() => setSuccessToast('Código copiado. Manda para a pessoa.'))
                        .catch(() => setSuccessToast('Não consegui copiar. Copia o código na mão.'));
                    }}
                    className="min-h-[44px] rounded-xl border border-tech-borda bg-tech-cartao px-4 py-2 text-sm font-black text-slate-100"
                  >
                    Copiar
                  </button>
                </div>
              </div>
            )}
            {equipeAtiva.length > 0 && (
              <p className="text-xs text-slate-400">
                Equipe atual: {equipeAtiva.map((u) => `${u.name} (${SECTOR_SCREEN[u.sector] || u.sector})`).join(' · ')}
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Equipe (PES) — quem está em cada setor, cobertura da fila e logins.
// Reaproveita os endpoints que já existem (/api/users + convite por
// setor); o PES sugere, o gestor toca. Só gestor chega aqui (App) e o
// servidor barra outro setor em /api/users e /api/pes.
// ---------------------------------------------------------------------------

type TeamUser = { id: string; name: string; email: string; sector: string; active: boolean };
type PesPresence = { userId: string; status: string; from: string; to: string };
type PesProfile = {
  userId: string; funcao: string; admissao: string; turno: string;
  epiEntregueEm: string; epiDescricao: string; cursoExigidoId: string;
  desligadoEm: string; desligadoMotivo: string;
};
type PesDecision = { id: string; title: string; decision: string; result: string; by: string; at: string };
type PesCourseStatus = { userId: string; cursoTitulo: string; progressoPct: number | null; certificado: boolean };
const PRESENCE_OPTIONS = [
  { value: 'presente', label: 'Presente' },
  { value: 'folga', label: 'Folga' },
  { value: 'ferias', label: 'Férias' },
  { value: 'atestado', label: 'Atestado' },
  { value: 'falta', label: 'Falta' },
];
const presenceLabel = (v?: string) => PRESENCE_OPTIONS.find((o) => o.value === v)?.label || 'Sem registro';

const TEAM_SCREENS = [
  { id: 'recepcao', label: 'Recepção', agent: 'REC', roles: ['recepcao', 'entrega'], stages: ['recepcao', 'entrega'] },
  { id: 'oficina', label: 'Oficina', agent: 'OFI', roles: ['triagem', 'diagnostico', 'execucao'], stages: ['diagnostico', 'execucao'] },
  { id: 'financeiro', label: 'Financeiro', agent: 'FIN', roles: ['orcamento'], stages: ['orcamento', 'aprovacao', 'pagamento'] },
  { id: 'gestao', label: 'Gestão', agent: 'GES', roles: ['gestor'], stages: [] as string[] },
];
const TEAM_SECTORS = [
  { value: 'recepcao', label: 'Recepção' },
  { value: 'triagem', label: 'Triagem' },
  { value: 'diagnostico', label: 'Diagnóstico (Oficina)' },
  { value: 'orcamento', label: 'Orçamento / Financeiro' },
  { value: 'execucao', label: 'Execução (Oficina)' },
  { value: 'entrega', label: 'Entrega / Pós' },
  { value: 'gestor', label: 'Gestor' },
];

export function EquipeScreen({ setSuccessToast }: Props) {
  const [items, setItems] = useState<OsItem[]>([]);
  const [users, setUsers] = useState<TeamUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', sector: 'diagnostico', password: '' });
  const [inviteSector, setInviteSector] = useState('diagnostico');
  const [inviteCode, setInviteCode] = useState<{ code: string; screen: string } | null>(null);
  const [presence, setPresence] = useState<PesPresence[]>([]);
  const [profiles, setProfiles] = useState<PesProfile[]>([]);
  const [decisions, setDecisions] = useState<PesDecision[]>([]);
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([]);
  const [courseStatus, setCourseStatus] = useState<PesCourseStatus[]>([]);
  const [today, setToday] = useState('');
  const [presenceDraft, setPresenceDraft] = useState<Record<string, { status: string; from: string; to: string }>>({});
  const [profileUserId, setProfileUserId] = useState('');
  const [profileForm, setProfileForm] = useState({
    funcao: '', admissao: '', turno: '', epiEntregueEm: '', epiDescricao: '',
    cursoExigidoId: '', desligadoEm: '', desligadoMotivo: '',
  });

  const postPes = async (body: Record<string, unknown>) => {
    const res = await fetch('/api/pes', {
      method: 'POST', headers: authHeaders(), body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok) throw new Error(json?.error || 'Não consegui falar com o PES agora.');
    return json;
  };

  const load = useCallback(async () => {
    try {
      const [os, res, pes] = await Promise.all([
        fetchOs(),
        fetch('/api/users', { headers: authHeaders() }),
        postPes({ action: 'state' }).catch(() => null),
      ]);
      setItems(os);
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) throw new Error(json?.error || 'Não consegui carregar a equipe.');
      setUsers(json.items || []);
      if (pes) {
        setPresence(pes.presence || []);
        setProfiles(pes.profiles || []);
        setDecisions(pes.decisions || []);
        setCourses(pes.courses || []);
        setCourseStatus(pes.people || []);
        setToday(pes.today || '');
      }
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Não consegui carregar a Equipe.');
    } finally {
      setLoading(false);
    }
  }, [setSuccessToast]);

  useEffect(() => { void load(); }, [load]);

  const postUsers = async (body: Record<string, unknown>) => {
    const res = await fetch('/api/users', {
      method: 'POST', headers: authHeaders(), body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok) throw new Error(json?.error || 'Não consegui salvar agora.');
    return json;
  };

  const saveUser = async (body: Record<string, unknown>, done: string) => {
    if (body.sector === 'gestor' &&
      !window.confirm('Acesso de Gestor é a chave da oficina inteira. Salvar mesmo assim?')) return;
    setBusy(true);
    try {
      const json = await postUsers({ ...body, confirmGestor: body.sector === 'gestor' });
      if (Array.isArray(json.items)) setUsers(json.items);
      else await load();
      setSuccessToast(done);
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Não consegui salvar agora.');
    } finally {
      setBusy(false);
    }
  };

  const createInvite = async (sector: string) => {
    if (sector === 'gestor' &&
      !window.confirm('Convite de Gestão cria outro gestor com acesso total à oficina. Gerar mesmo assim?')) {
      throw new Error('Convite de Gestão não gerado.');
    }
    const json = await postUsers({ action: 'create-sector-invite', sector, confirmGestor: sector === 'gestor' });
    setInviteCode({ code: json.invite.code, screen: json.invite.screen });
    setSuccessToast(`Convite da tela ${json.invite.screen} gerado. Copia e manda para a pessoa.`);
  };

  const approveSuggestion = async (s: PesSuggestion) => {
    if (!s.action) return;
    if (s.action.type === 'invite') {
      await createInvite(s.action.sector);
    } else if (s.action.type === 'reactivate') {
      await saveUser(
        { name: s.action.name, email: s.action.email, sector: s.action.sector, password: '', active: true },
        `Login de ${s.action.name} reativado.`,
      );
    } else if (s.action.type === 'message') {
      await navigator.clipboard?.writeText(s.action.text)
        .then(() => setSuccessToast('Mensagem copiada. Você manda para a equipe.'))
        .catch(() => setSuccessToast('Não consegui copiar. Copia a mensagem na mão.'));
    }
  };

  const ativos = items.filter((o) => o.stage !== 'entregue' && o.status !== 'entregue');
  const presenceByUser = new Map<string, PesPresence>(presence.map((x) => [x.userId, x]));
  const cobertura = TEAM_SCREENS.map((screen) => {
    const people = users.filter((u) => screen.roles.includes(u.sector));
    const activePeople = people.filter((u) => u.active);
    const presentPeople = activePeople.filter((u) => presenceByUser.get(u.id)?.status === 'presente');
    const absentPeople = activePeople.filter((u) => {
      const st = presenceByUser.get(u.id)?.status;
      return st && st !== 'presente';
    });
    const unrecorded = activePeople.filter((u) => !presenceByUser.has(u.id));
    const cars = ativos.filter((o) => screen.stages.includes(o.stage || ''));
    return {
      ...screen, activePeople, presentPeople, absentPeople, unrecorded,
      inactive: people.length - activePeople.length, cars,
    };
  });
  const semCobertura = cobertura.filter((t) => t.id !== 'gestao' && t.cars.length > 0 && t.presentPeople.length === 0);

  const savePresence = async (u: TeamUser) => {
    const draft = presenceDraft[u.id] || {
      status: presenceByUser.get(u.id)?.status || 'presente',
      from: presenceByUser.get(u.id)?.from || today,
      to: presenceByUser.get(u.id)?.to || today,
    };
    setBusy(true);
    try {
      const json = await postPes({ action: 'set-presence', userId: u.id, ...draft });
      setPresence(json.presence || []);
      setSuccessToast(`Presença de ${u.name}: ${presenceLabel(draft.status)}.`);
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Não consegui registrar a presença.');
    } finally { setBusy(false); }
  };

  const openProfile = (userId: string) => {
    setProfileUserId(userId);
    const prof = profiles.find((x) => x.userId === userId);
    setProfileForm({
      funcao: prof?.funcao || '', admissao: prof?.admissao || '', turno: prof?.turno || '',
      epiEntregueEm: prof?.epiEntregueEm || '', epiDescricao: prof?.epiDescricao || '',
      cursoExigidoId: prof?.cursoExigidoId || '', desligadoEm: prof?.desligadoEm || '',
      desligadoMotivo: prof?.desligadoMotivo || '',
    });
  };

  const saveProfile = async () => {
    if (!profileUserId) return;
    setBusy(true);
    try {
      const json = await postPes({ action: 'save-profile', userId: profileUserId, ...profileForm });
      setProfiles(json.profiles || []);
      setSuccessToast('Ficha da pessoa salva.');
      void load();
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Não consegui salvar a ficha.');
    } finally { setBusy(false); }
  };

  return (
    <section className="mx-auto max-w-3xl space-y-4 px-1 sm:px-0">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-white">Equipe</h2>
          <p className="text-xs text-slate-400">
            Presença de hoje, cobertura real da fila, ficha da pessoa e logins — com o PES. Login ativo de quem está ausente não cobre setor.
          </p>
        </div>
        <button
          type="button" onClick={() => void load()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-tech-borda bg-tech-cartao px-3.5 py-2 text-xs font-black text-slate-200"
        >
          <RefreshCw className="h-4 w-4" /> Atualizar
        </button>
      </header>

      {loading ? (
        <p className="flex items-center gap-2 text-sm text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando a equipe...
        </p>
      ) : (
        <>
          {semCobertura.length > 0 && (
            <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4">
              <p className="text-sm font-black text-red-300">Setor com fila e sem cobertura</p>
              <p className="mt-1 text-sm text-red-100">
                {semCobertura.map((t) => `${t.label} (${t.cars.length} carro(s))`).join(' · ')} — ninguém
                presente registrado hoje nesse setor. Registra a presença aqui embaixo ou pede a sugestão do PES.
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            {cobertura.map((t) => (
              <div key={t.id} className="rounded-2xl border border-tech-borda bg-tech-cartao p-4">
                <p className="text-xs font-bold text-slate-400">
                  {t.label} <span className="text-tech-destaque">· {t.agent}</span>
                </p>
                <p className="mt-1 text-xl font-black text-white">
                  {t.presentPeople.length} presente(s)
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {t.presentPeople.length
                    ? t.presentPeople.map((u) => u.name).join(', ')
                    : 'ninguém presente registrado'}
                  {t.absentPeople.length > 0
                    ? ` · ausente(s): ${t.absentPeople.map((u) => `${u.name} (${presenceLabel(presenceByUser.get(u.id)?.status)})`).join(', ')}`
                    : ''}
                  {t.unrecorded.length > 0 ? ` · sem registro: ${t.unrecorded.map((u) => u.name).join(', ')}` : ''}
                  {t.inactive > 0 ? ` · ${t.inactive} desativado(s)` : ''}
                </p>
                {t.id !== 'gestao' && (
                  <p className="mt-1 text-xs font-bold text-tech-destaque">
                    {t.cars.length} carro(s) na fila
                    {t.presentPeople.length > 0 && t.cars.length > 0
                      ? ` · ${(Math.round((t.cars.length / t.presentPeople.length) * 10) / 10)} por pessoa presente`
                      : ''}
                  </p>
                )}
              </div>
            ))}
          </div>

          <PesAgent setSuccessToast={setSuccessToast} onApproveSuggestion={approveSuggestion} />

          <div className="space-y-3 rounded-2xl border border-tech-borda bg-tech-cartao p-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-tech-destaque">
              Presença de hoje{today ? ` · ${today.split('-').reverse().join('/')}` : ''}
            </h3>
            <p className="text-xs leading-relaxed text-slate-400">
              Cobertura só conta quem está presente. Folga, férias, atestado e falta guardam só a
              categoria e as datas — sem detalhe de saúde.
            </p>
            <ul className="space-y-1.5">
              {users.filter((u) => u.active).map((u) => {
                const current = presenceByUser.get(u.id);
                const draft = presenceDraft[u.id] || {
                  status: current?.status || 'presente',
                  from: current?.from || today, to: current?.to || today,
                };
                const setDraft = (patch: Partial<typeof draft>) =>
                  setPresenceDraft((prev) => ({ ...prev, [u.id]: { ...draft, ...patch } }));
                return (
                  <li key={u.id} className="space-y-2 rounded-xl border border-tech-borda bg-tech-fundo px-3 py-2.5">
                    <p className="text-sm text-slate-300">
                      <strong className="text-white">{u.name}</strong>
                      {' · '}{TEAM_SECTORS.find((x) => x.value === u.sector)?.label || u.sector}
                      {' · '}<span className={current?.status === 'presente' ? 'font-black text-emerald-300' : 'font-black text-amber-300'}>
                        {presenceLabel(current?.status)}
                      </span>
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={draft.status} disabled={busy} aria-label={`Presença de ${u.name}`}
                        onChange={(e) => setDraft({ status: e.target.value })}
                        className="min-h-[44px] rounded-lg border border-tech-borda bg-tech-cartao px-2 py-2 text-xs font-bold text-slate-200"
                      >
                        {PRESENCE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                      <input type="date" value={draft.from} disabled={busy} aria-label={`De ${u.name}`}
                        onChange={(e) => setDraft({ from: e.target.value })}
                        className="min-h-[44px] rounded-lg border border-tech-borda bg-tech-cartao px-2 py-2 text-xs font-bold text-slate-200" />
                      <input type="date" value={draft.to} disabled={busy} aria-label={`Até ${u.name}`}
                        onChange={(e) => setDraft({ to: e.target.value })}
                        className="min-h-[44px] rounded-lg border border-tech-borda bg-tech-cartao px-2 py-2 text-xs font-bold text-slate-200" />
                      <button type="button" disabled={busy} onClick={() => void savePresence(u)}
                        className="min-h-[44px] rounded-lg bg-tech-destaque px-3 py-2 text-xs font-black text-tech-fundo disabled:opacity-50">
                        Registrar
                      </button>
                    </div>
                  </li>
                );
              })}
              {users.filter((u) => u.active).length === 0 && (
                <li className="text-sm text-slate-500">Nenhuma pessoa ativa ainda — convida a primeira aqui embaixo.</li>
              )}
            </ul>
          </div>

          <div className="space-y-3 rounded-2xl border border-tech-borda bg-tech-cartao p-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-tech-destaque">
              Ficha da pessoa — função, turno, EPI e curso EDUCA
            </h3>
            <p className="text-xs leading-relaxed text-slate-400">
              Sem CPF e sem salário aqui: isso fica na folha, com o contador. O curso exigido lê o
              progresso real da EDUCA com o login da pessoa.
            </p>
            <select
              value={profileUserId} onChange={(e) => openProfile(e.target.value)}
              className={`${inputCls} min-h-[52px]`} aria-label="Pessoa da ficha"
            >
              <option value="">Escolhe a pessoa…</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}{u.active ? '' : ' (desativado)'}</option>)}
            </select>
            {profileUserId && (
              <>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input value={profileForm.funcao} onChange={(e) => setProfileForm({ ...profileForm, funcao: e.target.value })}
                    placeholder="Função (ex.: mecânico de diagnóstico)" className={`${inputCls} min-h-[52px]`} />
                  <input value={profileForm.turno} onChange={(e) => setProfileForm({ ...profileForm, turno: e.target.value })}
                    placeholder="Turno (ex.: seg–sex 8h–18h)" className={`${inputCls} min-h-[52px]`} />
                  <label className="text-xs font-bold text-slate-400">Admissão
                    <input type="date" value={profileForm.admissao}
                      onChange={(e) => setProfileForm({ ...profileForm, admissao: e.target.value })}
                      className={`${inputCls} mt-1 min-h-[52px]`} />
                  </label>
                  <label className="text-xs font-bold text-slate-400">EPI entregue em
                    <input type="date" value={profileForm.epiEntregueEm}
                      onChange={(e) => setProfileForm({ ...profileForm, epiEntregueEm: e.target.value })}
                      className={`${inputCls} mt-1 min-h-[52px]`} />
                  </label>
                  <input value={profileForm.epiDescricao} onChange={(e) => setProfileForm({ ...profileForm, epiDescricao: e.target.value })}
                    placeholder="EPI entregue (ex.: luva, óculos, protetor auricular)" className={`${inputCls} min-h-[52px]`} />
                  <select value={profileForm.cursoExigidoId}
                    onChange={(e) => setProfileForm({ ...profileForm, cursoExigidoId: e.target.value })}
                    className={`${inputCls} min-h-[52px]`} aria-label="Curso EDUCA exigido">
                    <option value="">Curso EDUCA exigido: nenhum</option>
                    {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                  </select>
                  <label className="text-xs font-bold text-slate-400">Desligado em (se saiu)
                    <input type="date" value={profileForm.desligadoEm}
                      onChange={(e) => setProfileForm({ ...profileForm, desligadoEm: e.target.value })}
                      className={`${inputCls} mt-1 min-h-[52px]`} />
                  </label>
                  <input value={profileForm.desligadoMotivo} onChange={(e) => setProfileForm({ ...profileForm, desligadoMotivo: e.target.value })}
                    placeholder="Motivo interno do desligamento" className={`${inputCls} min-h-[52px]`} />
                </div>
                <button type="button" disabled={busy} onClick={() => void saveProfile()}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-tech-destaque px-4 py-3 text-sm font-black text-tech-fundo disabled:opacity-50">
                  Salvar ficha
                </button>
              </>
            )}
            {users.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-black uppercase text-slate-400">Matriz função × curso exigido</p>
                {users.map((u) => {
                  const prof = profiles.find((x) => x.userId === u.id);
                  const st = courseStatus.find((x) => x.userId === u.id);
                  return (
                    <p key={u.id} className="rounded-xl border border-tech-borda bg-tech-fundo px-3 py-2 text-xs text-slate-300">
                      <strong className="text-white">{u.name}</strong>
                      {' · '}{prof?.funcao || 'função não registrada'}
                      {' · '}{st?.cursoTitulo
                        ? `${st.cursoTitulo}: ${st.certificado ? 'certificado ✓' : `${st.progressoPct ?? 0}% das lições`}`
                        : 'sem curso exigido'}
                      {prof?.epiEntregueEm ? ` · EPI ${prof.epiEntregueEm.split('-').reverse().join('/')}` : ' · EPI sem registro'}
                    </p>
                  );
                })}
              </div>
            )}
          </div>

          {decisions.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-tech-borda bg-tech-cartao p-4">
              <h3 className="text-sm font-black uppercase tracking-wide text-tech-destaque">
                Trilha de decisões do PES
              </h3>
              {decisions.slice(0, 10).map((d) => (
                <p key={d.id} className="rounded-xl border border-tech-borda bg-tech-fundo px-3 py-2 text-xs text-slate-300">
                  <strong className={d.decision === 'approved' ? 'text-emerald-300' : d.decision === 'adjusted' ? 'text-amber-300' : 'text-red-300'}>
                    {d.decision === 'approved' ? 'Aprovado' : d.decision === 'adjusted' ? 'Ajuste' : 'Recusado'}
                  </strong>
                  {' · '}{d.title || d.result}
                  {' · '}{new Date(d.at).toLocaleString('pt-BR')}
                  {d.by ? ` · por ${d.by}` : ''}
                </p>
              ))}
            </div>
          )}

          <div className="space-y-3 rounded-2xl border border-tech-borda bg-tech-cartao p-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-tech-destaque">
              Convidar pessoa da equipe
            </h3>
            <p className="text-xs leading-relaxed text-slate-400">
              Código de uso único, vale 7 dias. A pessoa abre a OficIA, toca em “Tenho convite”,
              cria o login dela com a senha dela e cai direto na tela do setor.
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
              <select
                value={inviteSector}
                onChange={(e) => { setInviteSector(e.target.value); setInviteCode(null); }}
                className={`${inputCls} min-h-[52px]`}
                aria-label="Tela da pessoa convidada"
              >
                {INVITE_SCREENS.map((s) => (
                  <option key={s.sector} value={s.sector}>{s.label}</option>
                ))}
              </select>
              <button
                type="button" disabled={busy}
                onClick={() => { setBusy(true); void createInvite(inviteSector).catch((e) => setSuccessToast(e instanceof Error ? e.message : 'Não deu para gerar o convite.')).finally(() => setBusy(false)); }}
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-tech-destaque px-5 py-3 text-sm font-black text-tech-fundo disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Gerar convite
              </button>
            </div>
            {inviteCode && (
              <div className="rounded-xl border border-tech-destaque/40 bg-tech-fundo p-3">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  Código para a tela {inviteCode.screen} — aparece só agora, copia e manda para a pessoa
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <code className="break-all font-mono text-base font-black text-tech-destaque">{inviteCode.code}</code>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(inviteCode.code)
                        .then(() => setSuccessToast('Código copiado. Manda para a pessoa.'))
                        .catch(() => setSuccessToast('Não consegui copiar. Copia o código na mão.'));
                    }}
                    className="min-h-[44px] rounded-xl border border-tech-borda bg-tech-cartao px-4 py-2 text-sm font-black text-slate-100"
                  >
                    Copiar
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-2xl border border-tech-borda bg-tech-cartao p-4">
            <h3 className="text-sm font-black uppercase tracking-wide text-tech-destaque">
              Logins da equipe — um por pessoa, cada um no seu setor
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nome" className={`${inputCls} min-h-[52px]`} />
              <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="E-mail de login" className={`${inputCls} min-h-[52px]`} />
              <select value={form.sector} onChange={(e) => setForm({ ...form, sector: e.target.value })} className={`${inputCls} min-h-[52px]`} aria-label="Setor da pessoa">
                {TEAM_SECTORS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
              <input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Senha inicial (6+)" type="password" className={`${inputCls} min-h-[52px]`} />
            </div>
            <button
              type="button" disabled={busy || !form.name.trim() || !form.email.trim()}
              onClick={() => void saveUser({ ...form }, `Login de ${form.name.trim()} salvo.`).then(() => setForm({ name: '', email: '', sector: 'diagnostico', password: '' }))}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-tech-destaque px-4 py-3 text-sm font-black text-tech-fundo disabled:opacity-50"
            >
              <Plus className="h-4 w-4" /> Cadastrar / atualizar login
            </button>
            <ul className="space-y-1.5">
              {users.map((u) => (
                <li key={u.id} className="space-y-2 rounded-xl border border-tech-borda bg-tech-fundo px-3 py-2.5">
                  <p className="text-sm text-slate-300">
                    <strong className="text-white">{u.name}</strong> · {u.email}
                    {u.active ? '' : <span className="font-black text-red-300"> · DESATIVADO</span>}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={u.sector}
                      disabled={busy}
                      aria-label={`Setor de ${u.name}`}
                      onChange={(e) => void saveUser(
                        { name: u.name, email: u.email, sector: e.target.value, password: '' },
                        `${u.name} agora é do setor ${TEAM_SECTORS.find((s) => s.value === e.target.value)?.label || e.target.value}. A sessão antiga caiu na hora.`,
                      )}
                      className="min-h-[44px] rounded-lg border border-tech-borda bg-tech-cartao px-2 py-2 text-xs font-bold text-slate-200"
                    >
                      {TEAM_SECTORS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                    <button
                      type="button" disabled={busy}
                      className="min-h-[44px] rounded-lg border border-tech-borda px-3 py-2 text-xs font-black text-slate-300 disabled:opacity-50"
                      onClick={() => {
                        const p = window.prompt(`Nova senha para ${u.name} (6+):`);
                        if (p) void saveUser({ name: u.name, email: u.email, sector: u.sector, password: p }, `Senha de ${u.name} redefinida.`);
                      }}
                    >
                      Redefinir senha
                    </button>
                    <button
                      type="button" disabled={busy}
                      className="min-h-[44px] rounded-lg border border-tech-borda px-3 py-2 text-xs font-black text-slate-300 disabled:opacity-50"
                      onClick={() => void saveUser(
                        { name: u.name, email: u.email, sector: u.sector, password: '', active: !u.active },
                        u.active ? `Login de ${u.name} desativado.` : `Login de ${u.name} reativado.`,
                      )}
                    >
                      {u.active ? 'Desativar' : 'Reativar'}
                    </button>
                  </div>
                </li>
              ))}
              {users.length === 0 && (
                <li className="text-sm text-slate-500">
                  Nenhum usuário cadastrado ainda — você entra como gestor pelo login atual. Convida a primeira pessoa aqui em cima.
                </li>
              )}
            </ul>
            <p className="text-[11px] leading-relaxed text-slate-500">
              Trocar setor, redefinir senha ou desativar derruba a sessão antiga na hora — a pessoa entra de novo com o acesso novo.
              Cada passagem de setor do carro fica registrada com o nome de quem fez.
            </p>
          </div>
        </>
      )}
    </section>
  );
}
