'use client';

import { msg } from '@/lib/content/shared';
import { Bell, BellRinging, Briefcase, Buildings, ChatCircleText, Coins, Compass, Gauge, GraduationCap, Handshake, Heart, Package, Tooth, Tray, UserCircle, Wrench } from '@phosphor-icons/react/dist/ssr';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { clientFetch } from '@/lib/api';
import { useDictionary } from '@/lib/content/use-dictionary';
import { termsHref } from '@/components/auth/terms-acceptance';
import { loginHref, useMe } from '@/lib/session';

const NAV = [
  { href: '/espace', label: msg('espace.menu.apercu', 'Aperçu'), icon: Gauge, exact: true },
  { href: '/espace/demandes', label: msg('espace.menu.mes_demandes', 'Mes demandes'), icon: Tray },
  { href: '/espace/annonces', label: msg('espace.menu.mes_annonces', 'Mes annonces'), icon: Buildings },
  // Annonceurs de Cession (praticien, repreneur) et revendeurs de matériel (praticien)
  { href: '/espace/cessions', label: msg('espace.cessions.menu', 'Mes cessions'), icon: Handshake, for: ['practitioner', 'buyer'] },
  { href: '/espace/reventes', label: msg('espace.reventes.menu', 'Mes reventes'), icon: Wrench, for: ['practitioner'] },
  { href: '/espace/projets', label: msg('espace.menu.amenagement_et_travaux', 'Aménagement et travaux'), icon: Compass },
  { href: '/espace/career', label: msg('espace.menu.emploi', 'Emploi'), icon: Briefcase },
  { href: '/espace/academy', label: msg('espace.menu.formations', 'Formations'), icon: GraduationCap },
  { href: '/espace/lab', label: msg('espace.menu.laboratoire', 'Laboratoire'), icon: Tooth },
  { href: '/espace/messages', label: msg('espace.menu.messages', 'Messages'), icon: ChatCircleText, badge: 'chat' as const },
  { href: '/espace/commandes', label: msg('espace.menu.commandes', 'Commandes'), icon: Package },
  { href: '/espace/favoris', label: msg('espace.menu.favoris', 'Favoris'), icon: Heart },
  { href: '/espace/alertes', label: msg('espace.menu.alertes', 'Alertes'), icon: BellRinging },
  { href: '/espace/credits', label: msg('espace.menu.credits', 'Crédits'), icon: Coins },
  { href: '/espace/notifications', label: msg('espace.menu.notifications', 'Notifications'), icon: Bell },
  { href: '/espace/profil', label: msg('espace.menu.profil_et_securite', 'Profil et sécurité'), icon: UserCircle },
];

/** Espace personnel : menu latéral sur ordinateur, onglets défilants sur mobile. Réservé aux comptes connectés. */
export function AccountShell({ children }: { children: React.ReactNode }) {
  const { t: tf } = useDictionary();
  const { data: me, isPending } = useMe();
  const pathname = usePathname();
  const router = useRouter();
  const dictionary = useDictionary();
  const unread = useQuery({ queryKey: ['chat-unread'], enabled: !!me, refetchInterval: 30_000, queryFn: () => clientFetch<{ unread: number }>('/api/chat/unread') });

  useEffect(() => {
    if (!isPending && !me) router.replace(loginHref(pathname));
    // #59 : conditions à accepter (compte créé par l'équipe, nouvelle version) avant d'utiliser l'espace
    else if (me?.termsRequired) router.replace(termsHref(pathname));
  }, [isPending, me, pathname, router]);

  if (isPending || !me || me.termsRequired) return <div className="mx-auto h-[60vh] max-w-[1200px] animate-pulse px-4 py-8" aria-busy />;

  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname.startsWith(href));
  return (
    <div className="mx-auto grid max-w-[1200px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10 lg:px-8 lg:py-10">
      <nav aria-label={tf('espace.menu.mon_espace', 'Mon espace')} className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0">
        <p className="mb-4 hidden text-sm text-subtle lg:block">
          {tf('espace.menu.bonjour', 'Bonjour') + ' '}<strong className="text-ink">{me.firstName}</strong>
        </p>
        <ul className="flex gap-1 lg:flex-col">
          {NAV.filter((n) => !n.for || n.for.includes(me.accountType)).map((n) => {
            const active = isActive(n.href, n.exact);
            const count = n.badge === 'chat' ? unread.data?.unread ?? 0 : 0;
            return (
              <li key={n.href} className="shrink-0">
                <Link
                  href={n.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex h-11 items-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-medium transition-colors ${active ? 'bg-brand-soft text-brand-ink' : 'text-subtle hover:bg-card hover:text-ink'}`}
                >
                  <n.icon size={20} weight={active ? 'fill' : 'regular'} aria-hidden />
                  {dictionary.tm(n.label)}
                  {count > 0 && <span className="ml-auto rounded-full bg-brand px-1.5 text-xs font-bold text-white" aria-label={tf('espace.menu.count_non_lus', '{count} non lus', { count })}>{count}</span>}
                </Link>
              </li>
            );
          })}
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
