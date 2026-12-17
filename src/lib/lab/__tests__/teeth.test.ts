import { describe, expect, it } from 'vitest';
import { formatBytes, formatTeeth, toothLabel } from '../teeth';

describe('dents FDI', () => {
  it('nomme une dent', () => {
    expect(toothLabel(16)).toBe('16 — 1re molaire haut droite');
    expect(toothLabel(31)).toBe('31 — incisive centrale bas gauche');
    expect(toothLabel(54)).toBe('54 — 1re molaire lactéale haut droite');
  });
  it('compacte les suites continues dans un même quadrant', () => {
    expect(formatTeeth([13, 11, 12, 21, 16])).toBe('11 à 13, 16, 21');
    expect(formatTeeth([18, 21])).toBe('18, 21');
    expect(formatTeeth([14, 15])).toBe('14, 15');
    expect(formatTeeth([])).toBe('');
  });
  it('affiche une taille de fichier', () => {
    expect(formatBytes(2048)).toBe('2 Ko');
    expect(formatBytes(15 * 1024 * 1024)).toBe('15,0 Mo');
  });
});
