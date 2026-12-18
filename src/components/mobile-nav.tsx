'use client';

import { List, X } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { RUBRICS } from '@/lib/rubrics';
import { loginHrefFrom } from '@/lib/session';

/** Menu mobile : panneau plein écran, fermé dès qu'on choisit un lien. */
export function MobileNav() {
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
      <button type="button" aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'} aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex size-11 items-center justify-center rounded-xl text-ink hover:bg-page">
        {open ? <X size={24} /> : <List size={24} />}
      </button>
      {open && (
        <nav aria-label="Rubriques" onClick={(e) => { if ((e.target as HTMLElement).closest('a')) setOpen(false); }} className="fixed inset-x-0 bottom-0 top-16 z-40 overflow-y-auto bg-card px-5 pb-8 pt-4">
          <ul className="grid grid-cols-2 gap-2">
            {RUBRICS.map((r) => (
              <li key={r.key}>
                <Link href={r.href} className="flex min-h-14 flex-col justify-center rounded-xl border border-line px-4 py-3">
                  <span className="font-semibold text-ink">{r.label}</span>
                  <span className="text-sm text-subtle">{r.description}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 grid gap-2">
            <Link href="/immo/publier" className="flex h-12 items-center justify-center rounded-xl bg-brand font-semibold text-white">Publier une annonce</Link>
            <Link href="/candidats" className="flex h-12 items-center justify-center rounded-xl border border-line font-semibold text-brand-ink">Emploi &amp; stages</Link>
            <Link href="/connexion" onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); router.push(loginHrefFrom(location.pathname + location.search)); }} className="flex h-12 items-center justify-center rounded-xl border border-line font-semibold text-ink">Se connecter</Link>
          </div>
        </nav>
      )}
    </div>
  );
}
