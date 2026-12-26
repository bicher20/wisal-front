import type { Query, QueryClient } from '@tanstack/react-query';
import { forgetInput } from './kept-input';
import { forgetOrderEmails } from './supply/client';

/** Lectures communes à tous (textes, listes de référence) : gardées quand le compte change. Toute autre est effacée. */
const isPublic = (key: unknown) => /^(me|content-dictionary|geo|upload-limits|tag-options|consent-partners|consent-professionals|contact-notice)$|-meta$/.test(String(key));
const isAccountQuery = (q: Query) => !isPublic(q.queryKey[0]);

/**
 * Efface ce que le compte précédent a laissé dans l'onglet : données lues (y compris les requêtes encore en vol) et e-mails
 * de commande. `refetch` : relit ensuite les écrans encore ouverts, une fois redessinés pour le nouveau compte ou le visiteur.
 */
export function clearAccountData(client: QueryClient, { refetch = true } = {}) {
  forgetOrderEmails();
  for (const q of client.getQueryCache().findAll({ predicate: isAccountQuery })) q.reset();
  if (refetch) setTimeout(() => void client.refetchQueries({ type: 'active', predicate: (q) => isAccountQuery(q) && q.state.data === undefined && q.state.fetchStatus === 'idle' }), 0);
}

/**
 * Suit l'identité du compte lu (`['me']`) : dès qu'un compte n'est plus celui d'avant (session finie, autre compte), ses
 * données sont effacées avant le prochain affichage ; une panne ensuite n'a donc rien à réafficher. Un visiteur qui se
 * connecte garde tout.
 */
export function watchAccount(client: QueryClient) {
  let last: string | null = null;
  client.getQueryCache().subscribe((e) => {
    if (e.type !== 'updated' || e.action.type !== 'success' || e.query.queryKey[0] !== 'me') return;
    const id = (e.query.state.data as { id?: string } | null | undefined)?.id ?? null;
    const previous = last;
    last = id;
    if (id) forgetInput(id);
    if (previous && previous !== id) clearAccountData(client);
  });
}

/** Clients de requêtes de l'onglet (navigateur seulement), pour les actions sans composant comme la déconnexion. */
const clients = new Set<QueryClient>();
export function registerClient(client: QueryClient): () => void {
  clients.add(client);
  return () => void clients.delete(client);
}
/** Compte lu par ce client (null : visiteur ou pas encore lu). */
export const accountOf = (client: QueryClient): string | null => client.getQueryData<{ id: string } | null>(['me'])?.id ?? null;
/** Compte ouvert dans cet onglet. */
export const currentAccount = (): string | null => [...clients].map(accountOf).find(Boolean) ?? null;
/** Même action sur chaque client de l'onglet. */
export const eachClient = (fn: (client: QueryClient) => void) => clients.forEach(fn);

/** Déconnexion : tout effacer sans rien relire ni toucher à `['me']`, la page est rechargée aussitôt. */
export const clearAllAccountData = () => clients.forEach((c) => clearAccountData(c, { refetch: false }));
