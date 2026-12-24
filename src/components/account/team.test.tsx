// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { LoginFlow } from '@/components/auth/login-flow';
import { Providers } from '@/components/providers';
import { clientFetch } from '@/lib/api';
import { InvitationFlow } from './invitation';
import { useMe } from '@/lib/session';
import { TeamPage } from './team';

const address = vi.hoisted(() => ({ search: '' }));
vi.mock('nuqs/adapters/next/app', () => ({ NuqsAdapter: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('@/components/auth/google-button', () => ({ GoogleButton: () => null }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {}, replace: () => {}, refresh: () => {} }), usePathname: () => '/espace/equipe', useSearchParams: () => new URLSearchParams(address.search) }));
beforeEach(() => {
  setupScreen();
  address.search = '';
  window.history.replaceState(null, '', '/');
});

const O = '55555555-5555-4555-8555-555555555555';
const base = `/api/account/organizations/${O}`;
const as = (role: string, type = 'cabinet') => ({ 'GET /api/auth/me': { body: { ...ME, organizations: [{ id: O, name: 'Cabinet Fictif', type, role }] } } });
const person = (userId: string, role: string, firstName: string) => ({ userId, firstName, lastName: 'Test', email: `${userId}@exemple.test`, role });
const MEMBERS = { [`GET ${base}/members`]: { body: { items: [person(ME.id, 'owner', 'Moi'), person('u-admin', 'admin', 'Adama'), person('u-membre', 'member', 'Salma')] } } };
const invitation = (id: string, role = 'member', expired = false) => ({ id, email: `${id}@exemple.test`, role, sentAt: '2026-12-01T10:00:00Z', expiresAt: '2026-12-08T10:00:00Z', expired });
const RECRUITERS = `/api/career/organizations/${O}/recruiters`;
const names = (re: RegExp) => screen.queryAllByRole('button', { name: re }).map((b) => b.getAttribute('aria-label') ?? b.textContent);

