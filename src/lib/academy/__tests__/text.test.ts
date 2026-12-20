import { describe, expect, it } from 'vitest';
import { paragraphs } from '../text';

// parcours-03 (vérification du 19/12) : le programme des formations d'exemple s'affichait avec ses balises <p>.
describe('programme des formations', () => {
  it('texte brut : paragraphes séparés par une ligne vide', () => {
    expect(paragraphs('Jour 1 : théorie.\n\nJour 2 : pratique.')).toEqual(['Jour 1 : théorie.', 'Jour 2 : pratique.']);
  });
  it('ancien HTML : balises retirées, paragraphes conservés, entités décodées', () => {
    const out = paragraphs('<p>Trois jours pour poser l’indication.</p><p>Programme d’exemple : exposés &amp; cas <strong>cliniques</strong>.</p>');
    expect(out).toEqual(['Trois jours pour poser l’indication.', 'Programme d’exemple : exposés & cas cliniques.']);
    expect(out.join(' ')).not.toMatch(/<|>/);
  });
  it('un texte qui mentionne « < » sans balise reste intact', () => {
    expect(paragraphs('Prix < 3 000 MAD')).toEqual(['Prix < 3 000 MAD']);
  });
});
