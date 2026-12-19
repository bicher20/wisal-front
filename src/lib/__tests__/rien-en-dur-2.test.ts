import { describe, expect, it } from 'vitest';
import { broaden } from '@/components/empty-state';
import { cityNames, DEFAULT_CITIES, isAmount, toPairs } from '../content/cities';
import { dictTools, EMPTY_DICTIONARY } from '../content/shared';
import { cityFromSlug } from '../seo/cities';
import { checkFor } from '../seo/not-found-proxy';

describe('listes libres du dictionnaire (villes, budgets)', () => {
  it('sans API : liste du code ; avec l’admin : ajouts, retraits et ordre de l’admin', () => {
    expect(cityNames(dictTools(EMPTY_DICTIONARY))).toHaveLength(18);
    const d = dictTools({ texts: {}, lists: { villes: [{ value: 'ifrane', label: 'Ifrane' }, { value: 'rabat', label: 'Rabat' }] } });
    expect(cityNames(d)).toEqual(['Ifrane', 'Rabat']);
  });

  it('budgets : une valeur non numérique est écartée', () => {
    const d = dictTools({ texts: {}, lists: { 'budget.equip': [{ value: '75000', label: '75 000 MAD' }, { value: 'beaucoup', label: 'Beaucoup' }] } });
    expect(toPairs(d.free('budget.equip', [], isAmount))).toEqual([['75000', '75 000 MAD']]);
  });

  it('textes : valeur de l’admin, variables, sinon défaut', () => {
    const d = dictTools({ texts: { 'immo.recherche.titre': 'Cabinets à louer {lieu}' }, lists: {} });
    expect(d.t('immo.recherche.titre', 'Locaux pour cabinet dentaire {lieu}', { lieu: 'à Fès' })).toBe('Cabinets à louer à Fès');
    expect(d.t('commun.lieu_maroc', 'au Maroc')).toBe('au Maroc');
  });
});

describe('pages ville', () => {
  it('nom retrouvé par le code de la ville de l’admin (adresse stable), puis par son nom', () => {
    expect(cityFromSlug('beni-mellal', [])).toBe('Béni Mellal');
    expect(cityFromSlug('ifrane', [], [...DEFAULT_CITIES, { value: 'ifrane', label: 'Ifrane' }])).toBe('Ifrane');
    expect(cityFromSlug('inconnue', [])).toBeNull();
  });

  it('proxy 404 : villes par défaut connues, les autres vérifiées auprès de l’API', () => {
    expect(checkFor('/immo/ville/fes')).toEqual({ kind: 'static', ok: true });
    expect(checkFor('/immo/ville/ifrane')).toEqual({ kind: 'city', rubric: 'immo', slug: 'ifrane' });
  });
});

describe('recherche vide : liens d’élargissement', () => {
  it('libellés du dictionnaire', () => {
    expect(broaden('/immo', { city: 'Fès', category: 'office' }, [], { allCities: 'Partout', clear: 'Tout effacer' }).map((l) => l.label)).toEqual(['Partout', 'Tout effacer']);
  });
});
