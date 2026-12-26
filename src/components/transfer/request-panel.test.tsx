// @vitest-environment jsdom
import { act, fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { RequestPanel } from './request-panel';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => {} }) }));
const ID = '44444444-4444-4444-8444-444444444444';
const PATH = `/api/transfer/listings/${ID}/finance`;

beforeEach(setupScreen);

describe('Financement d’une reprise : consentement partenaires (A01-13)', () => {
  it.each([
    ['non cochée par défaut', false],
    ['cochée', true],
  ])('case %s', async (_cas, consent) => {
    const api = fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET /api/transfer/listings/${ID}/documents`]: { status: 403 }, [`POST ${PATH}`]: { status: 201, body: { reference: 'F-1' } }, 'GET /api/consents/partners': { body: { partners: [{ id: 'a', name: 'Banque Fictive', version: 'v', text: 'J’accepte de transmettre ma demande à Banque Fictive.' }] } } });
    renderScreen(<RequestPanel listingId={ID} slug="cabinet" wanted={false} nda={null} />);
    fireEvent.click(await screen.findByRole('button', { name: /Besoin d’un financement/ }));
    fireEvent.change(screen.getByLabelText(/^Apport personnel/), { target: { value: '300 000' } });
    const box = await screen.findByRole('checkbox', { name: /Banque Fictive/ });
    expect((box as HTMLInputElement).checked).toBe(false);
    if (consent) fireEvent.click(box);
    fireEvent.click(screen.getByRole('button', { name: 'Être rappelé pour le financement' }));
    expect((await screen.findByRole('status')).textContent).toContain('F-1');
    expect(api.of('POST', PATH).map((c) => c.body)).toEqual([{ personalContribution: 300000, partnerConsents: consent ? [{ partnerId: 'a', consentVersion: 'v' }] : [] }]);
  });
});

describe('Accord facultatif pour que le cédant voie le nom et le message (27/12/2026)', () => {
  const SEND = `/api/transfer/listings/${ID}/access`;
  const texte = { version: 'v-cedant', text: 'J’accepte que mon nom et mon message soient transmis au cédant de cette annonce.' };
  const ouvrir = async (routes: Record<string, object>) => {
    const api = fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET /api/transfer/listings/${ID}/documents`]: { status: 403, body: { code: 'FORBIDDEN', message: 'x' } }, 'GET /api/transfer/my-requests': { body: { items: [] } }, [`POST ${SEND}`]: { status: 201, body: { id: 'r1', status: 'requested' } }, ...routes });
    renderScreen(<RequestPanel listingId={ID} slug="cabinet" wanted={false} nda={{ version: 'n1', text: 'Engagement fictif' } as never} />);
    fireEvent.change(await screen.findByLabelText(/^Votre projet/), { target: { value: 'Projet fictif de reprise à Rabat' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    fireEvent.click(await screen.findByRole('checkbox', { name: /engagement de confidentialité/ }));
    return api;
  };
  const envoyer = async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Accepter et envoyer' }));
    await screen.findByText('Demande envoyée');
  };

  it.each([[false], [true]])('case décochée au départ ; cochée : %s', async (coche) => {
    const api = await ouvrir({ 'GET /api/transfer/share-consent': { body: texte } });
    const box = (await screen.findByRole('checkbox', { name: /transmis au cédant/ })) as HTMLInputElement;
    expect(box.checked).toBe(false);
    if (coche) fireEvent.click(box);
    await envoyer();
    expect(api.of('POST', SEND)[0]!.body).toEqual({ message: 'Projet fictif de reprise à Rabat', acceptNda: true, ndaVersion: 'n1', ...(coche ? { shareConsentVersion: 'v-cedant' } : {}) });
  });

  it('API antérieure (route absente) : aucune case, la demande part sans le champ', async () => {
    const api = await ouvrir({});
    await envoyer();
    expect(api.of('POST', SEND)[0]!.body).not.toHaveProperty('shareConsentVersion');
  });

  it('accord donné : visible sur l’annonce, et à retirer', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET /api/transfer/listings/${ID}/documents`]: { status: 403, body: { code: 'FORBIDDEN', message: 'x' } }, 'GET /api/transfer/my-requests': { body: { items: [{ id: 'r1', listingId: ID, status: 'requested', shareConsentAt: '2026-12-27T10:00:00Z' }] } } });
    renderScreen(<RequestPanel listingId={ID} slug="cabinet" wanted={false} nda={null} />);
    expect(await screen.findByText(/Le cédant peut lire votre nom et votre message/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retirer mon accord pour ce cédant' })).toBeTruthy();
  });
});

describe('Annonce de cession : demande déjà faite', () => {
  const show = (requests: { status?: number; body?: unknown }) => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET /api/transfer/listings/${ID}/documents`]: { status: 403, body: { code: 'FORBIDDEN', message: 'x' } }, 'GET /api/transfer/my-requests': requests });
    renderScreen(<RequestPanel listingId={ID} slug="cabinet" wanted={false} nda={null} />);
  };
  const request = (status: string, listingId = ID) => ({ body: { items: [{ id: 'r1', listingId, status }] } });

  it.each([
    ['declined', 'Accès au dossier fermé', 'Non retenue'],
    ['requested', 'Demande déjà envoyée', 'En cours d’étude'],
    ['prequalified', 'Demande déjà envoyée', 'Transmise au cédant'],
  ])('%s : état réel et lien vers « Mes demandes », sans formulaire', async (status, title, label) => {
    show(request(status));
    expect(await screen.findByText(title)).toBeTruthy();
    expect(screen.getByText(label)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Suivre mes demandes' }).getAttribute('href')).toBe('/espace/demandes');
    expect(screen.queryByText('Demander le dossier')).toBeNull();
  });

  it('aucune demande sur cette annonce : le formulaire', async () => {
    show(request('declined', 'autre'));
    expect(await screen.findByText('Demander le dossier')).toBeTruthy();
  });

  it('état inconnu (panne) : « indisponible », pas un formulaire à remplir pour rien', async () => {
    show({ status: 503, body: { code: 'UNAVAILABLE', message: 'x' } });
    expect(await screen.findByTestId('unavailable')).toBeTruthy();
    expect(screen.queryByText('Demander le dossier')).toBeNull();
  });
});

