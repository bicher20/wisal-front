/** Champs marqués en erreur par HeroUI (Form, isInvalid), et messages libres de ErreurChamp. */
// rien-en-dur: sélecteur CSS, jamais affiché
const IN_ERROR = '[aria-invalid="true"], [data-invalid="true"], [data-erreur]';
// rien-en-dur: sélecteur CSS, jamais affiché
const FOCUSABLE = 'input:not([type="hidden"]), textarea, select, button, [tabindex]';

/** Caché par lui-même ou par un parent (`hidden`, étape masquée) : le focus n'irait nulle part. */
const shown = (el: Element | null): boolean => !el || (getComputedStyle(el).display !== 'none' && shown(el.parentElement));
const usable = (el: Element) => !el.matches(':disabled, [tabindex="-1"]') && !el.closest('[aria-hidden="true"], [inert]') && shown(el);
const firstField = (root: Element | null) => (root ? [root, ...root.querySelectorAll(FOCUSABLE)].find((el): el is HTMLElement => el.matches(FOCUSABLE) && usable(el)) : undefined);
function fieldBefore(message: Element) {
  for (let el = message.previousElementSibling; el; el = el.previousElementSibling) {
    const field = firstField(el);
    if (field) return field;
  }
  return undefined;
}

/**
 * Amène la personne au premier champ en erreur, dans l'ordre de l'écran : le champ au milieu de l'écran, puis le focus
 * (le lecteur d'écran lit le champ et son message). Rend false si aucun champ affiché n'est en erreur.
 * Un message libre (`data-erreur`) désigne le champ placé juste avant lui.
 */
export function focusFirstError(root: ParentNode): boolean {
  for (const el of root.querySelectorAll(IN_ERROR)) {
    const field = el.hasAttribute('data-erreur') ? fieldBefore(el) : firstField(el);
    if (!field) continue;
    field.scrollIntoView({ block: 'center' });
    field.focus({ preventScroll: true });
    return true;
  }
  return false;
}
