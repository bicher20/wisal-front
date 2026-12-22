import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { StatutConfiance, STATUTS_CONFIANCE, STATUTS_ORDRE, type StatutConfianceType } from '@/components/ui/statut-confiance';

const rendu = (props: Parameters<typeof StatutConfiance>[0]) => renderToStaticMarkup(createElement(StatutConfiance, props));

/** Libellés attendus (textes par défaut, dictionnaire vide) : un statut précis, jamais « Vérifié » seul. */
const LIBELLES: Record<StatutConfianceType, string> = {
  annonceur: 'Annonceur vérifié',
  professionnel: 'Professionnel vérifié',
  occasion: 'Occasion contrôlée par Wisal',
  organisme: 'Organisme vérifié',
  exemple: 'Exemple',
};

describe('StatutConfiance (lot L-CONFIANCE)', () => {
  it.each(STATUTS_ORDRE)('statut « %s » : bon libellé, infobulle et texte pour lecteur d’écran', (s) => {
    const html = rendu({ statut: s });
    expect(html).toContain(`>${LIBELLES[s]}<`);
    const explication = STATUTS_CONFIANCE[s].explication();
    expect(explication.length).toBeGreaterThan(20);
    expect(html).toContain(`title="${explication}"`);
    expect(html).toContain(`<span class="sr-only"> (${explication})</span>`);
    expect(html).toContain(`data-statut-confiance="${s}"`);
  });

  it('chaque explication dit qui a vérifié (l’équipe Wisal ou Wisal)', () => {
    for (const s of STATUTS_ORDRE) expect(STATUTS_CONFIANCE[s].explication()).toMatch(/Wisal/);
  });

  it('aucun « Vérifié » générique : chaque libellé nomme ce qui est vérifié', () => {
    for (const s of STATUTS_ORDRE) expect(STATUTS_CONFIANCE[s].libelle()).not.toMatch(/^Vérifié/);
  });

  it('statut absent, nul ou faux : rien n’est affiché', () => {
    expect(rendu({ statut: undefined })).toBe('');
    expect(rendu({ statut: null })).toBe('');
    expect(rendu({ statut: false })).toBe('');
    expect(rendu({})).toBe('');
  });

  it('icône seule : le libellé reste lisible par un lecteur d’écran et dans l’infobulle', () => {
    const html = rendu({ statut: 'organisme', affichage: 'icone' });
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('<span class="sr-only">Organisme vérifié (');
    expect(html).toContain('title="Organisme vérifié. ');
  });

  it('decrire={false} : explication non répétée (elle est écrite à côté)', () => {
    expect(rendu({ statut: 'annonceur', decrire: false })).not.toContain('sr-only');
  });

  it('le badge « Exemple » garde son marqueur', () => {
    expect(rendu({ statut: 'exemple' })).toContain('data-example-badge=""');
  });
});

/** Contraste WCAG AA (texte ≥ 4,5:1) des couleurs des badges, lues dans les jetons de globals.css. */
describe('StatutConfiance : contraste', () => {
  const css = readFileSync(path.resolve(__dirname, '../../app/globals.css'), 'utf8');
  const jeton = (nom: string) => {
    const m = new RegExp(`--${nom}:\\s*(#[0-9a-fA-F]{6})`).exec(css);
    if (!m) throw new Error(`jeton --${nom} introuvable`);
    return m[1]!;
  };
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: string, b: string) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number];
    return (x + 0.05) / (y + 0.05);
  };

  it.each([
    ['text-ok sur bg-ok-soft (pastille douce)', 'success', 'success-soft'],
    ['text-ok sur bg-card (pastille sur photo)', 'success', 'surface'],
    ['text-subtle sur bg-page (Exemple)', 'muted', 'surface-alt'],
  ])('%s ≥ 4,5:1', (_nom, texte, fond) => {
    expect(ratio(jeton(texte), jeton(fond))).toBeGreaterThanOrEqual(4.5);
  });
});
