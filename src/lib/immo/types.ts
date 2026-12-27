import type { ImageVariant } from '@/lib/media/variants';
export type ListingCard = {
  /** Donnée d'exemple (démo) : badge « Exemple ». */
  isExample?: boolean;
  id: string;
  slug: string;
  rubric: string;
  transaction: string;
  category: string;
  title: string;
  city: string;
  district: string | null;
  price: number | null;
  priceUnit: string | null;
  surfaceM2: number | null;
  featured: boolean;
  verified: boolean;
  publisher: string | null;
  publishedAt: string | null;
  photo: string | null;
  /** Variantes de largeur de la première photo (22/12/2026) ; vide ou absent : `photo` seule. */
  photoVariants?: ImageVariant[];
  photosCount: number;
  lat: number | null;
  lng: number | null;
};

/** Annonce de l'encart « À la une » (page 1 seulement, hors tri, comptée dans le total). */
export type FeaturedListingCard = ListingCard & { featuredKind: 'sponsored' | 'editorial'; promotionId: string };

export type SearchResult = { items: ListingCard[]; featured?: FeaturedListingCard[]; /** Mises en avant comptées dans `total` et absentes de `items`, à toutes les pages. Absent : API précédente. */ featuredTotal?: number; total: number; page: number; perPage: number; pages: number; /** API injoignable : repli à annoncer « momentanément indisponible » (A05-3). */ unavailable?: boolean };

export type ListingDetail = ListingCard & {
  description: string;
  details: Record<string, unknown>;
  contactMode: 'wisal' | 'direct';
  /** `variants` : champ additif du 22/12/2026 (vide ou absent pour une photo antérieure). */
  photos: { id: string; large: string; small: string; width: number; height: number; variants?: ImageVariant[] }[];
};

export type ImmoMeta = { transactions: Record<string, string>; categories: Record<string, string>; priceUnits: Record<string, string> };
