import type { Metadata } from 'next';
import { cacheLife, cacheTag } from 'next/cache';
import { serverGet } from '../api';
import { clip, imagesPartage } from './metadata';
import { SITE } from './site';

type Override = { title?: string; description?: string; ogImage?: string; noindex?: boolean };

/** Titre et description SEO par rubrique, modifiables dans l'admin (réglage seo.rubrics de l'API). */
export async function rubricOverrides(): Promise<Partial<Record<string, Override>>> {
  'use cache';
  cacheTag('seo-rubrics');
  try {
    const r = await serverGet<Partial<Record<string, Override>>>('/api/seo/rubrics');
    cacheLife('minutes');
    return r;
  } catch {
    cacheLife('seconds');
    return {};
  }
}

/**
 * Métadonnées d'une page d'accueil de rubrique : valeurs du code, remplacées par celles saisies dans l'admin,
 * description ramenée à 160 caractères, Open Graph et carte X complétés.
 */
export async function rubricMetadata(rubric: string, base: Metadata): Promise<Metadata> {
  const o = (await rubricOverrides())[rubric] ?? {};
  const title = o.title ?? (base.title as string);
  const description = clip(o.description ?? base.description ?? '', 160);
  const canonical = (base.alternates?.canonical as string | undefined) ?? `/${rubric}`;
  const images = imagesPartage(o.ogImage ? { url: o.ogImage } : null);
  return {
    ...base,
    title,
    description,
    alternates: { ...base.alternates, canonical },
    openGraph: { title, description, url: canonical, siteName: SITE.name, locale: SITE.locale, type: 'website', images },
    twitter: { card: 'summary_large_image', title, description, images: images.map((i) => i.url) },
    ...(o.noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
