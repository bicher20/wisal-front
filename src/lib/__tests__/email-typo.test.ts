import { describe, expect, it } from 'vitest';
import { suggestEmail } from '../email-typo';

describe('suggestEmail', () => {
  it('corrige les fautes de frappe courantes du domaine', () => {
    expect(suggestEmail('karim@gmial.com')).toBe('karim@gmail.com');
    expect(suggestEmail('karim@gmail.con')).toBe('karim@gmail.com');
    expect(suggestEmail('Sara@Hotmial.fr')).toBe('sara@hotmail.fr');
    expect(suggestEmail('sara@yahoo.fe')).toBe('sara@yahoo.fr');
    expect(suggestEmail('a.b@outlok.com')).toBe('a.b@outlook.com');
    expect(suggestEmail('a@gmail')).toBe('a@gmail.com');
  });
  it('ne propose rien pour une adresse correcte ou un domaine professionnel', () => {
    expect(suggestEmail('karim@gmail.com')).toBeNull();
    expect(suggestEmail('contact@cabinet-alaoui.ma')).toBeNull();
    expect(suggestEmail('dr.bennani@wisal.ma')).toBeNull();
    expect(suggestEmail('x@gmx.com')).toBeNull();
  });
  it('ignore ce qui n’est pas une adresse', () => {
    expect(suggestEmail('')).toBeNull();
    expect(suggestEmail('karim')).toBeNull();
    expect(suggestEmail('@gmail.com')).toBeNull();
    expect(suggestEmail('karim@')).toBeNull();
  });
});
