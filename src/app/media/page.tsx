import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumb } from '@/components/breadcrumb';
import { dict } from '@/lib/content/dictionary';
import { Suspense } from 'react';
import { FeaturedArticle } from '@/components/media/article-card';
import { ArticleGrid } from '@/components/media/article-grid';
import { CategoryNav } from '@/components/media/category-nav';
import { MediaSearch } from '@/components/media/media-search';
import { NewsletterBox } from '@/components/media/newsletter-box';
import { getCategories, listArticles } from '@/lib/media/data';
import type { ListFilters } from '@/lib/media/types';
import { rubricMetadata } from '@/lib/seo/rubric';
import { Unavailable } from '@/components/unavailable';
import { StatsSearch } from '@/components/stats/stats-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

/** Valeurs par défaut ; la rédaction peut les remplacer dans l’admin (SEO des rubriques). */
// @dictionnaire seo.rubrics
const BASE_METADATA: Metadata = {
  title: 'Actualités et guides du dentaire au Maroc',
  description: 'Actualités, guides pratiques et conseils pour s’installer, gérer son cabinet, s’équiper et se former : la rédaction Wisal au service des dentistes au Maroc.',
  alternates: { canonical: '/media', types: { 'application/rss+xml': '/media/rss.xml' } },
};

export function generateMetadata() {
  return rubricMetadata('media', BASE_METADATA);
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function pick(sp: Record<string, string | string[] | undefined>): ListFilters {
  const s = (k: string) => (typeof sp[k] === 'string' && sp[k] ? (sp[k] as string).slice(0, 100) : undefined);
  const type = s('type');
  return { q: s('q'), tag: s('tag'), page: s('page'), type: type === 'guide' || type === 'article' ? type : undefined };
}

export default function MediaHome({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ rubric: 'media' }]} />
      <Suspense fallback={<div className="mt-6 h-[60vh] animate-pulse rounded-[var(--radius)] bg-card" aria-busy />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Content({ searchParams }: Props) {
  const { t: tf } = await dict();
  const filters = pick(await searchParams);
  const filtered = Boolean(filters.q || filters.tag || filters.type);
  const firstPage = !filters.page || filters.page === '1';
  const [{ t }, categories, list, featured] = await Promise.all([
    dict(),
    getCategories(),
    listArticles({ ...filters, type: filters.type ?? 'all' }),
    !filtered && firstPage ? listArticles({ featured: 'true', perPage: '1' }) : Promise.resolve(null),
  ]);
  const hero = featured?.items[0];
  const items = hero ? list.items.filter((a) => a.path !== hero.path) : list.items;
  // Textes modifiables dans l'admin (Libellés et listes > Pages de recherche, États vides)
  const heading = filters.q ? t('media.titre_recherche', 'Résultats pour « {q} »', { q: filters.q }) : filters.tag ? `#${filters.tag}` : filters.type === 'guide' ? t('media.titre_guides', 'Guides pratiques') : t('media.titre', 'Actualités');
  const n = list.total;

  return (
    <>
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-brand-ink sm:text-4xl">{heading}</h1>
          {!list.unavailable && <StatsSearch rubrique="media" filtres={filters} resultats={n} />}
          <p className="mt-1 text-subtle">{filtered ? (list.unavailable ? null : n > 1 ? t('media.total_n', '{n} contenus', { n }) : t('media.total_1', '{n} contenu', { n })) : t('media.texte', 'Actualités, guides et conseils pour les dentistes au Maroc.')}</p>
        </div>
        <MediaSearch defaultValue={filters.q} />
      </div>
      <div className="mt-6">
        <CategoryNav categories={categories} current={filters.type === 'guide' ? 'guides' : undefined} />
      </div>

      {hero && (
        <div className="mt-8">
          <FeaturedArticle article={hero} />
        </div>
      )}

      <section aria-label={tf('site.actualites.articles', 'Articles')} className="mt-8">
        {list.unavailable ? (
          <Unavailable />
        ) : items.length === 0 && !hero ? (
          <div className="rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-10 text-center">
            <p className="font-semibold text-ink">{filtered ? t('vide.media.recherche', 'Aucun contenu ne correspond à votre recherche.') : t('vide.media.titre', 'Les premiers articles arrivent bientôt.')}</p>
            {filtered && <Link href="/media" className="mt-3 inline-block text-sm font-semibold text-brand-ink hover:underline">{t('vide.media.lien', 'Voir tous les articles')}</Link>}
          </div>
        ) : (
          <ArticleGrid list={{ ...list, items }} basePath="/media" filters={filters} />
        )}
      </section>

      <div className="mt-12 max-w-2xl">
        <NewsletterBox source="media" />
      </div>
    </>
  );
}
