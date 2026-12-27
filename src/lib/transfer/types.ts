import type { ImageVariant } from '@/lib/media/variants';
import type { ListingCard } from '../immo/types';

/** Fiche de cession : mêmes champs publics qu'une annonce, toujours anonyme (pas de structure, pas de position). */
export type TransferCard = ListingCard & {
  /** Chiffres clés non identifiants (tranche de CA, fauteuils, ancienneté). */
  keyFigures?: { revenueRange: string | null; chairs: number | null; yearsActive: number | null };
};

/** Demande d'accès au dossier du repreneur connecté (espace personnel). */
export type MyAccessRequest = { id: string; listingId: string; listingSlug: string; listingTitle: string; status: 'requested' | 'prequalified' | 'approved' | 'declined'; ndaVersion: string; createdAt: string; /** Accès accordé, dossier fermé tant que la cession n'est pas en ligne. Absent : API précédente. */ suspended?: boolean; /** Accord en vigueur pour que le cédant lise nom et message ; null : demande anonyme ; absent : API précédente. */ shareConsentAt?: string | null };

export type TransferDetails = {
  revenueRange?: string;
  profitRange?: string;
  chairs?: number;
  staffCount?: number;
  yearsActive?: number;
  premises?: 'lease' | 'owned';
  activePatientsRange?: string;
  equipmentSummary?: string;
  timeline?: string;
  accompanimentMonths?: number;
  priceVisible?: boolean;
  budgetMax?: number;
};

export type TransferDetail = TransferCard & {
  description: string;
  details: TransferDetails;
  /** `variants` : champ additif du 22/12/2026 (vide ou absent pour une photo antérieure). */
  photos: { id: string; large: string; small: string; width: number; height: number; variants?: ImageVariant[] }[];
};

export type FeaturedTransferCard = TransferCard & { featuredKind: 'sponsored' | 'editorial'; promotionId: string };
export type TransferSearch = { items: TransferCard[]; featured?: FeaturedTransferCard[]; /** Voir SearchResult (lib/immo/types.ts). */ featuredTotal?: number; total: number; page: number; perPage: number; pages: number; /** API injoignable : repli à annoncer « momentanément indisponible » (A05-3). */ unavailable?: boolean };

export type TransferMeta = {
  transactions: Record<string, string>;
  practiceTypes: Record<string, string>;
  revenueRanges: Record<string, string>;
};

export type Nda = { version: string; text: string };

export type Valuation = {
  goodwill: { low: number; high: number };
  equipment: number;
  total: { low: number; high: number };
  premisesNote: string | null;
  disclaimer: string;
};

export type DataRoom = {
  role: 'editor' | 'viewer';
  items: { id: string; filename: string; sizeBytes: number; mime: string; createdAt: string }[];
  accessLog?: unknown[];
  /** Motif de la cession : montré ici seulement, jamais sur la fiche ni dans les listes (24/12/2026). */
  saleReason?: string | null;
};

/** Repreneur accepté, mais dossier fermé tant que la cession n'est pas de nouveau en ligne (403 `ROOM_SUSPENDED`). */
export const isRoomSuspended = (e: unknown) => (e as { code?: string } | null)?.code === 'ROOM_SUSPENDED';
