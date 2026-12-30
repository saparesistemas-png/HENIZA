import React from 'react';
import { AlertTriangle, Loader2, RotateCw } from 'lucide-react';

/**
 * Carregamento e falha de tela sem tela branca: enquanto um pedaço
 * preguiçoso (React.lazy) baixa, mostra "Carregando…"; se ele falhar
 * (rede, chunk velho depois de publicação nova, erro de render),
 * mostra o erro com botão de recarregar — recarregar busca a versão
 * nova e resolve o chunk velho.
 */
const CHUNK_RELOAD_KEY = 'heniza:chunk-reload-at';

/**
 * Pedaço preguiçoso que não baixa quase sempre é chunk velho: a aba
 * aberta antes de uma publicação nova pede um arquivo que já não
 * existe. Em vez de mostrar a tela de erro, recarrega sozinho uma
 * vez para buscar a versão atual. A trava de 1 minuto evita laço
 * quando a falha é de verdade (sem rede, erro de render).
 */
export async function hardReloadClearingCache(): Promise<void> {
  // Recarregar comum não resolve quando um service worker antigo
  // serve a versão velha do cache: limpa caches e desregistra o
  // worker antes de buscar a página de novo, com endereço novo
  // para furar qualquer cache preso no aparelho.
  try {
    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k)));
    }
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
  } catch { /* segue para o recarregamento mesmo assim */ }
  const url = new URL(window.location.href);
  url.searchParams.set('v', String(Date.now()));
  window.location.replace(url.toString());
}

export function reloadOnceForStaleChunk(): boolean {
  try {
    const last = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
    if (Date.now() - last < 60_000) return false;
    window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
  } catch {
    return false;
  }
  void hardReloadClearingCache();
  return true;
}

function isStaleChunkError(error: unknown): boolean {
  const message = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  return /chunk|dynamically imported module|importing a module script failed|failed to fetch/i.test(message);
}

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    if (reloadOnceForStaleChunk()) event.preventDefault();
  });
}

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
  message: string;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  AppErrorBoundaryState
> {
  declare props: { children: React.ReactNode };
  state: AppErrorBoundaryState = { failed: false, message: '' };

  static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    return { failed: true, message: message.slice(0, 300) };
  }

  componentDidCatch(error: unknown) {
    console.error('[HENIZA] falha ao carregar a tela', error);
    // Erro exato no log do servidor: sem isso, tela genérica no
    // celular vira adivinhação. Só mensagem e caminho, sem dado pessoal.
    try {
      const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      void fetch('/api/course-intros?action=client-error', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: message.slice(0, 500), path: window.location.pathname }),
        keepalive: true,
      }).catch(() => { /* relatório é apoio */ });
    } catch { /* idem */ }
    if (isStaleChunkError(error)) reloadOnceForStaleChunk();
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
          onClick={() => void hardReloadClearingCache()}
          className="inline-flex min-h-[52px] items-center gap-2 rounded-xl bg-tech-destaque px-6 py-3 text-sm font-black uppercase tracking-wider text-tech-fundo transition hover:bg-tech-destaque/90"
        >
          <RotateCw className="h-4 w-4" aria-hidden="true" /> Recarregar
        </button>
        {this.state.message && (
          <p className="max-w-md break-words text-[11px] leading-relaxed text-slate-500">
            Detalhe técnico: {this.state.message}
          </p>
        )}
        <a href="/" className="text-xs font-bold text-slate-400 underline hover:text-white">
          Voltar ao início
        </a>
      </div>
    );
  }
}
