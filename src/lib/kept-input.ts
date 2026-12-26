/**
 * Saisie gardée à la fin de session (décision du 24/12/2026) : l'écran est vidé, mais la même personne retrouve ce qu'elle
 * avait écrit en se reconnectant. Déconnexion volontaire ou autre compte : tout est oublié.
 *
 * Gardée en mémoire dans l'onglet, jamais sur l'appareil : un ordinateur partagé n'en garde rien une fois l'onglet fermé ou
 * rechargé. Le formulaire est lu et rempli par ses champs, comme le ferait le remplissage automatique du navigateur ; un état
 * qui ne se lit pas à l'écran (dents, lignes ajoutées) passe par GroupeGarde. Seulement ce que la personne a changé elle-même,
 * et jamais par-dessus ce qu'elle a écrit depuis. Ni mot de passe, ni fichier (un navigateur interdit de le remettre), ni case
 * d'accord : un accord se donne, le site ne le redonne pas à la place de la personne.
 */

/**
 * Désigne un formulaire. `pour` : le destinataire ou l'objet (laboratoire, professionnel, annonce, conversation), pour qu'une
 * saisie ne revienne jamais dans le formulaire d'un autre ; `null` seulement s'il n'y en a pas (à justifier dans
 * regles.test.ts). L'adresse de la page compte aussi : `?lab=`, `?pro=`, `?montant=`.
 */
export type Saisie = { nom: string; pour: string | null };

/** `files`, `consents` : la personne avait joint des fichiers, ou coché un accord. Dits, jamais remis. */
type Left = { files: boolean; consents: boolean };
/** `base` : valeur à l'ouverture, avant la saisie ; `null` : simple réponse, sans version enregistrée. */
type Kept = { key: string; value: string; label: string; base: string | null; /** Valeur telle qu'on la lit à l'écran. */ shown: string | null };
type Snapshot = Left & { fields: Kept[] };
/** `missing` : champs qui n'ont pas pu être remis, par leur nom (vide : champ sans nom). `restored` : au moins un l'a été. */
export type Restored = Left & { restored: boolean; missing: string[]; /** Changés aussi côté Wisal depuis : la version enregistrée est restée, la personne choisit (V3). */ conflicts: { key: string; label: string; mine: string | null }[] };

type Field = { el: Element; label: string; /** Zone dont un geste change ce champ (liste et son bouton, groupe de choix). */ root: Element };
type Tracked = { id: string; opened: Map<string, string>; touched: Map<string, { at: number; user: boolean }>; missing: Kept[]; conflicts: Kept[]; writing: boolean; /** Accords déjà en vigueur à l'ouverture (profil déjà visible) : ils ne sont pas à redonner. */ given: Set<Element> };

let account: string | null = null;
const kept = new Map<string, Snapshot>();
const open = new Map<HTMLFormElement, Tracked>();

// rien-en-dur: sélecteur CSS, jamais affiché
const FIELDS = 'input, textarea, select, [role="radio"], [role="checkbox"], button[aria-pressed]';
const CONSENT = '[data-accord]';
const GROUP = '[data-garde-groupe]';
const SKIPPED = new Set(['hidden', 'password', 'file', 'submit', 'button']);
type Native = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
const isNative = (el: Element): el is Native => el.matches('input, textarea, select');
const isBox = (el: Element): el is HTMLInputElement => el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio');
const isRadio = (el: Element) => (isBox(el) ? el.type === 'radio' : el.getAttribute('role') === 'radio');
const isText = (el: Element) => isNative(el) && !isBox(el) && !(el instanceof HTMLSelectElement) && !el.hasAttribute('data-garde');

/** Nom d'une liste HeroUI : son vrai champ est caché et sans nom, c'est son bouton qui est désigné. */
function listName(el: HTMLSelectElement): string {
  const button = rootOf(el).querySelector('button[aria-labelledby]');
  const names = (button?.getAttribute('aria-labelledby') ?? '').split(' ').map((id) => document.getElementById(id));
  return names.find((n) => n && !button!.contains(n))?.textContent ?? '';
}

/** Texte qui désigne le champ à l'écran. */
function nameOf(el: Element): string {
  const raw = () => {
    if (!isNative(el) || el.hasAttribute('data-garde')) return el.getAttribute('aria-label') ?? el.textContent ?? '';
    if (el instanceof HTMLSelectElement) return listName(el);
    return el.labels?.[0]?.textContent ?? el.getAttribute('aria-label') ?? '';
  };
  return raw().replace(/\s*\(facultatif\)\s*$/, '').trim();
}

