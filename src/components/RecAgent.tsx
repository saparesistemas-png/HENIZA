import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Loader2,
  MessageCircle,
  Mic,
  Paperclip,
  Send,
  Square,
  ThumbsDown,
  ThumbsUp,
  Video,
  X,
} from 'lucide-react';
import { authHeaders } from '../services/onlineSession';
import type { OsItem } from './SectorScreens';

/**
 * REC — agente especialista da Recepção. Um campo só (foto, vídeo,
 * áudio ou descrição), no padrão do OFI: ele organiza o relato,
 * sugere as perguntas que faltam, confere a foto de entrada e deixa
 * a mensagem de status pronta. Nada sai para o cliente sozinho:
 * a recepção aprova, ajusta ou recusa.
 */

export type RecOrganized = {
  plate: string;
  vehicle: string;
  customer: string;
  customerPhone: string;
  relato: string;
  priority: string;
  promisedAt: string;
  questions: string[];
  photoCheck: string;
  missing: string[];
};

type Props = {
  cars: OsItem[];
  setSuccessToast: (msg: string | null) => void;
  onApplyOrganized: (organized: RecOrganized, photo: string | null) => void;
};

const MAX_MEDIA_BYTES = 2_800_000;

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

const btnMedia =
  'flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl border border-tech-destaque/50 bg-tech-fundo px-3 py-3 text-sm font-black text-tech-destaque disabled:opacity-50';

