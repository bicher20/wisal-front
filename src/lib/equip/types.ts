export type Condition = 'new' | 'demo' | 'refurbished' | 'used';
export type PriceMode = 'shown' | 'from' | 'quote';

export type ProductCard = {
  /** Donnée d'exemple (démo) : badge « Exemple ». */
  isExample?: boolean;
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  model: string | null;
  condition: Condition;
  priceMode: PriceMode;
  price: number | null;
  sellerType: 'wisal' | 'practitioner';
  verifiedByWisal: boolean;
  featured: boolean;
  photo: string | null;
  /** Libellé de l'état fourni par l'API (repli : CONDITION_LABEL). */
  conditionLabel?: string;
  /** Catégorie du produit (comparateur limité à une même catégorie). */
  category?: { slug: string; name: string } | null;
};

export type ProductDetail = ProductCard & {
  description: string;
  specs: Record<string, string>;
  warrantyMonths: number | null;
  services: string[];
  photos: { id: string; large: string; small: string; width?: number; height?: number }[];
  breadcrumb: { slug: string; name: string }[];
  related: ProductCard[];
};

export type Category = { id: string; slug: string; name: string; description: string | null; parentId: string | null; children: Category[] };

export type EquipMeta = {
  conditions: Record<Condition, string>;
  priceModes: Record<PriceMode, string>;
  services: Record<string, string>;
  categories: Category[];
};

export type CatalogResult = { items: ProductCard[]; total: number; page: number; perPage: number; pages: number; brands: string[]; /** API injoignable : repli à annoncer « momentanément indisponible » (A05-3). */ unavailable?: boolean };

export type CompareResult = { products: { id: string; slug: string; name: string }[]; rows: { key: string; label?: string; values: string[]; differs: boolean }[] };
