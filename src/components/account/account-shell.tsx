'use client';

import { msg, type Msg } from '@/lib/content/shared';
import { Bell, BellRinging, Briefcase, Buildings, CaretDown, ChatCircleText, Coins, Compass, DotsThreeOutline, Gauge, GraduationCap, Handshake, Heart, Package, SignOut, Tooth, Tray, UserCircle, Wrench } from '@phosphor-icons/react/dist/ssr';
import type { Icon } from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { clientFetch } from '@/lib/api';
import { useDictionary } from '@/lib/content/use-dictionary';
import { termsHref } from '@/components/auth/terms-acceptance';
import { useNotifications } from '@/lib/notifications';
import { loginHref, logout, useMe } from '@/lib/session';

type Me = NonNullable<ReturnType<typeof useMe>['data']>;
type NavEntry = { href: string; label: Msg; icon: Icon; exact?: boolean; badge?: 'chat' | 'notif'; primary?: (me: Me) => boolean; /** Réservée aux profils `primary` (jamais sous « Plus ») */ only?: boolean };

const ALL = () => true;
const is = (...types: string[]) => (me: Me) => types.includes(me.accountType);
const hasOrg = (...types: string[]) => (me: Me) => !!me.organizations?.some((o) => types.includes(o.type));
const or = (...fns: ((me: Me) => boolean)[]) => (me: Me) => fns.some((f) => f(me));

/**
 * Menu de l'espace adapté au profil (parcours-11) : les entrées utiles au profil d'abord, les autres sous « Plus »
 * (rien n'est caché définitivement : un compte peut publier hors de son profil). Benchmark : Leboncoin, Malt, Indeed
 * (espaces candidat / recruteur distincts), Airbnb (menus hôte / voyageur).
 */
const NAV: NavEntry[] = [
  { href: '/espace', label: msg('espace.menu.apercu', 'Aperçu'), icon: Gauge, exact: true, primary: ALL },
  { href: '/espace/demandes', label: msg('espace.menu.mes_demandes', 'Mes demandes'), icon: Tray, primary: ALL },
  { href: '/espace/annonces', label: msg('espace.menu.mes_annonces', 'Mes annonces'), icon: Buildings, primary: is('practitioner', 'owner', 'agency', 'advertiser') },
  // Annonceurs de Cession (praticien, repreneur) et revendeurs de matériel (praticien)
  { href: '/espace/cessions', label: msg('espace.cessions.menu', 'Mes cessions'), icon: Handshake, primary: is('practitioner', 'buyer'), only: true },
  { href: '/espace/reventes', label: msg('espace.reventes.menu', 'Mes reventes'), icon: Wrench, primary: is('practitioner'), only: true },
  { href: '/espace/projets', label: msg('espace.menu.amenagement_et_travaux', 'Aménagement et travaux'), icon: Compass, primary: or(is('practitioner', 'designbuild_pro'), hasOrg('design_firm', 'contractor')) },
  { href: '/espace/career', label: msg('espace.menu.emploi', 'Emploi'), icon: Briefcase, primary: or(is('practitioner', 'candidate', 'student'), hasOrg('cabinet', 'lab')) },
  { href: '/espace/academy', label: msg('espace.menu.formations', 'Formations'), icon: GraduationCap, primary: is('practitioner', 'training_org', 'candidate', 'student') },
  { href: '/espace/lab', label: msg('espace.menu.laboratoire', 'Laboratoire'), icon: Tooth, primary: or(is('practitioner', 'lab'), hasOrg('lab')) },
  { href: '/espace/messages', label: msg('espace.menu.messages', 'Messages'), icon: ChatCircleText, badge: 'chat', primary: ALL },
  { href: '/espace/commandes', label: msg('espace.menu.commandes', 'Commandes'), icon: Package, primary: is('practitioner', 'lab', 'student') },
  { href: '/espace/favoris', label: msg('espace.menu.favoris', 'Favoris'), icon: Heart, primary: ALL },
  { href: '/espace/alertes', label: msg('espace.menu.alertes', 'Alertes'), icon: BellRinging, primary: is('practitioner', 'owner', 'agency', 'buyer', 'candidate', 'student') },
  { href: '/espace/credits', label: msg('espace.menu.credits', 'Crédits'), icon: Coins, primary: or(is('practitioner', 'owner', 'agency', 'advertiser'), hasOrg('cabinet', 'agency', 'lab')) },
  { href: '/espace/notifications', label: msg('espace.menu.notifications', 'Notifications'), icon: Bell, badge: 'notif', primary: ALL },
  { href: '/espace/profil', label: msg('espace.menu.profil_et_securite', 'Profil et sécurité'), icon: UserCircle, primary: ALL },
];

