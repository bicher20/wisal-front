import { cacheLife, cacheTag } from 'next/cache';
import { ApiError, isApiUnavailable, serverGet } from '../api';

/** Textes légaux servis par le CMS, mêmes adresses en français (racine) et en arabe (/ar/…). */
export const LEGAL_SLUGS = ['mentions-legales', 'confidentialite', 'conditions', 'cookies', 'cgv'] as const;
export type LegalSlug = (typeof LEGAL_SLUGS)[number];
export type LegalLocale = 'fr' | 'ar';

export const isLegalSlug = (s: string): s is LegalSlug => (LEGAL_SLUGS as readonly string[]).includes(s);

/** Titre de secours (page non publiée) et libellé du lien dans chaque langue. */
export const LEGAL_TITLES: Record<LegalSlug, Record<LegalLocale, string>> = {
  'mentions-legales': { fr: 'Mentions légales', ar: 'البيانات القانونية' },
  confidentialite: { fr: 'Politique de confidentialité', ar: 'سياسة الخصوصية' },
  conditions: { fr: "Conditions générales d'utilisation", ar: 'الشروط العامة للاستخدام' },
  cookies: { fr: 'Politique cookies', ar: 'سياسة ملفات تعريف الارتباط' },
  cgv: { fr: 'Conditions générales de vente', ar: 'الشروط العامة للبيع' },
};

export const legalPath = (slug: LegalSlug, locale: LegalLocale) => (locale === 'ar' ? `/ar/${slug}` : `/${slug}`);

export type LegalBlock = { type: 'rich_text'; html: string } | { type: string; [k: string]: unknown };
export type LegalPage = {
  slug: string;
  locale: LegalLocale;
  title: string;
  excerpt: string | null;
  blocks: LegalBlock[];
  seo: { title?: string; description?: string; noindex?: boolean };
  publishedAt: string | null;
  updatedAt: string;
  version: number;
  availableLocales: string[];
};

/**
 * Texte légal publié dans la langue demandée, ou null s'il n'est pas (encore) publié.
 * Pas de repli vers une autre langue : un texte juridique ne doit pas être remplacé silencieusement.
 * Mis en cache quelques minutes ; si l'API est injoignable, null pendant quelques secondes seulement.
 */
export async function getLegalPage(slug: LegalSlug, locale: LegalLocale): Promise<LegalPage | null> {
  'use cache';
  cacheTag('cms-legal', `cms-legal-${locale}-${slug}`);
  try {
    const p = await serverGet<LegalPage>(`/api/cms/pages/legal/${slug}`, { query: { locale } });
    cacheLife('minutes');
    return p;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      cacheLife('minutes');
      return null;
    }
    if (!isApiUnavailable(err)) throw err;
    cacheLife('seconds');
    return null;
  }
}
