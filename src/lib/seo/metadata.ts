import type { Metadata } from 'next';
import { SITE } from './site';

/** Image de partage par défaut (src/app/opengraph-image.png). Une page qui écrit son propre `openGraph` perd celle de la racine : la redonner. */
export const IMAGE_PARTAGE = { url: '/opengraph-image.png', width: 1200, height: 630 };
/** Première photo d'une fiche, sinon l'image par défaut. */
export const imagesPartage = (photo?: { url: string; width?: number; height?: number } | null) => [photo ?? IMAGE_PARTAGE];

type PageSeo = {
  title: string;
  description: string;
  /** Chemin canonique relatif (« /immo/ville/fes ») : résolu par metadataBase. */
  path: string;
  image?: string | null;
  noindex?: boolean;
  type?: 'website' | 'article';
  /** Versions linguistiques : { fr: '/mentions-legales', ar: '/ar/mentions-legales' }. */
  languages?: Record<string, string>;
  publishedTime?: string | null;
  modifiedTime?: string | null;
};

/** Longueurs conseillées (affichage Google) : titre ≤ 60 caractères, description 70 à 160. */
export const clip = (s: string, max: number) => {
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length <= max ? t : `${t.slice(0, max - 1).replace(/[\s,;:.–-]+\S*$/, '')}…`;
};

/**
 * Métadonnées complètes d'une page : titre, description, canonical, Open Graph, carte X et robots.
 * Toute page indexable doit passer par ici (vérifié par le script d'exploration des portes SEO).
 */
export function pageMetadata(p: PageSeo): Metadata {
  const description = clip(p.description, 160);
  const images = imagesPartage(p.image ? { url: p.image } : null);
  return {
    title: p.title,
    description,
    alternates: { canonical: p.path, ...(p.languages ? { languages: p.languages } : {}) },
    openGraph: {
      title: p.title,
      description,
      url: p.path,
      siteName: SITE.name,
      locale: SITE.locale,
      type: p.type ?? 'website',
      images,
      ...(p.publishedTime ? { publishedTime: p.publishedTime } : {}),
      ...(p.modifiedTime ? { modifiedTime: p.modifiedTime } : {}),
    },
    twitter: { card: 'summary_large_image', title: p.title, description, images: images.map((i) => i.url) },
    ...(p.noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
