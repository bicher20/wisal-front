// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ResaleForm } from '@/components/espace/resale-form';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { PublishWizard } from './publish-wizard';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {}, replace: () => {} }), usePathname: () => '/immo/publier', useSearchParams: () => new URLSearchParams() }));
vi.mock('@/components/geo/location-picker', () => ({ LocationPicker: () => null }));
vi.mock('next/image', () => ({ default: () => null }));

beforeEach(() => {
  setupScreen();
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
  vi.spyOn(URL, 'revokeObjectURL').mockReturnValue();
});

const photo = { id: 'p1', small: '/p.jpg', large: '/p.jpg' };
const addPhotos = (n: number) => fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: Array.from({ length: n }, (_, i) => new File(['x'], `${i}.jpg`, { type: 'image/jpeg' })) } });
const pause = () => act(() => new Promise((r) => setTimeout(r, 80)));

describe('Pendant l’envoi d’une photo', () => {
  it('Immobilier : « Continuer » est occupé, sans réclamer une photo ; l’étape suivante s’ouvre ensuite', async () => {
    let photos: object[] = [];
    let finish = () => {};
    const listing = () => ({ id: 'l1', slug: 'local', status: 'draft', transaction: 'rent', category: 'office', city: 'Rabat', title: 'Local fictif au centre', description: 'Description fictive assez longue pour passer le contrôle de cinquante caractères.', surfaceM2: 80, district: null, lat: null, lng: null, price: null, priceUnit: null, details: {}, photos });
    fakeApi({
      'GET /api/auth/me': { body: ME },
      'GET /api/immo/meta': { body: { transactions: { rent: 'Location' }, categories: { office: 'Local' }, priceUnits: {} } },
      'GET /api/immo/listings/local': () => ({ body: listing() }),
      'PATCH /api/immo/my-listings/l1': { body: {} },
      'POST /api/immo/my-listings/l1/photos': () => new Promise((r) => { finish = () => { photos = [photo]; r({ status: 201, body: {} }); }; }),
    });
    renderScreen(<PublishWizard editSlug="local" />);
    const next = await screen.findByRole('button', { name: 'Continuer' });
    // Sans photo ni envoi : le message est juste
    fireEvent.click(next);
    expect(await screen.findByText(/Ajoutez au moins une photo/)).toBeTruthy();
    addPhotos(1);
    await pause();
    expect(screen.queryByText(/Ajoutez au moins une photo/)).toBeNull();
    fireEvent.click(next);
    await pause();
    expect(screen.queryByText(/Ajoutez au moins une photo/)).toBeNull();
    expect(next.getAttribute('data-pending')).toBe('true');
    await act(async () => finish());
    await waitFor(() => expect(next.getAttribute('data-pending')).toBeNull());
    fireEvent.click(next);
    expect(await screen.findByLabelText(/^Disponible à partir du/)).toBeTruthy();
  });

  it('revente : « Envoyer » attend la fin des deux lots choisis coup sur coup', async () => {
    const finish: (() => void)[] = [];
    const api = fakeApi({
      'GET /api/equip/meta': { body: { categories: [{ id: 'c', name: 'Fauteuils', children: [] }] } },
      'POST /api/equip/my-resales/r1/photos': () => new Promise((r) => { finish.push(() => r({ status: 201, body: {} })); }),
      'PATCH /api/equip/my-resales/r1': { body: {} },
    });
    const resale = { id: 'r1', status: 'draft', name: 'Fauteuil fictif', brand: null, model: null, description: 'Description fictive de plus de trente caractères.', condition: 'used', basePrice: 1000, yearOfPurchase: null, categoryId: 'c', photos: [photo] };
    renderScreen(<ResaleForm resale={resale as never} />);
    const send = await waitFor(() => document.querySelector<HTMLButtonElement>('form button.flex-1')!);
    addPhotos(1);
    addPhotos(1);
    await waitFor(() => expect(finish).toHaveLength(2));
    expect(send.getAttribute('data-pending')).toBe('true');
    await act(async () => finish[0]!());
    await pause();
    expect(send.getAttribute('data-pending')).toBe('true');
    fireEvent.submit(document.querySelector('form')!);
    await pause();
    expect(api.of('PATCH', '/api/equip/my-resales/r1')).toHaveLength(0);
    await act(async () => finish[1]!());
    await waitFor(() => expect(send.getAttribute('data-pending')).toBeNull());
  });
});
