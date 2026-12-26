import { useMemo, useRef } from 'react';

/** Clé d'envoi ; sans randomUUID (page en http hors localhost), assez d'aléa pour un envoi. */
const newKey = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

/**
 * Clé d'envoi d'un geste (option `key` de clientFetch). Réponse perdue, puis même contenu renvoyé : même clé, l'API rend sa première
 * réponse au lieu d'écrire deux fois. Autre contenu : nouvelle clé. `forget` : à appeler après une réussite, ou si la personne renonce.
 */
export function useSendKey() {
  const last = useRef<{ content: string; key: string } | null>(null);
  return useMemo(
    () => ({
      keyFor: (body: unknown) => {
        const content = JSON.stringify(body);
        if (last.current?.content !== content) last.current = { content, key: newKey() };
        return last.current.key;
      },
      forget: () => {
        last.current = null;
      },
    }),
    [],
  );
}
