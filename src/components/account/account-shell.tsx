'use client';

import { msg, type Msg } from '@/lib/content/shared';
import { ArrowsLeftRight, Bell, BellRinging, Briefcase, Buildings, CaretDown, ChatCircleText, ClipboardText, Coins, Compass, Gauge, GraduationCap, Handshake, HardHat, Heart, List, Package, Phone, SignOut, Tooth, Tray, UserCircle, UsersThree, Wrench } from '@phosphor-icons/react/dist/ssr';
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
import { SWITCH_ACCOUNT } from '@/components/auth/session-ouverte';
import { useSiteInfo } from '@/lib/site/context';
import { useUsages, type Usages } from '@/lib/usages';
import { loginHref, pathWithSearch, requestLogout, useMe } from '@/lib/session';

type Me = NonNullable<ReturnType<typeof useMe>['data']>;
type Activity = Usages['activity'];
/** `base` : toujours visible ; `services` : ce que l'on publie ou utilise ; `compte` : le reste, replié. */
type Groupe = 'base' | 'services' | 'compte';
type Volet = 'services' | 'compte' | 'autres';
type NavEntry = {
  groupe: Groupe;
  href: string;
  label: Msg;
  icon: Icon;
  exact?: boolean;
  badge?: 'chat' | 'notif';
  /** Utile à ce profil : dans son groupe. Sinon, sous « Autres services », sauf `only` (la page serait vide). */
  profil: (me: Me) => boolean;
  /** Le compte s'en sert déjà : dans son groupe, quel que soit le profil choisi à l'inscription. */
  usage?: keyof Activity;
  only?: boolean;
};

const ALL = () => true;
const is = (...types: string[]) => (me: Me) => types.includes(me.accountType);
const hasOrg = (...types: string[]) => (me: Me) => !!me.organizations?.some((o) => types.includes(o.type));
const or = (...fns: ((me: Me) => boolean)[]) => (me: Me) => fns.some((f) => f(me));
const pro = or(is('designbuild_pro'), hasOrg('design_firm', 'contractor'));

/**
 * Menu de l'espace, rangé par usage : quatre entrées fixes, puis « Mes annonces et services » et « Mon compte », repliables. Une entrée
 * inutile au profil et jamais utilisée passe sous « Autres services » : rien n'est introuvable, un compte peut agir hors de son profil.
 */
