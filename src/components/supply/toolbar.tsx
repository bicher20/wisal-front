'use client';

import { Package } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { CartButton } from './cart-drawer';

/** Raccourcis de la boutique : suivi de commande (avec ou sans compte) et panier. */
export function SupplyToolbar() {
  return (
    <div className="flex items-center gap-2">
      <Link href="/supply/suivi" className="flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-brand-ink hover:bg-card">
        <Package size={20} aria-hidden /> Suivre une commande
      </Link>
      <CartButton />
    </div>
  );
}
