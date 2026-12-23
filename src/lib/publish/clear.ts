import { ApiError, clientFetch } from '../api';

type Body = Record<string, unknown>;

/** Chemins envoyés à null : « district », « details.floor »… */
const nullPaths = (body: Body) =>
  Object.entries(body).flatMap(([k, v]) => (v === null ? [k] : k === 'details' && v ? Object.entries(v as Body).filter(([, x]) => x === null).map(([d]) => `details.${d}`) : []));

const without = (body: Body, paths: string[]): Body => {
  const keep = (prefix: string, o: Body) => Object.fromEntries(Object.entries(o).filter(([k]) => !paths.includes(prefix + k)));
  const out = keep('', body);
  return out.details ? { ...out, details: keep('details.', out.details as Body) } : out;
};

/**
 * Modification d'une annonce où un champ vidé est envoyé à null, « efface cette valeur » (A01-16). Une API plus ancienne
 * refuse null : le reste est alors enregistré, et `refused` donne les champs dont l'ancienne valeur est restée, à
 * annoncer à l'écran. Ne jamais les taire : un cédant croirait son quartier retiré.
 */
export async function patchClearing<T>(path: string, body: Body): Promise<{ result: T; refused: string[] }> {
  try {
    return { result: await clientFetch<T>(path, { method: 'PATCH', body }), refused: [] };
  } catch (e) {
    const sent = nullPaths(body);
    if (!(e instanceof ApiError) || e.status !== 400 || !sent.length) throw e;
    const issues = (Array.isArray(e.details) ? (e.details as { path?: (string | number)[] }[]) : []).map((i) => (i.path ?? []).join('.'));
    const named = sent.filter((p) => issues.includes(p));
    const refused = named.length ? named : sent;
    return { result: await clientFetch<T>(path, { method: 'PATCH', body: without(body, refused) }), refused };
  }
}
