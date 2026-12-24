// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { forgetSession } from '@/lib/session';
import Favorites from './page';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => {} }), usePathname: () => '/espace/favoris' }));
beforeEach(setupScreen);
const fav = { id: 'f1', title: 'Favori fictif', slug: 's', city: 'Rabat', district: null, available: false };

describe('Retirer un favori : retour arrière après un échec', () => {
  const start = async () => {
    let answer: (r: { status: number; body: unknown }) => void = () => {};
    let list = 200;
    fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/favorites': () => (list === 200 ? { body: { items: [fav] } } : { status: list }), 'DELETE /api/immo/listings/f1/favorite': () => new Promise((r) => (answer = r)) });
    const { client } = renderScreen(<Favorites />);
    client.setQueryData(['me'], ME);
    fireEvent.click(await screen.findByRole('button', { name: /Retirer/ }));
    await waitFor(() => expect(screen.queryByText('Favori fictif')).toBeNull());
    list = 503;
    return { client, fail: (status: number) => act(async () => answer({ status, body: { code: 'X', message: 'x' } })) };
  };

  it('compte parti entre-temps : sa liste ne revient pas (T1)', async () => {
    const { client, fail } = await start();
    act(() => forgetSession(client));
    await fail(503);
    await waitFor(() => expect(client.getMutationCache().getAll()[0]?.state.status).toBe('error'));
    expect(JSON.stringify(client.getQueryData(['favorites']) ?? null)).not.toContain('Favori fictif');
  });

  it('même compte : le favori revient', async () => {
    const { fail } = await start();
    await fail(503);
    expect(await screen.findByText('Favori fictif')).toBeTruthy();
  });
});
