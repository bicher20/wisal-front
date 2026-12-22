import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { VariantImage } from '@/components/ui/variant-image';
import { toSlides } from '../gallery';
import { hasVariants, largestVariant, srcSetOf, type ImageVariant } from '../variants';

const M = 'http://media.test/media/listings/a/p';
/** Réponse de l'API pour une photo 1600 × 1200 (champ additif `variants`, 22/12/2026). */
const VARIANTS: ImageVariant[] = [
  { w: 480, url: `${M}-w480.avif`, type: 'image/avif' },
  { w: 480, url: `${M}-w480.webp`, type: 'image/webp' },
  { w: 960, url: `${M}-w960.avif`, type: 'image/avif' },
  { w: 960, url: `${M}-w960.webp`, type: 'image/webp' },
  { w: 1600, url: `${M}-lg.avif`, type: 'image/avif' },
  { w: 1600, url: `${M}-lg.webp`, type: 'image/webp' },
];

describe('variantes de largeur : logique', () => {
  it('srcset par format, en largeurs réelles et dans l’ordre', () => {
    expect(srcSetOf(VARIANTS, 'image/webp')).toBe(`${M}-w480.webp 480w, ${M}-w960.webp 960w, ${M}-lg.webp 1600w`);
    expect(srcSetOf([...VARIANTS].reverse(), 'image/avif')).toBe(`${M}-w480.avif 480w, ${M}-w960.avif 960w, ${M}-lg.avif 1600w`);
    expect(srcSetOf(VARIANTS.filter((v) => v.type === 'image/webp'), 'image/avif')).toBe('');
  });

  it('variantes absentes, vides ou sans WebP : pas de variantes', () => {
    expect(hasVariants(undefined)).toBe(false);
    expect(hasVariants(null)).toBe(false);
    expect(hasVariants([])).toBe(false);
    expect(hasVariants(VARIANTS.filter((v) => v.type === 'image/avif'))).toBe(false);
    expect(hasVariants(VARIANTS)).toBe(true);
    expect(largestVariant(VARIANTS)?.url).toBe(`${M}-lg.webp`);
    expect(largestVariant([])).toBeNull();
  });

  it('plein écran : plus grande variante avec ses dimensions ; sans variantes, grande taille comme avant', () => {
    const base = { key: '1', large: `${M}-lg.webp?ancien`, small: `${M}-sm.webp`, alt: 'Salle', width: 1600, height: 1200 };
    expect(toSlides([{ ...base, variants: VARIANTS }])[0]).toEqual({ src: `${M}-lg.webp`, alt: 'Salle', thumbnail: `${M}-sm.webp`, width: 1600, height: 1200 });
    expect(toSlides([base])[0]).toEqual({ src: base.large, alt: 'Salle', thumbnail: base.small, width: 1600, height: 1200 });
    expect(toSlides([{ ...base, variants: [] }])[0]!.src).toBe(base.large);
  });
});

describe('variantes de largeur : rendu', () => {
  const props = { src: `${M}-sm.webp`, alt: 'Cabinet lumineux', fill: true, sizes: '(min-width: 640px) 50vw, 112px', className: 'object-cover' };

  it('avec variantes : <picture>, source AVIF puis img WebP, srcset et sizes, sans passer par l’optimiseur', () => {
    const html = renderToStaticMarkup(createElement(VariantImage, { ...props, variants: VARIANTS }));
    expect(html.startsWith('<picture>')).toBe(true);
    expect(html).toContain(`<source type="image/avif" srcSet="${M}-w480.avif 480w, ${M}-w960.avif 960w, ${M}-lg.avif 1600w" sizes="(min-width: 640px) 50vw, 112px"/>`);
    expect(html).toContain(`srcSet="${M}-w480.webp 480w, ${M}-w960.webp 960w, ${M}-lg.webp 1600w"`);
    expect(html).toContain('sizes="(min-width: 640px) 50vw, 112px"');
    expect(html).toContain(`src="${M}-lg.webp"`);
    expect(html).toContain('alt="Cabinet lumineux"');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('class="object-cover"');
    expect(html).not.toContain('/_next/image');
    expect(html.indexOf('<source')).toBeLessThan(html.indexOf('<img'));
  });

  it('sans variantes (photo antérieure) : next/image habituel, inchangé', () => {
    for (const variants of [undefined, null, []]) {
      const html = renderToStaticMarkup(createElement(VariantImage, { ...props, variants }));
      expect(html.startsWith('<img')).toBe(true);
      expect(html).not.toContain('<picture>');
      expect(html).not.toContain('<source');
      // Optimiseur Next : srcset calculé depuis l'adresse d'origine, comme avant le lot
      expect(html).toContain('/_next/image?url=' + encodeURIComponent(`${M}-sm.webp`));
    }
  });
});
