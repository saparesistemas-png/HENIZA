/* HENIZA — recuperação de pedaço velho.
   Aparelho preso numa versão antiga (cache/service worker) pede um
   arquivo /assets/*.js que já não existe no servidor. Em vez de
   devolver 404 e cair na tela de erro para sempre, o servidor
   entrega este módulo: ele limpa caches, desregistra o service
   worker e recarrega a página buscando a versão atual.
   Trava de 1 minuto evita laço se a falha for de verdade. */
const KEY = 'heniza:chunk-recover-at';
let shouldReload = false;
try {
  const last = Number(window.sessionStorage.getItem(KEY) || 0);
  if (Date.now() - last > 60_000) {
    window.sessionStorage.setItem(KEY, String(Date.now()));
    shouldReload = true;
  }
} catch { shouldReload = true; }

if (shouldReload) {
  (async () => {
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
  })();
}

/* Componente vazio enquanto a página recarrega (pedaços preguiçosos
   exportam o componente como padrão). */
export default function ChunkRecover() { return null; }
