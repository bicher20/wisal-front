import { describe, expect, it } from 'vitest';
import { leadRubricLabel, RUBRIC_LABEL } from '../account';

describe('leadRubricLabel', () => {
  it('affiche « Compte » pour une demande de crédits (rubrique account)', () => {
    expect(leadRubricLabel({ rubric: 'account' })).toBe('Compte');
    expect(leadRubricLabel({ rubric: 'account', rubricLabel: 'Compte' })).toBe('Compte');
  });
  it('préfère le libellé renvoyé par l’API, sinon la table locale, sinon la valeur brute', () => {
    expect(leadRubricLabel({ rubric: 'immo', rubricLabel: 'Locaux' })).toBe('Locaux');
    expect(leadRubricLabel({ rubric: 'immo' })).toBe(RUBRIC_LABEL.immo);
    expect(leadRubricLabel({ rubric: 'inconnue' })).toBe('inconnue');
  });
});
