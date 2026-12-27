import { Calculator, HandCoins, LockKey, ShieldCheck } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CreateAlertButton } from '@/components/alerts/create-alert-button';
import { Breadcrumb } from '@/components/breadcrumb';
import { broaden, EmptyState } from '@/components/empty-state';
import { Pagination } from '@/components/pagination';
import { SearchBox } from '@/components/search/search-box';
import { dict } from '@/lib/content/dictionary';
import { Suspense } from 'react';
import { TransferCard } from '@/components/transfer/transfer-card';
import { TransferFilters, TransferSort } from '@/components/transfer/transfer-filters';
import { formatNumber } from '@/lib/format';
import { ALaUne, ALaUneSuite, dontUne } from '@/components/annonces/a-la-une';
import type { TransferCard as Card } from '@/lib/transfer/types';
import { getTransferMeta, searchTransfer, type TransferFilters as Filters } from '@/lib/transfer/data';
import { rubricMetadata } from '@/lib/seo/rubric';
import { citySearchMetadata } from '@/lib/seo/search-metadata';
import { Unavailable } from '@/components/unavailable';
import { StatsSearch } from '@/components/stats/stats-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const KEYS = ['city', 'transaction', 'category', 'revenueRange', 'minChairs', 'maxPrice', 'q', 'sort', 'page'] as const;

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
  title: 'Cabinets dentaires à reprendre au Maroc',
  description: 'Cessions, associations et collaborations de cabinets dentaires au Maroc. Annonces anonymes : dossier complet après engagement de confidentialité.',
  alternates: { canonical: '/transfer' },
};

/** Même règle que /immo : ville seule → /transfer/ville/<ville>, tri et recherche libre en noindex (src/lib/seo/search-metadata.ts). */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return citySearchMetadata('transfer', await searchParams, KEYS, await rubricMetadata('transfer', BASE_METADATA));
}

