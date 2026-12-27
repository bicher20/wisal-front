import { cdescription, clabel, corder, ct, cvisible, dictArray } from '@/lib/content/current';
import { ApiError } from './api';
import { PROJECT_PATH } from './rubrics';

/**
 * Page d'arrivée après l'inscription quand aucune page de retour n'est demandée : la première étape du profil choisi.
 * `hasOrg` faux : le nom de la structure est resté vide (praticien sans cabinet) ; il commence par son projet.
 */
export function landingFor(type: string, hasOrg = true): string {
  if (type === 'buyer' || (type === 'practitioner' && !hasOrg)) return PROJECT_PATH;
  // Propriétaire : il s'inscrit pour louer ou vendre un local
  if (type === 'owner') return '/immo/publier';
  if (type === 'candidate' || type === 'student') return '/espace/career/profil';
  // parcours-24 : architecte / entreprise de travaux → création du profil professionnel Aménagement / Travaux
  if (type === 'designbuild_pro') return '/espace/pro';
  return '/espace';
}

/**
 * Le chemin reste-t-il sur le site une fois lu par un navigateur ? Barres inverses, tabulations et retours à la ligne sont
 * refusés (ignorés ou convertis en « / » dans une URL), comme un chemin qui se résout en « //hôte » (« /.//hôte »).
 */
function staysOnSite(path: string): boolean {
  if (!path.startsWith('/') || /[\u0000-\u001f\u007f\\]/.test(path)) return false;
  try {
    const base = 'https://wisal.invalid';
    const url = new URL(path, base);
    return url.origin === base && !url.pathname.startsWith('//');
  } catch {
    return false;
  }
}

/**
 * Adresse de retour venue de l'URL (`suite`) : chemin du site uniquement, sinon `fallback`. Le chemin est aussi contrôlé
 * décodé, autant de fois qu'il est encodé (« /%2F%2Fhôte ») ; les paramètres, eux, peuvent contenir n'importe quelle adresse.
 */
export function safeNext(v: string | null | undefined, fallback = '/espace'): string {
  if (!v || !staysOnSite(v)) return fallback;
  let path = v.split(/[?#]/)[0]!;
  try {
    decodeURIComponent(path);
  } catch {
    return fallback;
  }
  for (let i = 0; i < 5; i++) {
    // Seuls les caractères ordinaires comptent ici ; un « % » écrit pour lui-même (« 100%25 ») n'est pas une erreur
    const decoded = path.replace(/%([0-7][0-9a-f])/gi, (_, h: string) => String.fromCharCode(parseInt(h, 16)));
    if (decoded === path) return v;
    if (!staysOnSite(decoded)) return fallback;
    path = decoded;
  }
  return fallback;
}

/** Écrans d'entrée : y renvoyer une personne connectée la ferait tourner en rond. */
const ENTRY = /^\/(connexion|inscription|mot-de-passe-oublie)(\/|$)/;

/**
 * Page d'une personne connectée : celle qu'elle demandait (`suite`, contrôlée par safeNext), sinon son espace ; un candidat ou un étudiant
 * arrive dans son espace emploi. Jamais une page de connexion.
 */
export function homeFor(accountType: string | undefined, suite?: string | null): string {
  const home = accountType === 'candidate' || accountType === 'student' ? '/espace/career' : '/espace';
  const next = safeNext(suite, home);
  return ENTRY.test(new URL(next, 'https://wisal.invalid').pathname) ? home : next;
}

/**
 * Erreurs de validation de l'API (issues Zod : `details[i].path`, `details[i].message`) → { champ: message } pour le
 * formulaire (parcours-09). Le champ est le dernier segment du chemin (`details.salaryMax` → `salaryMax`), le chemin
 * complet et le premier segment restent aussi disponibles ; une erreur sans chemin (règle croisée) n'est rattachée à aucun champ.
 */
export function fieldErrors(e: unknown): Record<string, string> {
  if (!(e instanceof ApiError) || !Array.isArray(e.details)) return {};
  const out: Record<string, string> = {};
  for (const i of e.details as { path?: (string | number)[]; message?: string }[]) {
    if (!i.message || !Array.isArray(i.path)) continue;
    const names = i.path.filter((p): p is string => typeof p === 'string');
    if (!names.length) continue;
    for (const k of [names.join('.'), names[names.length - 1]!, names[0]!]) if (!out[k]) out[k] = i.message;
  }
  return out;
}

/**
 * Message d'erreur à afficher (toast, bandeau). Pour une erreur de validation, le premier message précis de l'API
 * plutôt que « Données invalides. », pour que l'utilisateur sache quoi corriger même si le champ n'est pas visible.
 */
export function errorMessage(e: unknown): string {
  if (!(e instanceof ApiError)) return ct('site.commun.connexion_serveur_impossible', 'Connexion au serveur impossible. Vérifiez votre réseau et réessayez.');
  // Ancienne réponse générique « Données invalides. » : premier message précis à la place (l'API corrigée les détaille déjà)
  const generic = e.code === 'VALIDATION_ERROR' && /^Données invalides\.?$/.test(e.message.trim());
  const first = generic && Array.isArray(e.details) ? (e.details as { message?: string }[]).find((i) => i.message)?.message : undefined;
  return first ? ct('site.commun.verifiez_le_formulaire', 'Vérifiez le formulaire : {message}', { message: first }) : e.message;
}

/** Un dentiste qui prépare son installation n'a pas encore de cabinet : il l'ajoute plus tard (Mon espace > Équipe). */
export const orgOptional = (type: string) => type === 'practitioner';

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
  { value: 'designbuild_pro', label: 'Architecte / entreprise de travaux', hint: 'Je conçois ou réalise des cabinets dentaires' },
  { value: 'advertiser', label: 'Annonceur', hint: 'Je veux communiquer auprès des dentistes', org: 'Nom de la société' },
], (t) => ({
  ...t,
  label: clabel('option.type_compte', t.value, t.label),
  hint: cdescription('option.type_compte', t.value, t.hint),
  ...(t.org ? { org: ct(`inscription.organisation.${t.value}`, t.org) } : {}),
}));

/** Types de compte proposés à l'inscription (l'équipe peut en masquer dans Libellés et listes). */
export const visibleAccountTypes = () => corder('option.type_compte', ACCOUNT_TYPES.filter((t) => cvisible('option.type_compte', t.value)), (t) => t.value);
