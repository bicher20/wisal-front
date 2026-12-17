'use client';

import { Button, toast } from '@heroui/react';
import { Check, Scales } from '@phosphor-icons/react/dist/ssr';
import { useSyncExternalStore } from 'react';
import { addItem, compareStore, MAX_COMPARE, removeItem, replaceWith, setCompare, type CompareItem } from '@/lib/equip/compare-store';

/** Ajoute ou retire un produit du comparateur ; propose de repartir de zéro si la catégorie diffère. */
export function CompareButton({ item, size = 'md' }: { item: CompareItem; size?: 'sm' | 'md' }) {
  const state = useSyncExternalStore(compareStore.subscribe, compareStore.get, compareStore.getServer);
  const selected = state.items.some((i) => i.id === item.id);
  const onPress = () => {
    if (selected) return setCompare(removeItem(state, item.id));
    const { state: next, result } = addItem(state, item);
    if (result === 'added') return setCompare(next);
    if (result === 'full') return toast.warning(`Vous comparez déjà ${MAX_COMPARE} produits. Retirez-en un pour ajouter celui-ci.`);
    if (result === 'other_category') {
      const id = toast(`Le comparateur contient des produits « ${state.items[0]!.category.name} ».`, {
        description: 'On ne compare que des produits d’une même catégorie.',
        actionProps: {
          children: 'Repartir avec ce produit',
          onPress: () => {
            setCompare(replaceWith(item));
            toast.close(id);
          },
          variant: 'secondary',
        },
      });
    }
  };
  return (
    <Button variant={selected ? 'secondary' : 'outline'} size={size} aria-pressed={selected} onPress={onPress} className={size === 'md' ? 'h-11' : ''}>
      {selected ? <Check size={18} aria-hidden /> : <Scales size={18} aria-hidden />}
      {selected ? 'Dans le comparateur' : 'Comparer'}
    </Button>
  );
}
