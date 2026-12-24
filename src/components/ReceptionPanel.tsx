import React, { useEffect, useRef, useState } from 'react';
import { Camera, ClipboardCheck, Copy, Check, Link2, Mic, Trash2, Search } from 'lucide-react';
import { authHeaders } from '../services/onlineSession';
import { createCase, upsertPhoto, setStageNotes, saveCase } from '../services/serviceFlow';
import { touchVehicleProfile } from '../services/vehicleMemory';
import { offlineQueue, type OfflineItem } from '../services/offlineQueue';

type Props = {
  plate: string;
  vehicleLabel: string;
  odometerKm?: number;
  onApply: (data: { plate: string; odometerKm?: number; complaint?: string }) => void;
  setSuccessToast: (msg: string | null) => void;
};

type PhotoSlot = { id: string; label: string; hint: string };
const PHOTO_SLOTS: PhotoSlot[] = [
  { id: 'frente', label: 'Frente', hint: 'carro inteiro de frente' },
  { id: 'traseira', label: 'Traseira', hint: 'carro inteiro de trás' },
  { id: 'lateral-esquerda', label: 'Lateral esquerda', hint: 'perfil do motorista' },
  { id: 'lateral-direita', label: 'Lateral direita', hint: 'perfil do passageiro' },
  { id: 'interior-painel', label: 'Interior / painel', hint: 'bancos e painel' },
  { id: 'avaria', label: 'Avaria (se houver)', hint: 'close do risco/amassado' },
];
const FUEL = ['Reserva', '1/4', '1/2', '3/4', 'Cheio'];
const ITEMS = ['Documentos', 'Estepe', 'Macaco', 'Chave de roda', 'Triângulo', 'Som/multimídia', 'Objetos pessoais'];
const CONDITION = ['Sem avaria aparente', 'Riscos', 'Amassados', 'Vidro trincado', 'Pneu gasto', 'Luz acesa no painel'];
const DRAFT_KEY = 'oficia_recepcao_rascunho_v1';

// CPF: só validação local e busca no cadastro da própria oficina.
// Não consulta base de terceiros nem expõe CPF em link do cliente.
function cpfDigits(v: string) { return v.replace(/\D/g, '').slice(0, 11); }
function formatCpf(v: string) {
  const d = cpfDigits(v);
  return d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}
function isValidCpf(v: string) {
  const d = cpfDigits(v);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const check = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const rest = (sum * 10) % 11;
    return (rest === 10 ? 0 : rest) === Number(d[len]);
  };
  return check(9) && check(10);
}

async function compressImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
  const max = 1280;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.72);
}

