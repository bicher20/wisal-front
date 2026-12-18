import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ExampleBadge } from '@/components/ui/example-badge';

describe('badge « Exemple »', () => {
  it('affiché seulement pour une donnée d’exemple', () => {
    expect(renderToStaticMarkup(createElement(ExampleBadge, { show: true }))).toContain('>Exemple<');
    expect(renderToStaticMarkup(createElement(ExampleBadge, { show: false }))).toBe('');
    expect(renderToStaticMarkup(createElement(ExampleBadge, { show: undefined }))).toBe('');
  });
});
