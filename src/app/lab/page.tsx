import { CheckCircle, FileArrowUp, ListChecks } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumb } from '@/components/breadcrumb';
import { Pagination } from '@/components/pagination';
import { dict } from '@/lib/content/dictionary';
import { Suspense } from 'react';
import { DirectoryFilters } from '@/components/lab/directory-filters';
import { LabCard } from '@/components/lab/lab-card';
import { formatNumber } from '@/lib/format';
import { getLabMeta, searchLabs, type DirectoryFilters as Filters } from '@/lib/lab/data';
import { rubricMetadata } from '@/lib/seo/rubric';
import { listSearchMetadata } from '@/lib/seo/search-metadata';
import { Unavailable } from '@/components/unavailable';
import { StatsSearch } from '@/components/stats/stats-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

/** Valeurs par défaut ; la rédaction peut les remplacer dans l’admin (SEO des rubriques). */
// @dictionnaire seo.rubrics
const BASE_METADATA: Metadata = {
  title: 'Laboratoires de prothèse dentaire au Maroc',
  description: 'Laboratoires de prothèse dentaire vérifiés (fixe, amovible, orthodontie, CFAO). Envoyez vos bons de travail et suivez chaque étape en ligne.',
  alternates: { canonical: '/lab' },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const KEYS = ['q', 'city', 'workType', 'material', 'digital', 'verified', 'page'] as const;

/** Même règle que les autres listes : filtres → canonical /lab ; tri et recherche libre (?q=) en noindex (src/lib/seo/search-metadata.ts). */
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  return listSearchMetadata('/lab', await searchParams, KEYS, await rubricMetadata('lab', BASE_METADATA));
}

function pick(sp: Record<string, string | string[] | undefined>): Filters {
  const out: Filters = {};
  for (const k of KEYS) {
    const v = sp[k];
    if (typeof v === 'string' && v) out[k] = v.slice(0, 100);
  }
  return out;
}

export default function LabPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ rubric: 'lab' }]} />
      <Intro />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** Étapes par défaut (l'icône suit la position) ; textes modifiables dans l'admin (Pages de recherche > Laboratoires). */
// @dictionnaire lab.etapes
const STEPS = [
  { value: 'choisir', label: 'Choisissez un laboratoire', description: 'Filtrez par ville, type de travail et matériau.' },
  { value: 'envoyer', label: 'Envoyez le bon de travail', description: 'Schéma dentaire, teinte, date souhaitée, fichiers STL ou photos.' },
  { value: 'suivre', label: 'Suivez chaque étape', description: 'Reçu, en fabrication, essayage, expédié, livré, avec une messagerie dédiée.' },
];
const STEP_ICONS = [ListChecks, FileArrowUp, CheckCircle];

async function Intro() {
  const { t, list } = await dict();
  return (
    <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink sm:text-3xl">{t('lab.titre', 'Laboratoires de prothèse dentaire')}</h1>
          <p className="mt-1 max-w-2xl text-sm text-subtle sm:text-base">{t('lab.texte', 'Trouvez un laboratoire vérifié, envoyez votre bon de travail avec vos empreintes numériques et suivez chaque étape, de la réception à la livraison.')}</p>
        </div>
        <Link href="/espace/lab/fiche" className="shrink-0 text-sm font-semibold text-brand-ink hover:underline">
          {t('lab.inscription', 'Vous êtes un laboratoire ? Inscrivez-vous gratuitement')}
        </Link>
      </div>
      <ol className="grid gap-3 sm:grid-cols-3" aria-label={t('transfer.etapes_titre', 'Comment ça marche')}>
        {list('lab.etapes', STEPS).map((s, i) => {
          const I = STEP_ICONS[i] ?? ListChecks;
          return (
            <li key={s.value} className="flex gap-3 rounded-[var(--radius)] shadow-card bg-card p-4">
              <I size={24} className="shrink-0 text-brand" aria-hidden />
              <span>
                <span className="block font-semibold text-ink">{s.label}</span>
                <span className="text-sm text-subtle">{s.description}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </>
  );
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const filters = pick(await searchParams);
  const [meta, result, { t }] = await Promise.all([getLabMeta(), searchLabs(filters), dict()]);
  const n = formatNumber(result.total);
  const page = Number(filters.page ?? 1);
  return (
    <>
      {meta && <DirectoryFilters meta={meta} />}
      {!result.unavailable && <StatsSearch rubrique="lab" filtres={filters} resultats={result.total} />}
      <p className="text-sm text-subtle" aria-live="polite">
        {result.unavailable ? null : result.total > 1 ? t('lab.total_n', '{n} laboratoires', { n }) : t('lab.total_1', '{n} laboratoire', { n })}
      </p>
      {result.unavailable ? (
        <Unavailable />
      ) : result.items.length === 0 ? (
        <div className="rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-10 text-center">
          <p className="font-semibold text-ink">{t('vide.lab.titre', 'Aucun laboratoire ne correspond à ces critères.')}</p>
          <p className="mt-1 text-sm text-subtle">{t('vide.lab.texte', 'Élargissez la ville ou le type de travail.')}</p>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {result.items.map((l, i) => (
            <LabCard key={l.id} lab={l} meta={meta} priority={i === 0} />
          ))}
        </div>
      )}
      {result.pages > 1 && <Pagination page={page} pages={result.pages} prev={{ query: { ...filters, page: page - 1 } }} next={{ query: { ...filters, page: page + 1 } }} />}
    </>
  );
}
