import React from 'react';
import { AlertTriangle, Loader2, RotateCw } from 'lucide-react';

/**
 * Carregamento e falha de tela sem tela branca: enquanto um pedaço
 * preguiçoso (React.lazy) baixa, mostra "Carregando…"; se ele falhar
 * (rede, chunk velho depois de publicação nova, erro de render),
 * mostra o erro com botão de recarregar — recarregar busca a versão
 * nova e resolve o chunk velho.
 */
export function LoadingFallback({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[40vh] flex-col items-center justify-center gap-3 px-4 py-16 text-center"
    >
      <Loader2 className="h-8 w-8 animate-spin text-tech-destaque" aria-hidden="true" />
      <p className="text-sm font-bold text-slate-300">{label}</p>
    </div>
  );
}

interface AppErrorBoundaryState {
  failed: boolean;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  AppErrorBoundaryState
> {
  declare props: { children: React.ReactNode };
  state: AppErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('[HENIZA] falha ao carregar a tela', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-tech-fundo px-4 py-16 text-center font-sans">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/10 text-amber-300">
          <AlertTriangle className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="text-xl font-black text-white">Algo falhou ao carregar esta tela</h1>
        <p className="max-w-md text-sm leading-relaxed text-slate-400">
          Pode ser a conexão ou uma versão nova do site publicada agora.
          Recarregue a página para buscar a versão atual — seus dados
          salvos não se perdem.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex min-h-[52px] items-center gap-2 rounded-xl bg-tech-destaque px-6 py-3 text-sm font-black uppercase tracking-wider text-tech-fundo transition hover:bg-tech-destaque/90"
        >
          <RotateCw className="h-4 w-4" aria-hidden="true" /> Recarregar
        </button>
        <a href="/" className="text-xs font-bold text-slate-400 underline hover:text-white">
          Voltar ao início
        </a>
      </div>
    );
  }
}
