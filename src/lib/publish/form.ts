import { ct } from '@/lib/content/current';
import { clabel, dictArray, dictLabels } from '@/lib/content/current';
/**
 * Formulaire de publication Immo : état, étapes et règles de validation (miroir de immo.schema.ts côté API).
 * Logique pure, testée unitairement ; l'API reste la seule source de vérité.
 */


// @dictionnaire option.etapes_depot_immo
const STEPS_DEFAULT = [
  { key: 'bien', label: 'Bien' },
  { key: 'localisation', label: 'Localisation' },
  { key: 'details', label: 'Détails' },
  { key: 'photos', label: 'Photos' },
  { key: 'prix', label: 'Prix et contact' },
  { key: 'recap', label: 'Récapitulatif' },
] as const;
/** Étapes du dépôt d'annonce : libellés de la liste « option.etapes_depot_immo » (ordre et clés fixés par le code). */
export const STEPS = dictArray(STEPS_DEFAULT, (s) => ({ ...s, label: clabel('option.etapes_depot_immo', s.key, s.label) }) as (typeof STEPS_DEFAULT)[number]) as unknown as typeof STEPS_DEFAULT;
export type StepKey = (typeof STEPS_DEFAULT)[number]['key'];

/** Caractéristiques oui/non proposées (clés de immoDetailsSchema). */
// @dictionnaire option.details_immo
export const FLAGS: [string, string][] = dictArray<[string, string]>([
  ['waterAndDrainage', 'Arrivées d’eau et évacuations'],
  ['elevator', 'Ascenseur'],
  ['parking', 'Parking'],
  ['accessibility', 'Accessible PMR'],
  ['airConditioning', 'Climatisation'],
  ['streetVisibility', 'Visibilité sur rue'],
  ['professionalUseAllowed', 'Usage professionnel autorisé'],
], ([k, l]) => [k, clabel('option.details_immo', k, l)]);

export type Draft = {
  /** Au nom de qui publier (`me` ou une structure) ; vide : proposition par défaut. Sert à la création, absent du corps modifié. */
  publishAs?: string;
  transaction: string;
  category: string;
  city: string;
  district: string;
  addressPrivate: string;
  lat: number | null;
  lng: number | null;
  /** Identifiant Google du lieu choisi (seule donnée Google conservée). */
  placeId: string | null;
  /** L'annonceur a confirmé l'épingle : condition pour envoyer lat/lng à l'API. */
  locationConfirmed: boolean;
  title: string;
  description: string;
  surfaceM2: string;
  floor: string;
  roomsPossible: string;
  electricalPowerKva: string;
  flags: Record<string, boolean>;
  price: string;
  priceUnit: string;
  monthlyCharges: string;
  depositMonths: string;
  availableFrom: string;
};

export const EMPTY_DRAFT: Draft = {
  transaction: '',
  category: '',
  city: '',
  district: '',
  addressPrivate: '',
  lat: null,
  lng: null,
  placeId: null,
  locationConfirmed: false,
  title: '',
  description: '',
  surfaceM2: '',
  floor: '',
  roomsPossible: '',
  electricalPowerKva: '',
  flags: {},
  price: '',
  priceUnit: '',
  monthlyCharges: '',
  depositMonths: '',
  availableFrom: '',
};

export type Errors = Partial<Record<keyof Draft | 'photos', string>>;

const int = (v: string) => (v.trim() === '' ? undefined : Number(v.replace(/\s/g, '').replace(',', '.')));
const isInt = (v: string) => v.trim() === '' || /^-?\d+$/.test(v.replace(/\s/g, ''));

/** Unité de prix imposée ou proposée selon la transaction. */
export function defaultPriceUnit(transaction: string): string {
  if (transaction === 'sale' || transaction === 'lease_transfer') return 'total';
  if (transaction === 'part_time') return 'half_day';
  return 'month';
}

