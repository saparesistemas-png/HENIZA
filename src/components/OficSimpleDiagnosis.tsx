import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  Loader2,
  Mic,
  Paperclip,
  RotateCcw,
  Send,
  Square,
  ThumbsDown,
  ThumbsUp,
  Video,
  Wrench,
  X,
} from 'lucide-react';
import { authHeaders } from '../services/onlineSession';

type MediaKind = 'image' | 'video' | 'audio';
type Decision = 'approved' | 'adjusted' | 'rejected';

type Props = {
  isOffline: boolean;
  setSuccessToast: (msg: string | null) => void;
  onOpenTools: () => void;
  mechanicMode?: boolean;
  onVehicleContextChange?: (context: {
    plate: string;
    chassis: string;
    make: string;
    model: string;
  }) => void;
};

const MAX_TOTAL_DATA_URL = 4_100_000;
const MAX_VIDEO_BYTES = 2_800_000;
const MAX_AUDIO_BYTES = 2_800_000;
const MAX_VIDEO_SECONDS = 45;
const MAX_AUDIO_SECONDS = 60;
const DRAFT_KEY = 'ofic-diagnostico-rascunho';

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Não consegui ler o arquivo.'));
    reader.readAsDataURL(blob);
  });
}

async function compressImage(source: Blob): Promise<string> {
  const url = URL.createObjectURL(source);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Não consegui abrir a foto.'));
      image.src = url;
    });
    let maxSide = 1600;
    let quality = 0.82;
    let result = '';
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Não consegui preparar a foto.');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      result = canvas.toDataURL('image/jpeg', quality);
      if (result.length <= 1_800_000) break;
      maxSide = Math.round(maxSide * 0.75);
      quality = Math.max(0.55, quality - 0.1);
    }
    return result;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function probeVideoDuration(file: File): Promise<number> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'metadata';
  video.src = url;
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error('timeout')), 10000);
      video.onloadedmetadata = () => { window.clearTimeout(timer); resolve(); };
      video.onerror = () => { window.clearTimeout(timer); reject(new Error('video')); };
    });
    return Number.isFinite(video.duration) ? video.duration : 0;
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}

async function videoMontage(file: File): Promise<{ dataUrl: string; duration: number }> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'metadata';
  video.src = url;
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error('O vídeo demorou para abrir.')), 15000);
      video.onloadedmetadata = () => {
        window.clearTimeout(timer);
        resolve();
      };
      video.onerror = () => {
        window.clearTimeout(timer);
        reject(new Error('Não consegui abrir o vídeo.'));
      };
    });
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Não consegui preparar o vídeo.');
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const fractions = [0.08, 0.38, 0.68, 0.92];
    for (let i = 0; i < fractions.length; i += 1) {
      const target = Math.max(0, Math.min(Math.max(duration - 0.1, 0), duration * fractions[i]));
      await new Promise<void>((resolve) => {
        const timer = window.setTimeout(resolve, 5000);
        video.onseeked = () => {
          window.clearTimeout(timer);
          resolve();
        };
        video.currentTime = target;
      });
      const x = (i % 2) * 640;
      const y = Math.floor(i / 2) * 360;
      ctx.drawImage(video, x, y, 640, 360);
    }
    return { dataUrl: canvas.toDataURL('image/jpeg', 0.78), duration };
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}

