import { dict } from '@/lib/content/dictionary';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { CategoryPage } from '@/components/seo/category-page';
import { JobCard } from '@/components/career/job-card';
import { getCareerMeta, searchJobs } from '@/lib/career/data';
import { categoryMetadata, findCategory } from '@/lib/seo/categories';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ slug: string }> };

/** Page catégorie (#51) : Emploi par métier (/career/metier/<adresse>). */
export async function generateMetadata({ params }: Props) {
  return categoryMetadata('career', (await params).slug);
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
  const { category, all } = await findCategory('career', slug);
  if (!category) notFound();
  const [result, meta] = await Promise.all([searchJobs({ category: category.code, featured: 'false' }), getCareerMeta()]);
  return (
    <CategoryPage category={category} all={all} total={result.total} unavailable={result.unavailable} items={result.items.map((j) => ({ name: j.title, path: `/career/${j.slug}` }))}>
      {result.items.length > 0 && (
        <section aria-label={tf('site.emploi.offres_d_emploi', 'Offres d’emploi')} className="flex flex-col gap-3">
          {result.items.map((j) => <JobCard key={j.id} job={j} meta={meta} />)}
        </section>
      )}
    </CategoryPage>
  );
}
