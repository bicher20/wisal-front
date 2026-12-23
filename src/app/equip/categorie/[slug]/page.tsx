import { dict } from '@/lib/content/dictionary';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { CategoryPage } from '@/components/seo/category-page';
import { ProductCard } from '@/components/equip/product-card';
import { searchEquip } from '@/lib/equip/data';
import { categoryMetadata, findCategory } from '@/lib/seo/categories';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ slug: string }> };

/** Page catégorie (#51) : Équipement par catégorie (/equip/categorie/<adresse>, sous-catégories comprises). */
export async function generateMetadata({ params }: Props) {
  return categoryMetadata('equip', (await params).slug);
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
  const { category, all } = await findCategory('equip', slug);
  if (!category) notFound();
  const result = await searchEquip({ category: category.slug });
  return (
    <CategoryPage category={category} all={all} total={result.total} unavailable={result.unavailable} items={result.items.map((p) => ({ name: p.name, path: `/equip/${p.slug}` }))}>
      {result.items.length > 0 && (
        <section aria-label={tf('site.equipement.produits_2', 'Produits')} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {result.items.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 2} />)}
        </section>
      )}
    </CategoryPage>
  );
}
