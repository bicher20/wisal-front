/** Dernier changement d'heure au Maroc : le 20/09/2026 à 1 h UTC, le pays est passé à UTC+0 toute l'année. */
const UTC_DEPUIS = Date.UTC(2026, 8, 20, 1);

/**
 * Fuseau à donner à `Intl` pour l'heure du Maroc. Un navigateur dont les données de fuseaux datent d'avant ce changement (Chromium 149 par
 * exemple) y ajoute encore une heure : une formation de 9 h était annoncée à 10 h, et une session saisie à 9 h enregistrée à 8 h.
 */
export const fuseauMaroc = (d: Date): string => (d.getTime() >= UTC_DEPUIS ? 'UTC' : 'Africa/Casablanca');
