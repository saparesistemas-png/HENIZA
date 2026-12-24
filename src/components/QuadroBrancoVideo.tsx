import React, { useState } from 'react';
import { AlertTriangle, Loader2, Play, RotateCw } from 'lucide-react';

/**
 * Animação em quadro branco da passagem do carro pelas 7 etapas, com narração.
 * Só carrega no toque (chunk separado), com capa desenhada em CSS.
 * Carregando e erro aparecem na tela, com tentar de novo — nada de
 * toque mudo se o chunk falhar.
 */
export default function QuadroBrancoVideo() {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const play = async () => {
    if (state === 'loading') return;
    if (videoUrl) {
      setState('ready');
      return;
    }
    setState('loading');
    try {
      const { QUADRO_BRANCO_VIDEO_BASE64 } = await import('./quadroBrancoVideoData');
      const bytes = Uint8Array.from(atob(QUADRO_BRANCO_VIDEO_BASE64), (c) => c.charCodeAt(0));
      setVideoUrl(URL.createObjectURL(new Blob([bytes], { type: 'video/mp4' })));
      setState('ready');
    } catch {
      setState('error');
    }
  };
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-3xl border-4 border-slate-300 bg-[#fcfcf8] shadow-lg">
      {state === 'ready' && videoUrl ? (
        <video
          src={videoUrl}
          controls
          autoPlay
          playsInline
          onError={() => setState('error')}
          className="absolute inset-0 h-full w-full"
        />
      ) : state === 'error' ? (
        <div
          role="alert"
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center"
        >
          <AlertTriangle className="h-8 w-8 text-amber-600" aria-hidden="true" />
          <p className="text-base font-black text-slate-800">A animação não carregou</p>
          <p className="text-xs leading-relaxed text-slate-500">
            Confira a conexão e tente de novo.
          </p>
          <button
            type="button"
            onClick={() => void play()}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white transition hover:bg-emerald-700"
          >
            <RotateCw className="h-4 w-4" aria-hidden="true" /> Tentar de novo
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => void play()}
          disabled={state === 'loading'}
          className="group absolute inset-0 block w-full disabled:cursor-wait"
          aria-label="Assistir à animação em quadro branco da passagem do carro pela oficina"
        >
          <span className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
            <span className="text-xl font-black text-slate-800 sm:text-2xl">
              A passagem do carro pela oficina
            </span>
            <span className="mt-2 text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
              Recepção · Diagnóstico · Orçamento · Aprovação · Execução · Pagamento · Entrega
            </span>
            <span className="mt-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg transition group-hover:scale-105">
              {state === 'loading' ? (
                <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="ml-1 h-6 w-6" fill="currentColor" />
              )}
            </span>
            <span role="status" className="mt-3 text-xs font-bold text-slate-600">
              {state === 'loading'
                ? 'Carregando a animação…'
                : 'Animação em quadro branco · 90 segundos · com narração'}
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
