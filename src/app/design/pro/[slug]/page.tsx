import type { Metadata } from 'next';
import { imagesPartage } from '@/lib/seo/metadata';
import { dict } from '@/lib/content/dictionary';
import { Suspense } from 'react';
import { ProProfile } from '@/components/designbuild/pro-profile';
import { getPro } from '@/lib/designbuild/data';
import { breadcrumbLd, JsonLd, proCanonical, professionalServiceLd } from '@/lib/seo/jsonld';
import { withExampleRobots } from '@/lib/seo/example';
import { StatsFiche } from '@/components/stats/stats-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { t: tMeta } = await dict();
  const { slug } = await params;
  const p = await getPro(slug);
  if (!p) return { title: tMeta('site.projets.professionnel_introuvable', 'Professionnel introuvable'), robots: { index: false } };
  return withExampleRobots(p.isExample, {
    title: tMeta('site.projets.meta_titre_pro', '{nom} — {ville}', { nom: p.name, ville: p.cities[0] ?? tMeta('site.projets.maroc', 'Maroc') }),
    description: tMeta('site.projets.meta_description_pro', '{accroche} Intervient à {villes}. Profil vérifié sur Wisal.', { accroche: p.headline, villes: p.cities.join(', ') }).slice(0, 300),
    alternates: { canonical: proCanonical(p) },
    openGraph: { title: p.name, description: p.headline, images: imagesPartage(p.photos[0] && { url: p.photos[0].large, width: p.photos[0].width, height: p.photos[0].height }) },
  });
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<div className="mx-auto h-[600px] max-w-[1280px] animate-pulse px-4 py-6" />}>
      <Slug params={params} />
    </Suspense>
  );
}

async function Slug({ params }: Props) {
  const { slug } = await params;
  const p = await getPro(slug);
  return (
    <>
      {p && <JsonLd data={[professionalServiceLd(p, proCanonical(p), 'Conception de cabinet dentaire'), breadcrumbLd([{ name: 'Accueil', path: '/' }, { name: 'Aménagement', path: '/design' }, { name: p.name, path: proCanonical(p) }])]} />}
      {p && <StatsFiche rubrique="design" ville={p.cities[0]} exemple={p.isExample} />}
      <ProProfile rubric="design" slug={slug} />
    </>
  );
}
