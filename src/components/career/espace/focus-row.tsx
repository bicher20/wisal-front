'use client';

import { useEffect, useRef } from 'react';

/**
 * Ligne de la liste « Mes offres » visée par un lien entrant (#57 : `?annonce=<id>` ou `?promouvoir=<id>` des
 * notifications et e-mails) : mise en évidence (bordure de marque) et amenée au centre de l'écran.
 */
export function FocusRow({ id, highlight, children }: { id: string; highlight: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (highlight) ref.current?.scrollIntoView({ block: 'center' });
  }, [highlight]);
  return (
    <li
      ref={ref}
      data-ad={id}
      data-highlight={highlight || undefined}
      aria-current={highlight ? 'true' : undefined}
      className={`scroll-mt-24 ${highlight ? 'relative z-10 ring-2 ring-inset ring-brand/40 bg-brand-soft/30' : ''}`}
    >
      {children}
    </li>
  );
}