export default function RecAgent({ cars, setSuccessToast, onApplyOrganized }: Props) {
  const [text, setText] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [video, setVideo] = useState<string | null>(null);
  const [audio, setAudio] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [organized, setOrganized] = useState<RecOrganized | null>(null);
  const [source, setSource] = useState('');
  const [statusCarId, setStatusCarId] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [statusApproved, setStatusApproved] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState<'organize' | 'status' | ''>('');
  const [adjustText, setAdjustText] = useState('');
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const photoRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLInputElement | null>(null);
  const galleryRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const hasInput = Boolean(text.trim() || image || video || audio);
  const statusCar = cars.find((c) => c.id === statusCarId);

  const recordDecision = (kind: 'organize' | 'status', decision: string, osId?: string, note?: string) => {
    void fetch('/api/rec', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ action: 'decision', kind, decision, osId, note }),
    }).catch(() => undefined);
  };

  const callRec = async (body: Record<string, unknown>) => {
    const res = await fetch('/api/rec', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok) throw new Error(json?.error || 'O REC não conseguiu responder agora.');
    return json;
  };

  const organize = async (adjustment?: string) => {
    if (!hasInput && !adjustment) {
      setSuccessToast('Manda o relato do cliente: escreve, grava áudio ou tira foto.');
      return;
    }
    setLoading(true);
    try {
      const json = await callRec({
        mode: 'organize',
        text: text.trim(),
        image: image || undefined,
        video: video || undefined,
        audio: audio || undefined,
        adjustment,
      });
      setOrganized(json.organized as RecOrganized);
      setSource(String(json.source || ''));
      setAdjustOpen('');
      setAdjustText('');
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Não deu para falar com o REC agora.');
    } finally {
      setLoading(false);
    }
  };

  const makeStatus = async (adjustment?: string) => {
    if (!statusCarId) {
      setSuccessToast('Escolhe o carro para o REC montar a mensagem.');
      return;
    }
    setLoading(true);
    try {
      const json = await callRec({ mode: 'status', osId: statusCarId, text: text.trim(), adjustment });
      setStatusMessage(String(json.message || ''));
      setSource(String(json.source || ''));
      setStatusApproved(false);
      setAdjustOpen('');
      setAdjustText('');
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Não deu para falar com o REC agora.');
    } finally {
      setLoading(false);
    }
  };

  const pickFile = async (file: File | undefined, fromGallery = false) => {
    if (!file) return;
    try {
      if (file.type.startsWith('image/')) {
        setImage(await compressImage(file));
      } else if (file.type.startsWith('video/') || file.type.startsWith('audio/')) {
        if (file.size > MAX_MEDIA_BYTES) {
          setSuccessToast('Arquivo grande. Grava mais curto: vídeo até 45 segundos, áudio até 1 minuto.');
          return;
        }
        const dataUrl = await blobToDataUrl(file);
        if (file.type.startsWith('video/')) setVideo(dataUrl);
        else setAudio(dataUrl);
      } else if (fromGallery) {
        setSuccessToast('Escolhe foto, vídeo ou áudio.');
      }
    } catch {
      setSuccessToast('Não consegui preparar esse arquivo. Tenta outro.');
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      recorderRef.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        if (timerRef.current) window.clearInterval(timerRef.current);
        streamRef.current?.getTracks().forEach((t) => t.stop());
        setRecording(false);
        setRecordSeconds(0);
        void blobToDataUrl(new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' }))
          .then(setAudio)
          .catch(() => setSuccessToast('Não consegui guardar o áudio.'));
      };
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => {
          if (s + 1 >= 60) recorderRef.current?.stop();
          return s + 1;
        });
      }, 1000);
    } catch {
      setSuccessToast('Não consegui abrir o microfone. Confere a permissão do navegador.');
    }
  };

  const decisionButtons = (kind: 'organize' | 'status') => (
    <div className="grid grid-cols-3 gap-2">
      <button
        type="button"
        disabled={loading}
        onClick={() => {
          if (kind === 'organize' && organized) {
            recordDecision('organize', 'approved');
            onApplyOrganized(organized, image);
            setOrganized(null);
            setText('');
            setImage(null);
            setVideo(null);
            setAudio(null);
            setSuccessToast('Aprovado: formulário preenchido pelo REC. Confere e envia para a Oficina.');
          } else {
            recordDecision('status', 'approved', statusCarId);
            setStatusApproved(true);
            setSuccessToast('Mensagem aprovada. Agora é você quem envia: copia ou abre o WhatsApp.');
          }
        }}
        className="flex min-h-[52px] items-center justify-center gap-1.5 rounded-xl bg-tech-destaque px-3 py-3 text-sm font-black text-tech-fundo disabled:opacity-50"
      >
        <ThumbsUp className="h-4 w-4" /> Aprovar
      </button>
      <button
        type="button"
        disabled={loading}
        onClick={() => setAdjustOpen(kind)}
        className="min-h-[52px] rounded-xl border border-tech-borda bg-tech-fundo px-3 py-3 text-sm font-black text-slate-200 disabled:opacity-50"
      >
        Ajustar
      </button>
      <button
        type="button"
        disabled={loading}
        onClick={() => {
          recordDecision(kind, 'rejected', kind === 'status' ? statusCarId : undefined);
          if (kind === 'organize') setOrganized(null);
          else {
            setStatusMessage('');
            setStatusApproved(false);
          }
          setSuccessToast('Recusado. O REC aprende com isso.');
        }}
        className="flex min-h-[52px] items-center justify-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-3 text-sm font-black text-red-300 disabled:opacity-50"
      >
        <ThumbsDown className="h-4 w-4" /> Recusar
      </button>
    </div>
  );

  const adjustBox = (kind: 'organize' | 'status') =>
    adjustOpen === kind && (
      <div className="space-y-2">
        <textarea
          value={adjustText}
          onChange={(e) => setAdjustText(e.target.value)}
          rows={2}
          placeholder={
            kind === 'organize'
              ? 'O que o REC entendeu errado? Ex.: o cliente disse que o barulho é só com o carro frio'
              : 'Como você quer a mensagem? Ex.: mais curta e sem citar previsão'
          }
          className="w-full rounded-xl bg-tech-fundo border border-tech-borda px-3.5 py-3 text-base sm:text-sm text-white focus:border-tech-destaque focus:outline-none placeholder:text-slate-600"
        />
        <button
          type="button"
          disabled={loading || !adjustText.trim()}
          onClick={() => {
            recordDecision(kind, 'adjusted', kind === 'status' ? statusCarId : undefined, adjustText.trim());
            void (kind === 'organize' ? organize(adjustText.trim()) : makeStatus(adjustText.trim()));
          }}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-tech-destaque px-4 py-3 text-sm font-black text-tech-fundo disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Mandar ajuste para o REC
        </button>
      </div>
    );

  const phoneDigits = (statusCar?.customerPhone || '').replace(/\D/g, '');
  const whatsHref =
    phoneDigits.length >= 10
      ? `https://wa.me/${phoneDigits.startsWith('55') ? phoneDigits : `55${phoneDigits}`}?text=${encodeURIComponent(statusMessage)}`
      : '';

  return (
    <section className="space-y-3 rounded-2xl border border-tech-destaque/40 bg-tech-cartao p-4">
      <header>
        <h3 className="text-lg font-black text-white">
          REC<span className="text-tech-destaque">.</span>{' '}
          <span className="text-xs font-bold text-slate-400">agente da Recepção</span>
        </h3>
        <p className="text-xs text-slate-400">
          Manda o relato do cliente do seu jeito. O REC organiza, sugere as perguntas que faltam e confere a foto.
          Você aprova antes de qualquer coisa sair.
        </p>
      </header>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        placeholder="Ex.: cliente chegou dizendo que faz barulho quando freia, começou ontem"
        className="w-full rounded-xl bg-tech-fundo border border-tech-borda px-3.5 py-3 text-base sm:text-sm text-white focus:border-tech-destaque focus:outline-none placeholder:text-slate-600"
      />

      <input ref={photoRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void pickFile(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={videoRef} type="file" accept="video/*" capture="environment" hidden onChange={(e) => { void pickFile(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={galleryRef} type="file" accept="image/*,video/*,audio/*" hidden onChange={(e) => { void pickFile(e.target.files?.[0], true); e.target.value = ''; }} />

      <div className="flex gap-2">
        <button type="button" disabled={loading} onClick={() => photoRef.current?.click()} className={btnMedia}>
          <Camera className="h-5 w-5" /> Foto
        </button>
        <button type="button" disabled={loading} onClick={() => videoRef.current?.click()} className={btnMedia}>
          <Video className="h-5 w-5" /> Vídeo
        </button>
        <button type="button" disabled={loading} onClick={() => void toggleRecording()} className={btnMedia}>
          {recording ? <Square className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          {recording ? `Parar ${recordSeconds}s` : 'Áudio'}
        </button>
      </div>
      <button
        type="button"
        disabled={loading}
        onClick={() => galleryRef.current?.click()}
        className="flex items-center gap-1.5 text-xs font-bold text-slate-400 disabled:opacity-50"
      >
        <Paperclip className="h-3.5 w-3.5" /> Já tenho na galeria
      </button>

      {(image || video || audio) && (
        <div className="space-y-2">
          {image && (
            <span className="relative block">
              <img src={image} alt="Foto enviada para o REC" className="max-h-52 w-full rounded-xl object-cover border border-tech-borda" />
              <button type="button" aria-label="Remover foto" onClick={() => setImage(null)} className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white">
                <X className="h-4 w-4" />
              </button>
            </span>
          )}
          {video && (
            <span className="relative block">
              <video src={video} controls className="max-h-52 w-full rounded-xl border border-tech-borda" />
              <button type="button" aria-label="Remover vídeo" onClick={() => setVideo(null)} className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white">
                <X className="h-4 w-4" />
              </button>
            </span>
          )}
          {audio && (
            <span className="flex items-center gap-2">
              <audio src={audio} controls className="w-full" />
              <button type="button" aria-label="Remover áudio" onClick={() => setAudio(null)} className="rounded-full bg-black/40 p-1.5 text-white">
                <X className="h-4 w-4" />
              </button>
            </span>
          )}
        </div>
      )}

      <button
        type="button"
        disabled={loading || !hasInput}
        onClick={() => void organize()}
        className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-tech-destaque px-5 py-3.5 text-base font-black text-tech-fundo disabled:opacity-50"
      >
        {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
        {loading ? 'REC está organizando...' : 'Pedir para o REC organizar'}
      </button>

      {organized && (
        <div className="space-y-3 rounded-2xl border border-tech-borda bg-tech-fundo p-4">
          <p className="text-sm font-black text-white">REC entendeu</p>
          {source && <p className="text-[11px] font-bold text-tech-destaque">{source}</p>}
          <dl className="space-y-1 text-sm text-slate-200">
            {organized.plate && <div><dt className="inline font-bold text-slate-400">Placa: </dt><dd className="inline">{organized.plate}</dd></div>}
            {organized.vehicle && <div><dt className="inline font-bold text-slate-400">Veículo: </dt><dd className="inline">{organized.vehicle}</dd></div>}
            {organized.customer && <div><dt className="inline font-bold text-slate-400">Cliente: </dt><dd className="inline">{organized.customer}{organized.customerPhone ? ` · ${organized.customerPhone}` : ''}</dd></div>}
            <div><dt className="inline font-bold text-slate-400">Relato: </dt><dd className="inline">“{organized.relato}”</dd></div>
            {organized.promisedAt && <div><dt className="inline font-bold text-slate-400">Previsão citada: </dt><dd className="inline">{organized.promisedAt} (confirme antes de prometer)</dd></div>}
          </dl>
          {organized.questions.length > 0 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3">
              <p className="text-xs font-black uppercase text-amber-300">Pergunta antes de o cliente sair</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-amber-100">
                {organized.questions.map((q, i) => <li key={i}>{q}</li>)}
              </ul>
            </div>
          )}
          {organized.photoCheck && <p className="text-sm text-slate-300"><strong className="text-slate-400">Foto de entrada:</strong> {organized.photoCheck}</p>}
          {organized.missing.length > 0 && (
            <p className="text-sm text-slate-300"><strong className="text-slate-400">Ainda falta:</strong> {organized.missing.join(', ')}.</p>
          )}
          {decisionButtons('organize')}
          {adjustBox('organize')}
        </div>
      )}

      <div className="space-y-2 border-t border-tech-borda pt-3">
        <p className="text-sm font-black text-white">Mensagem de status para o cliente</p>
        <div className="flex gap-2">
          <select
            value={statusCarId}
            onChange={(e) => { setStatusCarId(e.target.value); setStatusMessage(''); setStatusApproved(false); }}
            className="min-h-[52px] flex-1 rounded-xl bg-tech-fundo border border-tech-borda px-3.5 py-3 text-base sm:text-sm text-white focus:border-tech-destaque focus:outline-none"
          >
            <option value="">Escolhe o carro...</option>
            {cars.map((car) => (
              <option key={car.id} value={car.id}>
                {car.plate} · {car.vehicle || 'Veículo'}{car.customer ? ` · ${car.customer}` : ''}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={loading || !statusCarId}
            onClick={() => void makeStatus()}
            className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-tech-destaque px-4 py-3 text-sm font-black text-tech-fundo disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageCircle className="h-4 w-4" />}
            Montar
          </button>
        </div>
        {statusMessage && (
          <div className="space-y-3 rounded-2xl border border-tech-borda bg-tech-fundo p-4">
            {source && <p className="text-[11px] font-bold text-tech-destaque">{source}</p>}
            <p className="whitespace-pre-wrap text-sm text-slate-100">{statusMessage}</p>
            {!statusApproved ? (
              <>
                {decisionButtons('status')}
                {adjustBox('status')}
              </>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(statusMessage)
                      .then(() => setSuccessToast('Mensagem copiada. Cola onde for enviar.'))
                      .catch(() => setSuccessToast('Não consegui copiar. Segura o dedo na mensagem para copiar.'));
                  }}
                  className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-tech-borda bg-tech-cartao px-4 py-3 text-sm font-black text-slate-100"
                >
                  <Copy className="h-4 w-4" /> Copiar mensagem
                </button>
                {whatsHref ? (
                  <a
                    href={whatsHref}
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-tech-destaque px-4 py-3 text-sm font-black text-tech-fundo"
                  >
                    <Check className="h-4 w-4" /> Abrir WhatsApp e enviar
                  </a>
                ) : (
                  <p className="flex min-h-[52px] items-center text-xs text-slate-400">
                    Sem telefone do cliente no cadastro: copia a mensagem e envia do seu jeito.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
