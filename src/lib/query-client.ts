import { QueryCache, QueryClient, type QueryClientConfig } from '@tanstack/react-query';
import { watchAccount } from './account-data';
import { ApiError } from './api';

/** L'API a répondu non (session finie, accès fermé, contenu retiré), par opposition à une panne. */
export const isRefusal = (e: unknown) => e instanceof ApiError && [401, 403, 404].includes(e.status);

/**
 * Relecture automatique toutes les `ms`, arrêtée après un refus : la donnée étant effacée, l'écran repasserait sans fin par
 * son squelette avant de réafficher le même message (contrôle F2, N1). Une panne continue d'être relue.
 */
export const pollUnlessRefused = (ms: number) => (query: { state: { error: unknown } }) => (isRefusal(query.state.error) ? (false as const) : ms);

/**
 * Client de requêtes du site. Une donnée refusée à la relecture est effacée de la mémoire dès le premier refus : une panne
 * à la relecture suivante ne peut donc pas la réafficher, sur aucun écran (contrôle F2, E1). Une simple panne garde la donnée.
 * Les données d'un compte sont effacées dès qu'il change (watchAccount).
 * Hors ligne, une écriture échoue tout de suite, avec son message. Par défaut elle attendait en silence, bouton occupé, puis partait toute
 * seule au retour du réseau, même si la personne avait renoncé ou recommencé ailleurs.
 */
export function createQueryClient(defaultOptions: QueryClientConfig['defaultOptions'] = {}) {
  const client = new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (isRefusal(error)) query.setState({ data: undefined, dataUpdatedAt: 0 });
      },
    }),
    defaultOptions: { ...defaultOptions, mutations: { networkMode: 'always', ...defaultOptions?.mutations } },
  });
  watchAccount(client);
  return client;
}
