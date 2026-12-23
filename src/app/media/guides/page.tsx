import { dict } from '@/lib/content/dictionary';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ArticleGrid } from '@/components/media/article-grid';
import { CategoryNav } from '@/components/media/category-nav';
import { Unavailable } from '@/components/unavailable';
import { getCategories, listArticles } from '@/lib/media/data';
import { Breadcrumb } from '@/components/breadcrumb';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return {
  title: t('site.actualites.guides_pratiques_pour_les_dentistes_au', 'Guides pratiques pour les dentistes au Maroc — Actualités Wisal'),
  description: t('site.actualites.s_installer_reprendre_un_cabinet', 'S’installer, reprendre un cabinet, financer son matériel, gérer son équipe : les guides pas à pas de la rédaction Wisal pour les dentistes au Maroc.'),
  alternates: { canonical: '/media/guides' },
};
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function GuidesPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ rubric: 'media', href: '/media' }, { t: ['ariane.guides', 'Guides'] }]} />
      <Suspense fallback={<div className="mt-6 h-[60vh] animate-pulse rounded-[var(--radius)] bg-card" aria-busy />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Content({ searchParams }: Props) {
  const { t: tf } = await dict();
  const sp = await searchParams;
  const page = typeof sp.page === 'string' ? sp.page.slice(0, 4) : undefined;
  const [categories, list] = await Promise.all([getCategories(), listArticles({ type: 'guide', page })]);
  return (
    <>
      <h1 className="mt-4 text-3xl font-bold text-brand-ink sm:text-4xl">{tf('site.actualites.guides_pratiques', 'Guides pratiques')}</h1>
      <p className="mt-2 max-w-2xl text-subtle">{tf('site.actualites.les_etapes_cles_pour_s_installer', 'Les étapes clés pour s’installer, reprendre, financer et faire grandir son cabinet dentaire au Maroc.')}</p>
      <div className="mt-6">
        <CategoryNav categories={categories} current="guides" />
      </div>
      <section aria-label={tf('site.actualites.guides', 'Guides')} className="mt-8">
        {list.unavailable ? (
          <Unavailable />
        ) : list.items.length ? (
          <ArticleGrid list={list} basePath="/media/guides" filters={{ page }} />
        ) : (
          <p className="rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-10 text-center text-subtle">{tf('site.actualites.les_premiers_guides_arrivent_bientot', 'Les premiers guides arrivent bientôt.')}</p>
        )}
      </section>
    </>
  );
}
