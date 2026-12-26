import { track } from './tracker';

/**
 * Marquage automatique (aucune modification des composants des rubriques) :
 * - clics sur les liens `tel:`, WhatsApp, `mailto:` → contact (canal) ; liens de partage → partage (réseau) ;
 * - attribut `data-stats="contact:formulaire"`, `data-stats="partage:copie"`… sur un bouton → même événement ;
 * - réponses réussies de l'API pour les actions du site (favori, panier, estimation, connexion) ;
 * - `data-etape="finance"` sur un lien → passage au besoin suivant ; `data-stats-form="amenagement"` sur un formulaire →
 *   commencé (première saisie), puis abandonné si la page est quittée avant un envoi réussi. Jamais ce qui est saisi.
 * La rubrique vient du contexte de la page (fiche) ou, à défaut, du premier segment de l'adresse.
 */

const RUBRIC_PATHS: Record<string, string> = {
  immo: 'immo',
  transfer: 'transfer',
  finance: 'finance',
  equip: 'equip',
  career: 'career',
  candidats: 'career',
  campus: 'campus',
  academy: 'academy',
  design: 'design',
  build: 'build',
  supply: 'supply',
  lab: 'lab',
  media: 'media',
};

export function rubricFromPath(pathname: string): string | undefined {
  return RUBRIC_PATHS[pathname.split('/')[1] ?? ''];
}

const pathOnly = () => (typeof location === 'undefined' ? undefined : location.pathname.toLowerCase().replace(/[^a-z0-9/_-]/g, '').slice(0, 160) || '/');
const rubric = () => (typeof location === 'undefined' ? undefined : rubricFromPath(location.pathname));

type Detected = { name: 'contact' | 'partage'; props: Record<string, string | undefined> };

/** Événement correspondant à un lien (null si le lien n'est ni un contact ni un partage). */
export function classifyLink(href: string): Detected | null {
  const h = href.trim();
  if (/^tel:/i.test(h)) return { name: 'contact', props: { canal: 'telephone' } };
  if (/^mailto:/i.test(h)) {
    // mailto:?subject=… (sans destinataire) = partage par e-mail ; mailto:adresse = contact
    return /^mailto:\?/i.test(h) ? { name: 'partage', props: { reseau: 'email' } } : { name: 'contact', props: { canal: 'email' } };
  }
  let u: URL;
  try {
    u = new URL(h, 'https://wisal.ma');
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\./, '');
  if (host === 'wa.me' || host === 'api.whatsapp.com' || u.protocol === 'whatsapp:') {
    // wa.me/<numéro> = contacter ; wa.me/?text=… sans numéro = partager
    const hasNumber = /\d{6,}/.test(u.pathname) || /\d{6,}/.test(u.searchParams.get('phone') ?? '');
    return hasNumber ? { name: 'contact', props: { canal: 'whatsapp' } } : { name: 'partage', props: { reseau: 'whatsapp' } };
  }
  if (host === 'facebook.com' && u.pathname.startsWith('/sharer')) return { name: 'partage', props: { reseau: 'facebook' } };
  if (host === 'linkedin.com' && u.pathname.startsWith('/sharing')) return { name: 'partage', props: { reseau: 'linkedin' } };
  if ((host === 'twitter.com' || host === 'x.com') && u.pathname.startsWith('/intent')) return { name: 'partage', props: { reseau: 'x' } };
  return null;
}

/** `data-stats="contact:formulaire"` → { name: 'contact', props: { canal: 'formulaire' } }. */
export function classifyAttribute(value: string): Detected | null {
  const [name, detail] = value.split(':');
  if (name === 'contact' && detail) return { name, props: { canal: detail } };
  if (name === 'partage' && detail) return { name, props: { reseau: detail } };
  return null;
}

/** Contacts déjà comptés sur cette page : numéro affiché puis appelé, ou lien cliqué deux fois = un seul contact. */
let counted = new Set<string>();
function trackContact(props: Record<string, string | undefined>): void {
  const key = `${props.canal}|${props.fiche}`;
  if (counted.has(key)) return;
  counted.add(key);
  track('contact', props);
}

// ---------------------------------------------------------------- Formulaires commencés, abandonnés

let started: { formulaire: string; rubrique: string | undefined; etape: number } | null = null;
const formIn = (target: EventTarget | null) => (target instanceof Element ? target.closest<HTMLElement>('form[data-stats-form]') : null);

/** Saisie ou choix dans un formulaire suivi : compté une fois ; l'étape atteinte est gardée pour un éventuel abandon. */
function onFormGesture(target: EventTarget | null, begins: boolean): void {
  const form = formIn(target);
  const formulaire = form?.dataset.statsForm;
  if (!form || !formulaire) return;
  const etape = Number(form.dataset.statsEtape ?? 1);
  if (started?.formulaire === formulaire) {
    started.etape = Math.max(started.etape, etape);
    return;
  }
  if (!begins) return;
  started = { formulaire, rubrique: rubric(), etape };
  track('formulaire_commence', { rubrique: started.rubrique, formulaire });
}

/** Page quittée (navigation ou fermeture) : un formulaire commencé et non envoyé est abandonné. */
export function formLeft(): void {
  counted = new Set();
  if (!started) return;
  const { rubrique, formulaire, etape } = started;
  started = null;
  track('formulaire_abandonne', { rubrique, formulaire, etape });
}

/** Vidéo lue avec le son, à la demande du visiteur (jamais la lecture muette automatique). */
export const trackVideo = (source: 'youtube' | 'vimeo' | 'fichier') => track('video_lue', { rubrique: rubric(), source });

