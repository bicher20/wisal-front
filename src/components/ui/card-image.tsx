'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { VariantImage, type VariantImageProps } from './variant-image';

/**
 * Image de carte (liste de résultats) avec repli : si la photo n'existe plus (annonce supprimée alors que la page
 * était en cache, fichier retiré), on affiche l'emplacement neutre de la carte au lieu d'une image cassée (parcours-20).
 * `variants` (facultatif) : variantes de largeur de l'API, servies en srcset (voir VariantImage).
 */
export function CardImage({ fallback, ...props }: VariantImageProps & { fallback: ReactNode }) {
  const [broken, setBroken] = useState(false);
  // Image rendue par le serveur et déjà en échec avant que React n'écoute : on la redemande, l'erreur est alors reçue
  // (même procédé que next/image). Sans effet sur une image chargée ou pas encore demandée.
  const ref = useCallback((img: HTMLImageElement | null) => {
    if (!img?.complete || img.naturalWidth > 0 || !img.src) return;
    const { src } = img;
    img.src = src;
  }, []);
  if (broken) return <>{fallback}</>;
  return <VariantImage {...props} ref={ref} onError={() => setBroken(true)} />;
}