function money(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function OficSimpleDiagnosis({
  isOffline,
  setSuccessToast,
  onOpenTools,
  mechanicMode = false,
  onVehicleContextChange,
}: Props) {
  const [text, setText] = useState(() => {
    try {
      return localStorage.getItem(DRAFT_KEY) || '';
    } catch {
      return '';
    }
  });
  const [image, setImage] = useState<string | null>(null);
  const [video, setVideo] = useState<string | null>(null);
  const [audio, setAudio] = useState<string | null>(null);
  const [mediaNote, setMediaNote] = useState('');
  const [preparing, setPreparing] = useState('');
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState(0);
  const [result, setResult] = useState<any>(null);
  const [meta, setMeta] = useState<any>(null);
  const [caseId, setCaseId] = useState('');
  const [decision, setDecision] = useState<Decision | ''>('');
  const [decisionSaved, setDecisionSaved] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustText, setAdjustText] = useState('');
  const [recording, setRecording] = useState(false);
  const [queue, setQueue] = useState<any[]>([]);
  const [selectedOs, setSelectedOs] = useState<any | null>(null);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordStreamRef = useRef<MediaStream | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);

  const hasInput = Boolean(text.trim() || image || video || audio);
  const totalBudget = useMemo(
    () =>
      (result?.budgetItems || []).reduce(
        (sum: number, item: any) => sum + (Number(item.estimatedCost) || 0),
        0
      ),
    [result]
  );

  useEffect(() => {
    try {
      if (text.trim()) localStorage.setItem(DRAFT_KEY, text);
      else localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* rascunho é só ajuda local */
    }
  }, [text]);

  // Fila da Oficina: carros que a Recepção enviou, com o relato junto.
  const loadQueue = React.useCallback(async () => {
    try {
      const res = await fetch('/api/sectors', { headers: authHeaders() });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        setQueue(
          (json.items || []).filter(
            (os: any) => ['diagnostico', 'execucao', 'triagem'].includes(os.sector) && os.status !== 'entregue'
          )
        );
      }
    } catch {
      /* fila é ajuda; o campo único continua funcionando sem ela */
    }
  }, []);
  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  useEffect(() => {
    if (!loading) return;
    setStage(0);
    const timer = window.setInterval(() => setStage((s) => Math.min(s + 1, 2)), 4500);
    return () => window.clearInterval(timer);
  }, [loading]);

  useEffect(
    () => () => {
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      recordStreamRef.current?.getTracks().forEach((track) => track.stop());
    },
    []
  );

  const clearMedia = (kind: MediaKind) => {
    if (kind === 'image') setImage(null);
    if (kind === 'video') setVideo(null);
    if (kind === 'audio') setAudio(null);
    setMediaNote('');
  };

  const attachFile = async (file: File) => {
    setPreparing('Preparando...');
    setMediaNote('');
    try {
      if (file.type.startsWith('image/')) {
        setImage(await compressImage(file));
        setSuccessToast('Foto pronta para mandar.');
        return;
      }
      if (file.type.startsWith('audio/')) {
        if (file.size > MAX_AUDIO_BYTES) {
          setSuccessToast('Áudio muito grande. Manda um de até 1 minuto.');
          return;
        }
        setAudio(await blobToDataUrl(file));
        setSuccessToast('Áudio pronto para mandar.');
        return;
      }
      if (file.type.startsWith('video/')) {
        const duration = await probeVideoDuration(file).catch(() => 0);
        if (file.size <= MAX_VIDEO_BYTES && (!duration || duration <= MAX_VIDEO_SECONDS)) {
          setVideo(await blobToDataUrl(file));
          setSuccessToast('Vídeo pronto para mandar.');
          return;
        }
        const probe = await videoMontage(file).catch(() => null);
        if (!probe) {
          setSuccessToast('Não consegui preparar esse vídeo. Grava um mais curto, até 45 segundos.');
          return;
        }
        if (image) {
          setSuccessToast('Vídeo grande: tira a foto ou grava até 45 segundos para eu usar o vídeo inteiro.');
          return;
        }
        setImage(probe.dataUrl);
        setVideo(null);
        setMediaNote(
          'Vídeo grande ou longo: o OFI vai olhar 4 imagens dele. Para ele ouvir e ver tudo, grava até 45 segundos.'
        );
        setSuccessToast('Preparei 4 imagens do vídeo para o OFI olhar.');
        return;
      }
      setSuccessToast('Esse arquivo não é foto, vídeo nem áudio.');
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Não consegui preparar o arquivo.');
    } finally {
      setPreparing('');
    }
  };

  const onFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void attachFile(file);
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      stopRecording();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setSuccessToast('Este celular não liberou gravar aqui. Usa “já tenho na galeria”.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordStreamRef.current = stream;
      recordChunksRef.current = [];
      const candidates = [
        'audio/mp4',
        'audio/ogg;codecs=opus',
        'audio/webm;codecs=opus',
        'audio/webm',
      ];
      const mimeType = candidates.find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) recordChunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
        stream.getTracks().forEach((track) => track.stop());
        recordStreamRef.current = null;
        setRecording(false);
        const type = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(recordChunksRef.current, { type });
        if (blob.size > MAX_AUDIO_BYTES) {
          setSuccessToast('Áudio muito grande. Grava até 1 minuto.');
          return;
        }
        void blobToDataUrl(blob).then((dataUrl) => {
          setAudio(dataUrl);
          setSuccessToast('Áudio pronto para mandar.');
        });
      };
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((seconds) => {
          const next = seconds + 1;
          if (next >= MAX_AUDIO_SECONDS) stopRecording();
          return next;
        });
      }, 1000);
    } catch {
      setSuccessToast('Não consegui abrir o microfone. Confere a permissão do navegador.');
    }
  };

  const runDiagnosis = async (adjustment?: string) => {
    if (!hasInput && !adjustment) {
      setSuccessToast('Manda uma foto, vídeo, áudio ou escreve o que o carro apresenta.');
      return;
    }
    if (isOffline) {
      setSuccessToast('Sem internet agora. Seu texto ficou guardado aqui; manda quando voltar.');
      return;
    }
    const payloadSize = (image?.length || 0) + (video?.length || 0) + (audio?.length || 0);
    if (payloadSize > MAX_TOTAL_DATA_URL) {
      setSuccessToast('Arquivo grande demais para mandar junto. Tira um deles ou grava mais curto.');
      return;
    }

    setLoading(true);
    setDecision('');
    setDecisionSaved(false);
    const description = [
      text.trim(),
      mediaNote ? `Observação do envio: ${mediaNote}` : '',
      adjustment && result
        ? `Diagnóstico anterior do OFI: ${result.problemName || ''}. Ajuste do mecânico: ${adjustment}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await fetch('/api/diagnose', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          ofic: true,
          description,
          image,
          video,
          audio,
        }),
      });
      const json = await response.json().catch(() => null);
      if (!response.ok || !json?.ok || !json?.data) {
        throw new Error(json?.error || 'O OFI não conseguiu responder agora.');
      }
      setResult(json.data);
      setMeta(json.meta || null);
      setCaseId(`ofic-${Date.now()}`);
      setAdjustOpen(false);
      setAdjustText('');
      const organized = json.data.oficCase || {};
      onVehicleContextChange?.({
        plate: String(organized.plate || ''),
        chassis: '',
        make: String(organized.make || ''),
        model: String(organized.model || ''),
      });
      window.setTimeout(
        () => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
        80
      );
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Não deu para falar com o OFI agora.');
    } finally {
      setLoading(false);
    }
  };

  const recordDecision = async (next: Decision, note = '') => {
    if (!result) return;
    setDecision(next);
    const snapshot = {
      kind: 'ofic-diagnosis',
      id: caseId || `ofic-${Date.now()}`,
      decision: next,
      note,
      createdAt: new Date().toISOString(),
      input: text.trim().slice(0, 2000),
      oficCase: result.oficCase || null,
      problemName: result.problemName || '',
      likelyCauses: result.likelyCauses || [],
      confirmationTests: result.confirmationTests || [],
      source: result.source || '',
      ai: Boolean(meta?.ai),
    };
    try {
      localStorage.setItem('ofic-ultima-decisao', JSON.stringify(snapshot));
    } catch {
      /* registro no servidor abaixo é o principal */
    }
    try {
      const response = await fetch('/api/sync', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          type: 'CASE_UPSERT',
          payload: {
            rev: 1,
            case: {
              id: snapshot.id,
              plate: result.oficCase?.plate || '',
              make: result.oficCase?.make || '',
              model: result.oficCase?.model || '',
              currentStage:
                next === 'approved'
                  ? 'diagnostico-aprovado'
                  : next === 'adjusted'
                    ? 'diagnostico-ajustado'
                    : 'diagnostico-recusado',
              rev: 1,
              snapshot,
            },
          },
        }),
      });
      const json = await response.json().catch(() => null);
      if (!response.ok || !json?.ok) throw new Error(json?.error || 'sync');
      if (next === 'approved' && selectedOs?.id) {
        const moveRes = await fetch('/api/sectors', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({
            action: 'diagnosis-approved',
            id: selectedOs.id,
            diagnosis: {
              problemName: result.problemName || '',
              probableParts: result.probableParts || [],
              estimatedTime: result.estimatedTime || '',
              budgetItems: result.budgetItems || [],
            },
          }),
        }).catch(() => null);
        const moveJson = moveRes ? await moveRes.json().catch(() => null) : null;
        if (!moveRes?.ok || !moveJson?.ok) {
          throw new Error(moveJson?.error || 'servidor não confirmou a movimentação');
        }
        void loadQueue();
      }
      setDecisionSaved(true);
      setSuccessToast(
        next === 'approved'
          ? 'Diagnóstico aprovado e registrado.'
          : next === 'rejected'
            ? 'Recusa registrada. O OFI aprende com isso.'
            : 'Ajuste registrado.'
      );
    } catch {
      setDecisionSaved(false);
      setSuccessToast('Decisão guardada neste celular. Não consegui registrar no sistema agora.');
    }
  };

  const newCase = () => {
    setSelectedOs(null);
    setText('');
    setImage(null);
    setVideo(null);
    setAudio(null);
    setMediaNote('');
    setResult(null);
    setMeta(null);
    setDecision('');
    setDecisionSaved(false);
    setAdjustOpen(false);
    setAdjustText('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const stages = [
    'OFI está organizando o que você mandou...',
    'Buscando no sistema e na rede...',
    'Montando o diagnóstico para você aprovar...',
  ];
  const organized = result?.oficCase || {};
  const sources = (result?.networkHits || []).filter((hit: any) => hit?.title).slice(0, 5);

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-1 sm:px-0">
      {queue.length > 0 && (
        <section className="rounded-3xl border border-tech-borda bg-tech-cartao p-4 shadow-lg">
          <h3 className="text-sm font-black uppercase tracking-wide text-tech-destaque">
            Fila da Oficina ({queue.length})
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Carros que a Recepção enviou. Toca num carro e o relato do cliente já vem junto.
          </p>
          <div className="mt-3 space-y-2">
            {queue.map((os: any) => (
              <div key={os.id}>
              <button
                type="button"
                onClick={() => {
                  setSelectedOs(os);
                  setText(
                    [
                      `${os.vehicle || 'Veículo'} placa ${os.plate}.`,
                      os.symptom ? `Relato do cliente: ${os.symptom}` : '',
                    ]
                      .filter(Boolean)
                      .join(' ')
                  );
                  setResult(null);
                  setDecision('');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`block w-full rounded-2xl border p-3 text-left transition ${
                  selectedOs?.id === os.id
                    ? 'border-tech-destaque bg-tech-destaque/10'
                    : 'border-tech-borda bg-tech-fundo hover:border-tech-destaque/50'
                }`}
              >
                <span className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-tech-destaque/40 px-2 py-0.5 font-mono text-xs font-black text-white">
                    {os.plate}
                  </span>
                  <span className="text-sm font-bold text-white">{os.vehicle || 'Veículo'}</span>
                  {os.priority && os.priority !== 'normal' && (
                    <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-black uppercase text-amber-300">
                      {os.priority}
                    </span>
                  )}
                </span>
                {os.symptom && <span className="mt-1 block text-xs text-slate-300">“{os.symptom}”</span>}
                {os.sector === 'execucao' && (
                  <span className="mt-1 block text-xs font-bold text-emerald-300">Orçamento aprovado pelo cliente — execução liberada.</span>
                )}
              </button>
              {os.sector === 'execucao' && (
                <button
                  type="button"
                  onClick={async () => {
                    const res = await fetch('/api/sectors', {
                      method: 'POST', headers: authHeaders(),
                      body: JSON.stringify({ action: 'execution-ready', id: os.id }),
                    }).catch(() => null);
                    const json = res ? await res.json().catch(() => null) : null;
                    if (res?.ok && json?.ok) {
                      setSuccessToast(`Carro ${os.plate} pronto. Foi para o Financeiro/Recepção.`);
                      if (selectedOs?.id === os.id) setSelectedOs(null);
                      void loadQueue();
                    } else setSuccessToast(json?.error || 'Não consegui marcar pronto agora.');
                  }}
                  className="mt-2 min-h-[52px] w-full rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-black text-tech-fundo"
                >
                  Terminei este carro
                </button>
              )}
              </div>
            ))}
          </div>
          {selectedOs && (
            <p className="mt-3 text-xs font-bold text-tech-destaque">
              Diagnosticando o {selectedOs.plate}. Ao aprovar, o carro vai para o Financeiro orçar.
            </p>
          )}
        </section>
      )}
      <section className="rounded-3xl border border-tech-borda bg-tech-cartao p-4 shadow-lg sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-tech-destaque/40 bg-tech-fundo text-tech-destaque">
            <Wrench className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-2xl font-black leading-none text-white">
              OFI<span className="text-tech-destaque">.</span>
            </h2>
            <p className="mt-2 text-base font-bold text-slate-100">Manda do seu jeito.</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-400">
              Foto, vídeo, áudio ou só escrever. Eu organizo, busco e trago o diagnóstico para você
              aprovar.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-3xl border border-tech-borda bg-tech-fundo p-3 sm:p-4">
          <label htmlFor="ofic-campo" className="sr-only">
            O que o carro apresenta
          </label>
          <textarea
            id="ofic-campo"
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={4}
            placeholder="Ex.: Creta 2026, luz da injeção acesa e falhando na lenta. Ou manda só a foto do scanner."
            className="w-full resize-none rounded-2xl border border-transparent bg-transparent px-2 py-2 text-base leading-relaxed text-white outline-none placeholder:text-slate-500 focus:border-tech-destaque/50"
          />

          {(image || video || audio) && (
            <div className="mt-3 space-y-2">
              {image && (
                <div className="relative overflow-hidden rounded-2xl border border-tech-borda">
                  <img src={image} alt="Foto enviada para o OFI" className="max-h-64 w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => clearMedia('image')}
                    className="absolute right-2 top-2 rounded-full bg-black/75 p-2 text-white"
                    aria-label="Tirar foto"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              )}
              {video && (
                <div className="relative overflow-hidden rounded-2xl border border-tech-borda bg-black">
                  <video src={video} controls playsInline className="max-h-64 w-full" />
                  <button
                    type="button"
                    onClick={() => clearMedia('video')}
                    className="absolute right-2 top-2 rounded-full bg-black/75 p-2 text-white"
                    aria-label="Tirar vídeo"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              )}
              {audio && (
                <div className="flex items-center gap-2 rounded-2xl border border-tech-borda bg-tech-cartao p-3">
                  <audio src={audio} controls className="min-w-0 flex-1" />
                  <button
                    type="button"
                    onClick={() => clearMedia('audio')}
                    className="rounded-full bg-tech-fundo p-2 text-slate-300"
                    aria-label="Tirar áudio"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              )}
              {mediaNote && <p className="text-xs leading-relaxed text-amber-200">{mediaNote}</p>}
            </div>
          )}

          <div className="mt-4 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl border border-tech-borda bg-tech-cartao px-2 py-3 text-sm font-black text-white active:scale-[0.98]"
            >
              <Camera className="h-6 w-6 text-tech-destaque" />
              Foto
            </button>
            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              className="flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl border border-tech-borda bg-tech-cartao px-2 py-3 text-sm font-black text-white active:scale-[0.98]"
            >
              <Video className="h-6 w-6 text-tech-destaque" />
              Vídeo
            </button>
            <button
              type="button"
              onClick={() => void toggleRecording()}
              className={`flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-3 text-sm font-black active:scale-[0.98] ${
                recording
                  ? 'border-red-400 bg-red-500/20 text-red-100'
                  : 'border-tech-borda bg-tech-cartao text-white'
              }`}
            >
              {recording ? <Square className="h-6 w-6" /> : <Mic className="h-6 w-6 text-tech-destaque" />}
              {recording ? `Parar ${recordSeconds}s` : 'Áudio'}
            </button>
          </div>

          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={onFile}
            className="hidden"
          />
          <input
            ref={videoInputRef}
            type="file"
            accept="video/*"
            capture="environment"
            onChange={onFile}
            className="hidden"
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*,video/*,audio/*"
            onChange={onFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => galleryInputRef.current?.click()}
            className="mx-auto mt-3 flex items-center gap-2 px-3 py-2 text-sm font-bold text-slate-300 underline decoration-slate-600 underline-offset-4"
          >
            <Paperclip className="h-4 w-4" />
            Já tenho na galeria
          </button>

          <button
            type="button"
            disabled={loading || Boolean(preparing) || recording}
            onClick={() => void runDiagnosis()}
            className="mt-3 flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl bg-tech-destaque px-4 py-4 text-base font-black text-tech-fundo disabled:opacity-60"
          >
            {loading || preparing ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Send className="h-5 w-5" />
            )}
            {preparing || (loading ? stages[stage] : 'Pedir diagnóstico')}
          </button>
          <p className="mt-2 text-center text-[11px] leading-relaxed text-slate-500">
            Vídeo até 45s e áudio até 1 min. Não precisa preencher placa, marca ou modelo se estiver
            na foto, no áudio ou no texto.
          </p>
        </div>
      </section>

      {result && (
        <div ref={resultRef} className="space-y-4">
          <section className="rounded-3xl border border-tech-destaque/30 bg-tech-cartao p-4 sm:p-6">
            <p className="text-xs font-black uppercase tracking-wider text-tech-destaque">
              OFI entendeu
            </p>
            <div className="mt-3 space-y-2 text-sm leading-relaxed text-slate-200">
              {organized.vehicleLabel && (
                <p>
                  <strong className="text-white">Carro:</strong> {organized.vehicleLabel}
                  {organized.plate ? ` · ${organized.plate}` : ''}
                </p>
              )}
              {organized.symptom && (
                <p>
                  <strong className="text-white">Problema:</strong> {organized.symptom}
                </p>
              )}
              {Array.isArray(organized.codes) && organized.codes.length > 0 && (
                <p>
                  <strong className="text-white">Código:</strong> {organized.codes.join(' · ')}
                </p>
              )}
              {Array.isArray(organized.evidence) && organized.evidence.length > 0 && (
                <p>
                  <strong className="text-white">Vi/ouvi:</strong> {organized.evidence.join(' · ')}
                </p>
              )}
              {Array.isArray(organized.missing) && organized.missing.length > 0 && (
                <p className="text-amber-200">
                  <strong>Faltou:</strong> {organized.missing.join(' · ')}
                </p>
              )}
              {(organized.nextQuestion || result.nextQuestion) && (
                <p className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3 text-amber-100">
                  <strong>OFI pergunta:</strong> {organized.nextQuestion || result.nextQuestion}
                </p>
              )}
            </div>
          </section>

          <section className="rounded-3xl border border-tech-borda bg-tech-cartao p-4 sm:p-6">
            <p className="text-xs font-black uppercase tracking-wider text-tech-destaque">
              Diagnóstico para você analisar
            </p>
            <h3 className="mt-2 text-xl font-black leading-snug text-white">{result.problemName}</h3>
            <p className="mt-1 text-sm text-slate-400">
              Urgência: <strong className="text-white">{result.severity || 'Média'}</strong>
              {meta && !meta.ai ? ' · sem IA nesta resposta, conferir no carro' : ''}
            </p>
            {result.diagnosticNotes && (
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
                {result.diagnosticNotes}
              </p>
            )}

            {Array.isArray(result.likelyCauses) && result.likelyCauses.length > 0 && (
              <div className="mt-5 space-y-3">
                <h4 className="text-sm font-black text-white">Causas prováveis</h4>
                {result.likelyCauses.slice(0, 3).map((cause: any, index: number) => (
                  <div key={index} className="rounded-2xl bg-tech-fundo p-3">
                    <p className="text-sm font-bold text-white">
                      {index + 1}. {cause.cause}
                      {cause.confidence ? (
                        <span className="font-normal text-slate-400"> · chance {cause.confidence}</span>
                      ) : null}
                    </p>
                    {cause.why && <p className="mt-1 text-sm text-slate-400">{cause.why}</p>}
                  </div>
                ))}
              </div>
            )}

            {Array.isArray(result.confirmationTests) && result.confirmationTests.length > 0 && (
              <div className="mt-5 space-y-3">
                <h4 className="text-sm font-black text-amber-200">Testar antes de trocar peça</h4>
                {result.confirmationTests.slice(0, 4).map((test: any, index: number) => (
                  <div key={index} className="border-l-2 border-amber-400/60 pl-3 text-sm">
                    <p className="font-bold text-slate-100">{test.test}</p>
                    {test.expected && <p className="mt-1 text-emerald-300">Esperado: {test.expected}</p>}
                    {test.ifFails && <p className="mt-1 text-slate-400">Se não bater: {test.ifFails}</p>}
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 grid gap-2 text-sm sm:grid-cols-3">
              {Array.isArray(result.probableParts) && result.probableParts.length > 0 && (
                <div className="rounded-2xl bg-tech-fundo p-3 text-slate-300">
                  <strong className="block text-white">Peças prováveis</strong>
                  {result.probableParts.slice(0, 4).join(' · ')}
                </div>
              )}
              {result.estimatedTime && (
                <div className="rounded-2xl bg-tech-fundo p-3 text-slate-300">
                  <strong className="block text-white">Tempo</strong>
                  {result.estimatedTime}
                </div>
              )}
              {result.drivingRisk && (
                <div className="rounded-2xl bg-tech-fundo p-3 text-slate-300">
                  <strong className="block text-white">Pode rodar?</strong>
                  {result.drivingRisk}
                </div>
              )}
            </div>

            {result.uncertainty && (
              <p className="mt-4 rounded-2xl border border-tech-borda p-3 text-sm text-slate-300">
                <strong className="text-white">Ponto a confirmar:</strong> {result.uncertainty}
              </p>
            )}

            {!mechanicMode && sources.length > 0 && (
              <details className="mt-5 rounded-2xl bg-tech-fundo p-3">
                <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-black text-white">
                  Fontes que o OFI buscou
                  <ChevronDown className="h-4 w-4" />
                </summary>
                <ul className="mt-3 space-y-2 text-sm">
                  {sources.map((hit: any, index: number) => (
                    <li key={index}>
                      {hit.url ? (
                        <a
                          href={hit.url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-bold text-tech-destaque underline underline-offset-4"
                        >
                          {hit.title}
                        </a>
                      ) : (
                        <span className="text-slate-200">{hit.title}</span>
                      )}
                      {hit.kind === 'referencia-manual' && (
                        <span className="block text-xs text-slate-400">
                          Referência para conferir manualmente.
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </details>
            )}

            {!mechanicMode && totalBudget > 0 && (
              <details className="mt-3 rounded-2xl bg-tech-fundo p-3">
                <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-black text-white">
                  Peças e custo estimado · {money(totalBudget)}
                  <ChevronDown className="h-4 w-4" />
                </summary>
                <ul className="mt-3 space-y-2 text-sm text-slate-300">
                  {(result.budgetItems || []).map((item: any, index: number) => (
                    <li key={index} className="flex justify-between gap-3">
                      <span>{item.item}</span>
                      <strong className="text-white">{money(Number(item.estimatedCost) || 0)}</strong>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>

          <section className="rounded-3xl border border-tech-borda bg-tech-cartao p-4 sm:p-6">
            <h4 className="text-base font-black text-white">Bateu com o carro?</h4>
            {decision ? (
              <p className="mt-2 flex items-center gap-2 text-sm font-bold text-emerald-300">
                <Check className="h-5 w-5" />
                {decision === 'approved'
                  ? 'Você aprovou este diagnóstico.'
                  : decision === 'rejected'
                    ? 'Você recusou este diagnóstico.'
                    : 'Ajuste enviado para o OFI.'}
                {decisionSaved ? ' Registrado.' : ' Guardado neste celular.'}
              </p>
            ) : (
              <div className="mt-3 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => void recordDecision('approved')}
                  className="flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-2xl bg-emerald-500 px-2 py-3 text-sm font-black text-tech-fundo"
                >
                  <ThumbsUp className="h-5 w-5" />
                  Aprovar
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustOpen(true)}
                  className="flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-2xl border border-amber-400/50 bg-amber-400/10 px-2 py-3 text-sm font-black text-amber-100"
                >
                  <Wrench className="h-5 w-5" />
                  Ajustar
                </button>
                <button
                  type="button"
                  onClick={() => void recordDecision('rejected')}
                  className="flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-2xl border border-red-400/50 bg-red-500/10 px-2 py-3 text-sm font-black text-red-100"
                >
                  <ThumbsDown className="h-5 w-5" />
                  Recusar
                </button>
              </div>
            )}

            {adjustOpen && !decision && (
              <div className="mt-4 space-y-3">
                <textarea
                  value={adjustText}
                  onChange={(event) => setAdjustText(event.target.value)}
                  rows={3}
                  placeholder="O que você mediu ou viu no carro que muda o diagnóstico?"
                  className="w-full rounded-2xl border border-tech-borda bg-tech-fundo p-3 text-base text-white outline-none placeholder:text-slate-500 focus:border-tech-destaque/60"
                />
                <button
                  type="button"
                  disabled={loading || !adjustText.trim()}
                  onClick={async () => {
                    const note = adjustText.trim();
                    await recordDecision('adjusted', note);
                    await runDiagnosis(note);
                  }}
                  className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-tech-destaque px-4 py-3 text-sm font-black text-tech-fundo disabled:opacity-60"
                >
                  {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
                  Mandar ajuste para o OFI
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={newCase}
              className="mx-auto mt-4 flex items-center gap-2 px-3 py-2 text-sm font-bold text-slate-300 underline decoration-slate-600 underline-offset-4"
            >
              <RotateCcw className="h-4 w-4" />
              Outro carro
            </button>
          </section>
        </div>
      )}

      {!mechanicMode && (<button
        type="button"
        onClick={onOpenTools}
        className="mx-auto block px-3 py-3 text-sm font-bold text-slate-400 underline decoration-slate-700 underline-offset-4"
      >
        Abrir ferramentas da oficina
      </button>)}
    </div>
  );
}
