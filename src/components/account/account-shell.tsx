'use client';

import { msg, type Msg } from '@/lib/content/shared';
import { Bell, BellRinging, Briefcase, Buildings, CaretDown, ChatCircleText, ClipboardText, Coins, Compass, DotsThreeOutline, Gauge, GraduationCap, Handshake, HardHat, Heart, List, Package, SignOut, Tooth, Tray, UserCircle, UsersThree, Wrench } from '@phosphor-icons/react/dist/ssr';
import type { Icon } from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Unavailable } from '@/components/unavailable';
import { pollUnlessRefused } from '@/lib/query-client';
import { clientFetch } from '@/lib/api';
import { concerne } from '@/lib/cabinet/api';
import { LISTE_PROJETS, useDestination } from '@/lib/cabinet/entree';
import { useDictionary } from '@/lib/content/use-dictionary';
import { termsHref } from '@/components/auth/terms-acceptance';
import { useNotifications } from '@/lib/notifications';
import { loginHref, pathWithSearch, requestLogout, useMe } from '@/lib/session';

type Me = NonNullable<ReturnType<typeof useMe>['data']>;
type NavEntry = { groupe?: Groupe; href: string; label: Msg; icon: Icon; exact?: boolean; badge?: 'chat' | 'notif'; primary?: (me: Me) => boolean; /** Réservée aux profils `primary` (jamais sous « Plus ») */ only?: boolean };

const ALL = () => true;
const is = (...types: string[]) => (me: Me) => types.includes(me.accountType);
const hasOrg = (...types: string[]) => (me: Me) => !!me.organizations?.some((o) => types.includes(o.type));
const or = (...fns: ((me: Me) => boolean)[]) => (me: Me) => fns.some((f) => f(me));

type Groupe = 'suivi' | 'publications' | 'activite' | 'compte';
/** Intitulés du menu ; « Aperçu » et « Mon projet » restent en tête, sans intitulé. */
const GROUPES: [Groupe, Msg][] = [
  ['suivi', msg('projet.menu.suivi', 'Mes échanges')],
  ['publications', msg('projet.menu.publications', 'Mes annonces')],
  ['activite', msg('projet.menu.activite', 'Mon activité')],
  ['compte', msg('projet.menu.compte', 'Mon compte')],
];
const pro = or(is('designbuild_pro'), hasOrg('design_firm', 'contractor'));

/**
 * Menu de l'espace adapté au profil (parcours-11) : les entrées utiles au profil, sous quatre intitulés, les autres sous
 * « Plus » (rien n'est caché définitivement : un compte peut publier hors de son profil). Benchmark : Leboncoin, Malt, Indeed
 * (espaces candidat / recruteur distincts), Airbnb (menus hôte / voyageur).
 */
const NAV: NavEntry[] = [
  { href: '/espace', label: msg('espace.menu.apercu', 'Aperçu'), icon: Gauge, exact: true, primary: ALL },
  { href: '/espace/projets', label: msg('projet.menu.mon_projet', 'Mon projet de cabinet'), icon: Compass, primary: (me) => concerne(me.accountType) },
  { groupe: 'suivi', href: '/espace/demandes', label: msg('espace.menu.mes_demandes', 'Mes demandes'), icon: Tray, primary: ALL },
  { groupe: 'suivi', href: '/espace/messages', label: msg('espace.menu.messages', 'Messages'), icon: ChatCircleText, badge: 'chat', primary: ALL },
  { groupe: 'suivi', href: '/espace/notifications', label: msg('espace.menu.notifications', 'Notifications'), icon: Bell, badge: 'notif', primary: ALL },
  { groupe: 'suivi', href: '/espace/favoris', label: msg('espace.menu.favoris', 'Favoris'), icon: Heart, primary: ALL },
  { groupe: 'suivi', href: '/espace/alertes', label: msg('espace.menu.alertes', 'Alertes'), icon: BellRinging, primary: is('practitioner', 'owner', 'agency', 'buyer', 'candidate', 'student') },
  { groupe: 'publications', href: '/espace/annonces', label: msg('espace.menu.mes_annonces', 'Mes annonces'), icon: Buildings, primary: is('practitioner', 'owner', 'agency', 'advertiser') },
  // Annonceurs de Cession (praticien, repreneur) et revendeurs de matériel (praticien)
  { groupe: 'publications', href: '/espace/cessions', label: msg('espace.cessions.menu', 'Mes cessions'), icon: Handshake, primary: is('practitioner', 'buyer'), only: true },
  { groupe: 'publications', href: '/espace/reventes', label: msg('espace.reventes.menu', 'Mes reventes'), icon: Wrench, primary: is('practitioner'), only: true },
  { groupe: 'activite', href: '/espace/pro', label: msg('projet.menu.profil_pro', 'Mon profil professionnel'), icon: HardHat, exact: true, primary: pro },
  { groupe: 'activite', href: '/espace/pro/demandes', label: msg('projet.menu.demandes_pro', 'Demandes de projet reçues'), icon: ClipboardText, primary: pro, only: true },
  { groupe: 'activite', href: '/espace/career', label: msg('espace.menu.emploi', 'Emploi'), icon: Briefcase, primary: or(is('practitioner', 'candidate', 'student'), hasOrg('cabinet', 'lab')) },
  { groupe: 'activite', href: '/espace/lab', label: msg('espace.menu.laboratoire', 'Laboratoire'), icon: Tooth, primary: or(is('practitioner', 'lab'), hasOrg('lab')) },
  { groupe: 'activite', href: '/espace/academy', label: msg('espace.menu.formations', 'Formations'), icon: GraduationCap, primary: is('practitioner', 'training_org', 'candidate', 'student') },
  { groupe: 'activite', href: '/espace/commandes', label: msg('espace.menu.commandes', 'Commandes'), icon: Package, primary: is('practitioner', 'lab', 'student') },
  { groupe: 'compte', href: '/espace/profil', label: msg('espace.menu.profil_et_securite', 'Profil et sécurité'), icon: UserCircle, primary: ALL },
  { groupe: 'compte', href: '/espace/equipe', label: msg('espace.menu.equipe', 'Équipe'), icon: UsersThree, primary: (me) => !!me.organizations?.length, only: true },
  { groupe: 'compte', href: '/espace/credits', label: msg('espace.menu.credits', 'Crédits'), icon: Coins, primary: or(is('practitioner', 'owner', 'agency', 'advertiser'), hasOrg('cabinet', 'agency', 'lab')) },
];