export function validateStep(step: StepKey, d: Draft, photosCount = 0): Errors {
  const e: Errors = {};
  if (step === 'bien') {
    if (!d.transaction) e.transaction = ct('site.immo.choisissez_le_type_de_transaction', 'Choisissez le type de transaction.');
    if (!d.category) e.category = ct('site.immo.choisissez_le_type_de_bien', 'Choisissez le type de bien.');
  }
  if (step === 'localisation') {
    if (d.city.trim().length < 2) e.city = ct('site.immo.indiquez_la_ville', 'Indiquez la ville.');
    if (d.district && d.district.trim().length < 2) e.district = ct('site.immo.quartier_trop_court', 'Quartier trop court.');
    if (d.addressPrivate.length > 300) e.addressPrivate = ct('site.immo.300_caracteres_maximum', '300 caractères maximum.');
    if (d.lat !== null && !d.locationConfirmed) e.lat = ct('site.immo.confirmez_la_position_sur_la_carte_ou', 'Confirmez la position sur la carte, ou retirez le repère.');
  }
  if (step === 'details') {
    if (d.title.trim().length < 10) e.title = ct('site.immo.titre_trop_court_10_caracteres_min', 'Titre trop court (10 caractères min.).');
    else if (d.title.trim().length > 120) e.title = ct('site.immo.120_caracteres_maximum', '120 caractères maximum.');
    if (d.description.trim().length < 50) e.description = ct('site.immo.decrivez_le_bien_en_50_caracteres', 'Décrivez le bien en 50 caractères minimum.');
    else if (d.description.trim().length > 6000) e.description = ct('site.immo.6_000_caracteres_maximum', '6 000 caractères maximum.');
    const s = int(d.surfaceM2);
    if (s === undefined || !isInt(d.surfaceM2) || s < 5 || s > 100_000) e.surfaceM2 = ct('site.immo.surface_entre_5_et_100_000_m', 'Surface entre 5 et 100 000 m².');
    const f = int(d.floor);
    if (!isInt(d.floor) || (f !== undefined && (f < -2 || f > 60))) e.floor = ct('site.immo.etage_entre_2_et_60', 'Étage entre -2 et 60.');
    const r = int(d.roomsPossible);
    if (!isInt(d.roomsPossible) || (r !== undefined && (r < 1 || r > 30))) e.roomsPossible = ct('site.immo.entre_1_et_30_salles', 'Entre 1 et 30 salles.');
    const k = int(d.electricalPowerKva);
    if (k !== undefined && (Number.isNaN(k) || k < 1 || k > 500)) e.electricalPowerKva = ct('site.immo.entre_1_et_500_kva', 'Entre 1 et 500 kVA.');
  }
  if (step === 'photos' && photosCount < 1) e.photos = ct('site.immo.ajoutez_au_moins_une_photo', 'Ajoutez au moins une photo.');
  if (step === 'prix') {
    const p = int(d.price);
    if (!isInt(d.price) || (p !== undefined && (p < 0 || p > 10_000_000_000))) e.price = ct('site.immo.prix_invalide_nombre_entier_en_mad', 'Prix invalide (nombre entier en MAD).');
    if (p !== undefined && !d.priceUnit) e.priceUnit = ct('site.immo.precisez_l_unite_du_prix', 'Précisez l’unité du prix.');
    if (d.transaction === 'sale' && d.priceUnit && d.priceUnit !== 'total') e.priceUnit = ct('site.immo.une_vente_s_affiche_en_prix_total', 'Une vente s’affiche en prix total.');
    const c = int(d.monthlyCharges);
    if (!isInt(d.monthlyCharges) || (c !== undefined && (c < 0 || c > 1_000_000))) e.monthlyCharges = ct('site.immo.charges_invalides', 'Charges invalides.');
    const dep = int(d.depositMonths);
    if (!isInt(d.depositMonths) || (dep !== undefined && (dep < 0 || dep > 24))) e.depositMonths = ct('site.immo.entre_0_et_24_mois', 'Entre 0 et 24 mois.');
    if (d.availableFrom && !/^\d{4}-\d{2}-\d{2}$/.test(d.availableFrom)) e.availableFrom = ct('site.immo.date_invalide', 'Date invalide.');
  }
  return e;
}

