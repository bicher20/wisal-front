import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '@/lib/query-client';
import { useDictionary } from '../use-dictionary';

function Ecran() {
  const { t } = useDictionary();
  return <p>{t('essai.cle', 'Texte par défaut')}</p>;
}

/** Fichiers du site, sans les essais. */
const fichiers = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) => {
    const p = path.join(dir, f.name);
    return f.isDirectory() ? fichiers(p) : /\.tsx?$/.test(f.name) && !/\.test\./.test(f.name) ? [p] : [];
  });

describe('rendu sur le serveur', () => {
  afterEach(() => vi.useRealTimers());

  it('ne laisse aucune minuterie : elle garderait toute la requête en mémoire', () => {
    vi.useFakeTimers();
    const html = renderToString(<QueryClientProvider client={createQueryClient()}><Ecran /></QueryClientProvider>);
    expect(html).toContain('Texte par défaut');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('aucune durée de garde écrite en chiffres dans une requête (0 excepté) : passer par une valeur infinie sur le serveur', () => {
    const fautes = fichiers(path.resolve('src')).filter((f) => /\bgcTime:\s*(?!0\b)\d/.test(readFileSync(f, 'utf8')));
    expect(fautes).toEqual([]);
  });
});
