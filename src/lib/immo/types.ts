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
  photosCount: number;
  lat: number | null;
  lng: number | null;
};

/** Annonce de l'encart « À la une » (page 1 seulement, hors tri et hors total). */
export type FeaturedListingCard = ListingCard & { featuredKind: 'sponsored' | 'editorial'; promotionId: string };

export type SearchResult = { items: ListingCard[]; featured?: FeaturedListingCard[]; total: number; page: number; perPage: number; pages: number };

export type ListingDetail = ListingCard & {
  description: string;
  details: Record<string, unknown>;
  contactMode: 'wisal' | 'direct';
  photos: { id: string; large: string; small: string; width: number; height: number }[];
};

export type ImmoMeta = { transactions: Record<string, string>; categories: Record<string, string>; priceUnits: Record<string, string> };
