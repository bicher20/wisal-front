import type { KeyboardEvent } from 'react';

const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/**
 * Clavier d'un groupe de boutons `role="radio"` (motif ARIA « radio group », A05-12), à poser sur l'élément
 * `role="radiogroup"` : flèches, Début et Fin déplacent le focus et choisissent.
 */
export function onRadioKeys(e: KeyboardEvent<HTMLElement>) {
  // Raccourcis du navigateur (Alt + flèche gauche : page précédente) : jamais interceptés
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const radios = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]:not(:disabled)')];
  const from = radios.indexOf(document.activeElement as HTMLElement);
  const step = STEP[e.key];
  const to = e.key === 'Home' ? 0 : e.key === 'End' ? radios.length - 1 : step ? (from + step + radios.length) % radios.length : -1;
  if (from < 0 || to < 0) return;
  e.preventDefault();
  radios[to]!.focus();
  radios[to]!.click();
}

/** Un seul arrêt de tabulation par groupe : le bouton choisi, ou le premier si rien n'est choisi. */
export const radioTab = (checked: boolean, index: number, anyChecked: boolean) => (checked || (!anyChecked && index === 0) ? 0 : -1);
