import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ArticleGrid } from '@/components/media/article-grid';
import { CategoryNav } from '@/components/media/category-nav';
import { getCategories, listArticles } from '@/lib/media/data';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export const metadata: Metadata = {
  title: 'Guides pratiques pour les dentistes au Maroc — Actualités Wisal',
  description: 'S’installer, reprendre un cabinet, financer son matériel, gérer son équipe : les guides pas à pas de la rédaction Wisal pour les dentistes au Maroc.',
  alternates: { canonical: '/media/guides' },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function GuidesPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <nav aria-label="Fil d’Ariane" className="text-sm text-subtle-2">
        <Link href="/" className="hover:text-ink">Accueil</Link> <span aria-hidden>/</span> <Link href="/media" className="hover:text-ink">Actualités</Link> <span aria-hidden>/</span>{' '}
        <span className="text-subtle">Guides</span>
      </nav>
      <Suspense fallback={<div className="mt-6 h-[60vh] animate-pulse rounded-[var(--radius)] bg-card" aria-busy />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Content({ searchParams }: Props) {
  const sp = await searchParams;
  const page = typeof sp.page === 'string' ? sp.page.slice(0, 4) : undefined;
  const [categories, list] = await Promise.all([getCategories(), listArticles({ type: 'guide', page })]);
  return (
    <>
      <h1 className="mt-4 text-3xl font-bold text-ink sm:text-4xl">Guides pratiques</h1>
      <p className="mt-2 max-w-2xl text-subtle">Les étapes clés pour s’installer, reprendre, financer et faire grandir son cabinet dentaire au Maroc.</p>
      <div className="mt-6">
        <CategoryNav categories={categories} current="guides" />
      </div>
      <section aria-label="Guides" className="mt-8">
        {list.items.length ? (
          <ArticleGrid list={list} basePath="/media/guides" filters={{ page }} />
        ) : (
          <p className="rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-10 text-center text-subtle">Les premiers guides arrivent bientôt.</p>
        )}
      </section>
    </>
  );
}
