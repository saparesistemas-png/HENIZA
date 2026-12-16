import React, { useRef, useState } from 'react';
import {
  Camera, Check, Copy, Loader2, Mic, Paperclip, Send, Square,
  ThumbsDown, ThumbsUp, Video, X,
} from 'lucide-react';
import { authHeaders } from '../services/onlineSession';
import type { BudgetItem, OsItem } from './SectorScreens';

/**
 * FIN — agente especialista do Financeiro. Um campo só (foto de
 * cotação, vídeo, áudio ou descrição), padrão OFI/REC: monta o
 * orçamento do diagnóstico aprovado, aponta o que falta e deixa a
 * mensagem pronta. Nada sai sozinho: o Financeiro aprova, ajusta ou
 * recusa — e quem envia/cobra é a pessoa.
 */

export type FinDraft = {
  items: BudgetItem[];
  missing: string[];
  message: string;
  summary: string;
};

type Props = {
  cars: OsItem[];
  setSuccessToast: (msg: string | null) => void;
  onApplyDraft: (osId: string, draft: FinDraft) => void;
};

const MAX_MEDIA_BYTES = 2_800_000;
const brl = (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`;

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
const inputCls =
  'w-full rounded-xl bg-tech-fundo border border-tech-borda px-3.5 py-3 text-base sm:text-sm text-white focus:border-tech-destaque focus:outline-none placeholder:text-slate-600';

export default function FinAgent({ cars, setSuccessToast, onApplyDraft }: Props) {
  const [carId, setCarId] = useState('');
  const [text, setText] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [video, setVideo] = useState<string | null>(null);
  const [audio, setAudio] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState<FinDraft | null>(null);
  const [source, setSource] = useState('');
  const [approved, setApproved] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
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

  const car = cars.find((c) => c.id === carId);
  const total = (draft?.items || []).reduce((sum, i) => sum + i.qty * i.unitPrice, 0);

  const recordDecision = (decision: string, note?: string) => {
    void fetch('/api/fin', {
      method: 'POST', headers: authHeaders(),
      body: JSON.stringify({ action: 'decision', decision, osId: carId, note }),
    }).catch(() => undefined);
  };

  const ask = async (adjustment?: string) => {
    if (!carId) {
      setSuccessToast('Escolhe o carro para o FIN montar o orçamento.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/fin', {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({
          osId: carId, text: text.trim(), adjustment,
          image: image || undefined, video: video || undefined, audio: audio || undefined,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) throw new Error(json?.error || 'O FIN não conseguiu responder agora.');
      setDraft(json.draft as FinDraft);
      setSource(String(json.source || ''));
      setApproved(false);
      setAdjustOpen(false);
      setAdjustText('');
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Não deu para falar com o FIN agora.');
    } finally {
      setLoading(false);
    }
  };

  const pickFile = async (file: File | undefined, fromGallery = false) => {
    if (!file) return;
    try {
      if (file.type.startsWith('image/')) setImage(await compressImage(file));
      else if (file.type.startsWith('video/') || file.type.startsWith('audio/')) {
        if (file.size > MAX_MEDIA_BYTES) {
          setSuccessToast('Arquivo grande. Grava mais curto: vídeo até 45 segundos, áudio até 1 minuto.');
          return;
        }
        const dataUrl = await blobToDataUrl(file);
        if (file.type.startsWith('video/')) setVideo(dataUrl);
        else setAudio(dataUrl);
      } else if (fromGallery) setSuccessToast('Escolhe foto, vídeo ou áudio.');
    } catch {
      setSuccessToast('Não consegui preparar esse arquivo. Tenta outro.');
    }
  };

  const toggleRecording = async () => {
    if (recording) { recorderRef.current?.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (e) => { if (e.data.size) chunksRef.current.push(e.data); };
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

  const phoneDigits = (car?.customerPhone || '').replace(/\D/g, '');
  const whatsHref =
    draft && phoneDigits.length >= 10
      ? `https://wa.me/${phoneDigits.startsWith('55') ? phoneDigits : `55${phoneDigits}`}?text=${encodeURIComponent(draft.message)}`
      : '';

  return (
    <section className="space-y-3 rounded-2xl border border-tech-destaque/40 bg-tech-cartao p-4">
      <header>
        <h3 className="text-lg font-black text-white">
          FIN<span className="text-tech-destaque">.</span>{' '}
          <span className="text-xs font-bold text-slate-400">agente do Financeiro</span>
        </h3>
        <p className="text-xs text-slate-400">
          Escolhe o carro e manda do seu jeito — foto da cotação, áudio ou texto. O FIN monta o orçamento do
          diagnóstico aprovado e aponta o que falta. Você aprova antes de qualquer coisa sair.
        </p>
      </header>

      <select
        value={carId}
        onChange={(e) => { setCarId(e.target.value); setDraft(null); setApproved(false); }}
        className={`${inputCls} min-h-[52px]`}
      >
        <option value="">Escolhe o carro...</option>
        {cars.map((c) => (
          <option key={c.id} value={c.id}>
            {c.plate} · {c.vehicle || 'Veículo'}{c.customer ? ` · ${c.customer}` : ''}
          </option>
        ))}
      </select>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={2}
        placeholder="Ex.: pastilha cotada a 180, cliente aprovou pelo telefone, peça chega amanhã"
        className={inputCls}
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
      <button type="button" disabled={loading} onClick={() => galleryRef.current?.click()} className="flex items-center gap-1.5 text-xs font-bold text-slate-400 disabled:opacity-50">
        <Paperclip className="h-3.5 w-3.5" /> Já tenho na galeria
      </button>

      {(image || video || audio) && (
        <div className="space-y-2">
          {image && (
            <span className="relative block">
              <img src={image} alt="Foto enviada para o FIN" className="max-h-52 w-full rounded-xl object-cover border border-tech-borda" />
              <button type="button" aria-label="Remover foto" onClick={() => setImage(null)} className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white"><X className="h-4 w-4" /></button>
            </span>
          )}
          {video && (
            <span className="relative block">
              <video src={video} controls className="max-h-52 w-full rounded-xl border border-tech-borda" />
              <button type="button" aria-label="Remover vídeo" onClick={() => setVideo(null)} className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white"><X className="h-4 w-4" /></button>
            </span>
          )}
          {audio && (
            <span className="flex items-center gap-2">
              <audio src={audio} controls className="w-full" />
              <button type="button" aria-label="Remover áudio" onClick={() => setAudio(null)} className="rounded-full bg-black/40 p-1.5 text-white"><X className="h-4 w-4" /></button>
            </span>
          )}
        </div>
      )}

      <button
        type="button"
        disabled={loading || !carId}
        onClick={() => void ask()}
        className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-tech-destaque px-5 py-3.5 text-base font-black text-tech-fundo disabled:opacity-50"
      >
        {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
        {loading ? 'FIN está montando...' : 'Pedir para o FIN montar'}
      </button>

      {draft && (
        <div className="space-y-3 rounded-2xl border border-tech-borda bg-tech-fundo p-4">
          <p className="text-sm font-black text-white">FIN entendeu</p>
          {source && <p className="text-[11px] font-bold text-tech-destaque">{source}</p>}
          {draft.summary && <p className="text-sm text-slate-200">{draft.summary}</p>}
          <ul className="space-y-1.5 text-sm text-slate-200">
            {draft.items.map((item, i) => (
              <li key={i} className="flex justify-between gap-3">
                <span>
                  {item.description}
                  <span className="text-slate-500"> · {item.kind === 'peca' ? 'peça' : item.kind === 'mao_de_obra' ? 'mão de obra' : 'outro'}{item.qty > 1 ? ` · ${item.qty}x` : ''}</span>
                </span>
                <strong className={item.unitPrice > 0 ? 'text-white' : 'text-amber-300'}>
                  {item.unitPrice > 0 ? brl(item.qty * item.unitPrice) : 'sem preço'}
                </strong>
              </li>
            ))}
          </ul>
          <p className="flex justify-between border-t border-tech-borda pt-2 text-sm font-black text-white">
            <span>Total</span><span>{brl(total)}</span>
          </p>
          {draft.missing.length > 0 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3">
              <p className="text-xs font-black uppercase text-amber-300">Ainda falta</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-amber-100">
                {draft.missing.map((m, i) => <li key={i}>{m}</li>)}
              </ul>
            </div>
          )}
          <div>
            <p className="text-xs font-black uppercase text-slate-400">Mensagem pronta para o cliente</p>
            <p className="mt-1 whitespace-pre-wrap rounded-xl bg-tech-cartao p-3 text-sm text-slate-100">{draft.message}</p>
          </div>

          {!approved ? (
            <>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button" disabled={loading}
                  onClick={() => {
                    recordDecision('approved');
                    onApplyDraft(carId, draft);
                    setApproved(true);
                    setSuccessToast('Aprovado: orçamento preenchido abaixo. Confere, salva e envia você mesmo.');
                  }}
                  className="flex min-h-[52px] items-center justify-center gap-1.5 rounded-xl bg-tech-destaque px-3 py-3 text-sm font-black text-tech-fundo disabled:opacity-50"
                >
                  <ThumbsUp className="h-4 w-4" /> Aprovar
                </button>
                <button type="button" disabled={loading} onClick={() => setAdjustOpen(true)} className="min-h-[52px] rounded-xl border border-tech-borda bg-tech-cartao px-3 py-3 text-sm font-black text-slate-200 disabled:opacity-50">
                  Ajustar
                </button>
                <button
                  type="button" disabled={loading}
                  onClick={() => { recordDecision('rejected'); setDraft(null); setSuccessToast('Recusado. O FIN aprende com isso.'); }}
                  className="flex min-h-[52px] items-center justify-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-3 text-sm font-black text-red-300 disabled:opacity-50"
                >
                  <ThumbsDown className="h-4 w-4" /> Recusar
                </button>
              </div>
              {adjustOpen && (
                <div className="space-y-2">
                  <textarea
                    value={adjustText}
                    onChange={(e) => setAdjustText(e.target.value)}
                    rows={2}
                    placeholder="O que o FIN errou? Ex.: a pastilha é 180, não 240; tira o item repetido"
                    className={inputCls}
                  />
                  <button
                    type="button" disabled={loading || !adjustText.trim()}
                    onClick={() => { recordDecision('adjusted', adjustText.trim()); void ask(adjustText.trim()); }}
                    className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-tech-destaque px-4 py-3 text-sm font-black text-tech-fundo disabled:opacity-50"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    Mandar ajuste para o FIN
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(draft.message)
                    .then(() => setSuccessToast('Mensagem copiada. Cola onde for enviar.'))
                    .catch(() => setSuccessToast('Não consegui copiar. Segura o dedo na mensagem para copiar.'));
                }}
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-tech-borda bg-tech-cartao px-4 py-3 text-sm font-black text-slate-100"
              >
                <Copy className="h-4 w-4" /> Copiar mensagem
              </button>
              {whatsHref ? (
                <a href={whatsHref} target="_blank" rel="noreferrer" className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-tech-destaque px-4 py-3 text-sm font-black text-tech-fundo">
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
    </section>
  );
}
