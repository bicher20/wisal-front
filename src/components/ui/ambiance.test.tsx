// @vitest-environment jsdom
import { existsSync } from 'node:fs';
import { cleanup } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { fakeApi, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { Ambiance, type Scene } from './ambiance';

const SCENES: Scene[] = ['accueil', 'projet', 'amenagement', 'travaux', 'cession'];
beforeEach(setupScreen);
describe('image d’ambiance', () => {
  it('dit toujours « Illustration », et son fichier existe', () => {
    fakeApi({});
    for (const scene of SCENES) {
      renderScreen(<Ambiance scene={scene} sizes="100vw" />);
      expect(document.body.textContent).toBe('Illustration');
      expect(existsSync(`public/ambiances/${scene}.webp`), scene).toBe(true);
      cleanup();
    }
  });
});
