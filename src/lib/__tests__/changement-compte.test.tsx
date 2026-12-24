// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Providers } from '@/components/providers';
import { clientFetch } from '../api';
import { logout, useMe } from '../session';
import { recallOrderEmail, rememberOrderEmail } from '../supply/client';
import { fakeApi, ME, setupScreen } from './ecran';

vi.mock('nuqs/adapters/next/app', () => ({ NuqsAdapter: ({ children }: { children: React.ReactNode }) => children }));
beforeEach(setupScreen);

const B = { ...ME, id: '99999999-9999-4999-8999-999999999999', firstName: 'Autre' };
let client: QueryClient;
/** Écran ouvert : une donnée du compte (gardée affichée pendant une panne), une liste de référence, un champ en cours de saisie. */
function Probe() {
  const qc = useQueryClient();
  useEffect(() => {
    client = qc;
  }, [qc]);
  const { data: me } = useMe();
  const mine = useQuery({ queryKey: ['my-requests'], enabled: !!me, retry: false, queryFn: () => clientFetch<{ items: string[] }>('/api/leads/mine') });
  const meta = useQuery({ queryKey: ['immo-meta'], queryFn: () => clientFetch<{ nom: string }>('/api/immo/meta') });
  return (
    <div>
      <p>compte : {me === undefined ? '?' : (me?.firstName ?? 'visiteur')}</p>
      <p>{mine.data?.items.join() ?? 'aucune donnée'}</p>
      <p>{meta.data?.nom}</p>
      <input aria-label="champ" defaultValue="" />
    </div>
  );
}
type Me = typeof ME | null;
function start(first: Me) {
  const now: { me: Me | 'panne'; mine: number; renewed?: boolean } = { me: first, mine: 200 };
  const api = fakeApi({
    'GET /api/auth/me': () => (now.me === 'panne' ? { status: 503 } : now.me ? { body: now.me } : { status: 401, body: { code: 'UNAUTHORIZED' } }),
    'POST /api/auth/refresh': () => (now.renewed ? { body: { ok: true } } : { status: 401, body: { code: 'UNAUTHORIZED' } }),
    'POST /api/chat': { status: 401, body: { code: 'UNAUTHORIZED', message: 'Session finie' } },
    'POST /api/auth/logout': { status: 204 },
    'GET /api/leads/mine': () => (now.mine === 200 ? { body: { items: ['secret de A'] } } : { status: now.mine, body: { code: 'X' } }),
    'GET /api/immo/meta': { body: { nom: 'référence publique' } },
  });
  render(<Providers><Probe /></Providers>);
  return { now, api };
}
const field = () => screen.getByLabelText('champ') as HTMLInputElement;
const type = (value: string) => fireEvent.change(field(), { target: { value } });
const settle = () => act(() => new Promise((r) => setTimeout(r, 80)));
const nothingLeft = async () => {
  await settle();
  expect(document.body.textContent).not.toContain('secret de A');
  expect(JSON.stringify(client.getQueryCache().getAll().map((q) => q.state.data ?? null))).not.toContain('secret de A');
  expect(field().value).toBe('');
  expect(recallOrderEmail('S-UN')).toBeNull();
};
const openAsA = async () => {
  const s = start(ME);
  await screen.findByText('secret de A');
  type('saisie de A');
  rememberOrderEmail('S-UN', 'a@exemple.test');
  return s;
};

