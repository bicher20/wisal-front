/**
 * Ordre des lectures et des gestes (A19, Q1). Une lecture ne dit l'état d'un geste que si elle a COMMENCÉ après sa fin : une
 * réponse partie avant, même arrivée plus tard, montre l'ancien état. Compteur commun à l'onglet, sans rapport avec l'heure.
 */
let clock = 0;
const startedAt = new WeakMap<object, number>();

/** Instant présent, à comparer aux débuts de lecture. */
export const tick = () => ++clock;

/** Lecture dont le début est retenu avec la donnée rendue. Avec React Query : `structuralSharing: false`, sinon l'objet change. */
export async function readInOrder<T extends object>(read: () => Promise<T>): Promise<T> {
  const start = tick();
  const data = await read();
  startedAt.set(data, start);
  return data;
}

/** Début de la lecture qui a rendu cette donnée. */
export const readStart = (data: object): number => startedAt.get(data) ?? 0;

/** Donnée corrigée sur place, sans nouvelle lecture : elle garde le rang de l'ancienne. */
export function sameReading<T extends object>(from: object, data: T): T {
  startedAt.set(data, readStart(from));
  return data;
}