/** Les champs obligatoires pour créer le brouillon côté API (étapes 1 à 3). */
export function canCreate(d: Draft): boolean {
  return (['bien', 'localisation', 'details'] as StepKey[]).every((s) => Object.keys(validateStep(s, d)).length === 0);
}

/**
 * Corps envoyé à l'API (création complète ou modification). Champs vides omis ; avec `saved` (dernière version enregistrée),
 * un champ qui avait une valeur et qui vient d'être vidé part à null, sinon l'ancienne valeur resterait publiée (A01-16).
 */
export function toPayload(d: Draft, opts: { includeCoords: boolean; saved?: Draft | null | undefined }): Record<string, unknown> {
  const saved = opts.saved;
  const cleared = (k: keyof Draft) => !!saved && String(saved[k] ?? '').trim() !== '' && String(d[k] ?? '').trim() === '';
  const details: Record<string, unknown> = { dentalSuitable: true };
  for (const [k] of FLAGS) if (d.flags[k] !== undefined) details[k] = d.flags[k];
  const num = (v: string) => int(v);
  for (const [k, v] of [
    ['floor', d.floor],
    ['roomsPossible', d.roomsPossible],
    ['electricalPowerKva', d.electricalPowerKva],
    ['monthlyCharges', d.monthlyCharges],
    ['depositMonths', d.depositMonths],
  ] as const) {
    const n = num(v);
    if (n !== undefined && !Number.isNaN(n)) details[k] = n;
    else if (cleared(k)) details[k] = null;
  }
  if (d.availableFrom) details.availableFrom = d.availableFrom;
  else if (cleared('availableFrom')) details.availableFrom = null;
  const out: Record<string, unknown> = {
    transaction: d.transaction,
    category: d.category,
    title: d.title.trim(),
    description: d.description.trim(),
    city: d.city.trim(),
    surfaceM2: num(d.surfaceM2),
    details,
  };
  if (d.district.trim()) out.district = d.district.trim();
  else if (cleared('district')) out.district = null;
  if (d.addressPrivate.trim() || cleared('addressPrivate')) out.addressPrivate = d.addressPrivate.trim();
  const price = num(d.price);
  if (price !== undefined) {
    out.price = price;
    out.priceUnit = d.priceUnit || defaultPriceUnit(d.transaction);
  } else if (cleared('price')) {
    out.price = null;
    out.priceUnit = null;
  }
  // Coordonnées envoyées uniquement après « Confirmer la position » (l'API refuse sinon)
  if (opts.includeCoords && d.locationConfirmed && d.lat !== null && d.lng !== null) {
    out.lat = Math.round(d.lat * 1e6) / 1e6;
    out.lng = Math.round(d.lng * 1e6) / 1e6;
    out.locationConfirmed = true;
    if (d.placeId) out.placeId = d.placeId;
  } else if (cleared('lat')) {
    // Repère retiré de la carte
    out.lat = null;
    out.lng = null;
  }
  return out;
}

/** Champs que l'API contrôle ou enregistre ensemble : l'un ne part pas sans les autres. */
const SENT_TOGETHER = [['transaction', 'price', 'priceUnit'], ['lat', 'lng', 'locationConfirmed', 'placeId']];

/**
 * Corps d'une modification réduit à ce qui diffère de la dernière version lue, caractéristique par caractéristique : ce que
 * l'équipe corrige pendant que la page est ouverte n'est pas remis à son ancienne valeur (V2, V6).
 */
export function onlyChanged(body: Record<string, unknown>, before: Record<string, unknown>): Record<string, unknown> {
  type Obj = Record<string, unknown>;
  const differs = (a: Obj, b: Obj, k: string) => JSON.stringify(a[k]) !== JSON.stringify(b[k]);
  const out: Obj = {};
  for (const k of Object.keys(body)) {
    if (k === 'details') {
      const [now, was] = [body.details as Obj, (before.details ?? {}) as Obj];
      const details = Object.fromEntries(Object.entries(now).filter(([d]) => differs(now, was, d)));
      if (Object.keys(details).length) out.details = details;
    } else if ((SENT_TOGETHER.find((g) => g.includes(k)) ?? [k]).some((x) => x in body && differs(body, before, x))) out[k] = body[k];
  }
  return out;
}

