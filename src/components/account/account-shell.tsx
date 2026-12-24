'use client';

import { msg, type Msg } from '@/lib/content/shared';
import { Bell, BellRinging, Briefcase, Buildings, CaretDown, ChatCircleText, Coins, Compass, DotsThreeOutline, Gauge, GraduationCap, Handshake, Heart, Package, SignOut, Tooth, Tray, UserCircle, UsersThree, Wrench } from '@phosphor-icons/react/dist/ssr';
import type { Icon } from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Unavailable } from '@/components/unavailable';
import { pollUnlessRefused } from '@/lib/query-client';
import { clientFetch } from '@/lib/api';
import { useDictionary } from '@/lib/content/use-dictionary';
import { termsHref } from '@/components/auth/terms-acceptance';
import { useNotifications } from '@/lib/notifications';
import { loginHref, pathWithSearch, requestLogout, useMe } from '@/lib/session';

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
  { href: '/espace/equipe', label: msg('espace.menu.equipe', 'Équipe'), icon: UsersThree, primary: (me) => !!me.organizations?.length, only: true },
  { href: '/espace/profil', label: msg('espace.menu.profil_et_securite', 'Profil et sécurité'), icon: UserCircle, primary: ALL },
];

/** Espace personnel : menu latéral sur ordinateur, onglets défilants sur mobile. Réservé aux comptes connectés. */
export function AccountShell({ children }: { children: React.ReactNode }) {
  const { t: tf } = useDictionary();
  const { data: me, isPending, isError, refetch } = useMe();
  const pathname = usePathname();
  const router = useRouter();
  const dictionary = useDictionary();
  const [showMore, setShowMore] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const unread = useQuery({ queryKey: ['chat-unread'], enabled: !!me, refetchInterval: pollUnlessRefused(30_000), queryFn: () => clientFetch<{ unread: number }>('/api/chat/unread') });
  const notifications = useNotifications(!!me);

  // Adresse complète (chemin + paramètres) : un lien prérempli (ex. ?ville= du bloc « Étapes suivantes ») survit à la connexion
  const search = useSearchParams().toString();
  useEffect(() => {
    const here = pathWithSearch(pathname, search);
    // Panne pendant la lecture de la session : elle est peut-être bonne, on ne renvoie pas vers la connexion
    if (!isPending && !me && !isError) router.replace(loginHref(here));
    // #59 : conditions à accepter (compte créé par l'équipe, nouvelle version) avant d'utiliser l'espace
    else if (me?.termsRequired) router.replace(termsHref(here));
  }, [isPending, isError, me, pathname, search, router]);

  // parcours-12 : sur mobile (onglets défilants), l'onglet de la page affichée est ramené au centre
  useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !active || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  }, [pathname, me, showMore]);

  if (isError && !me) return <div className="mx-auto max-w-[1200px] px-4 py-8"><Unavailable onRetry={() => void refetch()} /></div>;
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
          className={`flex h-11 items-center gap-2.5 whitespace-nowrap rounded-full px-4 text-[0.9375rem] font-medium transition-colors ${active ? 'bg-navy font-semibold text-white' : 'text-brand-ink hover:bg-page'}`}
        >
          <n.icon size={20} weight={active ? 'fill' : 'regular'} aria-hidden className="shrink-0" />
          {/* Libellé trop long pour la colonne : sur deux lignes, sans rétrécir l'icône */}
          <span className="lg:min-w-0 lg:whitespace-normal lg:leading-tight">{dictionary.tm(n.label)}</span>
          {count > 0 && <span className="ml-auto shrink-0 rounded-full bg-teal px-1.5 text-xs font-bold text-navy" aria-label={count > 1 ? tf('espace.menu.count_non_lus', '{count} non lus', { count }) : tf('espace.menu.un_non_lu', '1 non lu')}>{count}</span>}
        </Link>
      </li>
    );
  };
  return (
    <div className="mx-auto grid max-w-[1280px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10 lg:px-8 lg:py-10">
      <nav ref={navRef} aria-label={tf('espace.menu.mon_espace', 'Mon espace')} className="-mx-4 overflow-x-auto px-4 lg:sticky lg:top-24 lg:mx-0 lg:self-start lg:overflow-visible lg:rounded-[1.75rem] lg:bg-card lg:p-4 lg:shadow-card">
        <p className="mb-3 hidden px-4 pt-1 text-[0.9375rem] text-subtle lg:block">
          {tf('espace.menu.bonjour', 'Bonjour') + ' '}<strong className="text-ink">{me.firstName}</strong>
        </p>
        <ul className="flex gap-1 lg:flex-col">
          {primary.map(entry)}
          {secondary.length > 0 && (
            <li className="shrink-0">
              <button type="button" aria-expanded={showMore} aria-controls="espace-menu-plus" onClick={() => setShowMore((v) => !v)} className="flex h-11 w-full items-center gap-2.5 whitespace-nowrap rounded-full px-4 text-[0.9375rem] font-medium text-brand-ink hover:bg-page">
                <DotsThreeOutline size={20} aria-hidden className="shrink-0" />
                {showMore ? tf('espace.menu.moins', 'Moins') : tf('espace.menu.plus', 'Plus')}
                <CaretDown size={14} aria-hidden className={`ml-auto shrink-0 transition-transform ${showMore ? 'rotate-180' : ''}`} />
              </button>
            </li>
          )}
          {showMore && secondary.length > 0 && (
            <li id="espace-menu-plus" className="contents">
              <ul className="contents">{secondary.map(entry)}</ul>
            </li>
          )}
          <li className="shrink-0 lg:mt-3 lg:border-t lg:border-line lg:pt-3">
            <button type="button" onClick={() => void requestLogout()} className="flex h-11 w-full items-center gap-2.5 whitespace-nowrap rounded-full px-4 text-[0.9375rem] font-medium text-brand-ink hover:bg-page">
              <SignOut size={20} aria-hidden className="shrink-0" />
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
        <h1 className="text-[1.75rem] font-bold leading-tight text-brand-ink sm:text-[2.125rem]">{title}</h1>
        {subtitle && <p className="mt-1.5 text-[1.0625rem] text-subtle">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius)] bg-card p-10 text-center shadow-card">
      <p className="font-display text-lg font-semibold text-brand-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-subtle">{text}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
