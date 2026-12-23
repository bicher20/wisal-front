import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    // *.test.tsx : écrans rendus dans un navigateur simulé (première ligne du fichier : // @vitest-environment jsdom)
    include: ['src/**/*.test.{ts,tsx}'],
    env: {
      NEXT_PUBLIC_API_URL: 'http://api.test',
      NEXT_PUBLIC_SITE_URL: 'http://site.test',
      NEXT_PUBLIC_MEDIA_URL: 'http://media.test/media',
    },
  },
});