function rootOf(el: Element): Element {
  if (el.hasAttribute('data-garde')) return el.closest(GROUP) ?? el;
  if (el instanceof HTMLSelectElement) return el.closest('[aria-hidden="true"]')?.parentElement ?? el;
  if (isRadio(el)) return el.closest('[role="radiogroup"]') ?? el;
  return el.closest('label') ?? el;
}

/** Champs de saisie du formulaire, chacun avec une clé stable (type, nom, libellé, rang). */
function fieldsOf(form: HTMLFormElement): Map<string, Field> {
  const out = new Map<string, Field>();
  for (const el of form.querySelectorAll(FIELDS)) {
    if (el.closest(CONSENT)) continue;
    if (!el.hasAttribute('data-garde')) {
      if (el.closest(GROUP)) continue;
      if (isNative(el) ? el instanceof HTMLInputElement && SKIPPED.has(el.type) : el.closest('label')) continue;
      // Piège à robots : hors de l'écran, à ne jamais remplir
      if (el.matches('input') && !isBox(el) && el.closest('[aria-hidden="true"]')) continue;
    }
    const label = nameOf(el);
    const base = `${el.tagName}|${isNative(el) ? el.name : ''}|${isBox(el) ? el.value : ''}|${label}`;
    let key = base;
    for (let i = 2; out.has(key); i++) key = `${base}|${i}`;
    out.set(key, { el, label, root: rootOf(el) });
  }
  return out;
}

const read = (el: Element): string => (isBox(el) ? String(el.checked) : isNative(el) ? el.value : (el.getAttribute('aria-checked') ?? el.getAttribute('aria-pressed') ?? 'false'));
/** Valeur à l'ouverture ; un champ apparu depuis était vide. */
const openedValue = (t: Tracked, key: string, el: Element) => t.opened.get(key) ?? (isNative(el) && !isBox(el) ? '' : 'false');
const values = (form: HTMLFormElement) => new Map([...fieldsOf(form)].map(([key, f]) => [key, read(f.el)]));
/** Liste dont les options ne sont pas encore chargées : sa valeur ne se lit pas. */
const notLoaded = (el: Element) => el instanceof HTMLSelectElement && ![...el.options].some((o) => o.value);
/** Valeur de départ des champs apparus depuis l'ouverture, lue avant que quelqu'un n'y touche. */
function noteOpened(t: Tracked, fields: Map<string, Field>, except?: EventTarget | null) {
  for (const [key, { el }] of fields) if (!t.opened.has(key) && !t.touched.has(key) && el !== except && !notLoaded(el)) t.opened.set(key, read(el));
}
/** Version d'avant la saisie : pour un choix parmi plusieurs, la réponse qui était cochée dans le groupe. */
function baseOf(t: Tracked, fields: Map<string, Field>, key: string): string | null {
  const { el, root } = fields.get(key)!;
  if (el.getAttribute('data-garde') === 'choix') return null;
  if (!isRadio(el)) return openedValue(t, key, el);
  return [...fields].find(([k, f]) => f.root === root && isRadio(f.el) && t.opened.get(k) === 'true')?.[0] ?? '';
}
/** Ce que la personne lit : le texte de l'option choisie, jamais son code. */
function shownOf(el: Element, label: string): string | null {
  if (el.hasAttribute('data-garde')) return null;
  if (el instanceof HTMLSelectElement) return el.selectedOptions[0]?.textContent ?? '';
  return isNative(el) && !isBox(el) ? el.value : label;
}
/** Question à laquelle répond un bouton d'un groupe de choix. */
const questionOf = (f: Field) => (isRadio(f.el) && f.root.getAttribute('aria-label')) || f.label;

const givenIn = (form: HTMLFormElement) => new Set<Element>([...form.querySelectorAll<HTMLInputElement>(`${CONSENT} input`)].filter((c) => c.checked));

/** Remet une valeur en prévenant React, comme une frappe ou un clic. */
function write(el: Element, value: string) {
  if (isNative(el) && !isBox(el)) {
    // Option pas encore chargée, ou qui n'existe plus : l'écrire viderait la liste
    if (el instanceof HTMLSelectElement && ![...el.options].some((o) => o.value === value)) return;
    const proto = el instanceof HTMLSelectElement ? HTMLSelectElement : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
    Object.getOwnPropertyDescriptor(proto.prototype, 'value')!.set!.call(el, value);
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
    // Champ numérique : la valeur n'est prise en compte qu'à la sortie du champ
    el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    return;
  }
  if (el instanceof HTMLInputElement) el.click();
  else el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
}

/** Paramètres de mesure : ils ne changent ni le destinataire ni l'objet. */
const MEASURE = /^(utm_\w+|gclid|fbclid|mesure)$/;
/** À lire une fois la page affichée. */
export function inputId({ nom, pour }: Saisie): string {
  const params = [...new URLSearchParams(window.location.search)].filter(([k]) => !MEASURE.test(k));
  return JSON.stringify([nom, pour, window.location.pathname, params]);
}

