import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { AppErrorBoundary } from './components/LoadBoundary';
import './index.css';
import { ensureStorage } from './storage';

async function boot() {
  try {
    await ensureStorage();
  } catch (e) {
    console.warn('[HENIZA] storage boot', e);
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
    </StrictMode>,
  );
}

void boot();

// Mantém o service worker atualizado: sem registro novo, um worker
// antigo continua servindo a versão velha do cache no aparelho.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
      .then((reg) => reg.update())
      .catch(() => { /* PWA é apoio; falha não trava a página */ });
  });
}
