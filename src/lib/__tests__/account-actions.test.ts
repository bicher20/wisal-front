import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ACCOUNT_TYPES } from '../auth';
import { QUICK_ACTIONS, quickActionsFor } from '../account-actions';

describe('actions rapides de l’espace', () => {
  it('chaque profil d’inscription a ses actions', () => {
    for (const t of ACCOUNT_TYPES) expect(QUICK_ACTIONS[t.value]?.length, t.value).toBeGreaterThan(0);
  });
  it('chaque lien mène à une page existante', () => {
    for (const a of Object.values(QUICK_ACTIONS).flat()) {
      expect(existsSync(path.join(__dirname, '../../app', a.href, 'page.tsx')), a.href).toBe(true);
    }
  });
  it('profil inconnu : actions du praticien', () => {
    expect(quickActionsFor('inconnu')).toBe(QUICK_ACTIONS.practitioner);
    expect(quickActionsFor('agency')[0]!.href).toBe('/immo/publier');
    expect(quickActionsFor('lab')[0]!.href).toBe('/espace/lab/fiche');
  });
});