export default function TransferPage({ searchParams }: Props) {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ rubric: 'transfer' }]} />
      <Suspense fallback={<Skeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** « Comment ça marche » : textes par défaut ; l'icône suit la position. */
// @dictionnaire transfer.etapes
const STEPS = [
  { value: 'anonyme', label: 'Les annonces sont anonymes : ni nom de cabinet, ni adresse.' },
  { value: 'engagement', label: 'Vous présentez votre projet et acceptez l’engagement de confidentialité.' },
  { value: 'validation', label: 'L’équipe Wisal valide votre profil, puis le cédant ouvre son dossier complet.' },
];
const STEP_ICONS = [LockKey, ShieldCheck, HandCoins];

async function Results({ searchParams }: Props) {
  const { t: tf } = await dict();
  const filters = pick(await searchParams);
  const [meta, result, { t, list }] = await Promise.all([getTransferMeta(), searchTransfer(filters), dict()]);
  const page = Number(filters.page ?? 1);
  const featured = result.featured ?? [];
  const dont = await dontUne(result.featuredTotal);
  const carte = (l: Card, priority = false) => <TransferCard key={l.id} listing={l} practiceTypes={meta.practiceTypes} revenueRanges={meta.revenueRanges} priority={priority} />;
  // Textes modifiables dans l'admin (Libellés et listes > Pages de recherche, États vides)
  const where = filters.city ? t('commun.lieu_ville', 'à {ville}', { ville: filters.city }) : t('commun.lieu_maroc', 'au Maroc');
  const n = formatNumber(result.total);
  const steps = list('transfer.etapes', STEPS);
  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink sm:text-3xl">{t('transfer.recherche.titre', 'Cabinets dentaires à reprendre {lieu}', { lieu: where })}</h1>
          {!result.unavailable && <StatsSearch rubrique="transfer" filtres={filters} resultats={result.total} />}
          <p className="mt-1 text-subtle" data-testid="total">{result.unavailable ? null : (result.total > 1 ? t('transfer.total_n', '{n} annonces confidentielles', { n }) : t('transfer.total_1', '{n} annonce confidentielle', { n })) + dont}</p>
        </div>
        <div className="hidden shrink-0 lg:block">
          <TransferSort />
        </div>
      </div>
      <SearchBox rubric="transfer" placeholder={t('recherche.transfer.exemple', 'Ville, activité, mot-clé…')} />
      <TransferFilters meta={meta} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section aria-label={tf('site.cession.resultats', 'Résultats')} className="flex min-w-0 flex-col gap-4">
          <ALaUne items={featured} rendre={(l) => carte({ ...l, featured: false }, true)} />
          {result.unavailable ? (
            <Unavailable />
          ) : result.items.length === 0 && featured.length === 0 ? (
            <EmptyState
              title={t('vide.transfer.titre', 'Aucun cabinet à reprendre ne correspond à ces critères pour l’instant')}
              text={filters.q ? t('vide.recherche.texte', 'Aucune annonce ne correspond à « {q} » avec ces critères. Vérifiez l’orthographe, essayez un mot plus général ou retirez un filtre.', { q: filters.q }) : t('vide.transfer.texte', 'Les cessions sont rares et partent vite : créez une alerte pour être prévenu(e) le jour de la publication.')}
              action={<CreateAlertButton rubric="transfer" filters={filters} name={t('transfer.alerte', 'Cabinets à reprendre {lieu}', { lieu: where })} />}
              links={broaden('/transfer', filters, [{ href: '/immo', label: t('vide.transfer.lien', 'Voir les locaux pour cabinet') }], { allCities: t('commun.toutes_villes', 'Toutes les villes'), clear: t('commun.effacer_filtres', 'Effacer les filtres'), withoutQuery: t('vide.recherche.sans_texte', 'Rechercher sans « {q} »', { q: filters.q ?? '' }) })}
            />
          ) : (
            result.items.map((l, i) => carte(l, i < 2))
          )}
          <ALaUneSuite items={featured} colonnes="sm:grid-cols-1" rendre={(l) => carte({ ...l, featured: false })} />
          {result.pages > 1 && <Pagination page={page} pages={result.pages} prev={{ query: { ...filters, page: page - 1 } }} next={{ query: { ...filters, page: page + 1 } }} />}
        </section>
        <aside className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[var(--radius)] shadow-card bg-card p-5">
            <h2 className="text-lg font-bold text-brand-ink">{t('transfer.etapes_titre', 'Comment ça marche')}</h2>
            <ol className="mt-3 grid gap-3 text-sm text-subtle">
              {steps.map((s, i) => {
                const Icon = STEP_ICONS[i] ?? ShieldCheck;
                return (
                  <li key={s.value} className="flex gap-2"><Icon size={18} className="mt-px shrink-0 text-brand" aria-hidden />{s.label}</li>
                );
              })}
            </ol>
          </div>
          <Link href="/transfer/estimation" className="flex items-center gap-3 rounded-[var(--radius)] shadow-card bg-card p-5 transition-colors hover:shadow-raised">
            <Calculator size={28} className="shrink-0 text-brand" aria-hidden />
            <span>
              <span className="block font-semibold text-ink">{t('transfer.estimer_titre', 'Estimer un cabinet')}</span>
              <span className="text-sm text-subtle">{t('transfer.estimer_texte', 'Fourchette indicative en 1 minute')}</span>
            </span>
          </Link>
          <Link href="/transfer/ceder" className="flex h-12 items-center justify-center rounded-full bg-brand font-semibold text-white hover:bg-brand-hover">
            {t('transfer.ceder_bouton', 'Céder mon cabinet')}
          </Link>
        </aside>
      </div>
    </>
  );
}

function Skeleton() {
  return (
    <div className="grid gap-3" aria-busy>
      <div className="h-9 w-2/3 animate-pulse rounded-lg bg-card" />
      <div className="h-16 animate-pulse rounded-[var(--radius)] bg-card" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-40 animate-pulse rounded-[var(--radius)] bg-card" />
      ))}
    </div>
  );
}
