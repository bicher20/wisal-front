/**
 * Couleur de la marque pour les dessins de la carte (cercle de rayon) : lue dans les jetons du design system
 * (`--accent`, globals.css) au moment du dessin, pour ne jamais écrire de couleur en dur dans le code.
 */
export function brandColor(): string {
  if (typeof document === 'undefined') return 'currentColor';
  return getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || 'currentColor';
}