/** Suit un formulaire affiché, et ce que la personne y change. */
export function trackInput(form: HTMLFormElement, id: string): () => void {
  const t: Tracked = { id, opened: new Map(), touched: new Map(), missing: [], conflicts: [], writing: false, given: givenIn(form) };
  noteOpened(t, fieldsOf(form));
  open.set(form, t);
  const onGesture = (e: Event) => {
    if (t.writing || !(e.target instanceof Node)) return;
    const fields = fieldsOf(form);
    noteOpened(t, fields, e.type === 'input' || e.type === 'change' ? e.target : null);
    if (e.type === 'focusin') return;
    for (const [key, { el, root }] of fields) if ((isText(el) ? e.type !== 'click' && e.type !== 'keydown' && el === e.target : root.contains(e.target))) t.touched.set(key, { at: Date.now(), user: true });
  };
  const types = ['focusin', 'input', 'change', 'click', 'keydown'];
  for (const type of types) form.addEventListener(type, onGesture, true);
  return () => {
    for (const type of types) form.removeEventListener(type, onGesture, true);
    if (open.get(form) === t) open.delete(form);
  };
}

/** Saisie enregistrée par l'API : ce qui a été écrit avant l'envoi n'est plus à garder. */
export function settleInput(form: HTMLFormElement, sentAt: number) {
  const t = open.get(form);
  if (!t) return;
  for (const [key, { at }] of t.touched) if (at <= sentAt) t.touched.delete(key);
  for (const [key, value] of values(form)) if (!t.touched.has(key)) t.opened.set(key, value);
  t.missing = [];
  t.conflicts = [];
  t.given = givenIn(form);
}

function snapshot(form: HTMLFormElement, t: Tracked): Snapshot {
  const fields: Kept[] = [];
  const all = fieldsOf(form);
  for (const [key, { el, label }] of all) {
    const value = read(el);
    if (!t.touched.has(key) || value === openedValue(t, key, el) || (isRadio(el) && value !== 'true')) continue;
    fields.push({ key, value, label, base: baseOf(t, all, key), shown: shownOf(el, label) });
  }
  return {
    fields: [...fields, ...[...t.missing, ...t.conflicts].filter((m) => !fields.some((f) => f.key === m.key))],
    files: [...form.querySelectorAll<HTMLInputElement>('input[type="file"]')].some((f) => !!f.files?.length),
    consents: [...form.querySelectorAll<HTMLInputElement>(`${CONSENT} input`)].some((c) => c.checked && !t.given.has(c)),
  };
}

/** La personne a-t-elle changé ou joint quelque chose qui n'est pas encore enregistré ? */
export function hasInput(form: HTMLFormElement): boolean {
  const t = open.get(form);
  if (!t) return false;
  const now = snapshot(form, t);
  return now.fields.length > 0 || now.files || now.consents;
}

// ---------------------------------------------------------------- Écran sans formulaire (publication en étapes)

const states = new Map<string, () => unknown>();
const keptStates = new Map<string, unknown>();
/** Écran qui tient lui-même sa saisie : `read` rend ce qui serait perdu, ou null. Repris une fois par `takeState`. */
export function trackState(id: string, read: () => unknown): () => void {
  states.set(id, read);
  return () => {
    if (states.get(id) === read) states.delete(id);
  };
}
export function takeState<T>(id: string, of: string): T | null {
  if (of !== account) return null;
  const v = keptStates.get(id) as T | undefined;
  keptStates.delete(id);
  return v ?? null;
}

/** Fin de session subie : la saisie en cours de ce compte est mise de côté, avant que l'écran soit vidé. */
export function keepInput(of: string | null) {
  if (!of) return;
  if (of !== account) forgetInput();
  account = of;
  for (const [id, readState] of states) {
    const v = readState();
    if (v !== null) keptStates.set(id, v);
  }
  for (const [form, t] of open) {
    if (!form.isConnected) continue;
    const now = snapshot(form, t);
    if (now.fields.length || now.files || now.consents) kept.set(t.id, now);
  }
}

/** Champ changé des deux côtés : la personne reprend sa version, ou garde celle qui est enregistrée. */
export function chooseVersion(form: HTMLFormElement, key: string, mine: boolean) {
  const t = open.get(form);
  const kept = t?.conflicts.find((f) => f.key === key);
  if (!t || !kept) return;
  t.conflicts = t.conflicts.filter((f) => f !== kept);
  const field = mine ? fieldsOf(form).get(key) : undefined;
  if (!field) return;
  write(field.el, kept.value);
  t.touched.set(key, { at: Date.now(), user: true });
}

