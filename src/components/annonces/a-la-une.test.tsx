import { describe, expect, it, vi } from 'vitest';
import { htmlServeur } from '@/lib/__tests__/serveur';

vi.mock('@/lib/content/dictionary', async () => ({ dict: async () => (await import('@/lib/__tests__/serveur')).dictEssai }));
const { ALaUne, ALaUneSuite, dontUne, EtiquetteUne } = await import('./a-la-une');

type Une = { id: string; promotionId: string; featuredKind: 'sponsored' | 'editorial'; isExample?: boolean };
const une = (n: number, over: Partial<Une> = {}): Une => ({ id: `l${n}`, promotionId: `p${n}`, featuredKind: 'sponsored', ...over });
const html = htmlServeur;
const rendre = (l: Une) => <a href={`/a/${l.id}`}>{l.id}</a>;

describe('À la une', () => {
  it('une seule mise en avant avant les résultats ; les autres après, aucune perdue ni répétée', async () => {
    const items = [une(1), une(2, { featuredKind: 'editorial' }), une(3)];
    const [tete, suite] = [await html(<ALaUne items={items} rendre={rendre} />), await html(<ALaUneSuite items={items} rendre={rendre} />)];
    expect(tete.match(/data-promotion-id="(\w+)"/g)).toEqual(['data-promotion-id="p1"']);
    expect(suite.match(/data-promotion-id="(\w+)"/g)).toEqual(['data-promotion-id="p2"', 'data-promotion-id="p3"']);
    expect(tete).toContain('Annonce payée par l’annonceur');
    expect(suite).toContain('Sélection Wisal');
    expect(await html(<ALaUneSuite items={[une(1)]} rendre={rendre} />)).toBe('');
    expect(await html(<ALaUne items={[]} rendre={rendre} />)).toBe('');
  });

  it('un exemple n’est dit ni payé ni choisi, même si l’API se trompait', async () => {
    const h = await html(<ALaUne items={[une(1, { isExample: true })]} rendre={rendre} />);
    expect(h).not.toMatch(/Sponsorisé|payée|Sélection Wisal|Choisie/);
    expect(h).toContain('À la une');
  });

  it('étiquettes d’une bande : même hauteur avec, sans ou autre étiquette', async () => {
    for (const l of [une(1), une(2, { featuredKind: 'editorial' }), une(3, { isExample: true })]) expect(await html(<EtiquetteUne annonce={l} court />)).toMatch(/class="[^"]*\bh-7\b/);
  });

  it('le total dit combien sont à la une', async () => {
    expect(await dontUne(2)).toBe(', dont 2 à la une');
    expect(await dontUne(0)).toBe('');
    expect(await dontUne(undefined)).toBe('');
  });
});