export default function ReceptionPanel({ plate, vehicleLabel, odometerKm, onApply, setSuccessToast }: Props) {
  const [open, setOpen] = useState(false);
  const [pendingOffline, setPendingOffline] = useState<OfflineItem[]>([]);
  const [busy, setBusy] = useState('');
  const [localPlate, setLocalPlate] = useState(plate || '');
  const [clientName, setClientName] = useState('');
  const [clientWhatsapp, setClientWhatsapp] = useState('');
  const [clientCpf, setClientCpf] = useState('');
  const [cpfMsg, setCpfMsg] = useState('');
  const [vehicleText, setVehicleText] = useState('');
  const [km, setKm] = useState(odometerKm ? String(odometerKm) : '');
  const [fuel, setFuel] = useState('');
  const [complaint, setComplaint] = useState('');
  const [items, setItems] = useState<string[]>([]);
  const [itemsNote, setItemsNote] = useState('');
  const [testDrive, setTestDrive] = useState(false);
  const [condition, setCondition] = useState<string[]>([]);
  const [damageNote, setDamageNote] = useState('');
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ osCode: string; url: string } | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [plateData, setPlateData] = useState<any>(null);
  const [plateSource, setPlateSource] = useState('');
  const [plateMsg, setPlateMsg] = useState('');
  const [fipeChoice, setFipeChoice] = useState(0);
  const [plateUsage, setPlateUsage] = useState<{ external: number; cached: number } | null>(null);
  const [plateConfigured, setPlateConfigured] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => { if (plate && !localPlate) setLocalPlate(plate); }, [plate]); // eslint-disable-line
  useEffect(() => { if (vehicleLabel.trim() && !vehicleText) setVehicleText(vehicleLabel.trim()); }, [vehicleLabel]); // eslint-disable-line

  // Rascunho: não perde a recepção se a tela fechar no meio.
  useEffect(() => {
    try {
      const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      if (draft) {
        setLocalPlate(draft.localPlate || '');
        setClientName(draft.clientName || '');
        setClientWhatsapp(draft.clientWhatsapp || '');
        setVehicleText(draft.vehicleText || '');
        setKm(draft.km || '');
        setFuel(draft.fuel || '');
        setComplaint(draft.complaint || '');
        setItems(draft.items || []);
        setItemsNote(draft.itemsNote || '');
        setTestDrive(Boolean(draft.testDrive));
        setCondition(draft.condition || []);
        setDamageNote(draft.damageNote || '');
        setPhotos(draft.photos || {});
      }
    } catch { /* sem rascunho */ }
  }, []);

  useEffect(() => {
    const draft = { localPlate, clientName, clientWhatsapp, vehicleText, km, fuel, complaint, items, itemsNote, testDrive, condition, damageNote, photos };
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); }
    catch {
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...draft, photos: {} })); } catch { /* cheio */ }
    }
  }, [localPlate, clientName, clientWhatsapp, vehicleText, km, fuel, complaint, items, itemsNote, testDrive, condition, damageNote, photos]);

  const toggle = (list: string[], setList: (v: string[]) => void, value: string) =>
    setList(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);

  const ocr = async (dataUrl: string, slotId: string) => {
    try {
      const res = await fetch('/api/ocr', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ image: dataUrl, slotId }),
      });
      const json = await res.json();
      return json?.data || null;
    } catch { return null; }
  };

  const onPhoto = async (slot: PhotoSlot | 'placa' | 'painel', file: File | undefined) => {
    if (!file) return;
    const slotId = typeof slot === 'string' ? slot : slot.id;
    setBusy(slotId);
    try {
      const dataUrl = await compressImage(file);
      if (slot === 'placa') {
        const data = await ocr(dataUrl, 'placa');
        const found = String(data?.plate || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
        if (found.length === 7) {
          setLocalPlate(found);
          onApply({ plate: found });
          setSuccessToast(`Placa lida na foto: ${found}. Confere e toca em Buscar dados.`);
          void loadHistory(found);
        } else {
          setSuccessToast('Não li a placa na foto — digita ela ou tenta outra foto mais de perto.');
        }
        setPhotos((p) => ({ ...p, frente: p.frente || dataUrl }));
      } else if (slot === 'painel') {
        const data = await ocr(dataUrl, 'odometro');
        if (data?.odometerKm) {
          setKm(String(data.odometerKm));
          setSuccessToast(`KM lido no painel: ${Number(data.odometerKm).toLocaleString('pt-BR')}. Confere aí.`);
        } else {
          setSuccessToast('Não li o KM na foto — digita o número do painel.');
        }
        setPhotos((p) => ({ ...p, 'interior-painel': dataUrl }));
      } else {
        setPhotos((p) => ({ ...p, [slot.id]: dataUrl }));
      }
    } catch {
      setSuccessToast('Não consegui usar essa foto. Tenta de novo.');
    } finally {
      setBusy('');
    }
  };

  const dictate = () => {
    const Recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Recognition) {
      setSuccessToast('Ditada não disponível neste navegador — digita o relato.');
      return;
    }
    const rec = new Recognition();
    rec.lang = 'pt-BR';
    rec.interimResults = false;
    rec.onresult = (event: any) => {
      const text = event.results?.[0]?.[0]?.transcript || '';
      if (text) setComplaint((prev) => (prev ? `${prev} ${text}` : text));
    };
    rec.onerror = () => setSuccessToast('Não ouvi direito — tenta de novo ou digita.');
    rec.start();
    setSuccessToast('Ouvindo… fala o que o cliente relatou.');
  };

  const lookupPlate = async (refresh = false) => {
    const clean = localPlate.replace(/[^A-Z0-9]/gi, '').toUpperCase();
    if (clean.length !== 7) { setPlateMsg('Placa completa primeiro (7 caracteres) — digita ou fotografa.'); return; }
    setBusy('placa-busca');
    setPlateMsg(refresh ? 'Atualizando dados da placa…' : 'Buscando dados da placa…');
    try {
      const res = await fetch('/api/vehicle-lookup', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ plate: clean, refresh }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok || !json.data) {
        setPlateData(null);
        setPlateSource('');
        setPlateMsg(json?.error || 'Consulta por placa indisponível. Preenche na mão.');
        return;
      }
      const d = json.data;
      setPlateData(d);
      setFipeChoice(0);
      setPlateSource(json.cached ? 'cadastro da oficina' : json.testMode ? 'consulta por placa (modo teste)' : 'consulta por placa');
      const label = [d.make, d.model, d.version, d.modelYear].filter(Boolean).join(' ');
      if (label) setVehicleText(label);
      setPlateMsg(json.note || 'Dados encontrados. Confere e edita se precisar.');
    } catch {
      setPlateMsg('Sem conexão para consultar a placa. Preenche na mão.');
    } finally {
      setBusy('');
    }
  };

  useEffect(() => {
    let off: (() => void) | undefined;
    offlineQueue().then((q) => {
      off = q.onChange((items) => setPendingOffline(items.filter((i) => i.kind === 'oficia-recepcao')));
      q.autoFlush({
        headersFn: () => authHeaders(),
        onSent: (item, data) => {
          const d = data as { item?: { osCode?: string } } | null;
          setSuccessToast(`✓ Subiu: entrada ${item.label} enviada${d?.item?.osCode ? ` (${d.item.osCode})` : ''}.`);
        },
      });
    }).catch(() => undefined);
    return () => { if (off) off(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!open) return;
    fetch('/api/vehicle-lookup?status=1', { headers: authHeaders() })
      .then((r) => r.json())
      .then((j) => setPlateConfigured(Boolean(j?.configured)))
      .catch(() => setPlateConfigured(false));
    fetch('/api/vehicle-lookup?usage=1', { headers: authHeaders() })
      .then((r) => r.json())
      .then((j) => { if (j?.ok) setPlateUsage(j.usage); })
      .catch(() => undefined);
  }, [open]);

  const loadHistory = async (plateValue: string) => {
    const clean = plateValue.replace(/[^A-Z0-9]/gi, '').toUpperCase();
    if (clean.length !== 7) return;
    try {
      const res = await fetch(`/api/reception?plate=${clean}`, { headers: authHeaders() });
      const json = await res.json();
      if (json?.ok) setHistory(json.items || []);
    } catch { /* histórico é bônus */ }
  };

  const searchByCpf = async () => {
    if (!isValidCpf(clientCpf)) { setCpfMsg('CPF inválido — confere os dígitos.'); return; }
    setBusy('cpf-busca');
    try {
      const res = await fetch(`/api/reception?cpf=${cpfDigits(clientCpf)}`, { headers: authHeaders() });
      const json = await res.json().catch(() => null);
      const item = json?.items?.[0];
      if (!res.ok || !item) { setCpfMsg('Cliente ainda não cadastrado nesta oficina — preenche nome e WhatsApp.'); return; }
      if (item.clientName) setClientName(item.clientName);
      if (item.clientWhatsapp) setClientWhatsapp(item.clientWhatsapp);
      if (item.plate) { setLocalPlate(item.plate); onApply({ plate: item.plate }); void loadHistory(item.plate); }
      if (item.vehicleLabel) setVehicleText(item.vehicleLabel);
      setCpfMsg(`Cliente encontrado no cadastro da oficina (${item.clientCpfMasked || 'CPF mascarado'}) — confere nome, carro e placa.`);
    } catch { setCpfMsg('Sem conexão para buscar no cadastro. Preenche na mão.'); }
    finally { setBusy(''); }
  };

  const submit = async () => {
    const cleanPlate = localPlate.replace(/[^A-Z0-9]/gi, '').toUpperCase();
    if (cleanPlate.length !== 7) { setSuccessToast('Placa completa primeiro (7 caracteres) — digita ou fotografa.'); return; }
    if (!clientName.trim()) { setSuccessToast('Nome do cliente para fechar a entrada.'); return; }
    if (clientCpf && !isValidCpf(clientCpf)) { setSuccessToast('CPF inválido — confere os dígitos ou deixa em branco.'); return; }
    setBusy('submit');
    try {
      const photoList = PHOTO_SLOTS
        .filter((s) => photos[s.id])
        .map((s) => ({ slot: s.id, label: s.label, dataUrl: photos[s.id] }));
      const queue = await offlineQueue().catch(() => null);
      const clientRequestId = queue ? queue.newId('rec') : undefined;
      const payload = {
          action: 'create',
          clientRequestId,
          plate: cleanPlate,
          vehicleLabel: vehicleText.trim() || vehicleLabel || 'Veículo',
          clientName: clientName.trim(),
          clientWhatsapp: clientWhatsapp.replace(/\D/g, '') || undefined,
          clientCpf: clientCpf ? cpfDigits(clientCpf) : undefined,
          odometerKm: km ? Number(km) : undefined,
          fuelLevel: fuel || undefined,
          complaint: complaint.trim() || undefined,
          itemsLeft: items,
          itemsLeftNote: itemsNote.trim() || undefined,
          testDriveAuthorized: testDrive,
          conditionTags: condition,
          damageNote: damageNote.trim() || undefined,
          photos: photoList,
      };
      let res: Response;
      try {
        res = await fetch('/api/reception', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify(payload),
        });
      } catch {
        if (queue) {
          await queue.enqueue({
            id: clientRequestId, kind: 'oficia-recepcao',
            label: `${cleanPlate} · ${clientName.trim()}`,
            url: '/api/reception', body: payload, photoCount: photoList.length,
          });
          setSuccessToast(`Sem sinal: entrada ${cleanPlate} com ${photoList.length} foto(s) guardada neste aparelho, aguardando sinal. Sobe sozinha quando a conexão voltar.`);
          try { localStorage.removeItem(DRAFT_KEY); } catch { /* */ }
          newReception();
          return;
        }
        throw new Error('sem conexão');
      }
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        setSuccessToast(json?.error || 'Não registrou a entrada (precisa estar online e logado). Rascunho guardado.');
        return;
      }
      // OS local na etapa Entrada, com as mesmas fotos — diagnóstico continua daqui.
      try {
        let osCase = createCase({
          plate: cleanPlate,
          make: vehicleText.trim().split(' ')[0] || '',
          model: vehicleText.trim(),
          odometerKm: km ? Number(km) : undefined,
        });
        osCase = { ...osCase, id: json.item.osCode };
        for (const p of photoList) osCase = upsertPhoto(osCase, 'entrada', p.slot, p.dataUrl);
        osCase = setStageNotes(osCase, 'entrada',
          `Recepção ${json.item.osCode} · Cliente ${clientName.trim()} · Combustível ${fuel || '—'} · Teste de rua ${testDrive ? 'autorizado' : 'não autorizado'} · ${complaint.trim()}`);
        await saveCase(osCase);
      } catch { /* OS local é bônus; registro no servidor é a fonte */ }
      void touchVehicleProfile({
        plate: cleanPlate,
        make: vehicleText.trim().split(' ')[0] || '',
        model: vehicleText.trim(),
        odometerKm: km ? Number(km) : undefined,
      });
      onApply({ plate: cleanPlate, odometerKm: km ? Number(km) : undefined, complaint: complaint.trim() || undefined });
      setResult({ osCode: json.item.osCode, url: json.url });
      try { localStorage.removeItem(DRAFT_KEY); } catch { /* */ }
      setSuccessToast(`Entrada registrada: ${json.item.osCode}. Manda o resumo pro cliente confirmar.`);
      void loadHistory(cleanPlate);
    } catch {
      setSuccessToast('Não registrou agora — rascunho guardado neste aparelho, tenta de novo.');
    } finally {
      setBusy('');
    }
  };

  const newReception = () => {
    setResult(null);
    setClientName(''); setClientWhatsapp(''); setComplaint('');
    setItems([]); setItemsNote(''); setTestDrive(false);
    setCondition([]); setDamageNote(''); setPhotos({}); setFuel('');
  };

  const chipCls = (active: boolean) =>
    `px-3 py-2.5 rounded-full border text-xs font-bold transition ${active ? 'bg-tech-destaque text-tech-fundo border-tech-destaque' : 'bg-tech-fundo text-slate-300 border-tech-borda'}`;
  const inputCls = 'w-full rounded-xl bg-tech-fundo border border-tech-borda px-3 py-3 text-base text-white';
  const waDigits = clientWhatsapp.replace(/\D/g, '');
  const waText = result
    ? encodeURIComponent(`Olá, ${clientName.split(' ')[0]}! Registrei a entrada do seu carro (${vehicleText || 'veículo'}, placa ${localPlate}) na oficina. Confere KM, combustível e fotos e confirma aqui: ${result.url}`)
    : '';

  return (
    <section className="bg-tech-cartao rounded-2xl border border-tech-destaque/40 overflow-hidden">
      <button type="button" onClick={() => setOpen((v) => !v)} className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="w-5 h-5 text-tech-destaque" />
          <div>
            <p className="text-sm font-black text-white">Recepção rápida · entrada do carro</p>
            <p className="text-[11px] text-slate-400">Placa, checklist e fotos em 1 minuto — cliente confirma pelo link</p>
          </div>
        </div>
        <span className="text-[11px] font-bold text-tech-destaque">{open ? 'Ocultar' : 'Receber carro'}</span>
      </button>

            {pendingOffline.length > 0 && (
        <div className="mx-4 mb-3 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
          ⏳ {pendingOffline.length} entrada(s) aguardando sinal neste aparelho
          {pendingOffline.map((i) => (
            <div key={i.id} className="mt-1 flex items-center justify-between gap-2">
              <span>{i.label} · {i.photoCount} foto(s) · {i.status === 'erro' ? `erro: ${i.lastError}` : i.status === 'aguardando-login' ? 'aguardando login' : 'aguardando sinal'}</span>
              <button type="button" className="underline" onClick={() => { if (confirm('Descartar esta entrada guardada no aparelho?')) void offlineQueue().then((q) => q.remove(i.id)); }}>Descartar</button>
            </div>
          ))}
        </div>
      )}
{open && (
        <div className="px-4 pb-4 space-y-4 border-t border-tech-borda/60 pt-4">
          {result ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-4">
                <p className="text-sm font-black text-emerald-300">Entrada registrada · {result.osCode}</p>
                <p className="text-xs text-slate-300 mt-1">O resumo com fotos já pode ir pro cliente confirmar. Placa, KM e relato foram levados para o diagnóstico abaixo.</p>
                <p className="text-[10px] text-slate-500 break-all mt-2">{result.url}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {waDigits && (
                  <a href={`https://wa.me/${waDigits.startsWith('55') ? waDigits : `55${waDigits}`}?text=${waText}`} target="_blank" rel="noreferrer"
                    className="px-4 py-3 rounded-xl bg-emerald-600 text-white text-sm font-black flex items-center gap-2">
                    <Link2 className="w-4 h-4" /> Mandar resumo no WhatsApp
                  </a>
                )}
                <button type="button" className="px-4 py-3 rounded-xl border border-tech-borda text-slate-200 text-sm font-bold flex items-center gap-2"
                  onClick={async () => { try { await navigator.clipboard.writeText(result.url); setCopied(true); setSuccessToast('Link copiado.'); setTimeout(() => setCopied(false), 2000); } catch { setSuccessToast('Não consegui copiar. Segura o dedo no link para copiar na mão.'); } }}>
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} Copiar link
                </button>
                <button type="button" onClick={newReception} className="px-4 py-3 rounded-xl border border-tech-borda text-slate-200 text-sm font-bold">
                  Receber outro carro
                </button>
              </div>
            </div>
          ) : (
            <>
              <div>
                <p className="text-xs font-black text-white uppercase tracking-wide mb-2">1 · Placa e cliente</p>
                <div className="flex gap-2">
                  <input value={localPlate} placeholder="ABC1D23" maxLength={7} autoCapitalize="characters"
                    onChange={(e) => { const v = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7); setLocalPlate(v); if (v.length === 7) { onApply({ plate: v }); void loadHistory(v); } }}
                    className={`${inputCls} uppercase font-black tracking-widest text-center`} />
                  <input ref={(el) => { fileRefs.current.placa = el; }} type="file" accept="image/*" capture="environment" className="hidden"
                    onChange={(e) => void onPhoto('placa', e.target.files?.[0])} />
                  <button type="button" disabled={busy === 'placa'} onClick={() => fileRefs.current.placa?.click()}
                    className="shrink-0 px-4 rounded-xl bg-tech-destaque text-tech-fundo text-sm font-black flex items-center gap-2 disabled:opacity-50">
                    <Camera className="w-4 h-4" /> {busy === 'placa' ? 'Lendo…' : 'Foto da placa'}
                  </button>
                </div>
                {history.length > 0 && (
                  <p className="text-[11px] text-emerald-300 mt-2">
                    Esse carro já passou aqui: {history.length} entrada(s), última em {new Date(history[0].createdAt).toLocaleDateString('pt-BR')}
                    {history[0].clientName ? ` · ${history[0].clientName}` : ''}
                    {history[0].odometerKm ? ` · ${Number(history[0].odometerKm).toLocaleString('pt-BR')} km` : ''}.
                  </p>
                )}
                {plateConfigured && (
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <button type="button" disabled={busy === 'placa-busca' || localPlate.length !== 7}
                    onClick={() => void lookupPlate(false)}
                    className="px-4 py-3 rounded-xl bg-tech-destaque text-tech-fundo text-sm font-black flex items-center gap-2 disabled:opacity-50">
                    <Search className="w-4 h-4" /> {busy === 'placa-busca' ? 'Buscando…' : 'Buscar dados da placa'}
                  </button>
                  {plateData && (
                    <button type="button" disabled={busy === 'placa-busca'} onClick={() => void lookupPlate(true)}
                      className="px-3 py-3 rounded-xl border border-tech-borda text-slate-300 text-xs font-bold disabled:opacity-50">
                      Atualizar consulta
                    </button>
                  )}
                  {plateUsage && (
                    <span className="text-[11px] text-slate-500">
                      Consultas no mês: {plateUsage.external} novas · {plateUsage.cached} do cadastro (grátis)
                    </span>
                  )}
                </div>
                )}
                {plateConfigured && plateMsg && <p className="text-[11px] text-slate-300 mt-2">{plateMsg}</p>}
                {plateData && (
                  <div className="rounded-xl border border-tech-borda bg-tech-fundo/60 p-3 mt-2 space-y-2">
                    <p className="text-[11px] font-black text-tech-destaque uppercase tracking-wide">
                      Fonte: {plateSource} · tudo editável
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <input value={plateData.color || ''} placeholder="Cor" aria-label="Cor"
                        onChange={(e) => setPlateData({ ...plateData, color: e.target.value })} className={inputCls} />
                      <input value={plateData.fuel || ''} placeholder="Combustível" aria-label="Combustível"
                        onChange={(e) => setPlateData({ ...plateData, fuel: e.target.value })} className={inputCls} />
                      <input value={[plateData.city, plateData.uf].filter(Boolean).join('/')} placeholder="Cidade/UF" aria-label="Cidade e UF"
                        onChange={(e) => setPlateData({ ...plateData, city: e.target.value, uf: '' })} className={inputCls} />
                      <input value={plateData.situation || ''} placeholder="Situação" aria-label="Situação"
                        onChange={(e) => setPlateData({ ...plateData, situation: e.target.value })} className={inputCls} />
                    </div>
                    {Array.isArray(plateData.fipeVersions) && plateData.fipeVersions.length > 1 ? (
                      <label className="block text-[11px] text-slate-400 space-y-1">
                        <span>Versão FIPE (escolhe a certa)</span>
                        <select value={fipeChoice} onChange={(e) => setFipeChoice(Number(e.target.value))} className={inputCls}>
                          {plateData.fipeVersions.map((v: any, i: number) => (
                            <option key={i} value={i}>
                              {[v.modelo, v.valorTexto || (v.valor ? `R$ ${Number(v.valor).toLocaleString('pt-BR')}` : '')].filter(Boolean).join(' · ')}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : plateData.fipe ? (
                      <p className="text-[11px] text-slate-300">
                        FIPE: {plateData.fipe.modelo || ''} {plateData.fipe.valorTexto || (plateData.fipe.valor ? `R$ ${Number(plateData.fipe.valor).toLocaleString('pt-BR')}` : '')}
                        {plateData.fipe.referencia ? ` · ${plateData.fipe.referencia}` : ''}
                      </p>
                    ) : null}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                  <input value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Nome do cliente" autoComplete="name" className={inputCls} />
                  <input value={clientWhatsapp} onChange={(e) => setClientWhatsapp(e.target.value)} placeholder="WhatsApp (DDD + número)" inputMode="tel" autoComplete="tel" className={inputCls} />
                </div>
                <div className="flex gap-2 mt-2">
                  <input value={clientCpf} onChange={(e) => { setClientCpf(formatCpf(e.target.value)); setCpfMsg(''); }}
                    placeholder="CPF do cliente (opcional, só p/ nota)" inputMode="numeric" autoComplete="off" className={inputCls} />
                  <button type="button" disabled={busy === 'cpf-busca' || cpfDigits(clientCpf).length !== 11} onClick={() => void searchByCpf()}
                    className="shrink-0 px-4 rounded-xl border border-tech-borda text-slate-200 text-sm font-bold disabled:opacity-50">
                    {busy === 'cpf-busca' ? 'Buscando…' : 'Buscar no cadastro'}
                  </button>
                </div>
                {clientCpf && cpfDigits(clientCpf).length === 11 && (
                  <p className={`text-[11px] mt-1 ${isValidCpf(clientCpf) ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {isValidCpf(clientCpf) ? 'CPF válido ✓ — fica mascarado na tela e fora do link do cliente.' : 'CPF inválido — confere os dígitos.'}
                  </p>
                )}
                {cpfMsg && <p className="text-[11px] text-slate-300 mt-1">{cpfMsg}</p>}
                <input value={vehicleText} onChange={(e) => { setVehicleText(e.target.value); if (plateSource) setPlateSource('digitado/editado na oficina'); }} placeholder="Carro: marca, modelo e ano — Buscar dados preenche, você confere" className={`${inputCls} mt-2`} />
              </div>

              <div>
                <p className="text-xs font-black text-white uppercase tracking-wide mb-2">2 · Como o carro chegou</p>
                <div className="flex gap-2">
                  <input value={km} onChange={(e) => setKm(e.target.value.replace(/[^0-9]/g, ''))} placeholder="KM do painel" inputMode="numeric" className={inputCls} />
                  <input ref={(el) => { fileRefs.current.painel = el; }} type="file" accept="image/*" capture="environment" className="hidden"
                    onChange={(e) => void onPhoto('painel', e.target.files?.[0])} />
                  <button type="button" disabled={busy === 'painel'} onClick={() => fileRefs.current.painel?.click()}
                    className="shrink-0 px-4 rounded-xl border border-tech-borda text-slate-200 text-sm font-bold flex items-center gap-2 disabled:opacity-50">
                    <Camera className="w-4 h-4" /> {busy === 'painel' ? 'Lendo…' : 'Foto do painel'}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 mt-3 mb-1.5">Combustível</p>
                <div className="flex flex-wrap gap-2">
                  {FUEL.map((f) => (
                    <button key={f} type="button" onClick={() => setFuel(fuel === f ? '' : f)} className={chipCls(fuel === f)}>{f}</button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-400 mt-3 mb-1.5">Estado geral</p>
                <div className="flex flex-wrap gap-2">
                  {CONDITION.map((c) => (
                    <button key={c} type="button" onClick={() => toggle(condition, setCondition, c)} className={chipCls(condition.includes(c))}>{c}</button>
                  ))}
                </div>
                <input value={damageNote} onChange={(e) => setDamageNote(e.target.value)} placeholder="Avaria que já tinha (ex.: risco na porta do motorista)" className={`${inputCls} mt-2`} />
                <p className="text-[11px] text-slate-400 mt-3 mb-1.5">Itens deixados no carro</p>
                <div className="flex flex-wrap gap-2">
                  {ITEMS.map((i) => (
                    <button key={i} type="button" onClick={() => toggle(items, setItems, i)} className={chipCls(items.includes(i))}>{i}</button>
                  ))}
                </div>
                <input value={itemsNote} onChange={(e) => setItemsNote(e.target.value)} placeholder="Outro item (ex.: cadeirinha, ferramentas)" className={`${inputCls} mt-2`} />
                <button type="button" onClick={() => setTestDrive((v) => !v)}
                  className={`mt-3 w-full py-3 rounded-xl border text-sm font-black ${testDrive ? 'bg-tech-destaque text-tech-fundo border-tech-destaque' : 'bg-tech-fundo text-slate-300 border-tech-borda'}`}>
                  Teste de rua: {testDrive ? 'autorizado pelo cliente ✓' : 'não autorizado'}
                </button>
              </div>

              <div>
                <p className="text-xs font-black text-white uppercase tracking-wide mb-2">3 · Fotos da entrada</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PHOTO_SLOTS.map((slot) => (
                    <div key={slot.id}>
                      <input ref={(el) => { fileRefs.current[slot.id] = el; }} type="file" accept="image/*" capture="environment" className="hidden"
                        onChange={(e) => void onPhoto(slot, e.target.files?.[0])} />
                      {photos[slot.id] ? (
                        <div className="relative">
                          <img src={photos[slot.id]} alt={slot.label} className="w-full h-24 object-cover rounded-xl border border-emerald-500/40" />
                          <span className="absolute bottom-1 left-1 text-[10px] font-black bg-black/70 text-emerald-300 px-2 py-0.5 rounded-full">{slot.label} ✓</span>
                          <button type="button" aria-label={`Remover foto ${slot.label}`}
                            onClick={() => setPhotos((p) => { const next = { ...p }; delete next[slot.id]; return next; })}
                            className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-1.5">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button type="button" disabled={busy === slot.id} onClick={() => fileRefs.current[slot.id]?.click()}
                          className="w-full h-24 rounded-xl border border-dashed border-tech-borda bg-tech-fundo/50 text-slate-300 flex flex-col items-center justify-center gap-1 px-2 disabled:opacity-50">
                          <Camera className="w-5 h-5 text-tech-destaque" />
                          <span className="text-[11px] font-black">{busy === slot.id ? 'Guardando…' : slot.label}</span>
                          <span className="text-[9px] text-slate-500 text-center">{slot.hint}</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-black text-white uppercase tracking-wide mb-2">4 · O que o cliente relatou</p>
                <div className="flex gap-2">
                  <textarea value={complaint} onChange={(e) => setComplaint(e.target.value)} rows={2}
                    placeholder="Ex.: barulho na frente ao passar em lombada, luz da injeção acesa…"
                    className={`${inputCls} flex-1`} />
                  <button type="button" onClick={dictate} aria-label="Ditar relato"
                    className="shrink-0 px-4 rounded-xl border border-tech-borda text-slate-200 flex items-center gap-2 text-sm font-bold">
                    <Mic className="w-4 h-4 text-tech-destaque" /> Ditar
                  </button>
                </div>
              </div>

              <button type="button" disabled={busy === 'submit'} onClick={() => void submit()}
                className="w-full py-4 rounded-xl bg-tech-destaque text-tech-fundo text-base font-black disabled:opacity-50">
                {busy === 'submit' ? 'Registrando entrada…' : 'Registrar entrada e gerar resumo pro cliente'}
              </button>
              <p className="text-[10px] text-slate-500">Só placa e nome são obrigatórios. Rascunho fica guardado neste aparelho se fechar no meio. CPF é opcional, só para nota, e não vai no link do cliente.</p>
            </>
          )}
        </div>
      )}
    </section>
  );
}
