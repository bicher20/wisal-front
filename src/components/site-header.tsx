import { dict } from '@/lib/content/dictionary';
import { CaretDown } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { RubricIcon } from './ui/rubric-icon';
import { dictTools } from '@/lib/content/shared';
import { getMenus } from '@/lib/content/menus';
import { AccountButton } from './account-button';
import { Logo } from './logo';
import { MobileNav } from './mobile-nav';
import { NotificationBell } from './notification-bell';

/** En-tête : menus modifiables dans l'admin (Contenus > Menus : rubriques principales, « Plus », boutons). */
export async function SiteHeader() {
  const { t: tf } = await dict();
  const { header, more, actions, dictionary } = await getMenus();
  const { t } = dictTools(dictionary);
  // Boutons : le dernier est le bouton principal, les autres des liens discrets
  const primary = actions.at(-1);
  const secondary = actions.slice(0, -1);
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-page/95 backdrop-blur supports-[backdrop-filter]:bg-page/85">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-4 sm:px-6 lg:gap-3 xl:gap-4 xl:px-8 2xl:gap-6">
        <Logo className="lg:[&_img]:h-7 2xl:[&_img]:h-8" />
        <nav aria-label={tf('site.commun.rubriques_principales', 'Rubriques principales')} className="hidden items-center lg:flex xl:gap-0.5">
          {header.map((r) => (
            <Link key={r.key} href={r.href} title={r.title} className="whitespace-nowrap rounded-full px-1 py-2.5 text-[0.8125rem] font-medium text-brand-ink transition-colors hover:bg-card hover:text-brand xl:px-1.5 xl:text-sm 2xl:px-3 2xl:text-[0.9375rem]">
              {r.label}
            </Link>
          ))}
          {more.length > 0 && (
            <details className="group relative">
              <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-full px-1 py-2.5 text-[0.8125rem] font-medium text-brand-ink hover:bg-card hover:text-brand xl:px-1.5 xl:text-sm 2xl:px-3 2xl:text-[0.9375rem]">{t('menu.more', 'Plus')}<CaretDown size={14} weight="bold" aria-hidden className="transition-transform group-open:rotate-180" /></summary>
              <ul className="absolute left-0 top-12 z-40 grid w-72 gap-0.5 rounded-[1.25rem] border border-line bg-card p-2 shadow-float">
                {more.map((r) => (
                  <li key={r.key}>
                    <Link href={r.href} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 rounded-[0.875rem] px-2.5 py-2 hover:bg-page">
                      {/* Le nom reste le premier élément du lien (lecteurs d'écran, tests) ; l'icône est placée à gauche par la grille */}
                      <span className="col-start-2 text-sm font-semibold text-brand-ink">{r.title ?? r.label}</span>
                      {r.description && <span className="col-start-2 text-xs text-subtle">{r.description}</span>}
                      <RubricIcon rubric={r.key} size="sm" className="col-start-1 row-span-2 row-start-1" />
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </nav>
        <div className="ml-auto hidden items-center gap-1 lg:flex xl:gap-2">
          {secondary.map((a) => (
            <Link key={a.key} href={a.href} className="hidden whitespace-nowrap rounded-full px-3 py-2.5 text-sm font-semibold text-brand-ink hover:bg-card xl:inline-flex">
              {a.label}
            </Link>
          ))}
          <NotificationBell />
          <AccountButton />
          {primary && (
            <Link href={primary.href} className="inline-flex h-11 items-center whitespace-nowrap rounded-full bg-brand px-4 text-sm xl:px-5 font-semibold text-white shadow-cta transition-colors hover:bg-brand-hover">
              {primary.label}
            </Link>
          )}
        </div>
        <div className="ml-auto lg:hidden">
          <MobileNav links={[...header, ...more].map((r) => ({ key: r.key, href: r.href, label: r.title ?? r.label, description: r.description }))} actions={actions.map((a) => ({ key: a.key, href: a.href, label: a.label }))} loginLabel={t('menu.login', 'Se connecter')} />
        </div>
      </div>
    </header>
  );
}
