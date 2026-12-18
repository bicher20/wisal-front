import Link from 'next/link';
import { PRIMARY_NAV, RUBRICS } from '@/lib/rubrics';
import { AccountButton } from './account-button';
import { Logo } from './logo';
import { MobileNav } from './mobile-nav';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-8 px-4 sm:px-6 lg:px-8">
        <Logo />
        <nav aria-label="Rubriques principales" className="hidden items-center gap-4 lg:flex xl:gap-6">
          {PRIMARY_NAV.map((r) => (
            <Link key={r.key} href={r.href} title={r.short ? r.label : undefined} className="whitespace-nowrap py-2 text-sm font-medium text-subtle transition-colors hover:text-ink">
              {r.short ?? r.label}
            </Link>
          ))}
          <details className="group relative">
            <summary className="cursor-pointer list-none py-2 text-sm font-medium text-subtle hover:text-ink">Plus</summary>
            <ul className="absolute left-0 top-10 z-40 grid w-64 gap-1 rounded-2xl border border-line bg-card p-2 shadow-card">
              {RUBRICS.slice(6).map((r) => (
                <li key={r.key}>
                  <Link href={r.href} className="flex flex-col rounded-xl px-3 py-2 hover:bg-page">
                    <span className="text-sm font-semibold text-ink">{r.label}</span>
                    <span className="text-xs text-subtle">{r.description}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        </nav>
        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <Link href="/candidats" className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-brand-ink hover:bg-page xl:inline-flex">
            Espace candidats
          </Link>
          <AccountButton />
          <Link href="/immo/publier" className="inline-flex h-11 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-ink">
            Publier une annonce
          </Link>
        </div>
        <div className="ml-auto lg:hidden">
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
