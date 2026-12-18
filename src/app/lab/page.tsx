import { CheckCircle, FileArrowUp, ListChecks } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { DirectoryFilters } from '@/components/lab/directory-filters';
import { LabCard } from '@/components/lab/lab-card';
import { formatNumber } from '@/lib/format';
import { getLabMeta, searchLabs, type DirectoryFilters as Filters } from '@/lib/lab/data';
import { rubricMetadata } from '@/lib/seo/rubric';
import { listSearchMetadata } from '@/lib/seo/search-metadata';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

/** Valeurs par défaut ; la rédaction peut les remplacer dans l’admin (SEO des rubriques). */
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
      <nav aria-label="Fil d’Ariane" className="text-sm text-subtle-2">
        <Link href="/" className="hover:text-ink">Accueil</Link> <span aria-hidden>/</span> <span className="text-subtle">Laboratoires</span>
      </nav>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">Laboratoires de prothèse dentaire</h1>
          <p className="mt-1 max-w-2xl text-sm text-subtle sm:text-base">Trouvez un laboratoire vérifié, envoyez votre bon de travail avec vos empreintes numériques et suivez chaque étape, de la réception à la livraison.</p>
        </div>
        <Link href="/espace/lab/fiche" className="shrink-0 text-sm font-semibold text-brand-ink hover:underline">
          Vous êtes un laboratoire ? Inscrivez-vous gratuitement
        </Link>
      </div>
      <ol className="grid gap-3 sm:grid-cols-3" aria-label="Comment ça marche">
        {[
          [ListChecks, 'Choisissez un laboratoire', 'Filtrez par ville, type de travail et matériau.'],
          [FileArrowUp, 'Envoyez le bon de travail', 'Schéma dentaire, teinte, date souhaitée, fichiers STL ou photos.'],
          [CheckCircle, 'Suivez chaque étape', 'Reçu, en fabrication, essayage, expédié, livré, avec une messagerie dédiée.'],
        ].map(([Icon, title, text], i) => {
          const I = Icon as typeof ListChecks;
          return (
            <li key={i} className="flex gap-3 rounded-[var(--radius)] border border-line bg-card p-4">
              <I size={24} className="shrink-0 text-brand" aria-hidden />
              <span>
                <span className="block font-semibold text-ink">{title as string}</span>
                <span className="text-sm text-subtle">{text as string}</span>
              </span>
            </li>
          );
        })}
      </ol>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const filters = pick(await searchParams);
  const [meta, result] = await Promise.all([getLabMeta(), searchLabs(filters)]);
  const page = Number(filters.page ?? 1);
  return (
    <>
      {meta && <DirectoryFilters meta={meta} />}
      <p className="text-sm text-subtle" aria-live="polite">
        {formatNumber(result.total)} laboratoire{result.total > 1 ? 's' : ''}
      </p>
      {result.items.length === 0 ? (
        <div className="rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-10 text-center">
          <p className="font-semibold text-ink">Aucun laboratoire ne correspond à ces critères.</p>
          <p className="mt-1 text-sm text-subtle">Élargissez la ville ou le type de travail.</p>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {result.items.map((l) => (
            <LabCard key={l.id} lab={l} meta={meta} />
          ))}
        </div>
      )}
      {result.pages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between pt-2 text-sm">
          {page > 1 ? <Link href={{ query: { ...filters, page: page - 1 } }} className="rounded-xl border border-line bg-card px-4 py-2 font-semibold">Précédent</Link> : <span />}
          <span className="text-subtle">Page {page} sur {result.pages}</span>
          {page < result.pages ? <Link href={{ query: { ...filters, page: page + 1 } }} className="rounded-xl border border-line bg-card px-4 py-2 font-semibold">Suivant</Link> : <span />}
        </nav>
      )}
    </>
  );
}