const NAV: NavEntry[] = [
  { groupe: 'base', href: '/espace', label: msg('espace.menu.apercu', 'Aperçu'), icon: Gauge, exact: true, profil: ALL },
  { groupe: 'base', href: '/espace/projets', label: msg('projet.menu.mon_projet', 'Mon projet de cabinet'), icon: Compass, profil: (me) => concerne(me.accountType) },
  { groupe: 'base', href: '/espace/demandes', label: msg('espace.menu.mes_demandes', 'Mes demandes'), icon: Tray, profil: ALL },
  { groupe: 'base', href: '/espace/messages', label: msg('espace.menu.mes_echanges', 'Mes échanges'), icon: ChatCircleText, badge: 'chat', profil: ALL },
  { groupe: 'services', href: '/espace/annonces', label: msg('espace.menu.annonces_immobilieres', 'Annonces immobilières'), icon: Buildings, profil: is('owner', 'agency'), usage: 'listings' },
  { groupe: 'services', href: '/espace/cessions', label: msg('espace.cessions.menu', 'Mes cessions'), icon: Handshake, profil: is('buyer'), usage: 'transfers' },
  { groupe: 'services', href: '/espace/reventes', label: msg('espace.reventes.menu', 'Mes reventes'), icon: Wrench, profil: () => false, usage: 'resales' },
  { groupe: 'services', href: '/espace/pro', label: msg('projet.menu.profil_pro', 'Mon profil professionnel'), icon: HardHat, exact: true, profil: pro, usage: 'pro' },
  { groupe: 'services', href: '/espace/pro/demandes', label: msg('projet.menu.demandes_pro', 'Demandes de projet reçues'), icon: ClipboardText, profil: pro, usage: 'pro', only: true },
  { groupe: 'services', href: '/espace/career', label: msg('espace.menu.emploi', 'Emploi'), icon: Briefcase, profil: is('candidate', 'student'), usage: 'career' },
  { groupe: 'services', href: '/espace/lab', label: msg('espace.menu.laboratoire', 'Laboratoire'), icon: Tooth, profil: or(is('lab'), hasOrg('lab')), usage: 'lab' },
  { groupe: 'services', href: '/espace/academy', label: msg('espace.menu.formations', 'Formations'), icon: GraduationCap, profil: is('training_org'), usage: 'academy' },
  { groupe: 'services', href: '/espace/commandes', label: msg('espace.menu.commandes', 'Commandes'), icon: Package, profil: () => false, usage: 'orders' },
  { groupe: 'compte', href: '/espace/notifications', label: msg('espace.menu.notifications', 'Notifications'), icon: Bell, badge: 'notif', profil: ALL },
  { groupe: 'compte', href: '/espace/favoris', label: msg('espace.menu.favoris', 'Favoris'), icon: Heart, profil: ALL },
  { groupe: 'compte', href: '/espace/alertes', label: msg('espace.menu.alertes', 'Alertes'), icon: BellRinging, profil: ALL },
  { groupe: 'compte', href: '/espace/profil', label: msg('espace.menu.profil_et_securite', 'Profil et sécurité'), icon: UserCircle, profil: ALL },
  { groupe: 'compte', href: '/espace/equipe', label: msg('espace.menu.equipe', 'Équipe'), icon: UsersThree, profil: (me) => !!me.organizations?.length, only: true },
  { groupe: 'compte', href: '/espace/credits', label: msg('espace.menu.credits', 'Crédits'), icon: Coins, profil: ALL },
];

