import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ProProfile } from '@/components/designbuild/pro-profile';
import { getPro } from '@/lib/designbuild/data';
import { breadcrumbLd, JsonLd, proCanonical, professionalServiceLd } from '@/lib/seo/jsonld';
import { withExampleRobots } from '@/lib/seo/example';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPro(slug);
  if (!p) return { title: 'Professionnel introuvable', robots: { index: false } };
  return withExampleRobots(p.isExample, {
    title: `${p.name} — ${p.cities[0] ?? 'Maroc'}`,
    description: `${p.headline} Intervient à ${p.cities.join(', ')}. Profil vérifié sur Wisal.`.slice(0, 300),
    alternates: { canonical: proCanonical(p) },
    openGraph: { title: p.name, description: p.headline, images: p.photos[0] ? [{ url: p.photos[0].large, width: p.photos[0].width, height: p.photos[0].height }] : undefined },
  });
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<div className="mx-auto h-[600px] max-w-[1200px] animate-pulse px-4 py-6" />}>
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
      <ProProfile rubric="design" slug={slug} />
    </>
  );
}
