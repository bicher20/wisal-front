'use client';

import { FieldError as HeroFieldError } from '@heroui/react';
import type { ComponentProps } from 'react';
import { useDictionary } from '@/lib/content/use-dictionary';

type Validation = { isInvalid: boolean; validationErrors: string[]; validationDetails: ValidityState };

/**
 * Message d'erreur sous un champ, toujours en français (parcours-19) : les contrôles natifs du navigateur (champ
 * obligatoire, e-mail mal formé, longueur, bornes) donnent des textes dans la langue du navigateur, remplacés ici par
 * ceux du dictionnaire ; les messages venus de l'API ou d'une règle du formulaire sont affichés tels quels.
 */
export function FieldError({ children, ...rest }: ComponentProps<typeof HeroFieldError>) {
  const { t: tf } = useDictionary();
  if (children !== undefined) return <HeroFieldError {...rest}>{children}</HeroFieldError>;
  const message = (v: Validation): string => {
    const d = v.validationDetails;
    if (d?.customError || !d) return v.validationErrors.join(' ');
    if (d.valueMissing) return tf('site.commun.validation_obligatoire', 'Ce champ est obligatoire.');
    if (d.typeMismatch) return tf('site.commun.validation_format', 'Format invalide : vérifiez la saisie.');
    if (d.tooShort) return tf('site.commun.validation_trop_court', 'Texte trop court.');
    if (d.tooLong) return tf('site.commun.validation_trop_long', 'Texte trop long.');
    if (d.rangeUnderflow) return tf('site.commun.validation_trop_petit', 'Valeur trop petite.');
    if (d.rangeOverflow) return tf('site.commun.validation_trop_grand', 'Valeur trop grande.');
    if (d.patternMismatch || d.badInput || d.stepMismatch) return tf('site.commun.validation_format', 'Format invalide : vérifiez la saisie.');
    return v.validationErrors.join(' ');
  };
  return <HeroFieldError {...rest}>{(v: Validation) => message(v)}</HeroFieldError>;
}
