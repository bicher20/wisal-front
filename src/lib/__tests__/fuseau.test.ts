import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatSessionDates, fromLocalInput } from '../academy/format';
import { formatDate } from '../format';

/** Navigateur aux données de fuseaux d'avant septembre 2026 : une heure de plus au Maroc toute l'année. */
function anciennesDonnees() {
  const Vrai = Intl.DateTimeFormat;
  const Ancien = function (l?: string | string[], o?: Intl.DateTimeFormatOptions) {
    return new Vrai(l, o?.timeZone === 'Africa/Casablanca' ? { ...o, timeZone: 'Etc/GMT-1' } : o);
  };
  vi.stubGlobal('Intl', Object.assign(Object.create(Intl), { DateTimeFormat: Ancien }));
}
afterEach(() => vi.unstubAllGlobals());

describe('Heure du Maroc (UTC+0 toute l’année depuis le 20/09/2026)', () => {
  it('navigateur en retard : session affichée et saisie à la bonne heure', () => {
    anciennesDonnees();
    expect(formatSessionDates('2027-01-20T09:00:00Z', '2027-01-20T17:00:00Z')).toBe('mer. 20 janvier 2027, 09:00 – 17:00');
    expect(fromLocalInput('2027-01-20T09:00')).toBe('2027-01-20T09:00:00.000Z');
    expect(formatDate('2027-01-20T23:30:00Z')).toBe('20 janvier 2027');
  });
  it('avant le changement : UTC+1, et UTC+0 pendant le Ramadan, comme alors', () => {
    expect(formatSessionDates('2026-06-10T09:00:00Z', '2026-06-10T10:00:00Z')).toContain('10:00 – 11:00');
    expect(fromLocalInput('2026-06-10T09:00')).toBe('2026-06-10T08:00:00.000Z');
    expect(fromLocalInput('2026-03-01T09:00')).toBe('2026-03-01T09:00:00.000Z');
  });
});
