import { describe, expect, it } from 'vitest';
import { splitAroundMain, plainText } from '../content/blocks';
import { DEFAULT_MENUS, resolveMenu } from '../content/menus';
import { rubricsFrom } from '../content/rubrics';
import { dictTools, EMPTY_DICTIONARY, fill } from '../content/shared';
import { RUBRICS } from '../rubrics';

describe('dictionnaire du site', () => {
  it('repli sur les textes du code si la clé manque (API injoignable)', () => {
    const { t, label, labels, record, list } = dictTools(EMPTY_DICTIONARY);
    expect(t('menu.more', 'Plus')).toBe('Plus');
    expect(t('candidats.etape', 'Étape {n}', { n: 2 })).toBe('Étape 2');
    expect(label('statut.commande', 'shipped', 'Expédiée')).toBe('Expédiée');
    expect(labels('statut.demande', { received: { label: 'Reçue', tone: 'x' } })).toEqual({ received: { label: 'Reçue', tone: 'x' } });
    expect(record('statut.paiement', { paid: 'Payée' })).toEqual({ paid: 'Payée' });
    expect(list('option.motif_signalement', [{ value: 'other', label: 'Autre' }])).toEqual([{ value: 'other', label: 'Autre' }]);
  });

  it('applique les textes et listes de l’admin, garde les couleurs du code, ignore les valeurs inconnues', () => {
    const d = dictTools({
      texts: { 'menu.more': 'Autres' },
      lists: {
        'statut.commande': [{ value: 'shipped', label: 'En route' }],
        'option.motif_signalement': [{ value: 'other', label: 'Autre motif' }, { value: 'pirate', label: 'Inconnu' }],
      },
    });
    expect(d.t('menu.more', 'Plus')).toBe('Autres');
    expect(d.labels('statut.commande', { shipped: { label: 'Expédiée', tone: 'bg-ok' } })).toEqual({ shipped: { label: 'En route', tone: 'bg-ok' } });
    // ordre et masquage de l'admin ; une valeur inconnue du code n'est pas proposée
    expect(d.list('option.motif_signalement', [{ value: 'fraud', label: 'Arnaque' }, { value: 'other', label: 'Autre' }])).toEqual([{ value: 'other', label: 'Autre motif' }]);
    expect(fill('{a} et {b}', { a: 1 })).toBe('1 et {b}');
  });
});

describe('menus et rubriques', () => {
  it('menus par défaut identiques à l’ancien site ; liens de rubrique suivant le nom modifié', () => {
    const header = resolveMenu(DEFAULT_MENUS.header, RUBRICS);
    expect(header.map((l) => l.label)).toEqual(['Immobilier', 'Cession', 'Financement', 'Équipement', 'Emploi', 'Formation']);
    expect(header[1]).toMatchObject({ href: '/transfer', title: 'Cession de cabinets' });
    const renamed = rubricsFrom({ texts: {}, lists: { rubriques: [{ value: 'lab', label: 'Labos', description: 'Prothèse' }] } });
    const footer = resolveMenu(DEFAULT_MENUS.footer, renamed);
    expect(footer[0]!.children.map((l) => l.label)).toContain('Labos');
    expect(footer[2]!.children.at(-1)).toMatchObject({ label: 'Conditions de vente', href: '/cgv' });
    // lien vers une rubrique inconnue : ignoré, jamais de lien cassé
    expect(resolveMenu([{ rubric: 'inconnue' }, { label: 'Guides', href: '/media/guides' }], RUBRICS).map((l) => l.label)).toEqual(['Guides']);
  });

  it('page de rubrique : blocs avant et après le contenu de la rubrique ; FAQ en texte brut', () => {
    const { before, after } = splitAroundMain([{ type: 'intro', title: 'A' }, { type: 'main' }, { type: 'notice', text: 'B' }]);
    expect(before).toHaveLength(1);
    expect(after).toEqual([{ type: 'notice', text: 'B' }]);
    expect(plainText('<p>Non. Les <strong>taux</strong> &amp; durées</p>')).toBe('Non. Les taux & durées');
  });
});
