import type { ImageVariant } from '@/lib/media/variants';
/** Blocs de page du CMS (mêmes types que l'API, src/modules/cms/cms.schema.ts). */
export type HeroBlock = {
  type: 'hero';
  eyebrow?: string;
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  image?: string;
  video?: string;
  withSearch?: boolean;
  searchLabel?: string;
  searchPlaceholder?: string;
  bullets?: string[];
  tiles?: string[];
  /** Raccourcis en pastilles sous la recherche (« Cabinets à céder »…) */
  links?: { label: string; href: string }[];
};
export type Block =
  | HeroBlock
  | { type: 'rich_text'; html: string }
  | { type: 'stats'; title?: string; items: { value: string; label: string; source?: string }[] }
  | { type: 'cards'; title?: string; items: { title: string; text?: string; href?: string; icon?: string }[] }
  | { type: 'faq'; title?: string; items: { question: string; answer: string }[] }
  | { type: 'testimonials'; items: { quote: string; author: string; role?: string }[] }
  | { type: 'cta'; title: string; text?: string; ctaLabel: string; ctaHref: string; image?: string; tone?: 'soft' | 'navy' }
  | { type: 'listings'; title?: string; text?: string; rubric: 'immo' | 'transfer'; city?: string; limit?: number; moreLabel?: string; moreHref?: string; emptyText?: string; featured?: boolean }
  | { type: 'image'; image: string; alt: string; caption?: string }
  | { type: 'partners'; title?: string; items: { name: string; logo?: string; href?: string }[] }
  | { type: 'ad_slot'; placement: string }
  | { type: 'rubric_grid'; title?: string; text?: string; items: { rubric: string; badge?: string }[] }
  | { type: 'steps'; title?: string; numbering?: 'badge' | 'label'; items: { title: string; text?: string }[] }
  | { type: 'intro'; eyebrow?: string; title: string; text?: string }
  | { type: 'notice'; label?: string; text: string }
  /** `autoplayMuted` : lecture muette en boucle quand la vidéo (de la médiathèque) est visible, sans « réduire les animations » */
  | { type: 'video'; source: 'youtube' | 'vimeo' | 'file'; url?: string; media?: string; title: string; caption?: string; autoplayMuted?: boolean }
  | { type: 'main' };

/** Média de la médiathèque tel que servi avec une page : texte alternatif, point focal (%), version, adresses. */
export type MediaInfo = {
  key: string;
  kind: 'image' | 'video';
  alt: string;
  focalX: number;
  focalY: number;
  width: number | null;
  height: number | null;
  large?: string;
  small?: string;
  /** Variantes de largeur (22/12/2026) ; vide ou absent : `large` seule. */
  variants?: ImageVariant[];
  video?: string;
  poster?: string;
  /** Sous-titres WebVTT d'une vidéo (facultatifs) */
  captions?: string;
};
export type MediaMap = Record<string, MediaInfo>;

/** Identifiant d'une vidéo YouTube ou Vimeo à partir du lien collé dans l'admin (validé par l'API). */
export function videoId(source: 'youtube' | 'vimeo', url: string): string | null {
  if (source === 'youtube') return /(?:v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{11})/.exec(url)?.[1] ?? null;
  return /vimeo\.com\/(?:video\/)?(\d{6,12})/.exec(url)?.[1] ?? null;
}

/** Texte brut d'un HTML nettoyé par l'API (JSON-LD des FAQ). */
export const plainText = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

/** Partage les blocs d'une page de rubrique autour du bloc « Contenu de la rubrique ». */
export function splitAroundMain(blocks: Block[]): { before: Block[]; after: Block[] } {
  const i = blocks.findIndex((b) => b.type === 'main');
  return i < 0 ? { before: blocks, after: [] } : { before: blocks.slice(0, i), after: blocks.slice(i + 1) };
}