/** Espace personnel : menu latéral sur ordinateur, repliable sur téléphone (un bouton dit où l'on est). Réservé aux comptes connectés. */
export function AccountShell({ children }: { children: React.ReactNode }) {
  const { t: tf } = useDictionary();
  const { data: me, isPending, isError, refetch } = useMe();
  const pathname = usePathname();
  const router = useRouter();
  const dictionary = useDictionary();
  const [showMore, setShowMore] = useState(false);
  const boutonMenu = useRef<HTMLButtonElement>(null);
  /** Page sur laquelle le menu du téléphone a été ouvert : il se referme dès que l'on en change. */
  const [ouvertSur, setOuvertSur] = useState<string | null>(null);
  const unread = useQuery({ queryKey: ['chat-unread'], enabled: !!me, refetchInterval: pollUnlessRefused(30_000), queryFn: () => clientFetch<{ unread: number }>('/api/chat/unread') });
  const notifications = useNotifications(!!me);
  const monProjet = useDestination(LISTE_PROJETS);

  // Adresse complète (chemin + paramètres) : un lien prérempli (ex. ?ville= du bloc « Étapes suivantes ») survit à la connexion
  const search = useSearchParams().toString();
  useEffect(() => {
    const here = pathWithSearch(pathname, search);
    // Panne pendant la lecture de la session : elle est peut-être bonne, on ne renvoie pas vers la connexion
    if (!isPending && !me && !isError) router.replace(loginHref(here));
    // #59 : conditions à accepter (compte créé par l'équipe, nouvelle version) avant d'utiliser l'espace
    else if (me?.termsRequired) router.replace(termsHref(here));
  }, [isPending, isError, me, pathname, search, router]);

  if (isError && !me) return <div className="mx-auto max-w-[1200px] px-4 py-8"><Unavailable onRetry={() => void refetch()} /></div>;
  if (isPending || !me || me.termsRequired) return <div className="mx-auto h-[60vh] max-w-[1200px] animate-pulse px-4 py-8" aria-busy />;

  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname === href || pathname.startsWith(href + '/'));
  const primary = NAV.filter((n) => n.primary?.(me) || isActive(n.href, n.exact));
  const secondary = NAV.filter((n) => !primary.includes(n) && !n.only);
  const entry = (n: NavEntry) => {
    const active = isActive(n.href, n.exact);
    const count = n.badge === 'chat' ? unread.data?.unread ?? 0 : n.badge === 'notif' ? notifications.data?.unread ?? 0 : 0;
    return (
      <li key={n.href} className="min-w-0">
        <Link
          href={n.href === LISTE_PROJETS ? monProjet : n.href}
          aria-current={active ? 'page' : undefined}
          className={`flex min-h-11 items-center gap-2.5 rounded-full px-4 py-1.5 text-[0.9375rem] font-medium transition-colors ${active ? 'bg-navy font-semibold text-white' : 'text-brand-ink hover:bg-page'}`}
        >
          <n.icon size={20} weight={active ? 'fill' : 'regular'} aria-hidden className="shrink-0" />
          {/* Libellé trop long pour la colonne : sur deux lignes, sans rétrécir l'icône */}
          <span className="min-w-0 leading-tight">{dictionary.tm(n.label)}</span>
          {count > 0 && <span className="ml-auto shrink-0 rounded-full bg-teal px-1.5 text-xs font-bold text-navy" aria-label={count > 1 ? tf('espace.menu.count_non_lus', '{count} non lus', { count }) : tf('espace.menu.un_non_lu', '1 non lu')}>{count}</span>}
        </Link>
      </li>
    );
  };
  const ici = NAV.filter((n) => isActive(n.href, n.exact)).sort((x, y) => y.href.length - x.href.length)[0];
  const ouvert = ouvertSur === pathname;
  const nonLus = (unread.data?.unread ?? 0) + (notifications.data?.unread ?? 0);
  const ligne = 'flex min-h-11 w-full items-center gap-2.5 rounded-full px-4 text-[0.9375rem] font-medium text-brand-ink hover:bg-page';
  return (
    <div className="mx-auto grid max-w-[1280px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10 lg:px-8 lg:py-10">
      <nav
        aria-label={tf('espace.menu.mon_espace', 'Mon espace')}
        onKeyDown={(e) => {
          if (e.key !== 'Escape' || !ouvert) return;
          setOuvertSur(null);
          boutonMenu.current?.focus();
        }}
        className="rounded-[1.75rem] bg-card shadow-card lg:self-start lg:p-4"
      >
        <button ref={boutonMenu} type="button" aria-expanded={ouvert} aria-controls="espace-menu" onClick={() => setOuvertSur(ouvert ? null : pathname)} className="flex min-h-14 w-full items-center gap-3 rounded-[1.75rem] px-5 text-left lg:hidden">
          <List size={22} aria-hidden className="shrink-0 text-brand-ink" />
          <span className="min-w-0 grow">
            <span className="block text-xs text-subtle">{tf('espace.menu.mon_espace', 'Mon espace')}</span>
            <span className="block truncate font-semibold text-brand-ink">{ici ? dictionary.tm(ici.label) : tf('projet.menu.ouvrir', 'Ouvrir le menu')}</span>
          </span>
          {nonLus > 0 && !ouvert && <span className="shrink-0 rounded-full bg-teal px-1.5 text-xs font-bold text-navy" aria-label={nonLus > 1 ? tf('espace.menu.count_non_lus', '{count} non lus', { count: nonLus }) : tf('espace.menu.un_non_lu', '1 non lu')}>{nonLus}</span>}
          <CaretDown size={18} aria-hidden className={`shrink-0 text-subtle transition-transform ${ouvert ? 'rotate-180' : ''}`} />
        </button>
        <div id="espace-menu" className={`${ouvert ? 'block' : 'hidden'} px-2 pb-3 lg:block lg:p-0`}>
          <p className="mb-3 hidden px-4 pt-1 text-[0.9375rem] text-subtle lg:block">
            {tf('espace.menu.bonjour', 'Bonjour') + ' '}<strong className="text-ink">{me.firstName}</strong>
          </p>
          <ul className="grid gap-x-1 sm:grid-cols-2 lg:grid-cols-1">{primary.filter((n) => !n.groupe).map(entry)}</ul>
          {GROUPES.map(([g, titre]) => {
            const entrees = primary.filter((n) => n.groupe === g);
            if (!entrees.length) return null;
            return (
              <div key={g} className="mt-4">
                <p id={`espace-menu-${g}`} className="px-4 pb-1 text-[0.8125rem] font-semibold text-subtle-2">{dictionary.tm(titre)}</p>
                <ul aria-labelledby={`espace-menu-${g}`} className="grid gap-x-1 sm:grid-cols-2 lg:grid-cols-1">{entrees.map(entry)}</ul>
              </div>
            );
          })}
          <div className="mt-3 border-t border-line pt-3">
            {secondary.length > 0 && (
              <button type="button" aria-expanded={showMore} aria-controls="espace-menu-plus" onClick={() => setShowMore((v) => !v)} className={ligne}>
                <DotsThreeOutline size={20} aria-hidden className="shrink-0" />
                {showMore ? tf('espace.menu.moins', 'Moins') : tf('espace.menu.plus', 'Plus')}
                <CaretDown size={14} aria-hidden className={`ml-auto shrink-0 transition-transform ${showMore ? 'rotate-180' : ''}`} />
              </button>
            )}
            <ul id="espace-menu-plus" hidden={!showMore} className="grid gap-x-1 sm:grid-cols-2 lg:grid-cols-1">{showMore && secondary.map(entry)}</ul>
            <button type="button" onClick={() => void requestLogout()} className={ligne}>
              <SignOut size={20} aria-hidden className="shrink-0" />
              {tf('espace.menu.se_deconnecter', 'Se déconnecter')}
            </button>
          </div>
        </div>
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
