'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Scales, X } from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';
import { PHOTO_ABSENTE } from '@/components/ui/photo-absente';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSyncExternalStore } from 'react';
import { compareStore, MAX_COMPARE, removeItem, setCompare } from '@/lib/equip/compare-store';

/** Bac du comparateur, fixé en bas de l'écran sur toutes les pages Equip dès qu'un produit est sélectionné. */
export function CompareTray() {
  const { t: tf } = useDictionary();
  const state = useSyncExternalStore(compareStore.subscribe, compareStore.get, compareStore.getServer);
  const pathname = usePathname();
  if (!state.items.length || pathname === '/equip/comparer') return null;
  const ready = state.items.length >= 2;
  return (
    <>
      {/* Réserve la place du bac pour qu'il ne masque pas le bas de page */}
      <div aria-hidden className="h-20" />
      <div role="region" aria-label={tf('site.equipement.comparateur', 'Comparateur')} data-bottom-bar="always" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-4px_14px_rgba(15,30,46,0.06)] backdrop-blur">
      <div className="mx-auto flex max-w-[1200px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <ul className="hidden min-w-0 flex-1 gap-2 sm:flex">
          {state.items.map((i) => (
            <li key={i.id} className="flex min-w-0 max-w-56 items-center gap-2 rounded-xl border border-line bg-card py-1 pl-1 pr-2">
              <span className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-page">{i.photo ? <Image src={i.photo} alt="" fill sizes="40px" className="object-cover" /> : PHOTO_ABSENTE}</span>
              <span className="min-w-0 truncate text-sm text-ink">{i.name}</span>
              <button type="button" aria-label={tf('site.equipement.retirer_name_du_comparateur', 'Retirer {name} du comparateur', { name: i.name })} onClick={() => setCompare(removeItem(state, i.id))} className="flex size-7 shrink-0 items-center justify-center rounded-lg text-subtle hover:bg-page hover:text-ink">
                <X size={14} />
              </button>
            </li>
          ))}
          {Array.from({ length: MAX_COMPARE - state.items.length }).map((_, k) => (
            <li key={k} aria-hidden className="hidden h-12 w-40 rounded-xl border border-dashed border-line-strong lg:block" />
          ))}
        </ul>
        <p className="min-w-0 flex-1 text-sm text-subtle sm:hidden">
          <strong className="text-ink">{state.items.length}</strong>{' '}{state.items.length > 1 ? tf('site.equipement.produit_pluriel', 'produits') : tf('site.equipement.produit', 'produit')} · {state.items[0]!.category.name}
        </p>
        <button type="button" onClick={() => setCompare({ items: [] })} className="hidden h-11 shrink-0 px-2 text-sm font-semibold text-subtle hover:text-ink sm:block">
          {tf('site.equipement.vider', 'Vider')}</button>
        {ready ? (
          <Link href="/equip/comparer" className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white">
            <Scales size={18} aria-hidden />{' ' + tf('site.equipement.comparer_2', 'Comparer (')}{state.items.length})
          </Link>
        ) : (
          <span className="flex h-11 shrink-0 items-center rounded-xl bg-page px-4 text-sm font-medium text-subtle">{tf('site.equipement.ajoutez_un_2_produit', 'Ajoutez un 2ᵉ produit')}</span>
        )}
      </div>
      </div>
    </>
  );
}
