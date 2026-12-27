import { dict } from '@/lib/content/dictionary';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { CategoryPage } from '@/components/seo/category-page';
import { ListingCard } from '@/components/immo/listing-card';
import { searchImmo } from '@/lib/immo/data';
import { categoryMetadata, findCategory } from '@/lib/seo/categories';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ slug: string }> };

/** Page catégorie (#51) : Immobilier par type de bien (/immo/type/<adresse>). */
export async function generateMetadata({ params }: Props) {
  return categoryMetadata('immo', (await params).slug);
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<div className="mx-auto h-[600px] max-w-[1100px] animate-pulse px-4 py-6" />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Props) {
  const { t: tf } = await dict();
  const { slug } = await params;
  const { category, all } = await findCategory('immo', slug);
  if (!category) notFound();
  const result = await searchImmo({ category: category.code, featured: 'false' });
  return (
    <CategoryPage category={category} all={all} total={result.total} unavailable={result.unavailable} items={result.items.map((l) => ({ name: l.title, path: `/immo/annonce/${l.slug}` }))}>
      {result.items.length > 0 && (
        <section aria-label={tf('site.immo.annonces', 'Annonces')} className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {result.items.map((l, i) => <ListingCard key={l.id} listing={l} priority={i < 2} headingLevel={2} />)}
        </section>
      )}
    </CategoryPage>
  );
}
