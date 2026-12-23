import { ct } from '@/lib/content/current';
import { dict } from '@/lib/content/dictionary';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { Suspense } from 'react';
import { ArticleGrid } from '@/components/media/article-grid';
import { CategoryNav } from '@/components/media/category-nav';
import { Unavailable } from '@/components/unavailable';
import { getCategories, getCategory, listArticles } from '@/lib/media/data';
import { Breadcrumb } from '@/components/breadcrumb';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { t: tMeta } = await dict();
  const { slug } = await params;
  const c = await getCategory(slug);
  if (!c) return { title: tMeta('site.actualites.rubrique_introuvable', 'Rubrique introuvable'), robots: { index: false } };
  if (c.redirectTo) return { alternates: { canonical: `/media/categorie/${c.redirectTo}` } };
  return {
    title: ct('site.actualites.name_actualites_wisal', '{name} — Actualités Wisal', { name: c.name }),
    description: c.description ?? ct('site.actualites.les_articles_et_guides_name_des', 'Les articles et guides « {name} » des actualités Wisal, pour les dentistes au Maroc.', { name: c.name }),
    alternates: { canonical: `/media/categorie/${c.slug}` },
  };
}

export default function CategoryPage(props: Props) {
  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="h-[60vh] animate-pulse rounded-[var(--radius)] bg-card" aria-busy />}>
        <Content {...props} />
      </Suspense>
    </div>
  );
}

async function Content({ params, searchParams }: Props) {
  const { t: tf } = await dict();
  const { slug } = await params;
  const sp = await searchParams;
  const page = typeof sp.page === 'string' ? sp.page.slice(0, 4) : undefined;
  const [category, categories, list] = await Promise.all([getCategory(slug), getCategories(), listArticles({ category: slug, page })]);
  if (!category) notFound();
  // Rubrique fusionnée : le proxy redirige déjà en 301 ; repli pour la navigation dans le site
  if (category.redirectTo) permanentRedirect(`/media/categorie/${category.redirectTo}`);
  return (
    <>
      <Breadcrumb items={[{ rubric: 'media', href: '/media' }, { label: category.name }]} />
      <h1 className="mt-4 text-3xl font-bold text-brand-ink sm:text-4xl">{category.name}</h1>
      {category.description && <p className="mt-2 max-w-2xl text-subtle">{category.description}</p>}
      <div className="mt-6">
        <CategoryNav categories={categories} current={category.slug} />
      </div>
      <section aria-label={tf('site.actualites.articles', 'Articles')} className="mt-8">
        {list.unavailable ? (
          <Unavailable />
        ) : list.items.length ? (
          <ArticleGrid list={list} basePath={`/media/categorie/${category.slug}`} filters={{ page }} />
        ) : (
          <p className="rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-10 text-center text-subtle">{tf('site.actualites.aucun_article_dans_cette_rubrique_pour_l', 'Aucun article dans cette rubrique pour l’instant.')}</p>
        )}
      </section>
    </>
  );
}
