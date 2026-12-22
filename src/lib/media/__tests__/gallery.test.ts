import { describe, expect, it } from 'vitest';
import { clampIndex, hiddenCount, mosaicTile, showsMoreBadge, stepIndex, toSlides, type GalleryPhoto } from '../gallery';

describe('galerie : mosaïque ordinateur', () => {
  it('place les photos selon leur nombre', () => {
    expect([0].map((i) => mosaicTile(i, 1))).toEqual(['seule']);
    expect([0, 1].map((i) => mosaicTile(i, 2))).toEqual(['grande', 'cote']);
    expect([0, 1, 2].map((i) => mosaicTile(i, 3))).toEqual(['grande', 'haut', 'bas']);
    expect([0, 1, 2, 3, 4].map((i) => mosaicTile(i, 5))).toEqual(['grande', 'haut', 'bas', 'masquee', 'masquee']);
  });

  it('index hors limites : masquée', () => {
    expect(mosaicTile(-1, 3)).toBe('masquee');
    expect(mosaicTile(3, 3)).toBe('masquee');
    expect(mosaicTile(0, 0)).toBe('masquee');
  });

  it('compte les photos masquées derrière la pastille « +N photos »', () => {
    expect(hiddenCount(0)).toBe(0);
    expect(hiddenCount(3)).toBe(0);
    expect(hiddenCount(4)).toBe(1);
    expect(hiddenCount(12)).toBe(9);
    expect(hiddenCount(5, 1)).toBe(4);
  });

  it('pastille sur la dernière vignette visible seulement s’il reste des photos', () => {
    expect(showsMoreBadge(2, 3)).toBe(false);
    expect(showsMoreBadge(2, 4)).toBe(true);
    expect(showsMoreBadge(1, 4)).toBe(false);
    expect(showsMoreBadge(0, 4, 1)).toBe(true);
  });
});

describe('galerie : navigation', () => {
  it('borne l’index', () => {
    expect(clampIndex(5, 3)).toBe(2);
    expect(clampIndex(-2, 3)).toBe(0);
    expect(clampIndex(1.7, 3)).toBe(1);
    expect(clampIndex(Number.NaN, 3)).toBe(0);
    expect(clampIndex(0, 0)).toBe(-1);
  });

  it('passe à la vignette voisine en bouclant', () => {
    expect(stepIndex(0, 1, 3)).toBe(1);
    expect(stepIndex(2, 1, 3)).toBe(0);
    expect(stepIndex(0, -1, 3)).toBe(2);
    expect(stepIndex(0, 1, 0)).toBe(-1);
  });
});

describe('galerie : diapositives de la lightbox', () => {
  it('garde l’ordre, le texte alternatif, la vignette et les dimensions connues', () => {
    const photos: GalleryPhoto[] = [
      { key: 'a', large: '/a-l.jpg', small: '/a-s.jpg', alt: 'Cabinet — photo 1', width: 1600, height: 1200 },
      { key: 'b', large: '/b-l.jpg', small: '/b-s.jpg', alt: 'Cabinet — photo 2' },
    ];
    expect(toSlides(photos)).toEqual([
      { src: '/a-l.jpg', alt: 'Cabinet — photo 1', thumbnail: '/a-s.jpg', width: 1600, height: 1200 },
      { src: '/b-l.jpg', alt: 'Cabinet — photo 2', thumbnail: '/b-s.jpg' },
    ]);
  });
});
