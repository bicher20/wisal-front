import { dict } from '@/lib/content/dictionary';
import Link from 'next/link';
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
    <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-8 px-4 sm:px-6 lg:px-8">
        <Logo />
        <nav aria-label={tf('site.commun.rubriques_principales', 'Rubriques principales')} className="hidden items-center gap-4 lg:flex xl:gap-6">
          {header.map((r) => (
            <Link key={r.key} href={r.href} title={r.title} className="whitespace-nowrap py-2 text-sm font-medium text-subtle transition-colors hover:text-ink">
              {r.label}
            </Link>
          ))}
          {more.length > 0 && (
            <details className="group relative">
              <summary className="cursor-pointer list-none py-2 text-sm font-medium text-subtle hover:text-ink">{t('menu.more', 'Plus')}</summary>
              <ul className="absolute left-0 top-10 z-40 grid w-64 gap-1 rounded-2xl border border-line bg-card p-2 shadow-card">
                {more.map((r) => (
                  <li key={r.key}>
                    <Link href={r.href} className="flex flex-col rounded-xl px-3 py-2 hover:bg-page">
                      <span className="text-sm font-semibold text-ink">{r.title ?? r.label}</span>
                      {r.description && <span className="text-xs text-subtle">{r.description}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </nav>
        <div className="ml-auto hidden items-center gap-2 lg:flex">
          {secondary.map((a) => (
            <Link key={a.key} href={a.href} className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-brand-ink hover:bg-page xl:inline-flex">
              {a.label}
            </Link>
          ))}
          <NotificationBell />
          <AccountButton />
          {primary && (
            <Link href={primary.href} className="inline-flex h-11 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-ink">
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
