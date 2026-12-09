import React, { useEffect, useMemo, useState } from 'react';
import { Camera, CheckCircle2, ImagePlus, RefreshCw } from 'lucide-react';

type Stage = 'entrada' | 'saida';
type PhotoSlot = { id: string; label: string; hint: string };
type SavedPhoto = { key: string; blob: Blob; updatedAt: string };

const PHOTO_SLOTS: PhotoSlot[] = [
  { id: 'diagonal-frente-esquerda', label: 'Diagonal dianteira esquerda', hint: 'Enquadre frente e lateral.' },
  { id: 'diagonal-frente-direita', label: 'Diagonal dianteira direita', hint: 'Enquadre frente e lateral.' },
  { id: 'diagonal-traseira-esquerda', label: 'Diagonal traseira esquerda', hint: 'Enquadre traseira e lateral.' },
  { id: 'diagonal-traseira-direita', label: 'Diagonal traseira direita', hint: 'Enquadre traseira e lateral.' },
  { id: 'bancos-dianteiros', label: 'Bancos dianteiros', hint: 'Mostre os dois bancos.' },
  { id: 'bancos-traseiros', label: 'Bancos traseiros', hint: 'Mostre o conjunto dos bancos.' },
  { id: 'teto', label: 'Teto interno', hint: 'Mostre o revestimento interno.' },
  { id: 'hodometro', label: 'Hodômetro', hint: 'Deixe a quilometragem legível.' },
  { id: 'porta-malas', label: 'Porta-malas', hint: 'Fotografe com a tampa aberta.' },
  { id: 'estepe', label: 'Estepe', hint: 'Mostre o estepe e seu estado.' },
  { id: 'pneu-dianteiro-esquerdo', label: 'Pneu dianteiro esquerdo', hint: 'Mostre banda de rodagem e lateral.' },
  { id: 'pneu-dianteiro-direito', label: 'Pneu dianteiro direito', hint: 'Mostre banda de rodagem e lateral.' },
  { id: 'pneu-traseiro-esquerdo', label: 'Pneu traseiro esquerdo', hint: 'Mostre banda de rodagem e lateral.' },
  { id: 'pneu-traseiro-direito', label: 'Pneu traseiro direito', hint: 'Mostre banda de rodagem e lateral.' },
];

const DB_NAME = 'heniza_vehicle_photo_checklist';
const STORE_NAME = 'photos';

function createInspectionId(): string {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function getOrCreateInspectionId(storageKey: string): string {
  try {
    const existing = sessionStorage.getItem(storageKey);
    if (existing) return existing;
    const created = createInspectionId();
    sessionStorage.setItem(storageKey, created);
    return created;
  } catch {
    return createInspectionId();
  }
}

function openPhotoDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function savePhoto(photo: SavedPhoto): Promise<void> {
  const db = await openPhotoDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(photo);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

async function loadPhotos(prefix: string): Promise<SavedPhoto[]> {
  const db = await openPhotoDb();
  const rows = await new Promise<SavedPhoto[]>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).getAll();
    request.onsuccess = () => resolve((request.result as SavedPhoto[]).filter((item) => item.key.startsWith(prefix)));
    request.onerror = () => reject(request.error);
  });
  db.close();
  return rows;
}

async function compressPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const maxSide = 1800;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Não foi possível processar a foto.');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Falha ao compactar a foto.')), 'image/jpeg', 0.82);
  });
}

