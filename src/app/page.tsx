import type { Metadata } from 'next';
import { ArrowRight, Buildings, ChartLineUp, Handshake, MagnifyingGlass, ShieldCheck, Tooth } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { Suspense } from 'react';
import { ListingCard } from '@/components/immo/listing-card';
import { searchImmo } from '@/lib/immo/data';
import { RUBRICS } from '@/lib/rubrics';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export const metadata: Metadata = { alternates: { canonical: '/' } };

const LIVE = new Set(['immo', 'transfer', 'finance', 'equip']);
const ICONS = { immo: Buildings, transfer: Handshake, finance: ChartLineUp, equip: Tooth } as const;

export default function Home() {
  return (
    <>
      <section className="border-b border-line bg-card">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-20 lg:px-8">
          <div>
            <p className="mb-4 inline-flex rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-ink">La plateforme des dentistes au Maroc</p>
            <h1 className="text-4xl font-bold leading-[1.05] text-ink sm:text-5xl lg:text-6xl">Tout le dentaire, connecté.</h1>
            <p className="mt-5 max-w-xl text-lg text-subtle">Trouver un local, reprendre un cabinet, financer son installation, s’équiper : un seul endroit, des annonces vérifiées et une équipe qui vous rappelle.</p>
            <form action="/immo" className="mt-8 flex max-w-xl flex-col gap-2 rounded-2xl border border-line bg-page p-2 sm:flex-row">
              <label htmlFor="ville" className="sr-only">Ville</label>
              <div className="flex flex-1 items-center gap-2 px-3">
                <MagnifyingGlass size={20} className="text-subtle-2" aria-hidden />
                <input id="ville" name="city" placeholder="Ville : Casablanca, Rabat, Tanger…" className="h-12 w-full bg-transparent text-base text-ink outline-none placeholder:text-subtle-2" />
              </div>
              <button className="h-12 rounded-xl bg-brand px-6 font-semibold text-white hover:bg-brand-ink">Chercher un local</button>
            </form>
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-subtle">
              <li className="flex items-center gap-2"><ShieldCheck size={18} className="text-ok" aria-hidden />Annonceurs vérifiés</li>
              <li className="flex items-center gap-2"><ShieldCheck size={18} className="text-ok" aria-hidden />Réponse sous 2 h ouvrées</li>
              <li className="flex items-center gap-2"><ShieldCheck size={18} className="text-ok" aria-hidden />Gratuit pour les praticiens</li>
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {(['immo', 'transfer', 'finance', 'equip'] as const).map((k) => {
              const r = RUBRICS.find((x) => x.key === k)!;
              const Icon = ICONS[k];
              return (
                <Link key={k} href={r.href} className="group flex aspect-square flex-col justify-between rounded-[var(--radius)] border border-line bg-page p-4 transition-colors hover:border-brand sm:p-5">
                  <Icon size={30} className="text-brand" aria-hidden />
                  <span>
                    <span className="block font-display text-xl font-bold text-ink">{r.label}</span>
                    <span className="mt-1 flex items-center justify-between text-sm text-subtle">{r.description}<ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" aria-hidden /></span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold text-ink sm:text-3xl">Dernières annonces immobilières</h2>
          <Link href="/immo" className="text-sm font-semibold text-brand-ink hover:underline">Tout voir</Link>
        </div>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-[var(--radius)] bg-card" />}>
          <Latest />
        </Suspense>
      </section>

      <section className="mx-auto max-w-[1200px] px-4 pb-16 sm:px-6 lg:px-8">
        <h2 className="mb-5 text-2xl font-bold text-ink sm:text-3xl">Les 12 rubriques</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {RUBRICS.map((r) => (
            <li key={r.key}>
              <Link href={r.href} className="flex h-full flex-col rounded-[var(--radius)] border border-line bg-card p-4 transition-colors hover:border-line-strong">
                <span className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">{r.label}</span>
                  {!LIVE.has(r.key) && <span className="rounded-full bg-page px-2 py-0.5 text-[11px] font-medium text-subtle-2">Bientôt</span>}
                </span>
                <span className="mt-1 text-sm text-subtle">{r.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

async function Latest() {
  const { items } = await searchImmo({});
  if (!items.length) return <p className="text-subtle">Les premières annonces arrivent bientôt.</p>;
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {items.slice(0, 4).map((l) => (
        <ListingCard key={l.id} listing={l} />
      ))}
    </div>
  );
}
