'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { List, X } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { loginHrefFrom } from '@/lib/session';

type NavLink = { key: string; href: string; label: string; description?: string | undefined };

/** Menu mobile : panneau plein écran, fermé dès qu'on choisit un lien. Liens et boutons : menus de l'admin (voir SiteHeader). */
export function MobileNav({ links, actions, loginLabel }: { links: NavLink[]; actions: NavLink[]; loginLabel: string }) {
  const { t: tf } = useDictionary();
  // Boutons : le dernier (bouton principal) en premier, comme sur ordinateur à droite
  const primary = actions.at(-1);
  const secondary = actions.slice(0, -1);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);
  return (
    <div className="lg:hidden">
      <button type="button" aria-label={open ? tf('site.commun.fermer_le_menu', 'Fermer le menu') : tf('site.commun.ouvrir_le_menu', 'Ouvrir le menu')} aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex size-11 items-center justify-center rounded-xl text-ink hover:bg-page">
        {open ? <X size={24} /> : <List size={24} />}
      </button>
      {open && (
        <nav aria-label={tf('site.commun.rubriques', 'Rubriques')} onClick={(e) => { if ((e.target as HTMLElement).closest('a')) setOpen(false); }} className="fixed inset-x-0 bottom-0 top-16 z-40 overflow-y-auto bg-card px-5 pb-8 pt-4">
          <ul className="grid grid-cols-2 gap-2">
            {links.map((r) => (
              <li key={r.key}>
                <Link href={r.href} className="flex min-h-14 flex-col justify-center rounded-xl border border-line px-4 py-3">
                  <span className="font-semibold text-ink">{r.label}</span>
                  {r.description && <span className="text-sm text-subtle">{r.description}</span>}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 grid gap-2">
            {primary && <Link href={primary.href} className="flex h-12 items-center justify-center rounded-xl bg-brand font-semibold text-white">{primary.label}</Link>}
            {secondary.map((a) => (
              <Link key={a.key} href={a.href} className="flex h-12 items-center justify-center rounded-xl border border-line font-semibold text-brand-ink">{a.label}</Link>
            ))}
            <Link href="/connexion" onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); router.push(loginHrefFrom(location.pathname + location.search)); }} className="flex h-12 items-center justify-center rounded-xl border border-line font-semibold text-ink">{loginLabel}</Link>
          </div>
        </nav>
      )}
    </div>
  );
}
