'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { useEffect, useState } from 'react';

/**
 * Barre fixe en bas de la fiche sur mobile (prix + « Contacter »), comme les grands portails immobiliers.
 * Elle s'efface quand le formulaire de contact est à l'écran pour ne pas le masquer.
 */
export function MobileContactBar({ price, targetId }: { price: string; targetId: string }) {
  const { t: tf } = useDictionary();
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const el = document.getElementById(targetId);
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setHidden(!!e?.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, [targetId]);
  return (
    <div
      aria-hidden={hidden}
      data-bottom-bar="mobile" className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur transition-transform duration-200 lg:hidden ${hidden ? 'translate-y-full' : ''}`}
    >
      <div className="mx-auto flex max-w-[640px] items-center justify-between gap-3">
        <p className="min-w-0 truncate font-display text-lg font-bold text-ink">{price}</p>
        <a
          href={`#${targetId}`}
          tabIndex={hidden ? -1 : 0}
          onClick={(e) => {
            e.preventDefault();
            const el = document.getElementById(targetId);
            el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            window.setTimeout(() => el?.querySelector<HTMLElement>('textarea, input, a')?.focus({ preventScroll: true }), 450);
          }}
          className="flex h-12 shrink-0 items-center rounded-full bg-brand px-6 font-semibold text-white"
        >
          {tf('site.immo.contacter', 'Contacter')}</a>
      </div>
    </div>
  );
}
