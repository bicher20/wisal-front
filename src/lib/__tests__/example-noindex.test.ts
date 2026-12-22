import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildRss } from '../media/rss';
import { EXAMPLE_ROBOTS, withExampleRobots, withoutExamples } from '../seo/example';

/** Non-régression (19/12/2026) : une fiche « Exemple » n'est jamais indexée ni publiée dans un flux. */
describe('données d’exemple : noindex et flux', () => {
  it('ajoute noindex (liens suivis) aux métadonnées d’une fiche exemple seulement', () => {
    expect(withExampleRobots(true, { title: 'Fiche', robots: { index: true } })).toEqual({ title: 'Fiche', robots: EXAMPLE_ROBOTS });
    expect(withExampleRobots(false, { title: 'Fiche' })).toEqual({ title: 'Fiche' });
    expect(withExampleRobots(undefined, { title: 'Fiche' }).robots).toBeUndefined();
  });

  it('retire les exemples du flux RSS', () => {
    const items = withoutExamples([
      { title: 'Vrai article', path: '/media/vrai', publishedAt: null, excerpt: null, category: null, isExample: false },
      { title: 'Article exemple', path: '/media/exemple', publishedAt: null, excerpt: null, category: null, isExample: true },
    ]);
    const xml = buildRss('http://site.test', items);
    expect(xml).toContain('/media/vrai');
    expect(xml).not.toContain('/media/exemple');
  });

  // Toute fiche publique qui peut afficher le badge « Exemple » doit poser noindex dans ses métadonnées
  const appDir = path.resolve(__dirname, '../../app');
  const pages: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) {
        if (name !== 'espace') walk(full);
      } else if (name === 'page.tsx') pages.push(full);
    }
  };
  walk(appDir);
  const showsExample = (src: string) => src.includes('<ExampleBadge') || /components\/(designbuild\/pro-profile|media\/article-page)'/.test(src);
  const detailPages = pages.filter((p) => {
    const src = readFileSync(p, 'utf8');
    return src.includes('generateMetadata') && showsExample(src);
  });

  it('couvre toutes les fiches de toutes les rubriques (contrôle positif)', () => {
    // Séparateurs normalisés : sous Windows, path.relative renvoie « immo\annonce\[slug]\page.tsx »
    const rel = detailPages.map((p) => path.relative(appDir, p).split(path.sep).join('/'));
    for (const r of ['immo/annonce/[slug]', 'transfer/annonce/[slug]', 'career/[slug]', 'equip/[slug]', 'academy/[slug]', 'campus/evenements/[slug]', 'lab/[slug]', 'supply/[slug]', 'design/pro/[slug]', 'build/pro/[slug]', 'media/[slug]', 'media/guides/[slug]']) {
      expect(rel).toContain(`${r}/page.tsx`);
    }
  });

  it.each(detailPages.map((p) => [path.relative(appDir, p), p]))('%s : noindex si exemple', (_rel, file) => {
    const src = readFileSync(file, 'utf8');
    expect(src.includes('withExampleRobots(') || src.includes('articleMetadata(')).toBe(true);
  });

  it('articleMetadata (Actualités) applique noindex aux exemples', () => {
    const src = readFileSync(path.resolve(__dirname, '../../components/media/article-page.tsx'), 'utf8');
    expect(src).toMatch(/return withExampleRobots\(a\.isExample/);
  });
});
