import { dict } from '@/lib/content/dictionary';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { JobCard } from '@/components/career/job-card';
import { CityPage } from '@/components/seo/city-page';
import { getCareerMeta, searchJobs } from '@/lib/career/data';
import { cityFromSlug, cityIntro, cityStats } from '@/lib/seo/cities';
import { cityMetadata } from '@/lib/seo/city-metadata';
import { getCities } from '@/lib/content/cities-server';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ city: string }> };

export async function generateMetadata({ params }: Props) {
  return cityMetadata('career', (await params).city);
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
  const { city: slug } = await params;
  const [stats, known] = await Promise.all([cityStats(), getCities()]);
  const city = cityFromSlug(slug, stats, known);
  if (!city) notFound();
  const [result, meta, intro] = await Promise.all([searchJobs({ city, featured: 'false' }), getCareerMeta(), cityIntro('career', slug)]);
  return (
    <CityPage rubric="career" city={city} slug={slug} total={result.total} unavailable={result.unavailable} intro={intro} stats={stats} items={result.items.map((j) => ({ name: j.title, path: `/career/${j.slug}` }))}>
      {result.items.length > 0 && (
        <section aria-label={tf('site.emploi.offres_d_emploi', 'Offres d’emploi')} className="flex flex-col gap-3">
          {result.items.map((j) => <JobCard key={j.id} job={j} meta={meta} />)}
        </section>
      )}
    </CityPage>
  );
}
