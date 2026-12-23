import Link from 'next/link';
import type { ReactNode } from 'react';
import { Breadcrumb } from '@/components/breadcrumb';
import { Unavailable } from '@/components/unavailable';
import { breadcrumbLd, itemListLd, JsonLd } from '@/lib/seo/jsonld';
import type { CityIntro, CityRubric, CityStat } from '@/lib/seo/cities';
import { dict } from '@/lib/content/dictionary';
import type { DictTools } from '@/lib/content/shared';

/** Texte CMS (HTML nettoyé par l'API à l'enregistrement). */
const PROSE =
  'max-w-3xl leading-[1.75] text-ink/90 [&_a]:font-medium [&_a]:text-brand-ink [&_a]:underline [&_h2]:mb-3 [&_h2]:mt-6 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink [&_h3]:mb-2 [&_h3]:mt-5 [&_h3]:font-semibold [&_h3]:text-ink [&_li]:mb-1 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mb-4 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6';

/**
 * Phrases générées des pages ville : modèles modifiables dans l'admin (Libellés et listes > Pages ville), variables
 * {ville} et {nombre}. Ici, les textes d'origine (valeurs par défaut).
 */
export function cityLabels(t: DictTools['t']): Record<CityRubric, { rubric: string; plural: (city: string) => string; intro: (city: string, n: number) => string }> {
  return {
    immo: {
      // rien-en-dur: nom de la rubrique dans le fil d'Ariane des données structurées (JSON-LD), non affiché
      rubric: 'Immobilier',
      plural: (ville) => t('ville.immo.titre', 'Locaux pour cabinet dentaire à {ville}', { ville }),
      intro: (ville, nombre) =>
        nombre > 1
          ? t('ville.immo.phrase_plusieurs', 'Wisal.ma compte actuellement {nombre} annonces de locaux à {ville}. Chaque annonce est relue par l’équipe Wisal avant publication.', { ville, nombre })
          : nombre === 1
            ? t('ville.immo.phrase_une', 'Wisal.ma compte actuellement 1 annonce de local à {ville}. Chaque annonce est relue par l’équipe Wisal avant publication.', { ville })
            : t('ville.immo.phrase_aucune', 'Aucune annonce de local n’est publiée à {ville} pour le moment. Créez une alerte pour être prévenu de la prochaine.', { ville }),
    },
    transfer: {
      // rien-en-dur: nom de la rubrique dans le fil d'Ariane des données structurées (JSON-LD), non affiché
      rubric: 'Cession de cabinets',
      plural: (ville) => t('ville.transfer.titre', 'Cabinets dentaires à reprendre à {ville}', { ville }),
      intro: (ville, nombre) =>
        nombre > 1
          ? t('ville.transfer.phrase_plusieurs', 'Wisal.ma compte actuellement {nombre} cabinets à céder à {ville}. Chaque annonce est relue par l’équipe Wisal avant publication.', { ville, nombre })
          : nombre === 1
            ? t('ville.transfer.phrase_une', 'Wisal.ma compte actuellement 1 cabinet à céder à {ville}. Chaque annonce est relue par l’équipe Wisal avant publication.', { ville })
            : t('ville.transfer.phrase_aucune', 'Aucun cabinet à céder n’est publié à {ville} pour le moment. Créez une alerte pour être prévenu de la prochaine.', { ville }),
    },
    career: {
      // rien-en-dur: nom de la rubrique dans le fil d'Ariane des données structurées (JSON-LD), non affiché
      rubric: 'Emploi',
      plural: (ville) => t('ville.career.titre', 'Emplois dentaires à {ville}', { ville }),
      intro: (ville, nombre) =>
        nombre > 1
          ? t('ville.career.phrase_plusieurs', 'Wisal.ma compte actuellement {nombre} offres d’emploi à {ville}. Chaque annonce est relue par l’équipe Wisal avant publication.', { ville, nombre })
          : nombre === 1
            ? t('ville.career.phrase_une', 'Wisal.ma compte actuellement 1 offre d’emploi à {ville}. Chaque annonce est relue par l’équipe Wisal avant publication.', { ville })
            : t('ville.career.phrase_aucune', 'Aucune offre d’emploi n’est publiée à {ville} pour le moment. Créez une alerte pour être prévenu de la prochaine.', { ville }),
    },
  };
}

