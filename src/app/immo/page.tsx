import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { CreateAlertButton } from '@/components/alerts/create-alert-button';
import { broaden, EmptyState } from '@/components/empty-state';
import { ImmoFilters, SortSelect } from '@/components/immo/filters';
import { FeaturedBlock } from '@/components/immo/featured-block';
import { ListingCard } from '@/components/immo/listing-card';
import { MapPanel } from '@/components/immo/map-panel';
import { SyncedCard } from '@/components/immo/synced-card';
import { MapSyncProvider } from '@/components/maps/map-sync';
import { formatNumber } from '@/lib/format';
import { getImmoMeta, searchImmo, type ImmoFilters as Filters } from '@/lib/immo/data';
import { rubricMetadata } from '@/lib/seo/rubric';
import { citySearchMetadata } from '@/lib/seo/search-metadata';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const KEYS = ['city', 'district', 'transaction', 'category', 'minPrice', 'maxPrice', 'minSurface', 'elevator', 'parking', 'q', 'sort', 'page'] as const;

function pick(sp: Record<string, string | string[] | undefined>): Filters {
  const out: Filters = {};
  for (const k of KEYS) {
    const v = sp[k];
    if (typeof v === 'string' && v) out[k] = v.slice(0, 100);
  }
  return out;
}

/** Valeurs par défaut ; la rédaction peut les remplacer dans l’admin (SEO des rubriques). */
const BASE_METADATA: Metadata = {
  title: 'Locaux pour cabinet dentaire à louer ou à vendre',
  description: 'Plateaux médicaux, locaux nus et cabinets équipés pour dentistes partout au Maroc. Annonces vérifiées et contact accompagné par l’équipe Wisal.',
  alternates: { canonical: '/immo' },
};

/**
 * SEO de rubrique (admin) pour la page de base ; ville seule → canonical vers /immo/ville/<ville> ;
 * autres filtres → page ville ou page de base ; tri, recherche libre et pages filtrées ≥ 2 en noindex (src/lib/seo/search-metadata.ts).
 */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return citySearchMetadata('immo', await searchParams, KEYS, await rubricMetadata('immo', BASE_METADATA));
}

export default function ImmoPage({ searchParams }: Props) {
  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <nav aria-label="Fil d’Ariane" className="text-sm text-subtle-2">
        <Link href="/" className="hover:text-ink">Accueil</Link> <span aria-hidden>/</span> <span className="text-subtle">Immobilier</span>
      </nav>
      <Suspense fallback={<ResultsSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: Props) {
  const filters = pick(await searchParams);
  const [meta, result] = await Promise.all([getImmoMeta(), searchImmo(filters)]);
  const where = filters.city ? ` à ${filters.city}` : ' au Maroc';
  const page = Number(filters.page ?? 1);
  const featured = result.featured ?? [];
  // Une seule photo prioritaire au-dessus de la ligne de flottaison mobile : la première de l'encart « À la une »
  // s'il existe (élément LCP à 390 px), sinon les deux premières cartes de résultats (#32, LCP mobile).
  const listPriority = featured.length > 0 ? 0 : 2;
  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">Locaux pour cabinet dentaire{where}</h1>
          <p className="mt-1 text-sm text-subtle">{formatNumber(result.total)} annonce{result.total > 1 ? 's' : ''}</p>
        </div>
        <SortSelect />
      </div>
      <ImmoFilters meta={meta} />
      <MapSyncProvider>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <section aria-label="Résultats" className="flex flex-col gap-3">
          {/* Encart « À la une » (page 1) : séparé du tri, exclu du total et de la pagination côté API */}
          <FeaturedBlock items={featured} priorityFirst />
          {result.items.length === 0 ? (
            <EmptyState
              title="Aucun local ne correspond à ces critères pour l’instant"
              text="Créez une alerte avec ces critères : vous recevez les nouvelles annonces par email dès leur publication. Vous pouvez aussi élargir la zone ou le budget."
              action={<CreateAlertButton rubric="immo" filters={filters} name={`Locaux pour cabinet${where}`} />}
              links={broaden('/immo', filters, [{ href: '/transfer', label: 'Voir les cabinets à reprendre' }])}
            />
          ) : (
            result.items.map((l, i) => (
              <SyncedCard key={l.id} id={l.id}>
                <ListingCard listing={l} priority={i < listPriority} headingLevel={2} />
              </SyncedCard>
            ))
          )}
          {result.pages > 1 && (
            <nav aria-label="Pagination" className="flex items-center justify-between pt-2 text-sm">
              {page > 1 ? <Link href={{ query: { ...filters, page: page - 1 } }} className="rounded-xl border border-line bg-card px-4 py-2 font-semibold">Précédent</Link> : <span />}
              <span className="text-subtle">Page {page} sur {result.pages}</span>
              {page < result.pages ? <Link href={{ query: { ...filters, page: page + 1 } }} className="rounded-xl border border-line bg-card px-4 py-2 font-semibold">Suivant</Link> : <span />}
            </nav>
          )}
        </section>
        <aside aria-label="Carte" className="h-[360px] lg:sticky lg:top-24 lg:h-[calc(100dvh-8rem)]">
          <MapPanel listings={result.items} />
        </aside>
      </div>
      </MapSyncProvider>
    </>
  );
}

function ResultsSkeleton() {
  return (
    <div className="grid gap-3" aria-busy>
      <div className="h-9 w-2/3 animate-pulse rounded-lg bg-card" />
      <div className="h-16 animate-pulse rounded-[var(--radius)] bg-card" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-44 animate-pulse rounded-[var(--radius)] bg-card" />
      ))}
    </div>
  );
}
