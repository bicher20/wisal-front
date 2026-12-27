import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CreateAlertButton } from '@/components/alerts/create-alert-button';
import { Breadcrumb } from '@/components/breadcrumb';
import { broaden, EmptyState } from '@/components/empty-state';
import { Pagination } from '@/components/pagination';
import { SearchBox } from '@/components/search/search-box';
import { dict } from '@/lib/content/dictionary';
import { ImmoFilters, SortSelect } from '@/components/immo/filters';
import { ALaUne, ALaUneSuite, dontUne } from '@/components/annonces/a-la-une';
import { ListingCard } from '@/components/immo/listing-card';
import { Resultats } from '@/components/immo/resultats';
import { SyncedCard } from '@/components/immo/synced-card';
import { MapSyncProvider } from '@/components/maps/map-sync';
import { formatNumber } from '@/lib/format';
import { carteDisponible } from '@/lib/maps/serveur';
import { getImmoMeta, searchImmo, type ImmoFilters as Filters } from '@/lib/immo/data';
import { rubricMetadata } from '@/lib/seo/rubric';
import { citySearchMetadata } from '@/lib/seo/search-metadata';
import { Unavailable } from '@/components/unavailable';
import { StatsSearch } from '@/components/stats/stats-page';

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
// @dictionnaire seo.rubrics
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
      <Breadcrumb items={[{ rubric: 'immo' }]} />
      <Suspense fallback={<ResultsSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: Props) {
  const filters = pick(await searchParams);
  const [meta, result, { t }, carte] = await Promise.all([getImmoMeta(), searchImmo(filters), dict(), carteDisponible()]);
  const dont = await dontUne(result.featuredTotal);
  // Textes modifiables dans l'admin (Libellés et listes > Pages de recherche, États vides)
  const where = filters.city ? t('commun.lieu_ville', 'à {ville}', { ville: filters.city }) : t('commun.lieu_maroc', 'au Maroc');
  const page = Number(filters.page ?? 1);
  const featured = result.featured ?? [];
  const aucune = result.items.length === 0 && featured.length === 0;
  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink sm:text-3xl">{t('immo.recherche.titre', 'Locaux pour cabinet dentaire {lieu}', { lieu: where })}</h1>
          {!result.unavailable && <StatsSearch rubrique="immo" filtres={filters} resultats={result.total} />}
          <p className="mt-1 text-subtle" data-testid="total">{result.unavailable ? null : (result.total > 1 ? t('immo.total_n', '{n} annonces', { n: formatNumber(result.total) }) : t('immo.total_1', '{n} annonce', { n: formatNumber(result.total) })) + dont}</p>
        </div>
        <div className="hidden shrink-0 lg:block">
          <SortSelect />
        </div>
      </div>
      <SearchBox rubric="immo" placeholder={t('recherche.immo.exemple', 'Quartier, type de local, mot-clé…')} />
      <ImmoFilters meta={meta} />
      <MapSyncProvider>
        <Resultats carte={carte} listings={[...featured, ...result.items]}>
          {/* Encart « À la une » (page 1) : hors du tri, compté dans le total ; sa photo est la première image visible */}
          <div className="col-span-full min-w-0 empty:hidden">
            <ALaUne items={featured} rendre={(l) => <ListingCard listing={{ ...l, featured: false }} ligne priority />} />
          </div>
          {result.unavailable ? (
            <div className="col-span-full"><Unavailable /></div>
          ) : aucune ? (
            <div className="col-span-full">
            <EmptyState
              title={t('vide.immo.titre', 'Aucun local ne correspond à ces critères pour l’instant')}
              text={filters.q ? t('vide.recherche.texte', 'Aucune annonce ne correspond à « {q} » avec ces critères. Vérifiez l’orthographe, essayez un mot plus général ou retirez un filtre.', { q: filters.q }) : t('vide.immo.texte', 'Créez une alerte avec ces critères : vous recevez les nouvelles annonces par email dès leur publication. Vous pouvez aussi élargir la zone ou le budget.')}
              action={<CreateAlertButton rubric="immo" filters={filters} name={t('immo.alerte', 'Locaux pour cabinet {lieu}', { lieu: where })} />}
              links={broaden('/immo', filters, [{ href: '/transfer', label: t('vide.immo.lien', 'Voir les cabinets à reprendre') }], { allCities: t('commun.toutes_villes', 'Toutes les villes'), clear: t('commun.effacer_filtres', 'Effacer les filtres'), withoutQuery: t('vide.recherche.sans_texte', 'Rechercher sans « {q} »', { q: filters.q ?? '' }) })}
            />
            </div>
          ) : (
            result.items.map((l, i) => (
              <SyncedCard key={l.id} id={l.id}>
                <ListingCard listing={l} priority={!featured.length && i < 2} headingLevel={2} sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 112px" />
              </SyncedCard>
            ))
          )}
          <div className="col-span-full min-w-0 empty:hidden">
            <ALaUneSuite items={featured} rendre={(l) => <ListingCard listing={{ ...l, featured: false }} ligne />} />
          </div>
          {result.pages > 1 && <div className="col-span-full"><Pagination page={page} pages={result.pages} prev={{ query: { ...filters, page: page - 1 } }} next={{ query: { ...filters, page: page + 1 } }} /></div>}
        </Resultats>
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
