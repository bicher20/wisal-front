import type { Metadata } from 'next';
import { cacheLife, cacheTag } from 'next/cache';
import { serverGet } from '../api';
import { dict } from '../content/dictionary';
import { pageMetadata } from './metadata';

/** Pages catégories (#51) : Immobilier par type, Emploi par métier, Équipement par catégorie, Formation par thème. */
export type CategoryRubric = 'immo' | 'career' | 'equip' | 'academy';
export type CategoryPageData = {
  rubric: CategoryRubric;
  code: string;
  slug: string;
  label: string;
  description: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  parentSlug: string | null;
  count: number;
  indexable: boolean;
  lastmod: string | null;
  path: string;
};

/**
 * Textes par défaut (repli si l'API ne répond pas) : identiques au registre du dictionnaire
 * (wisal-backend/src/modules/content/content.registry.categories.ts), modifiables dans l'admin.
 */
// @dictionnaire categorie.immo.titre (modèles categorie.<rubrique>.*)
export const CATEGORY_TEXTS: Record<CategoryRubric, { titre: string; aucune: string; une: string; plusieurs: string; seo: string }> = {
  immo: {
    titre: '{categorie} pour cabinet dentaire',
    aucune: 'Aucune annonce « {categorie} » n’est publiée pour le moment. Créez une alerte pour être prévenu de la prochaine.',
    une: 'Wisal.ma compte actuellement 1 annonce « {categorie} ». Chaque annonce est relue par l’équipe Wisal avant publication.',
    plusieurs: 'Wisal.ma compte actuellement {nombre} annonces « {categorie} ». Chaque annonce est relue par l’équipe Wisal avant publication.',
    seo: '{categorie} pour cabinet dentaire au Maroc : location, vente, cession de bail et partage de cabinet. Annonces vérifiées par Wisal.ma.',
  },
  career: {
    titre: 'Offres d’emploi : {categorie}',
    aucune: 'Aucune offre « {categorie} » n’est publiée pour le moment. Créez une alerte pour être prévenu de la prochaine.',
    une: 'Wisal.ma compte actuellement 1 offre d’emploi « {categorie} ». Chaque offre est relue par l’équipe Wisal avant publication.',
    plusieurs: 'Wisal.ma compte actuellement {nombre} offres d’emploi « {categorie} ». Chaque offre est relue par l’équipe Wisal avant publication.',
    seo: 'Offres d’emploi {categorie} dans les cabinets dentaires au Maroc : CDI, CDD, remplacements, stages. Candidature en ligne sur Wisal.ma.',
  },
  equip: {
    titre: '{categorie} : matériel dentaire',
    aucune: 'Aucun produit « {categorie} » n’est en ligne pour le moment. Demandez un devis : l’équipe Wisal vous répond.',
    une: '1 produit « {categorie} » neuf, de démonstration ou d’occasion vérifiée, sur devis ou à prix affiché.',
    plusieurs: '{nombre} produits « {categorie} » neufs, de démonstration ou d’occasion vérifiée, sur devis ou à prix affiché.',
    seo: '{categorie} pour cabinet dentaire : matériel neuf, de démonstration ou d’occasion vérifiée, devis gratuit sur Wisal.ma.',
  },
  academy: {
    titre: 'Formations : {categorie}',
    aucune: 'Aucune formation « {categorie} » n’est publiée pour le moment. Créez une alerte pour être prévenu de la prochaine.',
    une: '1 formation « {categorie} » pour les professionnels du dentaire, en présentiel ou en ligne.',
    plusieurs: '{nombre} formations « {categorie} » pour les professionnels du dentaire, en présentiel ou en ligne.',
    seo: 'Formations {categorie} pour chirurgiens-dentistes, assistant(e)s et prothésistes au Maroc : présentiel, en ligne, e-learning.',
  },
};

/** Adresse de la recherche filtrée sur la catégorie (« Affiner la recherche »). */
export function searchHref(c: CategoryPageData): string {
  if (c.rubric === 'equip') return `/equip?category=${encodeURIComponent(c.slug)}`;
  if (c.rubric === 'academy') return `/academy?theme=${encodeURIComponent(c.code)}`;
  return `/${c.rubric}?category=${encodeURIComponent(c.code)}`;
}

/** Catégories d'une rubrique avec décompte et indexabilité (API, seuil réglable dans l'admin). */
export async function categoryPages(rubric: CategoryRubric): Promise<CategoryPageData[]> {
  'use cache';
  cacheTag('sitemap', 'taxonomy');
  try {
    const r = await serverGet<{ items: CategoryPageData[] }>('/api/seo/categories', { query: { rubric } });
    cacheLife('minutes');
    return r.items;
  } catch {
    cacheLife('seconds');
    return [];
  }
}

export async function findCategory(rubric: CategoryRubric, slug: string) {
  const all = await categoryPages(rubric);
  return { category: all.find((c) => c.slug === slug) ?? null, all };
}

/**
 * Titre (h1) et phrase d'introduction générés (modèles du dictionnaire). `total` : nombre affiché dans la phrase (résultats
 * de la liste, comme les pages ville) ; par défaut le décompte de l'API (sans données d'exemple), qui décide de l'indexation.
 */
export async function categoryTexts(c: CategoryPageData, total = c.count) {
  const { t } = await dict();
  const d = CATEGORY_TEXTS[c.rubric];
  const vars = { categorie: c.label, nombre: total };
  const k = `categorie.${c.rubric}`;
  return {
    h1: t(`${k}.titre`, d.titre, vars),
    intro: total > 1 ? t(`${k}.phrase_plusieurs`, d.plusieurs, vars) : total === 1 ? t(`${k}.phrase_une`, d.une, vars) : t(`${k}.phrase_aucune`, d.aucune, vars),
    seoDescription: t(`${k}.seo_description`, d.seo, vars),
  };
}

/** Métadonnées : titre et description de la catégorie (écran « Catégories ») sinon modèles ; noindex sous le seuil. */
export async function categoryMetadata(rubric: CategoryRubric, slug: string): Promise<Metadata> {
  const { category } = await findCategory(rubric, slug);
  if (!category) return { title: (await dict()).t('site.commun.categorie_introuvable', 'Catégorie introuvable'), robots: { index: false } };
  const texts = await categoryTexts(category);
  return pageMetadata({
    title: category.seoTitle ?? texts.h1,
    description: category.seoDescription ?? texts.seoDescription,
    path: category.path,
    noindex: !category.indexable,
  });
}
