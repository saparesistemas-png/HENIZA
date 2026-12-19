import React, { useRef, useState } from 'react';
import {
  Camera, Loader2, Mic, Paperclip, Send, Square, ThumbsDown, ThumbsUp, Video, X,
} from 'lucide-react';
import { authHeaders } from '../services/onlineSession';

/**
 * PES — agente especialista da Equipe. Um campo só (foto da escala,
 * vídeo, áudio ou pergunta), padrão OFI/REC/FIN/GES: lê quem está em
 * cada setor e a fila de carros, devolve resumo, cobertura e
 * sugestões. Nada muda sozinho: convite, reativação e mensagem só
 * acontecem com o toque do gestor, nos endpoints que já existem.
 */

export type PesSuggestion = {
  id: string;
  title: string;
  detail: string;
  action?:
    | { type: 'invite'; sector: string; screen: string }
    | { type: 'reactivate'; name: string; email: string; sector: string }
    | { type: 'message'; text: string };
};
type PesDraft = { summary: string; coverage: string; suggestions: PesSuggestion[] };

type Props = {
  setSuccessToast: (msg: string | null) => void;
  /** Executa a sugestão aprovada nos endpoints existentes; quem toca é o gestor. */
  onApproveSuggestion: (s: PesSuggestion) => Promise<void>;
};

const MAX_MEDIA_BYTES = 2_800_000;
const btnMedia =
  'flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl border border-tech-destaque/50 bg-tech-fundo px-3 py-3 text-sm font-black text-tech-destaque disabled:opacity-50';
const inputCls =
  'w-full rounded-xl bg-tech-fundo border border-tech-borda px-3.5 py-3 text-base sm:text-sm text-white focus:border-tech-destaque focus:outline-none placeholder:text-slate-600';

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

