import { describe, expect, it } from 'vitest';
import { ApiError, isApiUnavailable } from '../api';
import { errorMessage, fieldErrors } from '../auth';
import { formatPhone } from '../format';
import { relativeTime, safeLink } from '../notifications';
import { stripHtml } from '../text';

describe('parcours-03 : programme des formations sans balises', () => {
  it('retire les balises (champ du formulaire de l’organisme)', () => {
    expect(stripHtml('<p>Trois jours.</p><p>Programme : <strong>J1</strong> théorie</p>')).toBe('Trois jours.\n\nProgramme : J1 théorie');
    expect(stripHtml('<ul><li>Un</li><li>Deux</li></ul>')).toBe('• Un\n• Deux');
    expect(stripHtml('Texte brut, 3 < 5 et pas de balise')).toBe('Texte brut, 3 < 5 et pas de balise');
  });
});

describe('parcours-09 : erreurs de l’API rattachées aux champs', () => {
  const err = new ApiError(400, 'VALIDATION_ERROR', 'Données invalides.', [
    { path: ['details', 'salaryMax'], message: 'Le salaire maximum doit être supérieur au minimum.' },
    { path: ['title'], message: 'Titre trop court.' },
    { path: [], message: 'Règle croisée' },
  ]);
  it('dernier segment, chemin complet et premier segment', () => {
    const f = fieldErrors(err);
    expect(f.salaryMax).toBe('Le salaire maximum doit être supérieur au minimum.');
    expect(f['details.salaryMax']).toBe(f.salaryMax);
    expect(f.title).toBe('Titre trop court.');
    expect(Object.keys(f)).not.toContain('');
  });
  it('message précis au lieu de « Données invalides. », message de l’API conservé sinon', () => {
    expect(errorMessage(err)).toBe('Vérifiez le formulaire : Le salaire maximum doit être supérieur au minimum.');
    expect(errorMessage(new ApiError(400, 'VALIDATION_ERROR', 'Données invalides : Titre trop court.', []))).toBe('Données invalides : Titre trop court.');
    expect(errorMessage(new ApiError(409, 'CONFLICT', 'Déjà fait.'))).toBe('Déjà fait.');
  });
});

describe('parcours-07 : API momentanément indisponible', () => {
  it('429 et 5xx = indisponible ; 404 = réponse métier', () => {
    expect(isApiUnavailable(new ApiError(429, 'RATE_LIMITED', 'Trop de requêtes'))).toBe(true);
    expect(isApiUnavailable(new ApiError(503, 'X', 'x'))).toBe(true);
    expect(isApiUnavailable(new Error('réseau'))).toBe(true);
    expect(isApiUnavailable(new ApiError(404, 'NOT_FOUND', 'x'))).toBe(false);
  });
});

describe('parcours-14 : téléphone au format du site', () => {
  it('+212 et 00212 ramenés au format national', () => {
    expect(formatPhone('+212522000000')).toBe('05 22 00 00 00');
    expect(formatPhone('00212612345678')).toBe('06 12 34 56 78');
    expect(formatPhone('0612345678')).toBe('06 12 34 56 78');
    expect(formatPhone('+33 7 80 90 16 25')).toBe('+33 7 80 90 16 25');
  });
});

describe('parcours-06 : cloche', () => {
  it('lien interne seulement', () => {
    expect(safeLink('/espace/credits')).toBe('/espace/credits');
    expect(safeLink('//evil.test')).toBeNull();
    expect(safeLink('https://evil.test')).toBeNull();
    expect(safeLink(null)).toBeNull();
  });
  it('date relative en français', () => {
    const now = Date.parse('2026-12-19T12:00:00Z');
    expect(relativeTime('2026-12-19T11:55:00Z', now)).toBe('il y a 5 minutes');
    expect(relativeTime('2026-12-18T12:00:00Z', now)).toBe('hier');
  });
});