describe('Annonce de cession : suites d’événements (contrôle F2, E2 à E4)', () => {
  const ROOM = `GET /api/transfer/listings/${ID}/documents`;
  const MINE = 'GET /api/transfer/my-requests';
  const down = { status: 503, body: { code: 'UNAVAILABLE', message: 'x' } };
  const refused = { status: 403, body: { code: 'FORBIDDEN', message: 'x' } };
  const none = { body: { items: [] } };
  const opened = { body: { role: 'viewer', items: [{ id: 'd1' }] } };
  const approved = (over = {}) => ({ body: { items: [{ id: 'r1', listingId: ID, status: 'approved', ...over }] } });
  // Vraie attente du réseau : l'écran a le temps de se redessiner pendant la relecture
  const pause = () => new Promise((r) => setTimeout(r, 30));
  /** Réponses modifiables en cours de test, puis relecture de tout. */
  const show = (room: object, mine: object) => {
    const now = { room, mine };
    fakeApi({ 'GET /api/auth/me': { body: ME }, [ROOM]: async () => (await pause(), now.room), [MINE]: async () => (await pause(), now.mine) });
    const { client } = renderScreen(<RequestPanel listingId={ID} slug="cabinet" wanted={false} nda={null} />);
    return async (next: Partial<typeof now>) => {
      Object.assign(now, next);
      await client.refetchQueries({ queryKey: ['transfer-room'] });
      await client.refetchQueries({ queryKey: ['my-transfer-requests'] });
      // Laisse l'écran se redessiner avant de vérifier que rien n'a disparu
      await act(() => new Promise((r) => setTimeout(r, 50)));
    };
  };
  const typeProject = async () => fireEvent.change(await screen.findByLabelText(/^Votre projet/), { target: { value: 'Projet fictif de reprise à Rabat' } });
  const typed = () => (screen.getByLabelText(/^Votre projet/) as HTMLTextAreaElement).value;

  it('demandes illisibles à la relecture : le texte saisi reste', async () => {
    const reread = show(refused, none);
    await typeProject();
    await reread({ mine: down });
    expect(typed()).toBe('Projet fictif de reprise à Rabat');
  });

  it('dossier en panne, puis revenu : le texte saisi reste', async () => {
    const reread = show(down, none);
    await typeProject();
    await reread({ room: refused });
    expect(typed()).toBe('Projet fictif de reprise à Rabat');
  });

  it('dossier lu puis suspendu : « suspendu », plus « accordé » ni « Ouvrir le dossier »', async () => {
    const reread = show(opened, approved());
    await screen.findByText('Accès au dossier accordé');
    await reread({ room: { status: 403, body: { code: 'ROOM_SUSPENDED', message: 'x' } } });
    expect(await screen.findByText('Dossier suspendu')).toBeTruthy();
    expect(screen.queryByText('Accès au dossier accordé')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Ouvrir le dossier' })).toBeNull();
  });

  it('accès accordé, dossier en panne : lien vers le dossier, pas « Demande déjà envoyée »', async () => {
    show(down, approved());
    expect((await screen.findByRole('link', { name: 'Ouvrir le dossier' })).getAttribute('href')).toBe(`/transfer/dossier/${ID}`);
    expect(screen.queryByText('Demande déjà envoyée')).toBeNull();
  });

  it('accès suspendu, dossier en panne : « suspendu »', async () => {
    show(down, approved({ suspended: true }));
    expect(await screen.findByText('Dossier suspendu')).toBeTruthy();
  });
});

describe('Dossier refusé, demande encore « accordée » en mémoire (contrôle F2, N2)', () => {
  it('pas de lien « Ouvrir le dossier » ; la demande est relue et donne l’état réel', async () => {
    let status = 'approved';
    const api = fakeApi({
      'GET /api/auth/me': { body: ME },
      [`GET /api/transfer/listings/${ID}/documents`]: { status: 403, body: { code: 'FORBIDDEN', message: 'x' } },
      'GET /api/transfer/my-requests': () => {
        const now = status;
        status = 'declined';
        return { body: { items: [{ id: 'r1', listingId: ID, status: now }] } };
      },
    });
    renderScreen(<RequestPanel listingId={ID} slug="cabinet" wanted={false} nda={null} />);
    expect(await screen.findByText('Non retenue')).toBeTruthy();
    expect(screen.getByText('Accès au dossier fermé')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Ouvrir le dossier' })).toBeNull();
    expect(api.of('GET', '/api/transfer/my-requests')).toHaveLength(2);
  });

  it('toujours « accordée » après relecture : ni lien ni « Dossier ouvert »', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET /api/transfer/listings/${ID}/documents`]: { status: 403, body: { code: 'FORBIDDEN', message: 'x' } }, 'GET /api/transfer/my-requests': { body: { items: [{ id: 'r1', listingId: ID, status: 'approved' }] } } });
    renderScreen(<RequestPanel listingId={ID} slug="cabinet" wanted={false} nda={null} />);
    expect(await screen.findByText('Accès au dossier fermé')).toBeTruthy();
    expect(screen.queryByText('Dossier ouvert')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Ouvrir le dossier' })).toBeNull();
  });
});
