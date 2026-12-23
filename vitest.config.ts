import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    // *.test.tsx : écrans rendus dans un navigateur simulé (première ligne du fichier : // @vitest-environment jsdom)
    include: ['src/**/*.test.{ts,tsx}'],
    // Écrans simulés et audit des textes : lents sur un poste chargé, sans être en échec (5 s par défaut)
    testTimeout: 60_000,
    env: {
      NEXT_PUBLIC_API_URL: 'http://api.test',
      NEXT_PUBLIC_SITE_URL: 'http://site.test',
      NEXT_PUBLIC_MEDIA_URL: 'http://media.test/media',
    },
  },
});
