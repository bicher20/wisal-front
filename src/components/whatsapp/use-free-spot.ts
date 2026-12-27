import { useEffect, useState, type RefObject } from 'react';

/** Ce que le bouton ne doit jamais couvrir : commandes, choix, liens, et les barres d'action fixes. */
// rien-en-dur: sélecteur CSS (non affiché)
const CONTROLS = 'a[href], button, input, select, textarea, label, summary, [role="button"], [role="radio"], [role="checkbox"], [role="switch"], [role="slider"], [role="tab"], [role="option"], [contenteditable="true"], [data-bottom-bar]';
/** Écran où le bouton reste sur le contenu (plus de marge à droite) : il s'efface aussi quand on descend. */
const NARROW = '(max-width: 1023.98px)';
/** Marge gardée autour du bouton, en pixels. */
const GAP = 6;
/** Petits mouvements du doigt : ni une descente, ni une montée. */
const STEP = 6;

/** Une commande se trouve-t-elle sous le bouton, à sa place actuelle ? */
export function coversControl(button: HTMLElement): boolean {
  const r = button.getBoundingClientRect();
  if (!r.width || typeof document.elementsFromPoint !== 'function') return false;
  const [left, right, top, bottom] = [r.left - GAP, r.right + GAP, r.top - GAP, r.bottom + GAP];
  // Quadrillage plus fin que la plus petite commande de l'écran (24 px)
  for (let i = 0; i <= 4; i++)
    for (let j = 0; j <= 4; j++) {
      const x = Math.min(left + ((right - left) * i) / 4, window.innerWidth - 1);
      const y = Math.min(top + ((bottom - top) * j) / 4, window.innerHeight - 1);
      if (document.elementsFromPoint(x, y).some((el) => !button.contains(el) && el.closest(CONTROLS))) return true;
    }
  return false;
}

/**
 * Le bouton flottant peut-il se montrer ? Non tant que l'on descend dans la page (téléphone, tablette), pendant une saisie, ni au-dessus
 * d'une commande. Mesuré à l'arrêt du défilement, au redimensionnement, au focus, et quand la page change de hauteur.
 * Premier affichage : effacé, le temps de la mesure (jamais un bouton qui apparaît sur un choix puis disparaît).
 */
export function useFreeSpot(ref: RefObject<HTMLElement | null>, active: boolean, page: string): boolean {
  const [free, setFree] = useState(false);
  useEffect(() => {
    if (!active) return;
    let last = window.scrollY;
    let down = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const measure = () => {
      const el = ref.current;
      if (!el) return;
      const typing = document.activeElement?.matches('input, textarea, select, [contenteditable="true"]') ?? false;
      setFree(!typing && !(down && window.matchMedia(NARROW).matches) && !coversControl(el));
    };
    const soon = (ms = 150) => {
      clearTimeout(timer);
      timer = setTimeout(measure, ms);
    };
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) >= STEP) {
        down = y > last;
        last = y;
      }
      // Fin de page : la place est gardée sous la dernière ligne, le bouton revient
      if (y + window.innerHeight >= document.documentElement.scrollHeight - 2) down = false;
      if (y <= 0) down = false;
      setFree(false);
      soon();
    };
    const onMove = () => soon();
    soon(0);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onMove);
    document.addEventListener('focusin', onMove);
    document.addEventListener('focusout', onMove);
    const size = typeof ResizeObserver === 'function' ? new ResizeObserver(onMove) : null;
    size?.observe(document.body);
    return () => {
      clearTimeout(timer);
      size?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onMove);
      document.removeEventListener('focusin', onMove);
      document.removeEventListener('focusout', onMove);
    };
  }, [ref, active, page]);
  return free;
}
