'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, toast } from '@heroui/react';
import { Check, Scales } from '@phosphor-icons/react/dist/ssr';
import { useSyncExternalStore } from 'react';
import { addItem, compareStore, MAX_COMPARE, removeItem, replaceWith, setCompare, type CompareItem } from '@/lib/equip/compare-store';

/** Ajoute ou retire un produit du comparateur ; propose de repartir de zéro si la catégorie diffère. */
export function CompareButton({ item, size = 'md' }: { item: CompareItem; size?: 'sm' | 'md' }) {
  const { t: tf } = useDictionary();
  const state = useSyncExternalStore(compareStore.subscribe, compareStore.get, compareStore.getServer);
  const selected = state.items.some((i) => i.id === item.id);
  const onPress = () => {
    if (selected) return setCompare(removeItem(state, item.id));
    const { state: next, result } = addItem(state, item);
    if (result === 'added') return setCompare(next);
    if (result === 'full') return toast.warning(tf('site.equipement.vous_comparez_deja_max_compare_produits', 'Vous comparez déjà {MAX_COMPARE} produits. Retirez-en un pour ajouter celui-ci.', { MAX_COMPARE }));
    if (result === 'other_category') {
      const id = toast(tf('site.equipement.le_comparateur_contient_des_produits', 'Le comparateur contient des produits « {name} ».', { name: state.items[0]!.category.name }), {
        description: tf('site.equipement.on_ne_compare_que_des_produits_d_une', 'On ne compare que des produits d’une même catégorie.'),
        actionProps: {
          children: tf('site.equipement.repartir_avec_ce_produit', 'Repartir avec ce produit'),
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
      {selected ? tf('site.equipement.dans_le_comparateur', 'Dans le comparateur') : tf('site.equipement.comparer', 'Comparer')}
    </Button>
  );
}
