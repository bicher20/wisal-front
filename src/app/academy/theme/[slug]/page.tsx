import { dict } from '@/lib/content/dictionary';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { CategoryPage } from '@/components/seo/category-page';
import { CourseCard } from '@/components/academy/course-card';
import { getAcademyMeta, searchCourses } from '@/lib/academy/data';
import { categoryMetadata, findCategory } from '@/lib/seo/categories';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ slug: string }> };

/** Page catégorie (#51) : Formation par thème (/academy/theme/<adresse>). */
export async function generateMetadata({ params }: Props) {
  return categoryMetadata('academy', (await params).slug);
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
  const { category, all } = await findCategory('academy', slug);
  if (!category) notFound();
  const [result, meta] = await Promise.all([searchCourses({ theme: category.code }), getAcademyMeta()]);
  return (
    <CategoryPage category={category} all={all} total={result.total} unavailable={result.unavailable} items={result.items.map((c) => ({ name: c.title, path: `/academy/${c.slug}` }))}>
      {result.items.length > 0 && (
        <section aria-label={tf('site.formation.formations', 'Formations')} className="grid gap-3 sm:grid-cols-2">
          {result.items.map((c) => <CourseCard key={c.id} course={c} themes={meta.themes} />)}
        </section>
      )}
    </CategoryPage>
  );
}