/** Oublie toute saisie gardée ; avec `except`, seulement si elle n'est pas à ce compte. */
export function forgetInput(except?: string) {
  if (except && except === account) return;
  kept.clear();
  keptStates.clear();
  account = null;
}

/** La personne a changé ce champ (ou un autre choix du même groupe) : avant la remise, ou pendant. */
function changedByUser(t: Tracked, fields: Map<string, Field>, field: Field, since: number): boolean {
  return [...fields].some(([key, f]) => {
    const touch = f.root === field.root ? t.touched.get(key) : undefined;
    return !!touch?.user && (touch.at >= since || read(f.el) !== openedValue(t, key, f.el));
  });
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Listes lentes à charger : essais suivants, sans attendre pour prévenir la personne. */
const SLOW_STEP = 250;
const SLOW_TRIES = 40;

/**
 * Remet la saisie gardée de ce compte dans le formulaire, si elle lui est destinée. Plusieurs passages : un choix peut faire
 * apparaître d'autres champs, en vider, ou attendre sa liste. `tell` est appelé dès le résultat connu, puis s'il s'améliore.
 */
export async function restoreInput(form: HTMLFormElement, of: string, tell: (r: Restored) => void): Promise<void> {
  const t = open.get(form);
  const saved = t && of === account ? kept.get(t.id) : undefined;
  if (!t || !saved) return;
  const start = Date.now();
  const here = () => form.isConnected && open.get(form) === t;
  const inPlace = ({ key, value }: Kept, fields: Map<string, Field>) => {
    const field = fields.get(key);
    return !!field && (read(field.el) === value || changedByUser(t, fields, field, start));
  };
  /**
   * Un passage sur ces champs ; rend ceux de la saisie qui ne sont pas en place. Un champ remis puis vidé par un choix de la
   * personne n'en fait pas partie : il ne revient pas (L2).
   */
  const pass = async (todo: Kept[]) => {
    const before = fieldsOf(form);
    const placed = saved.fields.filter((f) => !todo.includes(f) && inPlace(f, before));
    for (const { key, value } of todo) {
      const fields = fieldsOf(form);
      const field = fields.get(key);
      if (!field || notLoaded(field.el)) continue;
      noteOpened(t, fields);
      if (read(field.el) === value || changedByUser(t, fields, field, start)) continue;
      // Réponse refusée (structure quittée) : la question est posée une fois, sans insister pendant que la personne y répond
      if (field.el.getAttribute('data-garde') === 'choix' && t.touched.has(key)) continue;
      if (conflicting(saved.fields.find((f) => f.key === key)!, fields)) continue;
      t.writing = true;
      write(field.el, value);
      t.writing = false;
      t.touched.set(key, { at: Date.now(), user: false });
      // L'écran se redessine : le champ suivant peut dépendre de celui-ci
      await Promise.resolve();
    }
    await pause(30);
    const fields = fieldsOf(form);
    return [...todo, ...placed].filter((f) => !inPlace(f, fields) && !conflicting(f, fields));
  };
  /** Changé aussi côté Wisal depuis : jamais écrasé, la version de la personne lui est montrée (V3). */
  const conflicting = (f: Kept, fields: Map<string, Field>) => {
    if (t.conflicts.includes(f)) return true;
    const field = fields.get(f.key);
    if (!field || f.base === null || !t.opened.has(f.key)) return false;
    const now = baseOf(t, fields, f.key);
    if (now === f.base || now === (isRadio(field.el) ? f.key : f.value)) return false;
    t.conflicts.push(f);
    return true;
  };
  const conflicts = () => {
    const fields = fieldsOf(form);
    return t.conflicts.map((f) => ({ key: f.key, label: fields.has(f.key) ? questionOf(fields.get(f.key)!) : f.label, mine: f.shown }));
  };
  const report = () => tell({ files: saved.files, consents: saved.consents, conflicts: conflicts(), restored: saved.fields.length > t.missing.length + t.conflicts.length, missing: [...new Set(t.missing.map((m) => m.label))] });

  t.missing = saved.fields;
  for (let i = 0; i < 6 && t.missing.length; i++) {
    const left = await pass(saved.fields);
    // Écran quitté ou session encore finie entre-temps : la saisie reste gardée
    if (!here() || kept.get(t.id) !== saved) return;
    t.missing = left;
  }
  kept.delete(t.id);
  report();
  for (let i = 0; i < SLOW_TRIES && t.missing.length; i++) {
    await pause(SLOW_STEP);
    if (!here()) return;
    const before = t.missing.length;
    const left = await pass(t.missing);
    if (!here()) return;
    t.missing = left;
    if (left.length !== before) report();
  }
}
