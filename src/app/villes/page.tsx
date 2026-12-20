import Link from 'next/link';
import { Suspense } from 'react';
import { cityLabels } from '@/components/seo/city-page';
import { dict } from '@/lib/content/dictionary';
import { cityStats, type CityRubric } from '@/lib/seo/cities';
import { breadcrumbLd, JsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';
import { getCities } from '@/lib/content/cities-server';
import { citySlug } from '@/lib/seo/site';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export async function generateMetadata() {
  const { t } = await dict();
  return pageMetadata({
    title: t('villes.seo_titre', 'Annonces dentaires par ville au Maroc'),
    description: t('villes.seo_description', 'Locaux pour cabinet dentaire, cabinets à reprendre et emplois dentaires ville par ville : Casablanca, Rabat, Marrakech, Tanger, Fès, Agadir et tout le Maroc.'),
    path: '/villes',
  });
}

const RUBRICS: CityRubric[] = ['immo', 'transfer', 'career'];

export default async function VillesPage() {
  const { t } = await dict();
  return (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <JsonLd data={breadcrumbLd([{ name: 'Accueil', path: '/' }, { name: t('villes.ariane', 'Villes'), path: '/villes' }])} />
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-brand-ink sm:text-3xl">{t('villes.titre', 'Annonces dentaires par ville')}</h1>
        <p className="max-w-3xl text-subtle">{t('villes.texte', 'Choisissez une ville pour voir les locaux pour cabinet dentaire, les cabinets à reprendre et les offres d’emploi publiés sur Wisal.ma.')}</p>
      </header>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
        <Cities />
      </Suspense>
    </div>
  );
}

async function Cities() {
  const [stats, known, { t }] = await Promise.all([cityStats(), getCities(), dict()]);
  const labels = cityLabels(t);
  const names = [...new Set([...known.map((c) => c.label), ...stats.map((s) => s.city)])];
  const count = (r: CityRubric, slug: string) => stats.find((s) => s.rubric === r && s.slug === slug)?.count ?? 0;
  const rows = names
    .map((city) => ({ city, slug: citySlug(city), total: RUBRICS.reduce((n, r) => n + count(r, citySlug(city)), 0) }))
    .sort((a, b) => b.total - a.total || a.city.localeCompare(b.city, 'fr'));
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map(({ city, slug }) => (
        <li key={slug} className="rounded-[var(--radius)] shadow-card bg-card p-4">
          <h2 className="font-semibold text-brand-ink">{city}</h2>
          <ul className="mt-2 grid gap-1 text-sm">
            {RUBRICS.map((r) => (
              <li key={r}>
                <Link href={`/${r}/ville/${slug}`} className="text-brand-ink hover:underline">{labels[r].plural(city)}</Link>
                {count(r, slug) > 0 && <span className="text-subtle-2"> ({count(r, slug)})</span>}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
