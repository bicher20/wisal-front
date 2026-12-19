import { afterEach, describe, expect, it } from 'vitest';
import { clabel, corder, ct, cvisible, dictArray, dictLabels, dictRecord, setCurrentDictionary } from '../current';
import { dictTools, EMPTY_DICTIONARY, msg } from '../shared';

afterEach(() => setCurrentDictionary(EMPTY_DICTIONARY));

describe('dictionnaire courant (code hors composant, lot 4)', () => {
  it('défaut du code tant que le dictionnaire n’est pas arrivé, puis texte de l’admin, puis retour au défaut', () => {
    expect(ct('site.x', 'Prix sur demande')).toBe('Prix sur demande');
    setCurrentDictionary({ texts: { 'site.x': 'Prix communiqué sur demande' }, lists: {} });
    expect(ct('site.x', 'Prix sur demande')).toBe('Prix communiqué sur demande');
    setCurrentDictionary(EMPTY_DICTIONARY);
    expect(ct('site.x', 'Prix sur demande')).toBe('Prix sur demande');
  });

  it('variables et espaces d’extrémité du texte d’origine gardés', () => {
    setCurrentDictionary({ texts: { 'site.ans': '{n} années', 'site.des': 'à partir de' }, lists: {} });
    expect(ct('site.ans', ' · {n} ans', { n: 3 })).toBe(' 3 années');
    expect(ct('site.des', 'dès ')).toBe('à partir de ');
    expect(dictTools({ texts: { k: 'Bonjour' }, lists: {} }).t('k', ' Salut ')).toBe(' Bonjour ');
  });

  it('tables du code lues à travers la liste (libellé, aide, ordre, masquage), valeurs inconnues gardées', () => {
    const STATUS = dictRecord('statut.x', { a: 'Alpha', b: 'Bêta' });
    const TONES = dictLabels('statut.y', { a: { label: 'Alpha', tone: 'vert', hint: 'Aide A' } });
    const STEPS = dictArray([{ key: 'a', label: 'Alpha' }], (s) => ({ ...s, label: clabel('statut.x', s.key, s.label) }));
    expect(STATUS.a).toBe('Alpha');
    setCurrentDictionary({ texts: {}, lists: { 'statut.x': [{ value: 'b', label: 'Second' }, { value: 'a', label: 'Premier' }], 'statut.y': [{ value: 'a', label: 'Un', description: 'Aide 1' }] } });
    expect(STATUS.a).toBe('Premier');
    expect(Object.entries(STATUS)).toEqual([['a', 'Premier'], ['b', 'Second']]);
    expect(TONES.a).toEqual({ label: 'Un', tone: 'vert', hint: 'Aide 1' });
    expect(STEPS.map((s) => s.label)).toEqual(['Premier']);
    expect(STEPS).toHaveLength(1);
    expect(corder('statut.x', ['a', 'b'], (v) => v)).toEqual(['b', 'a']);
    expect(cvisible('statut.x', 'c')).toBe(false);
    expect(cvisible('statut.z', 'c')).toBe(true);
  });

  it('msg() garde la clé et le texte du code, tm() lit le dictionnaire', () => {
    const m = msg('espace.menu.apercu', 'Aperçu');
    expect(dictTools(EMPTY_DICTIONARY).tm(m)).toBe('Aperçu');
    expect(dictTools({ texts: { 'espace.menu.apercu': 'Tableau de bord' }, lists: {} }).tm(m)).toBe('Tableau de bord');
  });
});
