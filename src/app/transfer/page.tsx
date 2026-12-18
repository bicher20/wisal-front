import { Calculator, HandCoins, LockKey, ShieldCheck } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CreateAlertButton } from '@/components/alerts/create-alert-button';
import { broaden, EmptyState } from '@/components/empty-state';
import { Suspense } from 'react';
import { TransferCard } from '@/components/transfer/transfer-card';
import { TransferFilters, TransferSort } from '@/components/transfer/transfer-filters';
import { formatNumber } from '@/lib/format';
import { getTransferMeta, searchTransfer, type TransferFilters as Filters } from '@/lib/transfer/data';
import { rubricMetadata } from '@/lib/seo/rubric';
import { citySearchMetadata } from '@/lib/seo/search-metadata';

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
      <nav aria-label="Fil d’Ariane" className="text-sm text-subtle-2">
        <Link href="/" className="hover:text-ink">Accueil</Link> <span aria-hidden>/</span> <span className="text-subtle">Cession de cabinets</span>
      </nav>
      <Suspense fallback={<Skeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: Props) {
  const filters = pick(await searchParams);
  const [meta, result] = await Promise.all([getTransferMeta(), searchTransfer(filters)]);
  const page = Number(filters.page ?? 1);
  const where = filters.city ? ` à ${filters.city}` : ' au Maroc';
  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">Cabinets dentaires à reprendre{where}</h1>
          <p className="mt-1 text-sm text-subtle">
            {formatNumber(result.total)} annonce{result.total > 1 ? 's' : ''} confidentielle{result.total > 1 ? 's' : ''}
          </p>
        </div>
        <TransferSort />
      </div>
      <TransferFilters meta={meta} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section aria-label="Résultats" className="flex flex-col gap-3">
          {result.items.length === 0 ? (
            <EmptyState
              title="Aucun cabinet à reprendre ne correspond à ces critères pour l’instant"
              text="Les cessions sont rares et partent vite : créez une alerte pour être prévenu(e) le jour de la publication."
              action={<CreateAlertButton rubric="transfer" filters={filters} name={`Cabinets à reprendre${where}`} />}
              links={broaden('/transfer', filters, [{ href: '/immo', label: 'Voir les locaux pour cabinet' }])}
            />
          ) : (
            result.items.map((l, i) => <TransferCard key={l.id} listing={l} practiceTypes={meta.practiceTypes} revenueRanges={meta.revenueRanges} priority={i < 2} />)
          )}
          {result.pages > 1 && (
            <nav aria-label="Pagination" className="flex items-center justify-between pt-2 text-sm">
              {page > 1 ? <Link href={{ query: { ...filters, page: page - 1 } }} className="rounded-xl border border-line bg-card px-4 py-2 font-semibold">Précédent</Link> : <span />}
              <span className="text-subtle">Page {page} sur {result.pages}</span>
              {page < result.pages ? <Link href={{ query: { ...filters, page: page + 1 } }} className="rounded-xl border border-line bg-card px-4 py-2 font-semibold">Suivant</Link> : <span />}
            </nav>
          )}
        </section>
        <aside className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[var(--radius)] border border-line bg-card p-5">
            <h2 className="text-lg font-bold text-ink">Comment ça marche</h2>
            <ol className="mt-3 grid gap-3 text-sm text-subtle">
              <li className="flex gap-2"><LockKey size={18} className="mt-px shrink-0 text-brand" aria-hidden />Les annonces sont anonymes : ni nom de cabinet, ni adresse.</li>
              <li className="flex gap-2"><ShieldCheck size={18} className="mt-px shrink-0 text-brand" aria-hidden />Vous présentez votre projet et acceptez l’engagement de confidentialité.</li>
              <li className="flex gap-2"><HandCoins size={18} className="mt-px shrink-0 text-brand" aria-hidden />L’équipe Wisal valide votre profil, puis le cédant ouvre son dossier complet.</li>
            </ol>
          </div>
          <Link href="/transfer/estimation" className="flex items-center gap-3 rounded-[var(--radius)] border border-line bg-card p-5 transition-colors hover:border-line-strong">
            <Calculator size={28} className="shrink-0 text-brand" aria-hidden />
            <span>
              <span className="block font-semibold text-ink">Estimer un cabinet</span>
              <span className="text-sm text-subtle">Fourchette indicative en 1 minute</span>
            </span>
          </Link>
          <Link href="/transfer/ceder" className="flex h-12 items-center justify-center rounded-xl bg-brand font-semibold text-white hover:bg-brand-ink">
            Céder mon cabinet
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
