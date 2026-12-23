// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import EditTransfer from './page';

const ID = '55555555-5555-4555-8555-555555555555';
vi.mock('next/navigation', () => ({ useParams: () => ({ id: '55555555-5555-4555-8555-555555555555' }), usePathname: () => '/espace', useRouter: () => ({}) }));

const LISTING = {
  id: ID, slug: 'cabinet-rabat', status: 'published', rejectionReason: null, transaction: 'full_sale', title: 'Cabinet dentaire à céder', description: 'Description assez longue pour être acceptée par le formulaire de cession.',
  city: 'Rabat', district: 'Agdal', ownerPrice: 900000, photos: [], details: { priceVisible: true, chairs: 3, yearsActive: null },
};
const PATCH = `/api/transfer/my-listings/${ID}`;
const routes = (patch: Parameters<typeof fakeApi>[0][string]) => ({
  'GET /api/auth/me': { body: ME },
  'GET /api/transfer/my-listings': { body: { items: [{ id: ID, slug: 'cabinet-rabat' }] } },
  'GET /api/transfer/listings/cabinet-rabat': { body: LISTING },
  'GET /api/transfer/meta': { body: { revenueRanges: {} } },
  [`PATCH ${PATCH}`]: patch,
});

async function clearDistrict() {
  renderScreen(<EditTransfer />);
  fireEvent.change(await screen.findByLabelText(/^Quartier/), { target: { value: '' } });
  fireEvent.click(screen.getByRole('button', { name: /^Enregistrer/ }));
}

beforeEach(setupScreen);

describe('Modifier une cession : vider un champ (A01-16)', () => {
  it('le quartier retiré part à null, un champ jamais rempli reste absent', async () => {
    const api = fakeApi(routes({ body: { id: ID, slug: 'cabinet-rabat', status: 'published' } }));
    await clearDistrict();
    await waitFor(() => expect(api.of('PATCH', PATCH)).toHaveLength(1));
    const body = api.of('PATCH', PATCH)[0]!.body as { district: unknown; details: object };
    expect(body.district).toBeNull();
    expect(body.details).toEqual({ priceVisible: true, chairs: 3 });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('API qui refuse encore null : l’écran dit que l’ancien quartier reste publié', async () => {
    fakeApi(routes(({ body }) => ((body as { district?: unknown }).district === null ? { status: 400, body: { code: 'VALIDATION_ERROR', message: 'Incorrect.', details: [{ path: ['district'], message: 'Texte attendu.' }] } } : { body: { id: ID, slug: 'cabinet-rabat', status: 'published' } })));
    await clearDistrict();
    expect((await screen.findByRole('alert')).textContent).toMatch(/ancienne valeur.*Quartier/);
  });
});
