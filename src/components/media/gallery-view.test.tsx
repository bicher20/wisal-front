// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { setupScreen } from '@/lib/__tests__/ecran';
import { GalleryView, type GalleryLayout } from './gallery-view';
import type { GalleryLabels } from './labels';

const labels = new Proxy({}, { get: (_t, k) => String(k) }) as GalleryLabels;
const photo = (n: number) => ({ key: `p${n}`, large: `http://media.test/media/${n}-lg.webp`, small: `http://media.test/media/${n}-sm.webp`, alt: `Photo ${n}` });
beforeEach(setupScreen);

describe('Galerie : photo absente du stockage (A05-9)', () => {
  it.each<GalleryLayout>(['mosaic', 'product', 'grid', 'strip', 'hero'])('%s : visuel de repli à la place de l’image cassée, les autres photos restent', (layout) => {
    const { container } = render(<GalleryView photos={[photo(1), photo(2)]} label="Photos" layout={layout} fit="cover" labels={labels} />);
    fireEvent.error(screen.getByAltText('Photo 1'));
    expect(screen.queryByAltText('Photo 1')).toBeNull();
    expect(container.querySelectorAll('[data-photo-absente]')).toHaveLength(1);
    if (layout !== 'hero') expect(screen.getByAltText('Photo 2')).toBeTruthy();
  });
});
