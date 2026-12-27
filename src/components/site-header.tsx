import { dict } from '@/lib/content/dictionary';
import { ArrowRight, Compass } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { RubricIcon } from './ui/rubric-icon';
import { dictTools } from '@/lib/content/shared';
import { getMenus, headerLayout, type MenuLink } from '@/lib/content/menus';
import { PROJECT_PATH } from '@/lib/rubrics';
import { AccountButton } from './account-button';
import { LienMonProjet } from './cabinet/lien-mon-projet';
import { Logo } from './logo';
import { MobileNav } from './mobile-nav';
import { MoreMenu } from './more-menu';
import { NotificationBell } from './notification-bell';

const ITEM = 'whitespace-nowrap rounded-full px-3 py-2.5 text-[0.9375rem] font-medium text-brand-ink transition-colors hover:bg-page hover:text-brand';
const SUMMARY = `flex cursor-pointer list-none items-center gap-1.5 ${ITEM}`;
const PANEL = 'absolute left-0 top-[3.25rem] z-40 rounded-[1.5rem] border border-line bg-card shadow-float';

/** Lien d'un panneau : le nom d'abord (lecteurs d'écran), sa description dessous, l'icône de la rubrique à gauche. */
function MenuEntry({ link: l }: { link: MenuLink }) {
  return (
    <Link href={l.href} className="grid min-h-11 grid-cols-[2.25rem_minmax(0,1fr)] items-center gap-x-3 rounded-[0.875rem] px-2.5 py-2 hover:bg-page">
      <span className="col-start-2 text-[0.9375rem] font-semibold leading-snug text-brand-ink">{l.title ?? l.label}</span>
      {l.description && <span className="col-start-2 text-sm leading-snug text-subtle">{l.description}</span>}
      {l.rubric ? <RubricIcon rubric={l.rubric} size="sm" className="col-start-1 row-span-2 row-start-1" /> : <span aria-hidden className="col-start-1 row-span-2 row-start-1 flex size-9 items-center justify-center text-subtle-2"><ArrowRight size={16} /></span>}
    </Link>
  );
}

/**
 * En-tête : menus modifiables dans l'admin (Contenus > Menus : barre, rubriques, boutons). Un élément de la barre qui
 * contient des liens est un besoin (« Financer ») ; tous les besoins s'ouvrent dans un seul panneau, « Rubriques ». Un menu simple
 * enregistré par l'équipe s'affiche comme une liste de liens, avec le bouton « Plus ».
 */
export async function SiteHeader() {
  const { t: tf } = await dict();
  const { header, more: moreMenu, actions, dictionary } = await getMenus();
  const { t } = dictTools(dictionary);
  const { direct, needs, more } = headerLayout(header, moreMenu);
  // Boutons : le dernier est encadré, les autres sont des liens discrets ; le bouton plein est réservé à la page
  const primary = actions.at(-1);
  const secondary = actions.slice(0, -1);
  // Le projet, puis les rubriques, puis les autres liens ; un menu simple de l'équipe garde son ordre
  const [avant, apres] = needs.length ? [direct.filter((l) => l.href === PROJECT_PATH), direct.filter((l) => l.href !== PROJECT_PATH)] : [direct, []];
  const lien = (r: MenuLink) =>
    r.href === PROJECT_PATH ? (
      <LienMonProjet key={r.key} href={r.href} title={r.title} className="me-1 inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full bg-brand-soft px-4 text-sm font-semibold text-brand transition-colors hover:text-brand-ink 2xl:text-[0.9375rem]">
        <Compass size={18} weight="bold" aria-hidden />
        {r.label}
      </LienMonProjet>
    ) : (
      <Link key={r.key} href={r.href} title={r.title} className={ITEM}>
        {r.label}
      </Link>
    );
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-4 px-4 sm:px-6 lg:gap-4 lg:px-8 xl:gap-6">
        <Logo />
        <nav aria-label={tf('site.commun.rubriques_principales', 'Rubriques principales')} className="relative hidden items-center lg:flex xl:gap-1">
          {avant.map(lien)}
          {(needs.length > 0 || more.length > 0) && (
            <MoreMenu wide={needs.length > 0 || more.length > 6} summary={needs.length ? t('menu.besoins', 'Rubriques') : t('menu.more', 'Plus')} summaryClassName={SUMMARY}>
              {needs.length > 0 ? (
                <ul className={`${PANEL} grid max-h-[calc(100dvh-5rem)] w-[min(62rem,calc(100vw-17.5rem))] grid-cols-3 gap-x-4 gap-y-6 overflow-y-auto overscroll-contain p-5 xl:grid-cols-4 xl:p-6`}>
                  {[...needs, ...(more.length ? [{ key: 'autres', label: t('menu.autres_rubriques', 'Autres rubriques'), children: more }] : [])].map((n) => (
                    <li key={n.key}>
                      <p className="px-2.5 font-display text-[0.9375rem] font-semibold text-brand-ink">{n.label}</p>
                      <ul className="mt-1.5">
                        {n.children.map((l) => (
                          <li key={l.key}>
                            <MenuEntry link={l} />
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className={`${PANEL} grid gap-0.5 p-2 ${more.length > 6 ? 'w-[36rem] grid-cols-2' : 'w-72'}`}>
                  {more.map((r) => (
                    <li key={r.key}>
                      <MenuEntry link={r} />
                    </li>
                  ))}
                </ul>
              )}
            </MoreMenu>
          )}
          {apres.map(lien)}
        </nav>
        <div className="ml-auto hidden items-center gap-1 lg:flex xl:gap-2">
          {secondary.map((a) => (
            <Link key={a.key} href={a.href} className="hidden whitespace-nowrap rounded-full px-3 py-2.5 text-sm font-semibold text-brand-ink hover:bg-page xl:inline-flex">
              {a.label}
            </Link>
          ))}
          <NotificationBell />
          <AccountButton />
          {primary && (
            <Link href={primary.href} className="inline-flex h-11 items-center whitespace-nowrap rounded-full border-[1.5px] border-line-strong bg-card px-4 text-sm font-semibold text-brand-ink transition-colors hover:border-brand hover:text-brand xl:px-5">
              {primary.label}
            </Link>
          )}
        </div>
        <div className="ml-auto lg:hidden">
          <MobileNav direct={direct} needs={needs} links={more} actions={actions} loginLabel={t('menu.login', 'Se connecter')} />
        </div>
      </div>
    </header>
  );
}
