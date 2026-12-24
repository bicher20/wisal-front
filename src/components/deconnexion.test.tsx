// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor, within, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, setupScreen } from '@/lib/__tests__/ecran';
import { EMPTY_DRAFT } from '@/lib/publish/form';
import Profile from '@/app/espace/profil/page';
import { leaveDeletedAccount } from '@/lib/session';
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
let out: { status?: number; body?: unknown } | (() => Promise<never>);
const open = (screenToShow = <AccountButton />) => {
  const api = fakeApi({ 'GET /api/auth/me': () => me, 'POST /api/auth/logout': () => (typeof out === 'function' ? out() : out), 'POST /api/auth/logout-all': () => (typeof out === 'function' ? out() : out), 'GET /api/account/sessions': { body: { items: [] } }, 'POST /api/auth/refresh': { status: 401 }, 'GET /api/immo/meta': { body: { transactions: {}, categories: {}, priceUnits: {} } } });
  render(<Providers>{screenToShow}</Providers>);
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
  out = { status: 204 };
  localStorage.setItem('wisal.session', '1');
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
    const api = open();
    await screen.findByRole('button', { expanded: false });
    me = { status: 401, body: { code: 'UNAUTHORIZED' } };
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: 'wisal.session', newValue: null })));
    await waitFor(() => expect(screen.queryByRole('button', { expanded: false })).toBeNull());
    // Relecture du compte (401, puis renouvellement refusé) menée à son terme : elle retirerait sinon l'indice du test suivant
    // (elle le retire en tout dernier : c'est la fin attendue, sans délai fixe)
    await waitFor(() => expect(localStorage.getItem('wisal.session')).toBeNull());
    expect(api.of('POST', '/api/auth/refresh')).toHaveLength(1);
    expect(localStorage.getItem(KEY)).toContain('Rabat');
  });

  it('l’écran dit jusqu’à quand le brouillon est gardé', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME } });
    render(<Providers><PublishWizard editSlug={null} /></Providers>);
    expect(await screen.findByText('Brouillon gardé sur cet appareil jusqu’à votre déconnexion')).toBeTruthy();
  });
});

describe('Déconnexion qui n’aboutit pas : la personne sait qu’elle est encore connectée', () => {
  const FAILED = 'La déconnexion n’a pas abouti';
  const nothingErased = () => {
    expect(localStorage.getItem('wisal.session')).toBe('1');
    expect(screen.getByRole('button', { expanded: false, hidden: true })).toBeTruthy();
  };

  it.each([
    ['panne', { status: 503, body: { code: 'UNAVAILABLE' } }],
    ['refus', { status: 403, body: { code: 'FORBIDDEN' } }],
    ['réseau coupé', () => Promise.reject(new TypeError('réseau'))],
  ])('%s : page gardée, message, puis « Réessayer » aboutit', async (_cas, failure) => {
    out = failure;
    const api = open();
    await askLogout();
    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toContain(FAILED);
    nothingErased();
    out = { status: 204 };
    fireEvent.click(within(dialog).getByRole('button', { name: 'Réessayer' }));
    await waitFor(() => expect(localStorage.getItem('wisal.session')).toBeNull());
    expect(api.of('POST', LOGOUT)).toHaveLength(2);
  });

  it('fenêtre de confirmation : brouillon gardé, boutons de nouveau utilisables', async () => {
    store({ city: 'Rabat' });
    out = { status: 503 };
    open();
    await askLogout();
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Se déconnecter' }));
    await waitFor(() => expect(screen.getByRole('dialog').textContent).toContain(FAILED));
    expect(localStorage.getItem(KEY)).toContain('Rabat');
    nothingErased();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Rester connecté' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    // Un nouvel essai repart de la question du brouillon
    await askLogout();
    expect((await screen.findByRole('dialog')).textContent).toMatch(/brouillon d’annonce n’est pas enregistré/);
  });

  it('session déjà finie (401) : déconnexion réussie, brouillon effacé', async () => {
    store({ city: 'Rabat' });
    out = { status: 401, body: { code: 'UNAUTHORIZED' } };
    open();
    await askLogout();
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Se déconnecter' }));
    await waitFor(() => expect(localStorage.getItem(KEY)).toBeNull());
    expect(localStorage.getItem('wisal.session')).toBeNull();
    expect(document.body.textContent).not.toContain(FAILED);
  });

  it('« tous les appareils » : même règle', async () => {
    out = { status: 503 };
    const api = open(<Profile />);
    fireEvent.click(await screen.findByRole('button', { name: 'Se déconnecter de tous les appareils' }));
    expect((await screen.findByRole('dialog')).textContent).toContain(FAILED);
    expect(localStorage.getItem('wisal.session')).toBe('1');
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Réessayer' }));
    await waitFor(() => expect(api.of('POST', '/api/auth/logout-all')).toHaveLength(2));
    expect(api.of('POST', LOGOUT)).toHaveLength(0);
  });

  it('« tous les appareils », session déjà finie (401) : pas de fausse réussite pour les autres (T2)', async () => {
    store({ surfaceM2: '' });
    out = { status: 401, body: { code: 'UNAUTHORIZED' } };
    const api = open(<Profile />);
    fireEvent.click(await screen.findByRole('button', { name: 'Se déconnecter de tous les appareils' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toContain('Cet appareil est déconnecté');
    expect(dialog.textContent).toMatch(/autres.*peut-être encore ouvertes/);
    expect(within(dialog).getByRole('link', { name: 'Se reconnecter' }).getAttribute('href')).toBe('/connexion?suite=%2Fespace%2Fprofil');
    // Cet appareil, lui, est bien vidé
    expect(localStorage.getItem('wisal.session')).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(api.of('POST', '/api/auth/logout-all').length).toBeGreaterThan(0);
  });

  it('compte supprimé : tout est effacé, sans dépendre d’une déconnexion', async () => {
    store({ city: 'Rabat' });
    out = { status: 503 };
    open();
    await screen.findByRole('button', { expanded: false });
    act(() => leaveDeletedAccount());
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(localStorage.getItem('wisal.session')).toBeNull();
  });
});
