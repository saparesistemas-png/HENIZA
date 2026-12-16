import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Car, Loader2, Plus, RefreshCw, Search, Send, X } from 'lucide-react';
import { authHeaders } from '../services/onlineSession';
import RecAgent, { type RecOrganized } from './RecAgent';

/**
 * Telas por setor (Fase 1): Recepção abre o carro com o relato do
 * cliente e fotos de entrada e envia para a Oficina; Financeiro é o
 * esqueleto da fila de orçamentos (Fase 2 monta o orçamento).
 * Cada pessoa só vê a tela do setor dela — quem decide é o login.
 */

export type OsItem = {
  id: string;
  plate: string;
  vehicle: string;
  customer: string;
  customerPhone?: string;
  symptom: string;
  priority: 'normal' | 'alta' | 'urgente';
  sector: string;
  status: string;
  blockedReason?: string;
  entryPhotos?: string[];
  promisedAt?: string;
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
          {SECTOR_SCREEN[os.sector] || os.sector} · {STATUS_LABEL[os.status] || os.status}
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
      const afterCreate = await postOs({
        action: 'create',
        ...form,
        plate: form.plate.toUpperCase(),
        entryPhotos: photos,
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
      setForm({ plate: '', vehicle: '', customer: '', customerPhone: '', symptom: '', priority: 'normal', promisedAt: '' });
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
              {os.sector === 'recepcao' && (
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
    </section>
  );
}

export function FinanceiroScreen({ setSuccessToast }: Props) {
  const [items, setItems] = useState<OsItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      try {
        setItems(await fetchOs());
      } catch (error) {
        setSuccessToast(error instanceof Error ? error.message : 'Não consegui carregar os carros.');
      } finally {
        setLoading(false);
      }
    })();
  }, [setSuccessToast]);

  const queue = items.filter((os) => os.sector === 'orcamento' && os.status !== 'entregue');

  return (
    <section className="mx-auto max-w-3xl space-y-4 px-1 sm:px-0">
      <header>
        <h2 className="text-xl font-black text-white">Financeiro</h2>
        <p className="text-xs text-slate-400">
          Carros com diagnóstico aprovado, aguardando orçamento. A montagem do orçamento entra na próxima fase.
        </p>
      </header>
      {loading ? (
        <p className="flex items-center gap-2 text-sm text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando...
        </p>
      ) : queue.length === 0 ? (
        <p className="rounded-2xl border border-tech-borda bg-tech-cartao p-5 text-center text-sm text-slate-400">
          <Car className="mx-auto mb-2 h-6 w-6 text-slate-500" />
          Nenhum carro aguardando orçamento agora.
        </p>
      ) : (
        <div className="space-y-3">
          {queue.map((os) => (
            <CarCard key={os.id} os={os} />
          ))}
        </div>
      )}
    </section>
  );
}
