import { ApiError } from '../api';
import { estVraiePhoto, type Origine } from '../media/origine';
import type { Errors } from './form';

type MonImage = { id: string; large: string; small: string; width: number; height: number; origine?: Origine };

/** Fiche du titulaire : ses images au complet, pour les ranger ou les retirer. */
export const avecToutesLesImages = <T extends { photos: MonImage[]; photoItems?: MonImage[] }>(l: T): T => ({ ...l, photos: l.photoItems ?? l.photos });
/** Nombre de vraies photos : il en faut une pour publier. */
export const vraies = (l: { photos: MonImage[] } | null | undefined): number => l?.photos.filter(estVraiePhoto).length ?? 0;

export type OwnListing = {
  /** Annonce au nom d'une structure vérifiée par l'équipe : publiée sans attendre. */
  verified?: boolean;
  id: string;
  slug: string;
  status: string;
  rejectionReason?: string | null;
  transaction: string;
  category: string;
  title: string;
  description: string;
  city: string;
  district: string | null;
  addressPrivate?: string | null;
  lat: number | null;
  lng: number | null;
  price: number | null;
  priceUnit: string | null;
  surfaceM2: number | null;
  details: Record<string, unknown>;
  contactMode: 'wisal' | 'direct';
  photos: MonImage[];
  /** Toutes mes images avec leur origine ; `photos` ne contient que les vraies photos. Absent : API précédente. */
  photoItems?: MonImage[];
  expiresAt?: string | null;
};

export type MyListing = {
  id: string;
  slug: string;
  title: string;
  city: string;
  district: string | null;
  price: number | null;
  priceUnit: string | null;
  surfaceM2: number | null;
  photo: string | null;
  photosCount: number;
  status: string;
  rejectionReason: string | null;
  viewsCount: number;
  contactsCount: number;
  expiresAt: string | null;
  publishedAt: string | null;
};

const DETAIL_FIELDS: Record<string, keyof Errors> = { floor: 'floor', roomsPossible: 'roomsPossible', electricalPowerKva: 'electricalPowerKva', monthlyCharges: 'monthlyCharges', depositMonths: 'depositMonths', availableFrom: 'availableFrom' };

/** Erreurs de validation de l'API (issues Zod, y compris details.*) → champs du formulaire. */
export function apiFieldErrors(e: unknown): Errors {
  if (!(e instanceof ApiError) || !Array.isArray(e.details)) return {};
  const out: Errors = {};
  for (const i of e.details as { path?: (string | number)[]; message?: string }[]) {
    const path = i.path ?? [];
    const key = (path[0] === 'details' ? DETAIL_FIELDS[String(path[1])] : (path[0] as keyof Errors)) ?? undefined;
    if (key && i.message && !out[key]) out[key] = i.message;
  }
  return out;
}

export const PUBLISHER_TYPES = new Set(['practitioner', 'agency', 'owner']);