type Props = {
  rubric: CityRubric;
  city: string;
  slug: string;
  total: number;
  items: { name: string; path: string }[];
  intro: CityIntro | null;
  stats: CityStat[];
  children: ReactNode;
  /** API injoignable : le nombre d'annonces est inconnu, la phrase « aucune annonce » serait fausse (A05-3). */
  unavailable?: boolean | undefined;
};

/**
 * Page ville : réponse directe dès la première phrase (nombre d'annonces, ville, rubrique), texte rédigé dans le CMS,
 * liste des annonces, puis maillage vers les autres villes et les autres rubriques de la même ville.
 */
/** Texte « … {ville} … » rendu en nœuds séparés autour du nom de la ville (même rendu que l'ancien JSX). */
function withCity(template: string, city: string) {
  const [before, ...rest] = template.split('{ville}');
  return rest.length ? <>{before}{city}{rest.join(city)}</> : template;
}

export async function CityPage({ rubric, city, slug, total, items, intro, stats, children, unavailable }: Props) {
  const { t } = await dict();
  const labels = cityLabels(t);
  const l = labels[rubric];
  const h1 = intro?.title ?? l.plural(city);
  const path = `/${rubric}/ville/${slug}`;
  const others = stats.filter((s) => s.rubric === rubric && s.slug !== slug && s.count > 0).slice(0, 12);
  const sameCity = stats.filter((s) => s.rubric !== rubric && s.slug === slug && s.count > 0);
  return (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <JsonLd data={breadcrumbLd([{ name: 'Accueil', path: '/' }, { name: l.rubric, path: `/${rubric}` }, { name: city, path }])} />
      {items.length > 0 && <JsonLd data={itemListLd(h1, items)} />}
      <Breadcrumb items={[{ rubric, href: `/${rubric}` }, { label: city }]} />
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-brand-ink sm:text-3xl">{h1}</h1>
        <p className="max-w-3xl text-subtle">
          {unavailable ? null : l.intro(city, total)}
          {intro?.excerpt ? ` ${intro.excerpt}` : ''}
        </p>
      </header>
      {unavailable ? <Unavailable /> : children}
      {intro?.html.map((html, i) => (
        <section key={i} className={PROSE} dangerouslySetInnerHTML={{ __html: html }} />
      ))}
      {(others.length > 0 || sameCity.length > 0) && (
        <aside className="grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
          {others.length > 0 && (
            <div>
              <h2 className="mb-2 text-base font-semibold text-brand-ink">{t('ville.autres_villes', 'Autres villes')}</h2>
              <ul className="flex flex-wrap gap-2 text-sm">
                {others.map((s) => (
                  <li key={s.slug}><Link href={`/${rubric}/ville/${s.slug}`} className="inline-flex rounded-full border border-line px-3 py-1 text-subtle hover:border-line-strong hover:text-ink">{s.city} ({s.count})</Link></li>
                ))}
              </ul>
            </div>
          )}
          {sameCity.length > 0 && (
            <div>
              <h2 className="mb-2 text-base font-semibold text-brand-ink">{withCity(t('ville.meme_ville', 'À {ville} sur Wisal.ma'), city)}</h2>
              <ul className="grid gap-1 text-sm">
                {sameCity.map((s) => (
                  <li key={s.rubric}><Link href={`/${s.rubric}/ville/${s.slug}`} className="text-brand-ink hover:underline">{labels[s.rubric].plural(city)} ({s.count})</Link></li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
