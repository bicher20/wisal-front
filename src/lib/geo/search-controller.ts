import { ct } from '@/lib/content/current';
import type { GeoResponse } from './client';

export const MIN_QUERY_LENGTH = 3;
export const DEBOUNCE_MS = 250;

export type SearchUpdate = { state: 'idle' } | { state: 'loading'; query: string } | { state: 'done'; query: string; response: GeoResponse };

/**
 * Pilote l'autocomplétion : attente de 250 ms après la dernière frappe, 3 caractères minimum,
 * annulation de la requête précédente, et aucune réponse périmée n'écrase une plus récente.
 */
export function createAddressSearch(opts: {
  fetcher: (query: string, signal: AbortSignal) => Promise<GeoResponse>;
  onUpdate: (u: SearchUpdate) => void;
  debounceMs?: number;
  minLength?: number;
}) {
  const debounceMs = opts.debounceMs ?? DEBOUNCE_MS;
  const minLength = opts.minLength ?? MIN_QUERY_LENGTH;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let controller: AbortController | null = null;
  let seq = 0;

  const cancel = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    controller?.abort();
    controller = null;
  };

  return {
    query(text: string) {
      cancel();
      const q = text.trim();
      const id = ++seq;
      if (q.length < minLength) {
        opts.onUpdate({ state: 'idle' });
        return;
      }
      timer = setTimeout(() => {
        controller = new AbortController();
        const signal = controller.signal;
        opts.onUpdate({ state: 'loading', query: q });
        opts
          .fetcher(q, signal)
          .then((response) => {
            if (id === seq && !signal.aborted) opts.onUpdate({ state: 'done', query: q, response });
          })
          .catch((err: unknown) => {
            if ((err as Error)?.name === 'AbortError' || id !== seq) return;
            opts.onUpdate({ state: 'done', query: q, response: { status: 'error', message: ct('site.commun.recherche_impossible', 'Recherche impossible.') } });
          });
      }, debounceMs);
    },
    cancel() {
      seq++;
      cancel();
    },
  };
}
