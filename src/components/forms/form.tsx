'use client';

import { Form as HeroForm } from '@heroui/react';
import { useEffect, useRef, type ComponentProps } from 'react';
import { focusFirstError } from '@/lib/first-error';

/**
 * Formulaire du site : après un refus (API ou contrôle local), la personne est amenée au premier champ en erreur, qui est
 * souvent hors de l'écran sur un téléphone. À utiliser à la place de celui de HeroUI dès qu'il y a `validationErrors`.
 * Chaque nouvel objet `validationErrors` non vide compte pour un refus : le garder dans un état ou un `useMemo`, jamais
 * le calculer à chaque affichage (le focus serait repris pendant la saisie).
 */
export function Form({ validationErrors, ...rest }: Omit<ComponentProps<typeof HeroForm>, 'ref'>) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (ref.current && validationErrors && Object.values(validationErrors).some(Boolean)) focusFirstError(ref.current);
  }, [validationErrors]);
  return <HeroForm {...rest} {...(validationErrors ? { validationErrors } : {})} ref={ref} />;
}

/** Message d'un champ qui n'affiche pas le sien (liste, groupe de cases) : à placer juste après ce champ. Rien sans message. */
export function ErreurChamp({ children }: { children?: string | null | undefined }) {
  if (!children) return null;
  return <p data-erreur role="alert" className="mt-1 text-sm text-danger">{children}</p>;
}
