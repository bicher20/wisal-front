import { env } from '../env';

export type SuggestRubric = 'immo' | 'transfer';
export type Suggestions = {
  items: { rubric: SuggestRubric; slug: string; title: string; city: string }[];
  cities: { name: string; count: number }[];
};

export const SUGGEST_MIN_LENGTH = 2;
const EMPTY: Suggestions = { items: [], cities: [] };

/**
 * Suggestions pendant la saisie (GET /api/search/suggest, recherche L8) : titres d'annonces publiées et villes proches.
 * Une erreur réseau, une limite de débit ou une saisie trop courte donnent une liste vide : la recherche reste utilisable.
 */
export async function fetchSuggestions(q: string, rubric: SuggestRubric, signal?: AbortSignal): Promise<Suggestions> {
  const text = q.trim();
  if (text.length < SUGGEST_MIN_LENGTH) return EMPTY;
  const url = new URL('/api/search/suggest', env.NEXT_PUBLIC_API_URL);
  url.searchParams.set('q', text.slice(0, 60));
  url.searchParams.set('rubric', rubric);
  try {
    const res = await fetch(url, { signal, headers: { Accept: 'application/json' } });
    if (!res.ok) return EMPTY;
    const body = (await res.json()) as Partial<Suggestions>;
    return { items: body.items ?? [], cities: body.cities ?? [] };
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    return EMPTY;
  }
}