describe('Équipe (A03-10, A07-7)', () => {
  it('propriétaire : membres, rôles, invitations ; retirer tout le monde sauf soi', async () => {
    fakeApi({ ...as('owner'), ...MEMBERS, [`GET ${base}/invitations`]: { body: { items: [invitation('attente'), invitation('finie', 'admin', true)] } }, [`GET ${RECRUITERS}`]: { body: { items: [{ userId: 'u-membre' }] } } });
    renderScreen(<TeamPage />);
    await screen.findByText('attente@exemple.test');
    await screen.findByText('Membre · recruteur');
    expect(screen.getByText('Propriétaire')).toBeTruthy();
    expect(names(/^Retirer (Moi|Adama|Salma)/)).toEqual(['Retirer Adama Test', 'Retirer Salma Test']);
    expect(screen.getByText(/expirée le/)).toBeTruthy();
    expect(names(/^Renvoyer/)).toHaveLength(2);
    expect(screen.getByRole('button', { name: /Rôle/ })).toBeTruthy();
  });

  it('administrateur : ni propriétaire ni administrateur à retirer, aucun administrateur à nommer', async () => {
    fakeApi({ ...as('admin'), [`GET ${base}/members`]: { body: { items: [person('u-own', 'owner', 'Chef'), person(ME.id, 'admin', 'Moi'), person('u-admin', 'admin', 'Adama'), person('u-membre', 'member', 'Salma')] } }, [`GET ${base}/invitations`]: { body: { items: [invitation('attente'), invitation('chef', 'admin')] } } });
    renderScreen(<TeamPage />);
    await screen.findByText('chef@exemple.test');
    expect(names(/^Retirer (Chef|Moi|Adama|Salma)/)).toEqual(['Retirer Salma Test']);
    expect(names(/^Renvoyer/)).toEqual(['Renvoyer l’invitation à attente@exemple.test']);
    expect(screen.queryByRole('button', { name: /Rôle/ })).toBeNull();
  });

  it('simple membre : la liste seule, et aucune lecture qui lui serait refusée', async () => {
    const api = fakeApi({ ...as('member'), ...MEMBERS });
    renderScreen(<TeamPage />);
    await screen.findByText('Salma Test');
    expect(screen.queryByRole('button')).toBeNull();
    expect(api.calls.map((c) => c.path).filter((p) => /invitations|recruiters/.test(p))).toEqual([]);
  });

  it('inviter : le message de l’API tel quel, jamais « ajouté », même si la personne n’apparaît pas', async () => {
    const message = 'Invitation envoyée. La personne a 7 jours pour l’accepter.';
    const api = fakeApi({ ...as('owner'), ...MEMBERS, [`GET ${base}/invitations`]: { body: { items: [] } }, [`POST ${base}/members`]: { status: 202, body: { ok: true, message } } });
    renderScreen(<TeamPage />);
    fireEvent.change(await screen.findByLabelText(/^Adresse e-mail/), { target: { value: ' nouvelle@exemple.test ' } });
    fireEvent.submit(document.querySelector('form')!);
    expect(await screen.findByText(message)).toBeTruthy();
    expect(api.of('POST', `${base}/members`).map((c) => c.body)).toEqual([{ email: 'nouvelle@exemple.test', role: 'member' }]);
    expect(document.body.textContent).not.toMatch(/ajouté/i);
  });

  it('après un administrateur invité, la personne suivante est invitée comme membre (N4)', async () => {
    const api = fakeApi({ ...as('owner'), ...MEMBERS, [`GET ${base}/invitations`]: { body: { items: [] } }, [`POST ${base}/members`]: { status: 202, body: { ok: true, message: 'Invitation envoyée.' } } });
    renderScreen(<TeamPage />);
    const invite = async (n: number) => {
      fireEvent.change(await screen.findByLabelText(/^Adresse e-mail/), { target: { value: `p${n}@exemple.test` } });
      fireEvent.submit(document.querySelector('form')!);
      await waitFor(() => expect(api.of('POST', `${base}/members`)).toHaveLength(n));
      await waitFor(() => expect(screen.getByLabelText<HTMLInputElement>(/^Adresse e-mail/).value).toBe(''));
    };
    fireEvent.click(await screen.findByRole('button', { name: /Rôle/ }));
    fireEvent.click(await screen.findByRole('option', { name: 'Administrateur' }));
    await invite(1);
    await invite(2);
    expect(api.of('POST', `${base}/members`).map((c) => (c.body as { role: string }).role)).toEqual(['admin', 'member']);
  });

  it('refus de l’API : dit sur place, saisie gardée', async () => {
    fakeApi({ ...as('owner'), ...MEMBERS, [`GET ${base}/invitations`]: { body: { items: [] } }, [`POST ${base}/members`]: { status: 409, body: { code: 'ALREADY_MEMBER', message: 'Cette personne fait déjà partie de la structure.' } } });
    renderScreen(<TeamPage />);
    const email = await screen.findByLabelText<HTMLInputElement>(/^Adresse e-mail/);
    fireEvent.change(email, { target: { value: 'salma@exemple.test' } });
    fireEvent.submit(document.querySelector('form')!);
    expect(await screen.findByText('Cette personne fait déjà partie de la structure.')).toBeTruthy();
    expect(email.value).toBe('salma@exemple.test');
  });

  it('annuler une invitation, retirer un membre, nommer un recruteur : après confirmation pour les deux premiers', async () => {
    const api = fakeApi({ ...as('owner'), ...MEMBERS, [`GET ${base}/invitations`]: { body: { items: [invitation('attente')] } }, [`GET ${RECRUITERS}`]: { body: { items: [] } }, [`POST ${RECRUITERS}`]: { status: 201, body: { ok: true } }, [`DELETE ${base}/invitations/attente`]: { status: 204 }, [`DELETE ${base}/members/u-membre`]: { status: 204 } });
    renderScreen(<TeamPage />);
    for (const [open, action, path] of [['Annuler l’invitation à attente@exemple.test', 'Annuler l’invitation', `${base}/invitations/attente`], ['Retirer Salma Test', 'Retirer', `${base}/members/u-membre`]] as const) {
      fireEvent.click(await screen.findByRole('button', { name: open }));
      const dialog = await screen.findByRole('dialog');
      expect(api.of('DELETE', path)).toHaveLength(0);
      fireEvent.click(within(dialog).getByRole('button', { name: action }));
      await waitFor(() => expect(api.of('DELETE', path)).toHaveLength(1));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    }
    fireEvent.click(await screen.findByRole('button', { name: 'Nommer Salma Test recruteur' }));
    await waitFor(() => expect(api.of('POST', RECRUITERS).map((c) => c.body)).toEqual([{ userId: 'u-membre' }]));
  });
});

