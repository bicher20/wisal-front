import { useEffect, useRef } from 'react';

/**
 * Jeton d'un lien reçu par e-mail, placé après « # » : il n'arrive ni au serveur du site, ni dans ses journaux. Retiré de
 * l'adresse dès sa lecture (historique, copie du lien, capture d'écran). null : pas de jeton. '' : illisible.
 */
export function takeLinkToken(shape: RegExp): string | null {
  const raw = window.location.hash.slice(1);
  if (!raw) return null;
  // État nul : Next recopie alors le sien et retient l'adresse propre. Avec le sien, il garderait l'ancienne, jeton compris (N3)
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  return shape.test(raw) ? raw : '';
}

/** Appelle `open` à l'ouverture de la page, puis à chaque nouveau lien ouvert dans le même onglet. */
export function useLinkToken(shape: RegExp, open: (token: string | null) => void) {
  const latest = useRef(open);
  useEffect(() => {
    latest.current = open;
  });
  useEffect(() => {
    latest.current(takeLinkToken(shape));
    const onHash = () => {
      const token = takeLinkToken(shape);
      if (token !== null) latest.current(token);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [shape]);
}