function onClick(e: MouseEvent): void {
  const el = e.target instanceof Element ? e.target : null;
  if (!el) return;
  onFormGesture(el, false);
  const etape = el.closest<HTMLElement>('a[data-etape]')?.dataset.etape;
  if (etape) return track('etape_suivante', { rubrique: rubric(), vers: etape });
  const tagged = el.closest<HTMLElement>('[data-stats]');
  const link = el.closest<HTMLAnchorElement>('a[href]');
  const found = tagged ? classifyAttribute(tagged.dataset.stats ?? '') : link ? classifyLink(link.getAttribute('href') ?? '') : null;
  if (!found) return;
  const props = { rubrique: rubric(), fiche: pathOnly(), ...found.props };
  if (found.name === 'contact') trackContact(props);
  else track(found.name, props);
}
const onInput = (e: Event) => onFormGesture(e.target, true);

let installed = false;
/** Installe l'écoute des clics (une seule fois, phase de capture : avant toute navigation). */
export function installClickTracking(): () => void {
  if (installed || typeof document === 'undefined') return () => undefined;
  installed = true;
  document.addEventListener('click', onClick, { capture: true });
  for (const type of ['input', 'change']) document.addEventListener(type, onInput, { capture: true });
  window.addEventListener('pagehide', formLeft);
  return () => {
    document.removeEventListener('click', onClick, { capture: true });
    for (const type of ['input', 'change']) document.removeEventListener(type, onInput, { capture: true });
    window.removeEventListener('pagehide', formLeft);
    installed = false;
  };
}

// ---------------------------------------------------------------- Actions réussies de l'API

/** Envois de formulaires de contact / demande : [adresse, rubrique (sinon celle de la page), canal]. */
const CONTACT_FORMS: [RegExp, string | undefined, string | undefined][] = [
  [/^\/api\/immo\/listings\/[^/]+\/contact$/, 'immo', undefined],
  [/^\/api\/leads$/, undefined, undefined],
  [/^\/api\/projects$/, undefined, undefined],
  [/^\/api\/supply\/quotes$/, 'supply', undefined],
  [/^\/api\/equip\/requests$/, 'equip', undefined],
  [/^\/api\/transfer\/listings\/[^/]+\/access$/, 'transfer', undefined],
  [/^\/api\/career\/jobs\/[^/]+\/apply$/, 'career', undefined],
  [/^\/api\/academy\/(sessions\/[^/]+\/register|courses\/[^/]+\/enroll)$/, 'academy', undefined],
  [/^\/api\/lab\/orders$/, 'lab', undefined],
  [/^\/api\/finance\/requests$/, 'finance', undefined],
  [/^\/api\/chat$/, undefined, 'messagerie'],
];

let loginMethod: 'mot_de_passe' | 'code' | 'google' = 'mot_de_passe';

/**
 * Appelée par les fonctions d'appel à l'API après une réponse réussie. Les conversions (demandes, candidatures,
 * commandes, paiements, inscriptions…) sont comptées par l'API elle-même : ici, seulement les gestes du site.
 */
export function onApiSuccess(method: string, path: string, body: unknown, response: unknown): void {
  const p = path.split('?')[0] ?? '';
  const res = (response && typeof response === 'object' ? response : {}) as { step?: unknown; user?: unknown };
  const req = (body && typeof body === 'object' ? body : {}) as { qty?: unknown };
  if (/^\/api\/immo\/listings\/[^/]+\/favorite$/.test(p)) return track('favori', { rubrique: 'immo', action: method === 'DELETE' ? 'retrait' : 'ajout' });
  if (/^\/api\/supply\/wishlist\/[^/]+$/.test(p) && method !== 'GET') return track('favori', { rubrique: 'supply', action: method === 'DELETE' ? 'retrait' : 'ajout' });
  if (p === '/api/supply/cart/items' && method === 'POST') return track('ajout_panier', { rubrique: 'supply', quantite: typeof req.qty === 'number' ? req.qty : undefined });
  if (p === '/api/transfer/valuation' && method === 'POST') return track('simulation', { rubrique: 'transfer', type: 'estimation_cabinet' });
  // Numéro de l'annonceur affiché à la demande du visiteur = intention d'appeler
  if (/^\/api\/immo\/listings\/[^/]+\/phone$/.test(p)) return trackContact({ rubrique: rubric() ?? 'immo', canal: 'telephone', fiche: pathOnly() });
  if (method !== 'POST') return;
  // Formulaire de contact ou de demande envoyé (étape « contact » de l'entonnoir ; le lead lui-même est compté par l'API)
  const form = CONTACT_FORMS.find(([re]) => re.test(p));
  if (form) {
    // Envoi réussi : le formulaire commencé n'est pas un abandon
    started = null;
    return track('contact', { rubrique: form[1] ?? rubric(), canal: form[2] ?? 'formulaire', fiche: pathOnly() });
  }
  if (p === '/api/auth/login') loginMethod = 'mot_de_passe';
  if (p === '/api/auth/login/code') loginMethod = 'code';
  if (p === '/api/auth/google') loginMethod = 'google';
  // Connexion terminée : réponse sans étape supplémentaire (code, double authentification, profil à compléter)
  if (['/api/auth/login', '/api/auth/login/verify', '/api/auth/login/code/verify', '/api/auth/google'].includes(p) && !res.step) track('connexion', { methode: loginMethod });
}
