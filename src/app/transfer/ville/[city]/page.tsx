import { dict } from '@/lib/content/dictionary';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { CityPage } from '@/components/seo/city-page';
import { TransferCard } from '@/components/transfer/transfer-card';
import { cityFromSlug, cityIntro, cityStats } from '@/lib/seo/cities';
import { cityMetadata } from '@/lib/seo/city-metadata';
import { getTransferMeta, searchTransfer } from '@/lib/transfer/data';
import { getCities } from '@/lib/content/cities-server';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ city: string }> };

export async function generateMetadata({ params }: Props) {
  return cityMetadata('transfer', (await params).city);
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
  const [result, meta, intro] = await Promise.all([searchTransfer({ city, featured: 'false' }), getTransferMeta(), cityIntro('transfer', slug)]);
  return (
    <CityPage rubric="transfer" city={city} slug={slug} total={result.total} unavailable={result.unavailable} intro={intro} stats={stats} items={result.items.map((l) => ({ name: l.title, path: `/transfer/annonce/${l.slug}` }))}>
      {result.items.length > 0 && (
        <section aria-label={tf('site.cession.cabinets_a_ceder', 'Cabinets à céder')} className="flex flex-col gap-3">
          {result.items.map((l, i) => <TransferCard key={l.id} listing={l} practiceTypes={meta.practiceTypes} revenueRanges={meta.revenueRanges} priority={i < 2} />)}
        </section>
      )}
    </CityPage>
  );
}
