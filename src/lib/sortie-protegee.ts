'use client';

import { useEffect, type RefObject } from 'react';
import { ct } from '@/lib/content/current';
import { hasInput } from './kept-input';

let suspendue = false;
/** Départ voulu (déconnexion) : la page se recharge sans question. */
export const quitterSansQuestion = () => {
  suspendue = true;
};

/**
 * Prévient avant de quitter un long formulaire modifié : fermeture ou rechargement de l'onglet (message du navigateur) et
 * lien suivi dans le site. Le bouton « Retour » ne peut pas être retenu : Next ne le permet pas.
 */
export function useSortieProtegee(form: RefObject<HTMLFormElement | null>, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const modifie = () => !suspendue && !!form.current && hasInput(form.current);
    const onUnload = (e: BeforeUnloadEvent) => {
      if (modifie()) e.preventDefault();
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest('a') : null;
      if (!a?.href || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, window.location.href);
      // Autre site ou téléphone : le navigateur s'en charge ; même page : rien n'est perdu
      if (url.origin !== window.location.origin || (url.pathname === window.location.pathname && url.search === window.location.search)) return;
      if (modifie() && !window.confirm(ct('projet.sortie.question', 'Quitter cette page ? Ce que vous avez saisi dans le formulaire sera perdu.'))) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', onUnload);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      document.removeEventListener('click', onClick, true);
    };
  }, [form, active]);
}
