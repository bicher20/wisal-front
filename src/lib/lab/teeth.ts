import { clabel, ct } from '@/lib/content/current';
/** Numérotation FDI : quadrant (1 à 4 permanentes, 5 à 8 temporaires) + position depuis la ligne médiane. */
export const UPPER_PERMANENT = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
export const LOWER_PERMANENT = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
export const UPPER_DECIDUOUS = [55, 54, 53, 52, 51, 61, 62, 63, 64, 65];
export const LOWER_DECIDUOUS = [85, 84, 83, 82, 81, 71, 72, 73, 74, 75];

// @dictionnaire option.dent_position
const POSITION = ['', 'incisive centrale', 'incisive latérale', 'canine', '1re prémolaire', '2e prémolaire', '1re molaire', '2e molaire', '3e molaire'];
// @dictionnaire option.dent_position_lacteale
const POSITION_DECIDUOUS = ['', 'incisive centrale lactéale', 'incisive latérale lactéale', 'canine lactéale', '1re molaire lactéale', '2e molaire lactéale'];
// @dictionnaire option.dent_quadrant
const QUADRANT = ['', 'haut droite', 'haut gauche', 'bas gauche', 'bas droite', 'haut droite', 'haut gauche', 'bas gauche', 'bas droite'];

/** « 16 — 1re molaire haut droite » (côté du patient). */
export function toothLabel(n: number): string {
  const q = Math.floor(n / 10);
  const p = n % 10;
  // Noms des dents modifiables (Libellés et listes) ; le quadrant 5-8 (dents temporaires) reprend les libellés 1-4
  const def = q >= 5 ? POSITION_DECIDUOUS[p] : POSITION[p];
  const name = def ? clabel(q >= 5 ? 'option.dent_position_lacteale' : 'option.dent_position', String(p), def) : ct('site.labo.dent', 'dent');
  const quadrant = QUADRANT[q] ? clabel('option.dent_quadrant', String(((q - 1) % 4) + 1), QUADRANT[q]) : '';
  return `${n} — ${name} ${quadrant}`.trim();
}

/** Liste compacte pour l'affichage : « 11, 12, 13 » → « 11 à 13 » quand la suite est continue dans un même quadrant. */
export function formatTeeth(teeth: number[]): string {
  const sorted = [...new Set(teeth)].sort((a, b) => a - b);
  const parts: string[] = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (const n of [...sorted.slice(1), Number.NaN]) {
    if (prev !== undefined && n === prev + 1 && Math.floor(n / 10) === Math.floor(prev / 10)) {
      prev = n;
      continue;
    }
    if (start !== undefined && prev !== undefined) parts.push(start === prev ? String(start) : prev === start + 1 ? `${start}, ${prev}` : `${start} à ${prev}`);
    start = n;
    prev = n;
  }
  return parts.join(', ');
}

export function formatBytes(n: number): string {
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} Ko`;
  return `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} Mo`;
}
