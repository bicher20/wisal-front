'use client';

import { Label as HeroLabel } from '@heroui/react';
import type { ComponentProps, ReactNode } from 'react';
import { useDictionary } from '@/lib/content/use-dictionary';

/** Mention « (facultatif) » en fin de libellé : « Précisions (facultatif) », « Apport personnel (MAD, facultatif) ». */
const OPTIONAL_TAIL = /^(.*?)\s*(\([^()]*facultati(?:f|ve)s?[^()]*\))\s*$/u;

/**
 * Libellé de champ (refonte du 20/12/2026) : plus d'astérisque sur les champs obligatoires (aria-required reste porté par
 * le champ) ; les champs facultatifs portent « (facultatif) » en texte discret. `optional` ajoute la mention du
 * dictionnaire ; un libellé déjà terminé par « (… facultatif) » (texte modifiable de l'admin) est mis en forme de même.
 */
export function Label({ children, optional = false, ...rest }: ComponentProps<typeof HeroLabel> & { optional?: boolean }) {
  const { t: tf } = useDictionary();
  let body: ReactNode = children;
  if (typeof children === 'string') {
    const m = OPTIONAL_TAIL.exec(children);
    if (m) body = (<>{m[1]} <span className="optional-mark">{m[2]}</span></>);
  }
  return (
    <HeroLabel {...rest}>
      {body}
      {optional && <> <span className="optional-mark">{tf('site.commun.facultatif', '(facultatif)')}</span></>}
    </HeroLabel>
  );
}
