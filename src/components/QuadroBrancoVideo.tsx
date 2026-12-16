import React, { useState } from 'react';
import { Play } from 'lucide-react';

/**
 * Animação em quadro branco da passagem do carro pelas 7 etapas, com narração.
 * Só carrega no toque (chunk separado), com capa desenhada em CSS.
 */
export default function QuadroBrancoVideo() {
  const [playing, setPlaying] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const play = async () => {
    setPlaying(true);
    if (videoUrl) return;
    const { QUADRO_BRANCO_VIDEO_BASE64 } = await import('./quadroBrancoVideoData');
    const bytes = Uint8Array.from(atob(QUADRO_BRANCO_VIDEO_BASE64), (c) => c.charCodeAt(0));
    setVideoUrl(URL.createObjectURL(new Blob([bytes], { type: 'video/mp4' })));
  };
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-3xl border-4 border-slate-300 bg-[#fcfcf8] shadow-lg">
      {playing && videoUrl ? (
        <video src={videoUrl} controls autoPlay playsInline className="absolute inset-0 h-full w-full" />
      ) : (
        <button
          type="button"
          onClick={() => void play()}
          className="group absolute inset-0 block w-full"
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
              <Play className="ml-1 h-6 w-6" fill="currentColor" />
            </span>
            <span className="mt-3 text-xs font-bold text-slate-600">
              Animação em quadro branco · 90 segundos · com narração
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
