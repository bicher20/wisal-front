// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { homeFor } from '@/lib/auth';
import { SessionOuverte } from './session-ouverte';

const nav = vi.hoisted(() => ({ router: { replace: vi.fn() }, query: '' }));
vi.mock('next/navigation', () => ({ useRouter: () => nav.router, useSearchParams: () => new URLSearchParams(nav.query) }));

const ouvrir = (query: string, me: object | null = {}) => {
  nav.query = query;
  fakeApi({ 'GET /api/auth/me': me ? { body: { ...ME, ...me } } : { status: 401 }, 'POST /api/auth/refresh': { status: 401 }, 'POST /api/auth/logout': { status: 204 } });
  return renderScreen(<SessionOuverte>formulaire</SessionOuverte>);
};
const versOu = async (query: string, me: object = {}) => {
  cleanup();
  nav.router.replace.mockClear();
  ouvrir(query, me);
  await waitFor(() => expect(nav.router.replace).toHaveBeenCalled());
  expect(screen.queryByText('formulaire')).toBeNull();
  return nav.router.replace.mock.calls.at(-1)![0] as string;
};

beforeEach(() => {
  setupScreen();
  nav.router.replace.mockClear();
});

describe('Connexion ou inscription avec une session ouverte', () => {
  it('va vers l’espace, ou la page demandée', async () => {
    expect(await versOu('')).toBe('/espace');
    expect(await versOu('suite=%2Fimmo%2Fpublier%3Fville%3DRabat')).toBe('/immo/publier?ville=Rabat');
    expect(await versOu('', { accountType: 'student' })).toBe('/espace/career');
  });

  it('jamais un site extérieur, ni un écran de connexion (pas de boucle)', () => {
    for (const s of ['https://evil.test', '//evil.test', '/\\evil.test', '/%2F%2Fevil.test', '/connexion', '/connexion?suite=%2Fconnexion', '/inscription/', '/mot-de-passe-oublie?email=a', '/espace/../connexion']) expect(homeFor('practitioner', s), s).toBe('/espace');
    expect(homeFor('practitioner', '/invitation')).toBe('/invitation');
  });

  it('conditions à accepter : d’abord elles, puis la page demandée', async () => {
    expect(await versOu('suite=%2Fespace%2Fcredits', { termsRequired: true })).toBe('/conditions/accepter?suite=%2Fespace%2Fcredits');
  });

  it('changer de compte, ou lien envoyé à une autre adresse : la personne choisit', async () => {
    for (const q of ['changer=1&suite=%2Fespace%2Fcredits', 'email=autre%40exemple.test&methode=code']) {
      ouvrir(q);
      expect(await screen.findByText(/dentiste@exemple\.test/)).toBeTruthy();
      expect(nav.router.replace).not.toHaveBeenCalled();
      cleanup();
    }
    ouvrir('changer=1&suite=%2Fespace%2Fcredits');
    fireEvent.click(await screen.findByRole('button', { name: 'Continuer avec ce compte' }));
    expect(nav.router.replace).toHaveBeenCalledWith('/espace/credits');
  });

  it('lien envoyé à sa propre adresse : pas de question', async () => {
    expect(await versOu('email=Dentiste%40Exemple.test&methode=code')).toBe('/espace');
  });

  it('visiteur, session expirée ou API en panne : le formulaire', async () => {
    ouvrir('', null);
    expect(await screen.findByText('formulaire')).toBeTruthy();
    cleanup();
    fakeApi({ 'GET /api/auth/me': { status: 503, body: { code: 'ERROR', message: 'Panne' } } });
    renderScreen(<SessionOuverte>formulaire</SessionOuverte>);
    expect(await screen.findByText('formulaire')).toBeTruthy();
    expect(nav.router.replace).not.toHaveBeenCalled();
  });

  it('connexion faite depuis le formulaire : il reste en place et mène lui-même à la suite', async () => {
    const { client } = ouvrir('', null);
    await screen.findByText('formulaire');
    await waitFor(() => expect(client.getQueryData(['me'])).toBeNull());
    client.setQueryData(['me'], ME);
    await new Promise((r) => setTimeout(r, 30));
    expect(screen.getByText('formulaire')).toBeTruthy();
    expect(nav.router.replace).not.toHaveBeenCalled();
  });
});
