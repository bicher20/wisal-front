// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor, within, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, setupScreen } from '@/lib/__tests__/ecran';
import { EMPTY_DRAFT } from '@/lib/publish/form';
import { AccountButton } from './account-button';
import { Providers } from './providers';
import { PublishWizard } from './publish/publish-wizard';

vi.mock('nuqs/adapters/next/app', () => ({ NuqsAdapter: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {}, replace: () => {} }), usePathname: () => '/immo/publier', useSearchParams: () => new URLSearchParams() }));
vi.mock('@/components/geo/location-picker', () => ({ LocationPicker: () => null }));

const KEY = `wisal:publier:brouillon:${ME.id}`;
const OTHER = 'wisal:publier:brouillon:autre-compte';
const store = (draft: object) => localStorage.setItem(KEY, JSON.stringify({ draft: { ...EMPTY_DRAFT, ...draft }, step: 1 }));
let me: { status?: number; body?: unknown };
const open = () => {
  const api = fakeApi({ 'GET /api/auth/me': () => me, 'POST /api/auth/logout': { status: 204 }, 'POST /api/auth/refresh': { status: 401 }, 'GET /api/immo/meta': { body: { transactions: {}, categories: {}, priceUnits: {} } } });
  render(<Providers><AccountButton /></Providers>);
  return api;
};
const askLogout = async () => {
  fireEvent.click(await screen.findByRole('button', { expanded: false }));
  fireEvent.click(await screen.findByRole('button', { name: 'Se déconnecter' }));
};
const LOGOUT = '/api/auth/logout';

beforeEach(() => {
  setupScreen();
  me = { body: ME };
  vi.spyOn(console, 'error').mockImplementation(() => {}); // jsdom : navigation non simulée
});

describe('Déconnexion et brouillon d’annonce gardé sur l’appareil', () => {
  it('brouillon commencé : prévient et demande de confirmer ; annuler ne touche à rien', async () => {
    store({ addressPrivate: 'Adresse privée fictive' });
    const api = open();
    await askLogout();
    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toMatch(/brouillon d’annonce n’est pas enregistré/);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Rester connecté' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(api.of('POST', LOGOUT)).toHaveLength(0);
    expect(localStorage.getItem(KEY)).toContain('Adresse privée fictive');
  });

  it('confirmé : déconnexion, brouillon de ce compte effacé, celui d’un autre intact', async () => {
    store({ city: 'Rabat' });
    localStorage.setItem(OTHER, '{}');
    const api = open();
    await askLogout();
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Se déconnecter' }));
    await waitFor(() => expect(localStorage.getItem(KEY)).toBeNull());
    expect(api.of('POST', LOGOUT)).toHaveLength(1);
    expect(localStorage.getItem(OTHER)).toBe('{}');
  });

  it.each([['aucun brouillon', false], ['formulaire ouvert mais vide', true]])('%s : aucune question', async (_cas, empty) => {
    if (empty) store({});
    const api = open();
    await askLogout();
    await waitFor(() => expect(api.of('POST', LOGOUT)).toHaveLength(1));
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => expect(localStorage.getItem(KEY)).toBeNull());
  });

  it('session coupée : le brouillon reste', async () => {
    store({ city: 'Rabat' });
    open();
    await screen.findByRole('button', { expanded: false });
    me = { status: 401, body: { code: 'UNAUTHORIZED' } };
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: 'wisal.session', newValue: null })));
    await waitFor(() => expect(screen.queryByRole('button', { expanded: false })).toBeNull());
    expect(localStorage.getItem(KEY)).toContain('Rabat');
  });

  it('l’écran dit jusqu’à quand le brouillon est gardé', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME } });
    render(<Providers><PublishWizard editSlug={null} /></Providers>);
    expect(await screen.findByText('Brouillon gardé sur cet appareil jusqu’à votre déconnexion')).toBeTruthy();
  });
});
