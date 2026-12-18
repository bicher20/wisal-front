import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ArticleGrid } from '@/components/media/article-grid';
import { CategoryNav } from '@/components/media/category-nav';
import { getCategories, getCategory, listArticles } from '@/lib/media/data';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = await getCategory(slug);
  if (!c) return { title: 'Rubrique introuvable', robots: { index: false } };
  return {
    title: `${c.name} — Actualités Wisal`,
    description: c.description ?? `Les articles et guides « ${c.name} » des actualités Wisal, pour les dentistes au Maroc.`,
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
  const { slug } = await params;
  const sp = await searchParams;
  const page = typeof sp.page === 'string' ? sp.page.slice(0, 4) : undefined;
  const [category, categories, list] = await Promise.all([getCategory(slug), getCategories(), listArticles({ category: slug, page })]);
  if (!category) notFound();
  return (
    <>
      <nav aria-label="Fil d’Ariane" className="text-sm text-subtle-2">
        <Link href="/" className="hover:text-ink">Accueil</Link> <span aria-hidden>/</span> <Link href="/media" className="hover:text-ink">Actualités</Link> <span aria-hidden>/</span>{' '}
        <span className="text-subtle">{category.name}</span>
      </nav>
      <h1 className="mt-4 text-3xl font-bold text-ink sm:text-4xl">{category.name}</h1>
      {category.description && <p className="mt-2 max-w-2xl text-subtle">{category.description}</p>}
      <div className="mt-6">
        <CategoryNav categories={categories} current={category.slug} />
      </div>
      <section aria-label="Articles" className="mt-8">
        {list.items.length ? (
          <ArticleGrid list={list} basePath={`/media/categorie/${category.slug}`} filters={{ page }} />
        ) : (
          <p className="rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-10 text-center text-subtle">Aucun article dans cette rubrique pour l’instant.</p>
        )}
      </section>
    </>
  );
}
