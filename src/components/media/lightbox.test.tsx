// @vitest-environment jsdom
import { fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { setupScreen } from '@/lib/__tests__/ecran';
import { toSlides } from '@/lib/media/gallery';
import type { GalleryLabels } from './labels';
import GalleryLightbox from './lightbox';

const labels = new Proxy({}, { get: (_t, k) => String(k) }) as GalleryLabels;
const photo = (n: number) => ({ key: `p${n}`, large: `http://media.test/media/${n}-lg.webp`, small: `http://media.test/media/${n}-sm.webp`, alt: `Photo ${n}` });
beforeEach(() => {
  setupScreen();
  // La visionneuse attend une taille d'écran avant d'afficher la photo
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 1000 });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => 700 });
});

describe('Plein écran : photo absente du stockage (A05-9)', () => {
  it.each([1, 3])('%i photo(s) : visuel neutre du site au lieu de l’icône d’erreur', async (n) => {
    render(<GalleryLightbox open index={0} slides={toSlides(Array.from({ length: n }, (_, i) => photo(i + 1)))} labels={labels} onClose={() => {}} onExited={() => {}} />);
    const img = await waitFor(() => {
      const el = document.querySelector<HTMLImageElement>('.yarl__slide_current img, .yarl__slide img');
      if (!el) throw new Error('photo pas encore affichée');
      return el;
    });
    fireEvent.error(img);
    await waitFor(() => expect(document.querySelector('.yarl__slide [data-photo-absente]')).toBeTruthy());
    expect(document.querySelector('.yarl__slide_error')).toBeNull();
  });
});
