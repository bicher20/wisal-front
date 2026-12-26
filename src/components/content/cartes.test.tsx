import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { Block } from '@/lib/content/blocks';
import { DEFAULT_HOME } from '@/lib/content/defaults';

vi.mock('@/lib/content/dictionary', () => ({ dict: async () => ({ t: (_k: string, d: string) => d }) }));
import { Blocks } from './blocks';

const rendre = async (b: Block) => renderToStaticMarkup(((await Blocks({ blocks: [b], rubrics: [], layout: 'home' })) as { props: { children: { props: { block: Block; ctx: never; index: number }; type: (p: unknown) => unknown }[] } }).props.children.map((c) => c.type(c.props)) as never);
const cartes = DEFAULT_HOME.filter((b) => b.type === 'cards');

describe('bloc « Cartes »', () => {
  it('accueil : quatre projets avec lien et icône de rubrique, puis quatre engagements sans lien', async () => {
    const [projets, engagements] = [await rendre(cartes[0]!), await rendre(cartes[1]!)];
    expect([...projets.matchAll(/href="([^"]+)"/g)].map((m) => m[1])).toEqual(['/mon-projet', '/transfer', '/career', '/equip']);
    expect(projets).toContain('var(--tone-transfer-soft)');
    expect(engagements).not.toContain('href=');
    expect(engagements.match(/<svg/g)).toHaveLength(4);
  });

  it('icône inconnue ou absente : carte simple, texte et lien gardés', async () => {
    const html = await rendre({ type: 'cards', items: [{ title: 'Guide', text: 'Lire', href: '/media', icon: 'inconnue' }] });
    expect(html).toContain('href="/media"');
    expect(html).not.toContain('--tone-');
  });
});
