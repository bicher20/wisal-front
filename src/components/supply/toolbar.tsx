'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Package } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { CartButton } from './cart-drawer';

/** Raccourcis de la boutique : suivi de commande (avec ou sans compte) et panier. */
export function SupplyToolbar() {
  const { t: tf } = useDictionary();
  return (
    <div className="flex items-center gap-2">
      <Link href="/supply/suivi" className="flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-brand-ink hover:bg-card">
        <Package size={20} aria-hidden />{' ' + tf('site.fournitures.suivre_une_commande', 'Suivre une commande')}</Link>
      <CartButton />
    </div>
  );
}