/** Brouillon depuis une annonce existante (GET /api/immo/listings/:slug en tant qu'annonceur). */
export function fromListing(l: {
  transaction: string;
  category: string;
  city: string;
  district: string | null;
  addressPrivate?: string | null;
  lat: number | null;
  lng: number | null;
  placeId?: string | null;
  title: string;
  description: string;
  surfaceM2: number | null;
  price: number | null;
  priceUnit: string | null;
  details: Record<string, unknown>;
}): Draft {
  const s = (v: unknown) => (typeof v === 'number' ? String(v) : '');
  const flags: Record<string, boolean> = {};
  for (const [k] of FLAGS) if (typeof l.details[k] === 'boolean') flags[k] = l.details[k] as boolean;
  return {
    transaction: l.transaction,
    category: l.category,
    city: l.city,
    district: l.district ?? '',
    addressPrivate: l.addressPrivate ?? '',
    lat: l.lat,
    lng: l.lng,
    placeId: l.placeId ?? null,
    // Position déjà enregistrée : elle a été confirmée (ou reprise de l'ancien formulaire)
    locationConfirmed: l.lat !== null,
    title: l.title,
    description: l.description,
    surfaceM2: s(l.surfaceM2),
    floor: s(l.details.floor),
    roomsPossible: s(l.details.roomsPossible),
    electricalPowerKva: s(l.details.electricalPowerKva),
    flags,
    price: s(l.price),
    priceUnit: l.priceUnit ?? '',
    monthlyCharges: s(l.details.monthlyCharges),
    depositMonths: s(l.details.depositMonths),
    availableFrom: typeof l.details.availableFrom === 'string' ? l.details.availableFrom : '',
  };
}

/** Champ de l'API (issue Zod) → étape du formulaire, pour y renvoyer l'utilisateur. */
export function stepForField(field: string): StepKey {
  if (['transaction', 'category'].includes(field)) return 'bien';
  if (['city', 'district', 'addressPrivate', 'lat', 'lng', 'placeId', 'locationConfirmed'].includes(field)) return 'localisation';
  if (['price', 'priceUnit'].includes(field)) return 'prix';
  return 'details';
}

export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
export const PHOTO_MAX_BYTES = 10 * 1024 * 1024;
export const PHOTO_MAX_COUNT = 20;

/** Contrôle côté navigateur avant envoi (le serveur revérifie le contenu réel). */
export function checkPhoto(f: { type: string; size: number; name: string }): string | null {
  if (!PHOTO_TYPES.includes(f.type)) return ct('site.immo.name_format_non_accepte_jpeg_png_webp_ou', '{name} : format non accepté (JPEG, PNG, WebP ou AVIF).', { name: f.name });
  if (f.size > PHOTO_MAX_BYTES) return ct('site.immo.name_image_trop_lourde_10_mo_maximum', '{name} : image trop lourde (10 Mo maximum).', { name: f.name });
  return null;
}

// @dictionnaire statut.annonce
export const STATUS: Record<string, { label: string; tone: string; hint: string }> = dictLabels('statut.annonce', {
  draft: { label: 'Brouillon', tone: 'bg-page text-subtle', hint: 'Terminez l’annonce et envoyez-la en vérification.' },
  pending_review: { label: 'En modération', tone: 'bg-brand-soft text-brand-ink', hint: 'L’équipe Wisal vérifie l’annonce, en général sous 24 heures ouvrées.' },
  published: { label: 'Publiée', tone: 'bg-ok-soft text-ok', hint: 'Visible par tous.' },
  rejected: { label: 'À corriger', tone: 'bg-danger/10 text-danger', hint: 'Corrigez l’annonce puis renvoyez-la.' },
  expired: { label: 'Expirée', tone: 'bg-page text-subtle-2', hint: 'Prolongez-la pour la remettre en ligne.' },
  archived: { label: 'Archivée', tone: 'bg-page text-subtle-2', hint: 'Retirée du site.' },
});