describe('Fin de session ou changement de compte : rien du compte précédent (contrôle PR #46, S1)', () => {
  it('un autre compte est lu, puis ses données sont en panne', async () => {
    const { now } = await openAsA();
    Object.assign(now, { me: B, mine: 503 });
    await act(() => client.refetchQueries({ queryKey: ['me'] }));
    await screen.findByText('compte : Autre');
    await nothingLeft();
    expect(screen.getByText('référence publique')).toBeTruthy();
  });

  it('session finie pendant une panne, puis connexion d’un autre compte', async () => {
    const { now } = await openAsA();
    Object.assign(now, { me: 'panne', mine: 401 });
    await act(() => client.refetchQueries({ queryKey: ['my-requests'] }));
    await screen.findByText('compte : visiteur');
    await nothingLeft();
    Object.assign(now, { me: B, mine: 503 });
    await act(() => client.refetchQueries({ queryKey: ['me'] }));
    await screen.findByText('compte : Autre');
    await nothingLeft();
  });

  it('déconnexion : mémoire et e-mail de commande vidés sans attendre le rechargement', async () => {
    const { now } = await openAsA();
    now.mine = 503;
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await act(() => logout());
    expect(JSON.stringify(client.getQueryCache().getAll().map((q) => q.state.data ?? null))).not.toContain('secret de A');
    expect(recallOrderEmail('S-UN')).toBeNull();
  });

  it.each([['renouvellement refusé', false], ['session renouvelée mais toujours refusée', true]])('action refusée par un 401 (%s) : même effet qu’une lecture (T1)', async (_cas, renewed) => {
    const { now } = await openAsA();
    Object.assign(now, { me: 'panne', mine: 503, renewed });
    await act(() => clientFetch('/api/chat', { body: { body: 'x' } }).catch(() => undefined));
    await screen.findByText('compte : visiteur');
    await nothingLeft();
  });

  it('un autre onglet passe à un autre compte sans déconnexion (T3) : rien de A, même si la relecture est en panne', async () => {
    const { now } = await openAsA();
    expect(localStorage.getItem('wisal.session.compte')).toBe(ME.id);
    Object.assign(now, { me: 'panne', mine: 503 });
    // Le navigateur a déjà écrit la nouvelle valeur quand il prévient cet onglet ; l'indice, lui, n'a pas changé
    localStorage.setItem('wisal.session.compte', B.id);
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: 'wisal.session.compte', newValue: B.id })));
    await screen.findByText('compte : visiteur');
    await nothingLeft();
    // L'onglet qui apprend le changement n'efface pas la session de celui qui vient de se connecter
    expect(localStorage.getItem('wisal.session')).toBe('1');
    expect(localStorage.getItem('wisal.session.compte')).toBe(B.id);
    now.me = B;
    await act(() => client.refetchQueries({ queryKey: ['me'] }));
    expect(await screen.findByText('compte : Autre')).toBeTruthy();
  });

  it('un visiteur apprend qu’un compte s’est connecté dans un autre onglet : compte lu, saisie gardée (T3)', async () => {
    const { now } = start(null);
    await screen.findByText('compte : visiteur');
    type('saisie du visiteur');
    now.me = B;
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: 'wisal.session.compte', newValue: B.id })));
    expect(await screen.findByText('compte : Autre')).toBeTruthy();
    expect(field().value).toBe('saisie du visiteur');
  });

  it('déconnexion dans un autre onglet', async () => {
    const { now } = await openAsA();
    Object.assign(now, { me: 'panne', mine: 503 });
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: 'wisal.session', newValue: null })));
    await screen.findByText('compte : visiteur');
    await nothingLeft();
  });

  it('même compte relu, ou panne : données et saisie gardées', async () => {
    const { now } = await openAsA();
    await act(() => client.refetchQueries());
    Object.assign(now, { me: 'panne', mine: 503 });
    await act(() => client.refetchQueries());
    await settle();
    expect(screen.getByText('secret de A')).toBeTruthy();
    expect(field().value).toBe('saisie de A');
  });

  it('un visiteur qui se connecte garde sa saisie, son panier et l’e-mail de sa commande', async () => {
    const { now } = start(null);
    await screen.findByText('compte : visiteur');
    type('saisie du visiteur');
    localStorage.setItem('wisal-supply-cart', 'jeton-fictif');
    rememberOrderEmail('S-UN', 'v@exemple.test');
    now.me = B;
    await act(() => client.invalidateQueries({ queryKey: ['me'] }));
    await screen.findByText('compte : Autre');
    await waitFor(() => expect(screen.getByText('secret de A')).toBeTruthy());
    expect(field().value).toBe('saisie du visiteur');
    expect(localStorage.getItem('wisal-supply-cart')).toBe('jeton-fictif');
    expect(recallOrderEmail('S-UN')).toBe('v@exemple.test');
  });
});
