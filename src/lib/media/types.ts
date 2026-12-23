export type MediaType = 'article' | 'guide';

/** `redirectTo` : rubrique fusionnée dans une autre (#50), son ancienne adresse redirige. */
export type MediaCategory = { slug: string; name: string; description?: string | null; count?: number; redirectTo?: string };

export type ArticleCard = {
  /** Donnée d'exemple (démo) : badge « Exemple ». */
  isExample?: boolean;
  type: MediaType;
  slug: string;
  path: string;
  title: string;
  excerpt: string | null;
  cover: { large: string; small: string } | null;
  rubric: string | null;
  category: { slug: string; name: string } | null;
  tags: string[];
  featured: boolean;
  readingMinutes: number;
  publishedAt: string | null;
};

export type ArticleList = { items: ArticleCard[]; total: number; page: number; perPage: number; pages: number; /** API injoignable : repli à annoncer « momentanément indisponible » (A05-3). */ unavailable?: boolean };

export type Block =
  | { type: 'hero'; title: string; subtitle?: string; ctaLabel?: string; ctaHref?: string }
  | { type: 'rich_text'; html: string }
  | { type: 'faq'; title?: string; items: { question: string; answer: string }[] }
  | { type: 'cards'; title?: string; items: { title: string; text?: string; href?: string }[] }
  | { type: 'cta'; title: string; text?: string; ctaLabel: string; ctaHref: string }
  | { type: 'image'; image: string; imageUrl?: { large: string; small: string } | null; alt: string; caption?: string }
  | { type: string; [k: string]: unknown };

export type Article = ArticleCard & {
  /** Identifiant (suggestions croisées) et tags avec libellé. */
  id?: string;
  tagItems?: import('../tags/types').TagChip[];
  blocks: Block[];
  seo: { title?: string; description?: string; noindex?: boolean; canonical?: string };
  sources: { label: string; url: string }[];
  author: { name: string };
  faq: { question: string; answer: string }[];
  updatedAt: string;
  related: ArticleCard[];
};

export type ListFilters = { type?: MediaType | 'all'; category?: string; tag?: string; q?: string; featured?: 'true' | 'false'; page?: string; perPage?: string };