export default function VehiclePhotoChecklist({ plate, chassis }: { plate: string; chassis: string }) {
  const [stage, setStage] = useState<Stage>('entrada');
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [busySlot, setBusySlot] = useState<string | null>(null);
  const [error, setError] = useState('');
  const vehicleKey = useMemo(() => {
    const identity = (plate || chassis).replace(/[^a-z0-9]/gi, '').toUpperCase();
    return identity ? identity : 'veiculo-nao-identificado';
  }, [plate, chassis]);
  const today = new Date();
  const visitDate = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'), String(today.getDate()).padStart(2, '0')].join('-');
  const activeInspectionKey = `heniza:active-inspection:${vehicleKey}:${visitDate}`;
  const [inspectionId, setInspectionId] = useState(() => getOrCreateInspectionId(activeInspectionKey));
  const prefix = `${vehicleKey}|${visitDate}|${inspectionId}|`;

  useEffect(() => {
    setInspectionId(getOrCreateInspectionId(activeInspectionKey));
  }, [activeInspectionKey]);

  const startNewInspection = () => {
    const nextId = createInspectionId();
    try {
      sessionStorage.setItem(activeInspectionKey, nextId);
    } catch {
      // A sessão continua funcional sem persistência do identificador.
    }
    setInspectionId(nextId);
    setStage('entrada');
    setPhotos({});
    setSaved({});
    setError('');
  };

  useEffect(() => {
    let active = true;
    const urls: string[] = [];
    setPhotos({});
    setSaved({});
    loadPhotos(prefix).then((items) => {
      if (!active) return;
      const next: Record<string, string> = {};
      const flags: Record<string, boolean> = {};
      items.forEach((item) => {
        const url = URL.createObjectURL(item.blob);
        urls.push(url);
        const [, , , itemStage, slotId] = item.key.split('|');
        if (itemStage === stage) {
          next[slotId] = url;
          flags[slotId] = true;
        }
      });
      setPhotos(next);
      setSaved(flags);
    }).catch(() => setError('Não foi possível carregar as fotos salvas neste dispositivo.'));
    return () => {
      active = false;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [prefix, stage]);

  const handlePhoto = async (slot: PhotoSlot, file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Selecione uma imagem válida.');
      return;
    }
    setBusySlot(slot.id);
    setError('');
    try {
      const blob = await compressPhoto(file);
      const key = `${prefix}${stage}|${slot.id}`;
      await savePhoto({ key, blob, updatedAt: new Date().toISOString() });
      const url = URL.createObjectURL(blob);
      setPhotos((current) => {
        const previous = current[slot.id];
        if (previous) URL.revokeObjectURL(previous);
        return { ...current, [slot.id]: url };
      });
      setSaved((current) => ({ ...current, [slot.id]: true }));
    } catch {
      setError('Falha ao salvar a foto. Verifique o espaço disponível no dispositivo.');
    } finally {
      setBusySlot(null);
    }
  };

  const completed = PHOTO_SLOTS.filter((slot) => saved[slot.id]).length;

  return (
    <section className="rounded-2xl border border-tech-borda bg-tech-cartao p-4 sm:p-5 space-y-4" aria-label="Checklist fotográfico do veículo">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black uppercase tracking-wide text-tech-destaque">Checklist fotográfico</h3>
          <p className="mt-1 text-xs text-slate-400">14 fotos padronizadas · entrada e saída</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-tech-borda px-3 py-1 text-xs font-bold text-slate-200">{completed}/14 fotos</span>
          <button type="button" onClick={startNewInspection} className="rounded-lg border border-tech-borda px-2 py-1 text-[10px] font-bold text-slate-300">Nova vistoria</button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {(['entrada', 'saida'] as Stage[]).map((item) => (
          <button key={item} type="button" onClick={() => setStage(item)} aria-pressed={stage === item}
            className={`rounded-lg px-3 py-2 text-sm font-bold capitalize ${stage === item ? 'bg-tech-destaque text-tech-fundo' : 'border border-tech-borda bg-tech-fundo text-slate-300'}`}>
            {item === 'entrada' ? 'Entrada do veículo' : 'Saída do veículo'}
          </button>
        ))}
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-tech-fundo">
        <div className="h-full rounded-full bg-tech-destaque transition-all" style={{ width: `${(completed / PHOTO_SLOTS.length) * 100}%` }} />
      </div>

      {!plate && !chassis && <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-xs text-amber-100">Informe a placa ou o chassi antes de iniciar a captura para evitar misturar fotos de veículos diferentes.</p>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {PHOTO_SLOTS.map((slot, index) => (
          <label key={slot.id} className="cursor-pointer overflow-hidden rounded-xl border border-tech-borda bg-tech-fundo">
            <div className="relative aspect-[4/3] bg-black/30">
              {photos[slot.id] ? (
                <img src={photos[slot.id]} alt={slot.label} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-500">
                  <Camera className="h-7 w-7" />
                  <span className="text-[10px]">Adicionar foto</span>
                </div>
              )}
              {saved[slot.id] && <span className="absolute right-2 top-2 rounded-full bg-emerald-500 p-1 text-white"><CheckCircle2 className="h-4 w-4" /></span>}
              {busySlot === slot.id && <span className="absolute inset-0 flex items-center justify-center bg-black/70 text-xs text-white">Salvando…</span>}
            </div>
            <div className="space-y-1 p-2">
              <span className="block text-[11px] font-bold text-white">{index + 1}. {slot.label}</span>
              <span className="block text-[10px] text-slate-500">{slot.hint}</span>
              <span className="flex items-center gap-1 text-[10px] font-semibold text-tech-destaque"><ImagePlus className="h-3 w-3" /> {photos[slot.id] ? 'Trocar foto' : 'Fotografar'}</span>
            </div>
            <input type="file" accept="image/*" capture="environment" disabled={!plate && !chassis} className="sr-only" onChange={(event) => { void handlePhoto(slot, event.target.files?.[0]); event.currentTarget.value = ''; }} />
          </label>
        ))}
      </div>

      {error && <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-xs text-rose-200">{error}</p>}
      <p className="text-[11px] leading-relaxed text-amber-200/90">
        As fotos ficam salvas neste dispositivo e vinculadas a uma vistoria individual do veículo. Use “Nova vistoria” ao abrir outra OS para não misturar registros. A sincronização com a conta da oficina e o armazenamento compartilhado ainda precisam ser integrados antes do uso em produção.
      </p>
      <div className="flex items-center gap-2 text-[10px] text-slate-500"><RefreshCw className="h-3 w-3" /> Na saída, repita os mesmos 14 enquadramentos para comparação.</div>
    </section>
  );
}
