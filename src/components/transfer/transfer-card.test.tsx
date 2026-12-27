import { describe, expect, it, vi } from 'vitest';
import { htmlServeur } from '@/lib/__tests__/serveur';
import type { TransferCard as Card } from '@/lib/transfer/types';

vi.mock('@/lib/content/dictionary', async () => ({ dict: async () => (await import('@/lib/__tests__/serveur')).dictEssai }));
const { TransferCard } = await import('./transfer-card');

const cession = (over: Partial<Card> = {}): Card => ({ id: 'c1', slug: 'cabinet', rubric: 'transfer', transaction: 'full_sale', category: 'general', title: 'Cabinet d’omnipratique', city: 'Fès', district: null, price: null, priceUnit: null, surfaceM2: null, featured: false, verified: false, publisher: null, publishedAt: null, photo: null, photosCount: 0, lat: null, lng: null, keyFigures: { revenueRange: '1m_2m', chairs: 3, yearsActive: 12 }, ...over });
const types = { general: 'Omnipratique', orthodontics: 'Orthodontie', pediatric: 'Pédodontie' };
const rendre = async (c: Card, ranges: Record<string, string> = { '1m_2m': '1 à 2 M MAD' }) => htmlServeur(TransferCard({ listing: c, practiceTypes: types, revenueRanges: ranges }));

describe('carte de cession (UX-026)', () => {
  it('prix non communiqué : texte secondaire, après la ville, le chiffre d’affaires et les fauteuils', async () => {
    const h = await rendre(cession());
    expect(h).toMatch(/<p class="text-sm text-subtle">Prix communiqué sur dossier<\/p>/);
    const place = (s: string) => h.indexOf(s);
    expect(place('Fès')).toBeGreaterThan(0);
    expect(place('Fès')).toBeLessThan(place('1 à 2 M MAD'));
    expect(place('Fauteuils')).toBeLessThan(place('Prix communiqué'));
    for (const [dt, dd] of [['Chiffre d’affaires', '1 à 2 M MAD'], ['Fauteuils', '3'], ['Ancienneté', '12 ans']]) expect(h).toMatch(new RegExp(`<dt[^>]*>${dt}</dt><dd class="font-semibold[^"]*">${dd}</dd>`));
  });

  it('prix affiché par le cédant : en grand', async () => {
    expect(await rendre(cession({ price: 900_000, priceUnit: 'total' }))).toMatch(/<p class="font-display text-xl font-bold[^"]*">900.000 MAD/);
  });

  it('chiffre d’affaires non donné, ou tranche inconnue du site : rien, jamais un code technique', async () => {
    expect(await rendre(cession({ keyFigures: { revenueRange: null, chairs: 2, yearsActive: null } }))).not.toContain('Chiffre d’affaires');
    expect(await rendre(cession(), {})).not.toMatch(/Chiffre d’affaires|1m_2m/);
  });

  it('le repère suit l’activité : deux activités, deux dessins ; une recherche a le sien', async () => {
    const svg = async (over: Partial<Card>) => /<svg[\s\S]*?<\/svg>/.exec(await rendre(cession(over)))![0];
    const vus = new Set(await Promise.all([{ category: 'general' }, { category: 'orthodontics' }, { category: 'pediatric' }, { category: 'nouvelle-activite' }, { transaction: 'wanted' }].map(svg)));
    expect(vus.size).toBe(5);
  });
});