export default function PesAgent({ setSuccessToast, onApproveSuggestion }: Props) {
  const [text, setText] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [video, setVideo] = useState<string | null>(null);
  const [audio, setAudio] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState<PesDraft | null>(null);
  const [source, setSource] = useState('');
  const [appliedIds, setAppliedIds] = useState<string[]>([]);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustText, setAdjustText] = useState('');
  const [recording, setRecording] = useState(false);
  const [lgpdAck, setLgpdAck] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const photoRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLInputElement | null>(null);
  const galleryRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const post = async (body: Record<string, unknown>) => {
    const res = await fetch('/api/pes', { method: 'POST', headers: authHeaders(), body: JSON.stringify(body) });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok) throw new Error(json?.error || 'O PES não conseguiu responder agora.');
    return json;
  };

  const ask = async (adjustment?: string) => {
    if ((image || video || audio) && !lgpdAck) {
      setSuccessToast('Confirma o aviso de LGPD antes de mandar foto, vídeo ou áudio para a IA.');
      return;
    }
    setLoading(true);
    try {
      const json = await post({
        text: text.trim(), adjustment,
        image: image || undefined, video: video || undefined, audio: audio || undefined,
      });
      setDraft(json.draft as PesDraft);
      setSource(String(json.source || ''));
      setAppliedIds([]);
      setAdjustOpen(false);
      setAdjustText('');
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Não deu para falar com o PES agora.');
    } finally {
      setLoading(false);
    }
  };

  const approveSuggestion = async (s: PesSuggestion) => {
    setLoading(true);
    try {
      if (s.action) {
        await onApproveSuggestion(s);
        await post({ action: 'decision', decision: 'approved', suggestion: s, result: 'executado pelo gestor na tela' }).catch(() => undefined);
      } else {
        await post({ action: 'decision', decision: 'approved', suggestion: s });
        setSuccessToast('Sugestão aprovada e registrada na trilha.');
      }
      setAppliedIds((prev) => [...prev, s.id]);
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Não consegui aplicar agora.');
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

  return (
    <section className="space-y-3 rounded-2xl border border-tech-destaque/40 bg-tech-cartao p-4">
      <header>
        <h3 className="text-lg font-black text-white">
          PES<span className="text-tech-destaque">.</span>{' '}
          <span className="text-xs font-bold text-slate-400">agente da Equipe</span>
        </h3>
        <p className="text-xs text-slate-400">
          Pergunta do seu jeito — “quem está em cada setor?”, “preciso de mais gente na Oficina?”,
          áudio ou foto da escala. O PES lê a equipe e a fila de cada setor e sugere convite, reativação
          ou mensagem pronta. Nada muda sem o seu toque: ele nunca convida, reativa nem envia sozinho.
        </p>
      </header>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={2}
        placeholder="Ex.: quem cobre a Oficina hoje? A escala aguenta a fila?"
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
          <label className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-100">
            <input type="checkbox" checked={lgpdAck} onChange={(e) => setLgpdAck(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong>Aviso LGPD:</strong> foto, vídeo e áudio vão para a IA ler. Não manda documento com
              CPF, atestado, salário ou dado de saúde da equipe. No texto, CPF/e-mail/telefone são
              mascarados e os nomes vão só com iniciais.
            </span>
          </label>
          {image && (
            <span className="relative block">
              <img src={image} alt="Foto enviada para o PES" className="max-h-52 w-full rounded-xl object-cover border border-tech-borda" />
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
        disabled={loading}
        onClick={() => void ask()}
        className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-tech-destaque px-5 py-3.5 text-base font-black text-tech-fundo disabled:opacity-50"
      >
        {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
        {loading ? 'PES está lendo a equipe...' : 'Perguntar para o PES'}
      </button>

      {draft && (
        <div className="space-y-3 rounded-2xl border border-tech-borda bg-tech-fundo p-4">
          <p className="text-sm font-black text-white">PES entendeu</p>
          {source && <p className="text-[11px] font-bold text-tech-destaque">{source}</p>}
          <p className="text-sm leading-relaxed text-slate-100">{draft.summary}</p>
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3">
            <p className="text-xs font-black uppercase text-amber-300">Cobertura</p>
            <p className="mt-1 text-sm text-amber-100">{draft.coverage}</p>
          </div>

          {draft.suggestions.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-black uppercase text-slate-400">Sugestões para você decidir</p>
              {draft.suggestions.map((s) => (
                <div key={s.id} className="space-y-2 rounded-xl bg-tech-cartao p-3">
                  <p className="text-sm font-black text-white">{s.title}</p>
                  <p className="text-sm text-slate-300">{s.detail}</p>
                  {appliedIds.includes(s.id) ? (
                    <p className="text-sm font-bold text-emerald-300">Aprovado ✓</p>
                  ) : (
                    <button
                      type="button" disabled={loading}
                      onClick={() => void approveSuggestion(s)}
                      className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-tech-destaque px-4 py-3 text-sm font-black text-tech-fundo disabled:opacity-50"
                    >
                      <ThumbsUp className="h-4 w-4" /> Aprovar{s.action?.type === 'invite' ? ' e gerar o convite' : s.action?.type === 'reactivate' ? ' e reativar o login' : s.action?.type === 'message' ? ' e copiar a mensagem' : ''}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={loading} onClick={() => setAdjustOpen(true)} className="min-h-[52px] rounded-xl border border-tech-borda bg-tech-cartao px-3 py-3 text-sm font-black text-slate-200 disabled:opacity-50">
              Ajustar
            </button>
            <button
              type="button" disabled={loading}
              onClick={() => {
                void post({ action: 'decision', decision: 'rejected', suggestion: draft.suggestions[0] }).catch(() => undefined);
                setDraft(null);
                setSuccessToast('Recusado e registrado na trilha de decisões.');
              }}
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
                placeholder="O que o PES errou ou o que você quer ver diferente? Ex.: foca só na Oficina"
                className={inputCls}
              />
              <button
                type="button" disabled={loading || !adjustText.trim()}
                onClick={() => void ask(adjustText.trim())}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-tech-destaque px-4 py-3 text-sm font-black text-tech-fundo disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Mandar ajuste para o PES
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
