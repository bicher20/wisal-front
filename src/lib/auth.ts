import { cdescription, clabel, corder, ct, cvisible, dictArray } from '@/lib/content/current';
import { ApiError } from './api';

/** Redirection après connexion : chemin interne uniquement (jamais « //site » ni une URL externe). */
export function safeNext(v: string | null | undefined, fallback = '/espace'): string {
  if (!v || !v.startsWith('/') || v.startsWith('//') || v.startsWith('/\\')) return fallback;
  // Les navigateurs ignorent tabulations et retours à la ligne dans une URL : « /\t/evil.test » deviendrait « //evil.test »
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\\]/.test(v)) return fallback;
  // Contrôle final : résolu depuis une origine fictive, le chemin doit rester sur cette origine
  try {
    const base = 'https://wisal.invalid';
    if (new URL(v, base).origin !== base) return fallback;
  } catch {
    return fallback;
  }
  return v;
}

/** Erreurs de validation de l'API (issues Zod) → { champ: message } pour le formulaire. */
export function fieldErrors(e: unknown): Record<string, string> {
  if (!(e instanceof ApiError) || !Array.isArray(e.details)) return {};
  const out: Record<string, string> = {};
  for (const i of e.details as { path?: (string | number)[]; message?: string }[]) {
    const k = i.path?.[0];
    if (typeof k === 'string' && i.message && !out[k]) out[k] = i.message;
  }
  return out;
}

export function errorMessage(e: unknown): string {
  return e instanceof ApiError ? e.message : ct('site.commun.connexion_serveur_impossible', 'Connexion au serveur impossible. Vérifiez votre réseau et réessayez.');
}

// @dictionnaire option.type_compte (libellé, aide) et inscription.organisation.<type>
export const ACCOUNT_TYPES: { value: string; label: string; hint: string; org?: string }[] = dictArray<{ value: string; label: string; hint: string; org?: string }>([
  { value: 'practitioner', label: 'Chirurgien-dentiste', hint: 'Je cherche un local, un cabinet, du matériel ou un financement', org: 'Nom du cabinet' },
  { value: 'student', label: 'Étudiant ou jeune diplômé', hint: 'Je cherche un stage, un premier emploi ou je prépare mon installation' },
  { value: 'owner', label: 'Propriétaire', hint: 'Je loue ou vends un local' },
  { value: 'agency', label: 'Agence immobilière', hint: 'Je publie des annonces pour mes clients', org: 'Nom de l’agence' },
  { value: 'supplier', label: 'Fournisseur', hint: 'Je vends du matériel ou des consommables', org: 'Nom de la société' },
  { value: 'lab', label: 'Laboratoire de prothèse', hint: 'Je propose mes services aux cabinets', org: 'Nom du laboratoire' },
  { value: 'training_org', label: 'Organisme de formation', hint: 'Je propose des formations', org: 'Nom de l’organisme' },
  { value: 'candidate', label: 'Candidat à un emploi', hint: 'Assistant(e), secrétaire, prothésiste, hygiéniste… je cherche un poste' },
  { value: 'buyer', label: 'Repreneur', hint: 'Je veux reprendre un cabinet' },
  { value: 'advertiser', label: 'Annonceur', hint: 'Je veux communiquer auprès des dentistes', org: 'Nom de la société' },
], (t) => ({
  ...t,
  label: clabel('option.type_compte', t.value, t.label),
  hint: cdescription('option.type_compte', t.value, t.hint),
  ...(t.org ? { org: ct(`inscription.organisation.${t.value}`, t.org) } : {}),
}));

/** Types de compte proposés à l'inscription (l'équipe peut en masquer dans Libellés et listes). */
export const visibleAccountTypes = () => corder('option.type_compte', ACCOUNT_TYPES.filter((t) => cvisible('option.type_compte', t.value)), (t) => t.value);
