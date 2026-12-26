'use client';

import { CaretDown } from '@phosphor-icons/react/dist/ssr';
import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Menu « Plus » de l'en-tête : `<details>` natif (ouvert même sans JavaScript), refermé par Échap (le focus revient au
 * bouton), un clic à l'extérieur, un lien choisi ou un retour arrière (A05-12). Pas de usePathname ici, comme dans
 * mobile-nav : l'en-tête est préchargé sans lecture de l'URL (pages « instant »).
 */
export function MoreMenu({ summary, summaryClassName, wide = false, children }: { summary: string; summaryClassName: string; /** Panneau large : placé par rapport à la barre, pas au bouton (il ne sort jamais de l'écran). */ wide?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const close = () => {
    if (ref.current) ref.current.open = false;
  };
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('pointerdown', onDown);
    window.addEventListener('popstate', close);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      window.removeEventListener('popstate', close);
    };
  }, []);
  return (
    <details
      ref={ref}
      className={wide ? 'group' : 'group relative'}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !ref.current?.open) return;
        close();
        ref.current.querySelector('summary')?.focus();
      }}
      onClick={(e) => {
        if ((e.target as Element).closest('a')) close();
      }}
    >
      <summary className={summaryClassName}>{summary}<CaretDown size={14} weight="bold" aria-hidden className="transition-transform group-open:rotate-180" /></summary>
      {children}
    </details>
  );
}