/** Espace personnel : menu latéral sur ordinateur, onglets défilants sur mobile. Réservé aux comptes connectés. */
export function AccountShell({ children }: { children: React.ReactNode }) {
  const { t: tf } = useDictionary();
  const { data: me, isPending } = useMe();
  const pathname = usePathname();
  const router = useRouter();
  const dictionary = useDictionary();
  const [showMore, setShowMore] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const unread = useQuery({ queryKey: ['chat-unread'], enabled: !!me, refetchInterval: 30_000, queryFn: () => clientFetch<{ unread: number }>('/api/chat/unread') });
  const notifications = useNotifications(!!me);

  useEffect(() => {
    if (!isPending && !me) router.replace(loginHref(pathname));
    // #59 : conditions à accepter (compte créé par l'équipe, nouvelle version) avant d'utiliser l'espace
    else if (me?.termsRequired) router.replace(termsHref(pathname));
  }, [isPending, me, pathname, router]);

  // parcours-12 : sur mobile (onglets défilants), l'onglet de la page affichée est ramené au centre
  useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !active || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  }, [pathname, me, showMore]);

  if (isPending || !me || me.termsRequired) return <div className="mx-auto h-[60vh] max-w-[1200px] animate-pulse px-4 py-8" aria-busy />;

  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname === href || pathname.startsWith(href + '/'));
  const primary = NAV.filter((n) => n.primary?.(me) || isActive(n.href, n.exact));
  const secondary = NAV.filter((n) => !primary.includes(n) && !n.only);
  const entry = (n: NavEntry) => {
    const active = isActive(n.href, n.exact);
    const count = n.badge === 'chat' ? unread.data?.unread ?? 0 : n.badge === 'notif' ? notifications.data?.unread ?? 0 : 0;
    return (
      <li key={n.href} className="shrink-0">
        <Link
          href={n.href}
          aria-current={active ? 'page' : undefined}
          className={`flex h-11 items-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-medium transition-colors ${active ? 'bg-brand-soft text-brand-ink' : 'text-subtle hover:bg-card hover:text-ink'}`}
        >
          <n.icon size={20} weight={active ? 'fill' : 'regular'} aria-hidden />
          {dictionary.tm(n.label)}
          {count > 0 && <span className="ml-auto rounded-full bg-brand px-1.5 text-xs font-bold text-white" aria-label={count > 1 ? tf('espace.menu.count_non_lus', '{count} non lus', { count }) : tf('espace.menu.un_non_lu', '1 non lu')}>{count}</span>}
        </Link>
      </li>
    );
  };
  return (
    <div className="mx-auto grid max-w-[1200px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10 lg:px-8 lg:py-10">
      <nav ref={navRef} aria-label={tf('espace.menu.mon_espace', 'Mon espace')} className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0">
        <p className="mb-4 hidden text-sm text-subtle lg:block">
          {tf('espace.menu.bonjour', 'Bonjour') + ' '}<strong className="text-ink">{me.firstName}</strong>
        </p>
        <ul className="flex gap-1 lg:flex-col">
          {primary.map(entry)}
          {secondary.length > 0 && (
            <li className="shrink-0">
              <button type="button" aria-expanded={showMore} aria-controls="espace-menu-plus" onClick={() => setShowMore((v) => !v)} className="flex h-11 w-full items-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-medium text-subtle hover:bg-card hover:text-ink">
                <DotsThreeOutline size={20} aria-hidden />
                {showMore ? tf('espace.menu.moins', 'Moins') : tf('espace.menu.plus', 'Plus')}
                <CaretDown size={14} aria-hidden className={`ml-auto transition-transform ${showMore ? 'rotate-180' : ''}`} />
              </button>
            </li>
          )}
          {showMore && secondary.length > 0 && (
            <li id="espace-menu-plus" className="contents">
              <ul className="contents">{secondary.map(entry)}</ul>
            </li>
          )}
          <li className="shrink-0 lg:mt-3 lg:border-t lg:border-line lg:pt-3">
            <button type="button" onClick={() => void logout()} className="flex h-11 w-full items-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-medium text-subtle hover:bg-card hover:text-ink">
              <SignOut size={20} aria-hidden />
              {tf('espace.menu.se_deconnecter', 'Se déconnecter')}
            </button>
          </li>
        </ul>
      </nav>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-subtle">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-10 text-center">
      <p className="font-semibold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-subtle">{text}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