describe('Page /invitation (A07-7)', () => {
  const TOKEN = 'jeton_fictif-0123456789abcdef';
  const VIEW = 'POST /api/invitations/view';
  const ACCEPT = 'POST /api/invitations/accept';
  const view = { body: { organization: 'Cabinet Fictif', role: 'member', expiresAt: '2026-12-31T10:00:00Z' } };
  const visitor = { 'GET /api/auth/me': { status: 401 }, 'POST /api/auth/refresh': { status: 401 } };
  const openLink = (token = TOKEN) => window.history.replaceState(null, '', `/invitation#${token}`);
  const stored = () => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]);

  it('visiteur : lien lu, retiré de l’adresse, gardé le temps de se connecter ; accepté au retour, puis effacé', async () => {
    openLink();
    fakeApi({ ...visitor, [VIEW]: view });
    const { unmount } = renderScreen(<InvitationFlow />);
    expect(await screen.findByText(/« Cabinet Fictif » vous invite/)).toBeTruthy();
    expect(window.location.href).not.toContain(TOKEN);
    expect(screen.queryByRole('button', { name: 'Rejoindre la structure' })).toBeNull();
    for (const [name, href] of [['Se connecter', '/connexion?suite=%2Finvitation'], ['Créer un compte', '/inscription?suite=%2Finvitation']]) expect(screen.getByRole('link', { name }).getAttribute('href')).toBe(href);
    unmount();
    // Retour après connexion : l'adresse n'a plus de jeton
    const api = fakeApi({ 'GET /api/auth/me': { body: ME }, [VIEW]: view, [ACCEPT]: { body: { organizationId: O } } });
    renderScreen(<InvitationFlow />);
    const join = await screen.findByRole('button', { name: 'Rejoindre la structure' });
    expect(api.of('POST', '/api/invitations/accept')).toHaveLength(0);
    fireEvent.click(join);
    expect(await screen.findByText(/Vous faites maintenant partie de « Cabinet Fictif »/)).toBeTruthy();
    expect(api.of('POST', '/api/invitations/accept').map((c) => c.body)).toEqual([{ token: TOKEN }]);
    expect(vi.mocked(fetch).mock.calls.map((c) => String(c[0])).join()).not.toContain(TOKEN);
    expect(stored()).not.toContain(TOKEN);
  });

  it('autre adresse : message de l’API et déconnexion proposée, sans rien accepter', async () => {
    openLink();
    fakeApi({ 'GET /api/auth/me': { body: ME }, [VIEW]: view, [ACCEPT]: { status: 403, body: { code: 'INVITATION_OTHER_ADDRESS', message: 'Cette invitation est liée à une autre adresse.' } } });
    renderScreen(<InvitationFlow />);
    fireEvent.click(await screen.findByRole('button', { name: 'Rejoindre la structure' }));
    expect(await screen.findByText('Cette invitation est liée à une autre adresse.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Rejoindre la structure' })).toBeNull();
  });

  it('invitation finie : message de l’API, jeton effacé ; panne : gardé, avec un nouvel essai', async () => {
    openLink();
    let reply: object = { status: 503, body: { code: 'ERROR', message: 'Panne' } };
    fakeApi({ ...visitor, [VIEW]: () => reply });
    renderScreen(<InvitationFlow />);
    const retry = await screen.findByRole('button', { name: 'Réessayer' });
    expect(stored()).toContain(TOKEN);
    reply = { status: 400, body: { code: 'INVITATION_INVALID', message: 'Cette invitation n’est plus valable.' } };
    fireEvent.click(retry);
    expect(await screen.findByText('Cette invitation n’est plus valable.')).toBeTruthy();
    expect(stored()).not.toContain(TOKEN);
  });

  it('« Ne pas rejoindre » et lien tronqué : rien n’est gardé ni accepté', async () => {
    openLink();
    fakeApi({ ...visitor, [VIEW]: view });
    const { unmount } = renderScreen(<InvitationFlow />);
    fireEvent.click(await screen.findByRole('button', { name: 'Ne pas rejoindre' }));
    expect(stored()).not.toContain(TOKEN);
    unmount();
    openLink();
    renderScreen(<InvitationFlow />).unmount();
    openLink('abc');
    renderScreen(<InvitationFlow />);
    expect(await screen.findByText(/Ouvrez cette page depuis le lien reçu par e-mail/)).toBeTruthy();
    expect(stored()).not.toContain(TOKEN);
  });

  it.each([['sur une autre page : effacée', '/espace', false], ['sur la page d’invitation : gardée, le temps de se reconnecter', '/invitation', true]])('session finie %s (N7)', async (_cas, page, kept) => {
    sessionStorage.setItem('wisal.invitation', TOKEN);
    window.history.replaceState(null, '', page);
    let me: object = { body: ME };
    fakeApi({ 'GET /api/auth/me': () => me, 'POST /api/auth/refresh': { status: 401 }, 'GET /api/fin': { status: 401 } });
    function Who() { return <p>{useMe().data?.firstName ?? 'visiteur'}</p>; }
    render(<Providers><Who /></Providers>);
    await screen.findByText('Test');
    me = { status: 401 };
    await act(() => clientFetch('/api/fin').catch(() => undefined));
    await screen.findByText('visiteur');
    expect(sessionStorage.getItem('wisal.invitation')).toBe(kept ? TOKEN : null);
  });

  it.each([['ailleurs que depuis l’invitation : effacée', '', false], ['depuis l’invitation : gardée', 'suite=/invitation', true]])('connexion %s (N7)', async (_cas, search, kept) => {
    sessionStorage.setItem('wisal.invitation', TOKEN);
    address.search = search;
    const api = fakeApi({ 'GET /api/auth/me': { body: ME }, 'POST /api/auth/login': { body: {} } });
    renderScreen(<LoginFlow />);
    fireEvent.submit((await screen.findByRole('button', { name: 'Se connecter' })).closest('form')!);
    await waitFor(() => expect(api.of('GET', '/api/auth/me').length).toBeGreaterThan(0));
    await waitFor(() => expect(sessionStorage.getItem('wisal.invitation')).toBe(kept ? TOKEN : null));
  });
});
