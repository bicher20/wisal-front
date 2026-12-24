// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { focusFirstError } from '../first-error';

beforeEach(() => { Element.prototype.scrollIntoView ??= () => {}; });

describe('Premier champ en erreur', () => {
  it('ignore un champ caché : le focus va au premier champ visible (K7)', () => {
    document.body.innerHTML = '<div style="display:none"><input aria-invalid="true" id="cache"></div><div hidden><input aria-invalid="true"></div><input aria-invalid="true" id="visible">';
    expect(focusFirstError(document.body)).toBe(true);
    expect(document.activeElement?.id).toBe('visible');
  });
});
