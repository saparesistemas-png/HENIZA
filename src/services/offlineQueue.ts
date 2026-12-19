/**
 * Fila offline HENIZA — registro com foto sem sinal fica no aparelho
 * e sobe sozinho quando a conexão volta. A implementação vive em
 * public/offline-queue.js (mesma fila usada pelos apps Localiza).
 */
export type OfflineItem = {
  id: string;
  kind: string;
  label: string;
  url: string;
  body: unknown;
  photoCount: number;
  createdAt: number;
  attempts: number;
  status: 'aguardando-sinal' | 'aguardando-login' | 'erro';
  lastError: string;
};

type QueueApi = {
  enqueue: (item: {
    id?: string;
    kind?: string;
    label?: string;
    url: string;
    body: unknown;
    photoCount?: number;
  }) => Promise<OfflineItem>;
  list: () => Promise<OfflineItem[]>;
  remove: (id: string) => Promise<void>;
  flush: (opts?: FlushOpts) => Promise<{ sent: number; pending: number }>;
  autoFlush: (opts?: FlushOpts) => () => void;
  newId: (prefix?: string) => string;
  onChange: (cb: (items: OfflineItem[]) => void) => () => void;
};

export type FlushOpts = {
  headersFn?: (item: OfflineItem) => Record<string, string>;
  onSent?: (item: OfflineItem, data: unknown) => void;
};

let loading: Promise<QueueApi> | null = null;

export function offlineQueue(): Promise<QueueApi> {
  const w = window as unknown as { HenizaOfflineQueue?: QueueApi };
  if (w.HenizaOfflineQueue) return Promise.resolve(w.HenizaOfflineQueue);
  if (!loading) {
    loading = new Promise<QueueApi>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/offline-queue.js';
      script.onload = () => {
        if (w.HenizaOfflineQueue) resolve(w.HenizaOfflineQueue);
        else reject(new Error('fila offline indisponível'));
      };
      script.onerror = () => reject(new Error('fila offline indisponível'));
      document.head.appendChild(script);
    });
  }
  return loading;
}
