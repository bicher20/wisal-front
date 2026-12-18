/**
 * Ouverture directe d'une offre sur le panneau « Postuler » (/career/<offre>#postuler, lien de la barre mobile partagé).
 * La fiche arrive en streaming (Suspense) : si le navigateur fait défiler jusqu'à l'ancre au moment où la fiche
 * remplace le bloc d'attente, ce défilement et l'insertion du contenu tombent dans la même image et le pied de page
 * « saute » dans la vue (CLS jusqu'à 0,55 mesuré, #45). On retire donc l'ancre de l'adresse avant le premier affichage
 * (script du bloc d'attente) et on fait défiler une fois le panneau rendu côté navigateur : un défilement seul ne
 * compte pas dans le CLS.
 */
export const APPLY_ANCHOR = 'postuler';
export const APPLY_ANCHOR_ATTR = 'data-wisal-ancre';

/** Script constant (sans donnée injectée), exécuté par le navigateur à l'affichage du bloc d'attente. */
export const APPLY_ANCHOR_SCRIPT = `(function(){try{if(location.hash==='#${APPLY_ANCHOR}'){document.documentElement.setAttribute('${APPLY_ANCHOR_ATTR}','${APPLY_ANCHOR}');history.replaceState(history.state,'',location.pathname+location.search);}}catch(e){}})();`;

/** Remet l'ancre dans l'adresse et fait défiler jusqu'au panneau (une seule fois) ; sans effet sinon. */
export function restoreApplyAnchor(doc: Document = document, win: Window = window): boolean {
  const root = doc.documentElement;
  if (root.getAttribute(APPLY_ANCHOR_ATTR) !== APPLY_ANCHOR) return false;
  root.removeAttribute(APPLY_ANCHOR_ATTR);
  try {
    win.history.replaceState(win.history.state, '', `${win.location.pathname}${win.location.search}#${APPLY_ANCHOR}`);
  } catch {
    /* adresse inchangée : le défilement suffit */
  }
  doc.getElementById(APPLY_ANCHOR)?.scrollIntoView({ block: 'start' });
  return true;
}
