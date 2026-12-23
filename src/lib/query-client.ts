import { QueryCache, QueryClient, type QueryClientConfig } from '@tanstack/react-query';
import { ApiError } from './api';

/** L'API a répondu non (session finie, accès fermé, contenu retiré), par opposition à une panne. */
export const isRefusal = (e: unknown) => e instanceof ApiError && [401, 403, 404].includes(e.status);

/**
 * Client de requêtes du site. Une donnée refusée à la relecture est effacée de la mémoire dès le premier refus : une panne
 * à la relecture suivante ne peut donc pas la réafficher, sur aucun écran (contrôle F2, E1). Une simple panne garde la donnée.
 */
export function createQueryClient(defaultOptions: QueryClientConfig['defaultOptions'] = {}) {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (isRefusal(error)) query.setState({ data: undefined, dataUpdatedAt: 0 });
      },
    }),
    defaultOptions,
  });
}
