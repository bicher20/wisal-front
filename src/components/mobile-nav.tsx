'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { ArrowRight, Bell, Compass, Gauge, List, SignOut, X } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { RubricIcon } from './ui/rubric-icon';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { UnreadBadge } from '@/components/notification-bell';
import type { MenuLink } from '@/lib/content/menus';
import { useNotifications } from '@/lib/notifications';
import { PROJECT_PATH } from '@/lib/rubrics';
import { loginHrefFrom, requestLogout, useMe } from '@/lib/session';

// rien-en-dur: sélecteur CSS des éléments focusables (non affiché)
const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Menu mobile : panneau plein écran rendu dans un portail (hors de l'en-tête, dont le backdrop-filter rognait un
 * panneau `fixed` à 48 px — parcours-01). Dialogue modal : focus piégé, Échap ferme et rend le focus au bouton,
 * défilement de la page bloqué. Connecté : Mon espace, Notifications (non lues), Se déconnecter.
 * Liens et boutons : menus de l'admin (voir SiteHeader). Le projet de cabinet d'abord, puis les liens rangés par besoin ;
 * un menu simple de l'équipe (sans besoin) reste une grille de rubriques.
 */
export function MobileNav({ direct, needs, links: rest, actions, loginLabel }: { direct: MenuLink[]; needs: MenuLink[]; links: MenuLink[]; actions: MenuLink[]; loginLabel: string }) {
  const { t: tf } = useDictionary();
  const { data: me } = useMe();
  const notifications = useNotifications(!!me);
  const unread = notifications.data?.unread ?? 0;
  // Boutons : le dernier (bouton principal) en premier, comme sur ordinateur à droite
  const primary = actions.at(-1);
  const secondary = actions.slice(0, -1);
  const project = direct.find((l) => l.href === PROJECT_PATH);
  const links = [...direct.filter((l) => l !== project), ...rest];
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);


  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const panel = panelRef.current;
    panel?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        toggleRef.current?.focus();
        return;
      }
      if (e.key !== 'Tab' || !panel) return;
      const items = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (e.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    };
    // Retour arrière du navigateur : le menu se ferme (les liens le ferment au clic). Pas de usePathname ici :
    // l'en-tête est rendu dans la mise en page racine, préchargée sans lecture de l'URL (pages « instant »).
    const onPop = () => setOpen(false);
    document.addEventListener('keydown', onKey);
    window.addEventListener('popstate', onPop);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('popstate', onPop);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    toggleRef.current?.focus();
  };
  const menuLabel = tf('site.commun.menu', 'Menu');
  const openLabel = unread > 1 ? tf('site.commun.ouvrir_le_menu_non_lues', 'Ouvrir le menu ({count} notifications non lues)', { count: unread }) : unread === 1 ? tf('site.commun.ouvrir_le_menu_une_non_lue', 'Ouvrir le menu (1 notification non lue)') : tf('site.commun.ouvrir_le_menu', 'Ouvrir le menu');

  const panel = (
    <div ref={panelRef} role="dialog" aria-modal="true" aria-label={menuLabel} className="fixed inset-0 z-50 flex flex-col bg-card lg:hidden">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-4">
        <p className="font-semibold text-ink">{menuLabel}</p>
        <button type="button" aria-label={tf('site.commun.fermer_le_menu', 'Fermer le menu')} onClick={close} className="flex size-11 items-center justify-center rounded-full text-brand-ink hover:bg-page">
          <X size={24} aria-hidden />
        </button>
      </div>
      <nav aria-label={tf('site.commun.rubriques', 'Rubriques')} onClick={(e) => { if ((e.target as HTMLElement).closest('a')) setOpen(false); }} className="min-h-0 flex-1 overflow-y-auto px-5 pb-8 pt-4">
        {me && (
          <div className="mb-5 grid gap-2">
            <Link href="/espace" className="flex h-12 items-center gap-3 rounded-full border-[1.5px] border-line-strong px-4 font-semibold text-ink">
              <Gauge size={22} aria-hidden />
              {tf('site.commun.mon_espace', 'Mon espace')}
            </Link>
            <Link href="/espace/notifications" className="flex h-12 items-center gap-3 rounded-full border-[1.5px] border-line-strong px-4 font-semibold text-ink">
              <Bell size={22} aria-hidden />
              <span className="flex-1">{tf('site.commun.notifications', 'Notifications')}</span>
              {unread > 0 && <span className="sr-only">{unread > 1 ? tf('site.commun.count_non_lues', '{count} non lues', { count: unread }) : tf('site.commun.une_non_lue', '1 non lue')}</span>}
              <UnreadBadge count={unread} />
            </Link>
          </div>
        )}
        {project && (
          <Link href={project.href} className="flex items-center gap-4 rounded-[1.25rem] bg-brand-soft p-4">
            <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-[0.875rem] bg-card text-brand"><Compass size={24} weight="duotone" /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-lg font-semibold leading-snug text-brand-ink">{project.label}</span>
              {project.description && <span className="block text-sm text-ink">{project.description}</span>}
            </span>
            <ArrowRight size={20} className="shrink-0 text-brand" aria-hidden />
          </Link>
        )}
        {needs.length > 0 && (
          <ul className="mt-2 divide-y divide-line">
            {needs.map((n) => (
              <li key={n.key} className="py-4">
                <p className="font-display text-base font-semibold text-brand-ink">{n.label}</p>
                <ul className="mt-1 grid sm:grid-cols-2 sm:gap-x-4">
                  {n.children.map((l) => (
                    <li key={l.key}>
                      <Link href={l.href} className="grid min-h-12 grid-cols-[2.25rem_minmax(0,1fr)] items-center gap-x-3 py-1.5">
                        <span className="col-start-2 font-medium leading-snug text-ink">{l.title ?? l.label}</span>
                        {l.description && <span className="col-start-2 text-sm leading-snug text-subtle">{l.description}</span>}
                        {l.rubric ? <RubricIcon rubric={l.rubric} size="sm" className="col-start-1 row-span-2 row-start-1" /> : <span aria-hidden className="col-start-1 row-span-2 row-start-1 flex size-9 items-center justify-center text-subtle-2"><ArrowRight size={16} /></span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
        <ul className={links.length ? 'mt-3 grid grid-cols-2 gap-2' : 'hidden'}>
          {links.map((r) => (
            <li key={r.key}>
              <Link href={r.href} className="grid min-h-14 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 rounded-[1.125rem] bg-page px-3 py-3">
                <span className="col-start-2 font-semibold text-brand-ink">{r.title ?? r.label}</span>
                {r.description && <span className="col-start-2 text-sm text-subtle">{r.description}</span>}
                {r.rubric && <RubricIcon rubric={r.rubric} size="sm" className="col-start-1 row-span-2 row-start-1" />}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-6 grid gap-2">
          {primary && <Link href={primary.href} className="flex h-12 items-center justify-center rounded-full border-[1.5px] border-line-strong font-semibold text-brand-ink">{primary.label}</Link>}
          {secondary.map((a) => (
            <Link key={a.key} href={a.href} className="flex h-12 items-center justify-center rounded-full border-[1.5px] border-line-strong font-semibold text-brand-ink">{a.label}</Link>
          ))}
          {me ? (
            <button type="button" onClick={() => { setOpen(false); void requestLogout(); }} className="flex h-12 items-center justify-center gap-2 rounded-full border-[1.5px] border-line-strong font-semibold text-ink">
              <SignOut size={20} aria-hidden />
              {tf('site.commun.se_deconnecter', 'Se déconnecter')}
            </button>
          ) : (
            <Link href="/connexion" onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); setOpen(false); router.push(loginHrefFrom(location.pathname + location.search)); }} className="flex h-12 items-center justify-center rounded-full border-[1.5px] border-line-strong font-semibold text-ink">{loginLabel}</Link>
          )}
        </div>
      </nav>
    </div>
  );

  return (
    <div className="lg:hidden">
      <button ref={toggleRef} type="button" aria-label={open ? tf('site.commun.fermer_le_menu', 'Fermer le menu') : openLabel} aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((o) => !o)} className="relative flex size-11 items-center justify-center rounded-full text-brand-ink hover:bg-page">
        {open ? <X size={24} /> : <List size={24} />}
        {!open && unread > 0 && <span aria-hidden className="absolute right-1.5 top-1.5 size-2.5 rounded-full bg-brand ring-2 ring-card" />}
      </button>
      {open && createPortal(panel, document.body)}
    </div>
  );
}