/** Espace personnel : menu latéral sur ordinateur, repliable sur téléphone (un bouton dit où l'on est). Réservé aux comptes connectés. */
export function AccountShell({ children }: { children: React.ReactNode }) {
  const { t: tf, tm } = useDictionary();
  const { data: me, isPending, isError, refetch } = useMe();
  const pathname = usePathname();
  const router = useRouter();
  const info = useSiteInfo();
  /** Groupes ouverts ou fermés à la main ; sinon, voir `deplie`. */
  const [choix, setChoix] = useState<Partial<Record<Volet, boolean>>>({});
  const boutonMenu = useRef<HTMLButtonElement>(null);
  const panneau = useRef<HTMLDivElement>(null);
  /** Page sur laquelle le menu du téléphone a été ouvert : il se referme dès que l'on en change. */
  const [ouvertSur, setOuvertSur] = useState<string | null>(null);
  const unread = useQuery({ queryKey: ['chat-unread'], enabled: !!me, refetchInterval: pollUnlessRefused(30_000), queryFn: () => clientFetch<{ unread: number }>('/api/chat/unread') });
  const notifications = useNotifications(!!me);
  const monProjet = useDestination(LISTE_PROJETS);
  const usages = useUsages(!!me);
  const ouvert = ouvertSur === pathname;
  const pret = !!me && !me.termsRequired;

  // Adresse complète (chemin + paramètres) : un lien prérempli (ex. ?ville= du bloc « Étapes suivantes ») survit à la connexion
  const search = useSearchParams().toString();
  useEffect(() => {
    const here = pathWithSearch(pathname, search);
    // Panne pendant la lecture de la session : elle est peut-être bonne, on ne renvoie pas vers la connexion
    if (!isPending && !me && !isError) router.replace(loginHref(here));
    // #59 : conditions à accepter (compte créé par l'équipe, nouvelle version) avant d'utiliser l'espace
    else if (me?.termsRequired) router.replace(termsHref(here));
  }, [isPending, isError, me, pathname, search, router]);

  // Menu plus haut que l'écran : l'entrée de la page ouverte est amenée dans la partie visible, sans bouger la page
  useEffect(() => {
    const box = panneau.current;
    const actif = box?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!box || !actif) return;
    const [b, a] = [box.getBoundingClientRect(), actif.getBoundingClientRect()];
    if (a.top < b.top || a.bottom > b.bottom) box.scrollTop += a.top - b.top - (b.height - a.height) / 2;
  }, [pathname, ouvert, pret, usages.data]);

  if (isError && !me) return <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8"><Unavailable onRetry={() => void refetch()} /></div>;
  if (isPending || !me || me.termsRequired) return <div className="mx-auto h-[60vh] max-w-[1280px] animate-pulse px-4 py-8" aria-busy />;

  const isActive = (n: NavEntry) => (n.exact ? pathname === n.href : pathname === n.href || pathname.startsWith(n.href + '/'));
  const utile = (n: NavEntry) => n.profil(me) || (!!n.usage && !!usages.data?.activity[n.usage]);
  const nonLu = (n: NavEntry) => (n.badge === 'chat' ? unread.data?.unread ?? 0 : n.badge === 'notif' ? notifications.data?.unread ?? 0 : 0);
  const somme = (l: NavEntry[]) => l.reduce((t, n) => t + nonLu(n), 0);
  // La page la plus précise l'emporte (/espace/pro/demandes plutôt que /espace/pro)
  const ici = NAV.filter(isActive).sort((x, y) => y.href.length - x.href.length)[0];
  const utiles = NAV.filter(utile);
  const autres = NAV.filter((n) => !utile(n) && (!n.only || n === ici));
  const services = utiles.filter((n) => n.groupe === 'services');
  const annoncesEtServices = tf('espace.menu.annonces_et_services', 'Mes annonces et services');
  const volets: { cle: Volet; titre: string; entrees: NavEntry[] }[] = [
    { cle: 'services', titre: annoncesEtServices, entrees: services },
    { cle: 'compte', titre: tf('projet.menu.compte', 'Mon compte'), entrees: utiles.filter((n) => n.groupe === 'compte') },
    // Rien d'utilisé encore : un seul groupe, replié, plutôt que « Mes annonces et services » vide et « Autres services »
    { cle: 'autres', titre: services.length ? tf('espace.menu.autres_services', 'Autres services') : annoncesEtServices, entrees: autres },
  ];
  /** Ouverts d'eux-mêmes : ce que le compte utilise, et le groupe de la page ouverte. */
  const deplie = (v: (typeof volets)[number]) => choix[v.cle] ?? (v.cle === 'services' || (!!ici && v.entrees.includes(ici)));

  const pastille = (count: number) =>
    count > 0 && <span className="ml-auto shrink-0 rounded-full bg-teal px-2 py-0.5 text-sm font-bold leading-none text-navy" aria-label={count > 1 ? tf('espace.menu.count_non_lus', '{count} non lus', { count }) : tf('espace.menu.un_non_lu', '1 non lu')}>{count}</span>;
  const entry = (n: NavEntry) => {
    const active = n === ici;
    return (
      <li key={n.href} className="min-w-0">
        <Link
          href={n.href === LISTE_PROJETS ? monProjet : n.href}
          aria-current={active ? 'page' : undefined}
          className={`flex min-h-11 items-center gap-2.5 rounded-full px-4 py-1.5 text-[0.9375rem] font-medium transition-colors ${active ? 'bg-navy font-semibold text-white' : 'text-brand-ink hover:bg-page'}`}
        >
          <n.icon size={20} weight={active ? 'fill' : 'regular'} aria-hidden className="shrink-0" />
          {/* Libellé trop long pour la colonne : sur deux lignes, sans rétrécir l'icône */}
          <span className="min-w-0 leading-tight">{tm(n.label)}</span>
          {pastille(nonLu(n))}
        </Link>
      </li>
    );
  };
  const total = somme(NAV);
  const ligne = 'flex min-h-11 w-full items-center gap-2.5 rounded-full px-4 text-[0.9375rem] font-medium text-brand-ink hover:bg-page';
  const liste = 'grid gap-x-1 sm:grid-cols-2 lg:grid-cols-1';
  return (
    <div className="mx-auto grid max-w-[1280px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[264px_minmax(0,1fr)] lg:gap-10 lg:px-8 lg:py-8">
      <nav
        aria-label={tf('espace.menu.mon_espace', 'Mon espace')}
        onKeyDown={(e) => {
          if (e.key !== 'Escape' || !ouvert) return;
          setOuvertSur(null);
          boutonMenu.current?.focus();
        }}
        className="rounded-[1.75rem] bg-card shadow-card lg:sticky lg:top-20 lg:self-start lg:overflow-hidden"
      >
        <button ref={boutonMenu} type="button" aria-expanded={ouvert} aria-controls="espace-menu" onClick={() => setOuvertSur(ouvert ? null : pathname)} className="flex min-h-14 w-full items-center gap-3 rounded-[1.75rem] px-5 text-left lg:hidden">
          <List size={22} aria-hidden className="shrink-0 text-brand-ink" />
          <span className="min-w-0 grow">
            <span className="block text-sm text-subtle">{tf('espace.menu.mon_espace', 'Mon espace')}</span>
            <span className="block truncate font-semibold text-brand-ink">{ici ? tm(ici.label) : tf('projet.menu.ouvrir', 'Ouvrir le menu')}</span>
          </span>
          {!ouvert && pastille(total)}
          <CaretDown size={18} aria-hidden className={`shrink-0 text-subtle transition-transform ${ouvert ? 'rotate-180' : ''}`} />
        </button>
        {/* Jamais plus haut que l'écran : le menu défile dans son cadre, la page derrière ne bouge pas */}
        <div ref={panneau} id="espace-menu" className={`${ouvert ? 'block' : 'hidden'} max-h-[calc(100dvh-10rem)] overflow-y-auto overscroll-contain px-2 pb-3 lg:block lg:max-h-[calc(100dvh-6rem)] lg:p-3`}>
          <p className="mb-2 hidden px-4 pt-1 text-[0.9375rem] text-subtle lg:block">
            {tf('espace.menu.bonjour', 'Bonjour') + ' '}<strong className="text-ink">{me.firstName}</strong>
          </p>
          <ul className={liste}>{utiles.filter((n) => n.groupe === 'base').map(entry)}</ul>
          {volets.map((v) => {
            if (!v.entrees.length) return null;
            const on = deplie(v);
            return (
              <div key={v.cle} className="mt-2 border-t border-line pt-2">
                <button type="button" aria-expanded={on} aria-controls={`espace-menu-${v.cle}`} onClick={() => setChoix((c) => ({ ...c, [v.cle]: !on }))} className="flex min-h-11 w-full items-center gap-2 rounded-full px-4 text-left text-sm font-semibold text-subtle hover:bg-page">
                  <span className="min-w-0 grow">{v.titre}</span>
                  {!on && pastille(somme(v.entrees))}
                  <CaretDown size={14} weight="bold" aria-hidden className={`shrink-0 transition-transform ${on ? 'rotate-180' : ''}`} />
                </button>
                <ul id={`espace-menu-${v.cle}`} hidden={!on} aria-label={v.titre} className={on ? liste : undefined}>{on && v.entrees.map(entry)}</ul>
              </div>
            );
          })}
          <div className="mt-2 border-t border-line pt-2">
            {info && (
              <a href={info.contact.phoneHref} className={ligne}>
                <Phone size={20} aria-hidden className="shrink-0" />
                <span className="min-w-0 leading-tight">
                  {tf('espace.menu.aide', 'Besoin d’aide ?')} <span dir="ltr" className="whitespace-nowrap font-semibold">{info.contact.phone}</span>
                </span>
              </a>
            )}
            <Link href={SWITCH_ACCOUNT} className={ligne}>
              <ArrowsLeftRight size={20} aria-hidden className="shrink-0" />
              {tf('site.commun.changer_de_compte', 'Changer de compte')}
            </Link>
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
      <p className="mx-auto mt-1 max-w-md text-[0.9375rem] text-subtle">{text}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
