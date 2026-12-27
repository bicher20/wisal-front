import { dict } from '@/lib/content/dictionary';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ListingCard } from '@/components/immo/listing-card';
import { CityPage } from '@/components/seo/city-page';
import { searchImmo } from '@/lib/immo/data';
import { cityFromSlug, cityIntro, cityStats } from '@/lib/seo/cities';
import { cityMetadata } from '@/lib/seo/city-metadata';
import { getCities } from '@/lib/content/cities-server';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ city: string }> };

export async function generateMetadata({ params }: Props) {
  return cityMetadata('immo', (await params).city);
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
  const [result, intro] = await Promise.all([searchImmo({ city, featured: 'false' }), cityIntro('immo', slug)]);
  return (
    <CityPage rubric="immo" city={city} slug={slug} total={result.total} unavailable={result.unavailable} intro={intro} stats={stats} items={result.items.map((l) => ({ name: l.title, path: `/immo/annonce/${l.slug}` }))}>
      {result.items.length > 0 && (
        <section aria-label={tf('site.immo.annonces', 'Annonces')} className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {result.items.map((l, i) => <ListingCard key={l.id} listing={l} priority={i < 2} headingLevel={2} />)}
        </section>
      )}
    </CityPage>
  );
}
