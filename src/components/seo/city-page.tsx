import Link from 'next/link';
import type { ReactNode } from 'react';
import { breadcrumbLd, itemListLd, JsonLd } from '@/lib/seo/jsonld';
import type { CityIntro, CityRubric, CityStat } from '@/lib/seo/cities';

/** Texte CMS (HTML nettoyé par l'API à l'enregistrement). */
const PROSE =
  'max-w-3xl leading-[1.75] text-ink/90 [&_a]:font-medium [&_a]:text-brand-ink [&_a]:underline [&_h2]:mb-3 [&_h2]:mt-6 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink [&_h3]:mb-2 [&_h3]:mt-5 [&_h3]:font-semibold [&_h3]:text-ink [&_li]:mb-1 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mb-4 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6';

export const CITY_RUBRIC_LABEL: Record<CityRubric, { rubric: string; plural: (city: string) => string; noun: [string, string] }> = {
  immo: { rubric: 'Immobilier', plural: (c) => `Locaux pour cabinet dentaire à ${c}`, noun: ['annonce de local', 'annonces de locaux'] },
  transfer: { rubric: 'Cession de cabinets', plural: (c) => `Cabinets dentaires à reprendre à ${c}`, noun: ['cabinet à céder', 'cabinets à céder'] },
  career: { rubric: 'Emploi', plural: (c) => `Emplois dentaires à ${c}`, noun: ['offre d’emploi', 'offres d’emploi'] },
};

type Props = {
  rubric: CityRubric;
  city: string;
  slug: string;
  total: number;
  items: { name: string; path: string }[];
  intro: CityIntro | null;
  stats: CityStat[];
  children: ReactNode;
};

/**
 * Page ville : réponse directe dès la première phrase (nombre d'annonces, ville, rubrique), texte rédigé dans le CMS,
 * liste des annonces, puis maillage vers les autres villes et les autres rubriques de la même ville.
 */
export function CityPage({ rubric, city, slug, total, items, intro, stats, children }: Props) {
  const l = CITY_RUBRIC_LABEL[rubric];
  const h1 = intro?.title ?? l.plural(city);
  const path = `/${rubric}/ville/${slug}`;
  const others = stats.filter((s) => s.rubric === rubric && s.slug !== slug && s.count > 0).slice(0, 12);
  const sameCity = stats.filter((s) => s.rubric !== rubric && s.slug === slug && s.count > 0);
  return (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <JsonLd data={breadcrumbLd([{ name: 'Accueil', path: '/' }, { name: l.rubric, path: `/${rubric}` }, { name: city, path }])} />
      {items.length > 0 && <JsonLd data={itemListLd(h1, items)} />}
      <nav aria-label="Fil d’Ariane" className="text-sm text-subtle-2">
        <Link href="/" className="hover:text-ink">Accueil</Link> <span aria-hidden>/</span>{' '}
        <Link href={`/${rubric}`} className="hover:text-ink">{l.rubric}</Link> <span aria-hidden>/</span> <span className="text-subtle">{city}</span>
      </nav>
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">{h1}</h1>
        <p className="max-w-3xl text-subtle">
          {total > 0
            ? `Wisal.ma compte actuellement ${total} ${total > 1 ? l.noun[1] : l.noun[0]} à ${city}. Chaque annonce est relue par l’équipe Wisal avant publication.`
            : `Aucune ${l.noun[0]} n’est publiée à ${city} pour le moment. Créez une alerte pour être prévenu de la prochaine.`}
          {intro?.excerpt ? ` ${intro.excerpt}` : ''}
        </p>
      </header>
      {children}
      {intro?.html.map((html, i) => (
        <section key={i} className={PROSE} dangerouslySetInnerHTML={{ __html: html }} />
      ))}
      {(others.length > 0 || sameCity.length > 0) && (
        <aside className="grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
          {others.length > 0 && (
            <div>
              <h2 className="mb-2 text-base font-semibold text-ink">Autres villes</h2>
              <ul className="flex flex-wrap gap-2 text-sm">
                {others.map((s) => (
                  <li key={s.slug}><Link href={`/${rubric}/ville/${s.slug}`} className="inline-flex rounded-full border border-line px-3 py-1 text-subtle hover:border-line-strong hover:text-ink">{s.city} ({s.count})</Link></li>
                ))}
              </ul>
            </div>
          )}
          {sameCity.length > 0 && (
            <div>
              <h2 className="mb-2 text-base font-semibold text-ink">À {city} sur Wisal.ma</h2>
              <ul className="grid gap-1 text-sm">
                {sameCity.map((s) => (
                  <li key={s.rubric}><Link href={`/${s.rubric}/ville/${s.slug}`} className="text-brand-ink hover:underline">{CITY_RUBRIC_LABEL[s.rubric].plural(city)} ({s.count})</Link></li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
