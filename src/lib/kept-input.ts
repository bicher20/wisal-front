/**
 * Saisie gardée à la fin de session (décision du 24/12/2026) : l'écran est vidé, mais la même personne retrouve ce qu'elle
 * avait écrit en se reconnectant. Déconnexion volontaire ou autre compte : tout est oublié.
 *
 * Gardée en mémoire dans l'onglet, jamais sur l'appareil : un ordinateur partagé n'en garde rien une fois l'onglet fermé ou
 * rechargé. Le formulaire est lu et rempli par ses champs, comme le ferait le remplissage automatique du navigateur : rien à
 * prévoir dans chaque formulaire. Ni mot de passe, ni fichier (un navigateur interdit de le remettre).
 */
type Field = { key: string; value: string };
type Snapshot = { fields: Field[]; files: boolean };

let account: string | null = null;
const kept = new Map<string, Snapshot>();
/** Formulaires à l'écran : leur état à l'ouverture, pour ne garder que ce que la personne a changé. */
const open = new Map<HTMLFormElement, { id: string; opened: string }>();

// rien-en-dur: sélecteur CSS, jamais affiché
const FIELDS = 'input, textarea, select, [role="radio"], [role="checkbox"], button[aria-pressed]';
const SKIPPED = new Set(['hidden', 'password', 'file', 'submit', 'button']);
type Native = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
const isNative = (el: Element): el is Native => el.matches('input, textarea, select');
const isBox = (el: Element): el is HTMLInputElement => el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio');

/** Texte qui désigne le champ à l'écran ; pour une liste, celui placé avant ses options. */
function nameOf(el: Element): string {
  if (!isNative(el)) return el.getAttribute('aria-label') ?? el.textContent ?? '';
  const label = el.labels?.[0];
  if (!label) return el.getAttribute('aria-label') ?? '';
  return el instanceof HTMLSelectElement ? [...label.childNodes].filter((n) => !n.contains(el)).map((n) => n.textContent).join('') : (label.textContent ?? '');
}

/** Champs de saisie du formulaire, chacun avec une clé stable (type, nom, libellé, rang). */
function fieldsOf(form: HTMLFormElement): Map<string, Element> {
  const out = new Map<string, Element>();
  for (const el of form.querySelectorAll(FIELDS)) {
    if (isNative(el) ? el instanceof HTMLInputElement && (SKIPPED.has(el.type) || el.getAttribute('aria-hidden') === 'true') : el.closest('label')) continue;
    // Piège à robots : hors de l'écran, à ne jamais remplir
    if (el.matches('input') && !isBox(el) && el.closest('[aria-hidden="true"]')) continue;
    const base = `${el.tagName}|${isNative(el) ? el.name : ''}|${isBox(el) ? el.value : ''}|${nameOf(el)}`;
    let key = base;
    for (let i = 2; out.has(key); i++) key = `${base}|${i}`;
    out.set(key, el);
  }
  return out;
}

const read = (el: Element): string => (isBox(el) ? String(el.checked) : isNative(el) ? el.value : (el.getAttribute('aria-checked') ?? el.getAttribute('aria-pressed') ?? 'false'));

function snapshot(form: HTMLFormElement): Snapshot {
  return {
    fields: [...fieldsOf(form)].map(([key, el]) => ({ key, value: read(el) })),
    files: [...form.querySelectorAll<HTMLInputElement>('input[type="file"]')].some((f) => !!f.files?.length),
  };
}

/** Remet une valeur en prévenant React, comme une frappe ou un clic. */
function write(el: Element, value: string) {
  if (isNative(el) && !isBox(el)) {
    const proto = el instanceof HTMLSelectElement ? HTMLSelectElement : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
    Object.getOwnPropertyDescriptor(proto.prototype, 'value')!.set!.call(el, value);
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
    // Champ numérique : la valeur n'est prise en compte qu'à la sortie du champ
    el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    return;
  }
  // Bouton radio : seul le choix fait se clique, les autres suivent
  if (value !== 'true' && (el.getAttribute('role') === 'radio' || (isBox(el) && el.type === 'radio'))) return;
  if (el instanceof HTMLInputElement) el.click();
  else el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
}

/** Suit un formulaire affiché. `id` : le désigne dans tout le site (« commande », « contact:<annonce> »). */
export function trackInput(form: HTMLFormElement, id: string): () => void {
  open.set(form, { id, opened: JSON.stringify(snapshot(form)) });
  return () => void open.delete(form);
}

/** Fin de session subie : la saisie en cours de ce compte est mise de côté, avant que l'écran soit vidé. */
export function keepInput(of: string | null) {
  if (!of) return;
  if (of !== account) kept.clear();
  account = of;
  for (const [form, { id, opened }] of open) {
    const now = snapshot(form);
    if (form.isConnected && JSON.stringify(now) !== opened) kept.set(id, now);
  }
}

/** Oublie toute saisie gardée ; avec `except`, seulement si elle n'est pas à ce compte. */
export function forgetInput(except?: string) {
  if (except && except === account) return;
  kept.clear();
  account = null;
}

const pause = () => new Promise((r) => setTimeout(r, 30));

/**
 * Remet la saisie gardée de ce compte dans le formulaire. Plusieurs passages : un choix peut faire apparaître d'autres
 * champs, ou en vider. Rend null si rien n'était gardé, sinon dit si des fichiers sont à choisir de nouveau.
 */
export async function restoreInput(form: HTMLFormElement, id: string, of: string): Promise<{ files: boolean } | null> {
  const saved = of === account ? kept.get(id) : undefined;
  if (!saved) return null;
  for (let pass = 0; pass < 6; pass++) {
    let changed = false;
    for (const { key, value } of saved.fields) {
      const el = fieldsOf(form).get(key);
      if (!el || read(el) === value) continue;
      write(el, value);
      changed = true;
      // L'écran se redessine : le champ suivant peut dépendre de celui-ci
      await Promise.resolve();
    }
    await pause();
    // Écran quitté ou session encore finie entre-temps : la saisie reste gardée
    if (!form.isConnected || kept.get(id) !== saved) return null;
    if (!changed) break;
  }
  kept.delete(id);
  return { files: saved.files };
}
