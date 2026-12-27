'use client';

import Image from 'next/image';
import { useDictionary } from '@/lib/content/use-dictionary';

export type Scene = 'accueil' | 'projet' | 'amenagement' | 'travaux' | 'cession';

/**
 * Image d'ambiance par défaut d'un bandeau, tant que l'équipe n'a pas choisi de photo dans l'admin. Créée par IA sur le poste de
 * Wisal (public/ambiances/LISEZMOI.md) : décor seulement, donc la mention « Illustration » est toujours visible. Jamais pour une
 * annonce, un produit, un professionnel ou une réalisation. Le parent est `relative`, avec sa hauteur.
 */
export function Ambiance({ scene, sizes, priority = false }: { scene: Scene; sizes: string; priority?: boolean }) {
  const { t: tf } = useDictionary();
  return (
    <>
      <Image src={`/ambiances/${scene}.webp`} alt="" fill priority={priority} sizes={sizes} className="object-cover" />
      <span className="absolute bottom-3 end-3 rounded-full bg-card/90 px-2.5 py-1 text-xs font-medium text-subtle">{tf('site.commun.illustration', 'Illustration')}</span>
    </>
  );
}
