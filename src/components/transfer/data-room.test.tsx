// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { DataRoomView } from './data-room';

const ID = '22222222-2222-4222-8222-222222222222';
vi.mock('next/navigation', () => ({ useParams: () => ({ id: '22222222-2222-4222-8222-222222222222' }), usePathname: () => '/transfer/dossier/x', useRouter: () => ({ replace: () => {}, refresh: () => {} }) }));

const doc = (id: string, filename: string) => ({ id, filename, sizeBytes: 2048, mime: 'application/pdf', createdAt: '2026-07-01T10:00:00.000Z' });
const pdf = (name = 'bilan.pdf', size = 100) => {
  const f = new File(['%PDF-1.7'], name, { type: 'application/pdf' });
  Object.defineProperty(f, 'size', { value: size });
  return f;
};

/** Dossier avec la mémoire du serveur : un dépôt ou une suppression se voit à la lecture suivante. */
function room(role: 'editor' | 'viewer', items = [doc('d1', 'bail.pdf')], upload?: () => { status?: number; body?: unknown }) {
  const list = [...items];
  return fakeApi({
    'GET /api/auth/me': { body: ME },
    'GET /api/uploads/limits': { body: { imageMb: 10, documentMb: 25, cvMb: 5, labFileMb: 50, videoMb: 80 } },
    [`GET /api/transfer/listings/${ID}/documents`]: () => ({ body: { role, items: [...list] } }),
    [`POST /api/transfer/my-listings/${ID}/documents`]: ({ body }) => {
      const failure = upload?.();
      if (failure) return failure;
      const f = (body as FormData).get('file') as File;
      list.push(doc(`d${list.length + 1}`, f.name));
      return { status: 201, body: { id: `d${list.length}`, filename: f.name, sizeBytes: f.size } };
    },
    [`DELETE /api/transfer/my-listings/${ID}/documents/d1`]: () => {
      list.splice(0, 1);
      return { status: 204 };
    },
  });
}
const picker = async () => (await screen.findByLabelText('Choisir des documents à ajouter au dossier')) as HTMLInputElement;

beforeEach(setupScreen);

describe('Dossier de cession (A01-2)', () => {
  it('cédant : dépose un document (champ « file ») et le voit dans la liste', async () => {
    const api = room('editor');
    renderScreen(<DataRoomView />);
    fireEvent.change(await picker(), { target: { files: [pdf()] } });
    expect(await screen.findByText('bilan.pdf')).toBeTruthy();
    const [sent] = api.of('POST', `/api/transfer/my-listings/${ID}/documents`);
    expect(((sent!.body as FormData).get('file') as File).name).toBe('bilan.pdf');
    await waitFor(() => expect(api.of('GET', `/api/transfer/listings/${ID}/documents`)).toHaveLength(2));
    await waitFor(() => expect(screen.queryByText('Envoi…')).toBeNull());
  });

  it('fichier trop lourd ou format refusé : dit pourquoi, sans rien envoyer', async () => {
    const api = room('editor');
    renderScreen(<DataRoomView />);
    fireEvent.change(await picker(), { target: { files: [pdf('gros.pdf', 26 * 1024 * 1024), pdf('ancien.doc')] } });
    expect(await screen.findByText(/25 Mo maximum\)/)).toBeTruthy();
    expect(screen.getByText(/Format non accepté/)).toBeTruthy();
    expect(api.of('POST', `/api/transfer/my-listings/${ID}/documents`)).toHaveLength(0);
  });

  it('envoi refusé : le message de l’API reste affiché et « Réessayer » renvoie le même fichier', async () => {
    let first = true;
    const api = room('editor', [], () => {
      if (!first) return undefined as never;
      first = false;
      return { status: 503, body: { code: 'SCAN_UNAVAILABLE', message: 'Analyse antivirus indisponible.' } };
    });
    renderScreen(<DataRoomView />);
    fireEvent.change(await picker(), { target: { files: [pdf()] } });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Analyse antivirus indisponible.');
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer : bilan.pdf' }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(await screen.findByText('bilan.pdf')).toBeTruthy();
    expect(api.of('POST', `/api/transfer/my-listings/${ID}/documents`)).toHaveLength(2);
  });

  it('cédant : supprime un document après confirmation', async () => {
    const api = room('editor');
    renderScreen(<DataRoomView />);
    fireEvent.click(await screen.findByRole('button', { name: 'Supprimer bail.pdf' }));
    const dialog = await screen.findByRole('dialog');
    expect(api.of('DELETE', `/api/transfer/my-listings/${ID}/documents/d1`)).toHaveLength(0);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Supprimer' }));
    await waitFor(() => expect(api.of('DELETE', `/api/transfer/my-listings/${ID}/documents/d1`)).toHaveLength(1));
    await waitFor(() => expect(screen.queryByText('bail.pdf')).toBeNull());
  });

  it('accès fermé pendant la consultation : les noms des documents disparaissent, sans rechargement', async () => {
    const api = fakeApi({
      'GET /api/auth/me': { body: ME },
      [`GET /api/transfer/listings/${ID}/documents`]: () => (closed ? { status: 403, body: { code: 'FORBIDDEN', message: 'Accès fermé.' } } : { body: { role: 'viewer', items: [doc('d1', 'bail.pdf')] } }),
      'GET /api/transfer/documents/d1/link': () => ({ status: 403, body: { code: 'FORBIDDEN', message: 'Accès fermé.' } }),
    });
    let closed = false;
    renderScreen(<DataRoomView />);
    await screen.findByText('bail.pdf');
    closed = true;
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir' }));
    expect(await screen.findByText('Dossier réservé aux repreneurs approuvés')).toBeTruthy();
    expect(screen.queryByText('bail.pdf')).toBeNull();
    expect(api.of('GET', `/api/transfer/listings/${ID}/documents`)).toHaveLength(2);
  });

  it('panne pendant la relecture : le dossier déjà lu reste affiché', async () => {
    let down = false;
    fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET /api/transfer/listings/${ID}/documents`]: () => (down ? { status: 503, body: { code: 'ERROR', message: 'Panne' } } : { body: { role: 'viewer', items: [doc('d1', 'bail.pdf')] } }) });
    const { client } = renderScreen(<DataRoomView />);
    await screen.findByText('bail.pdf');
    down = true;
    await client.invalidateQueries({ queryKey: ['transfer-room', ID] });
    expect(client.getQueryState(['transfer-room', ID])?.status).toBe('error');
    expect(screen.getByText('bail.pdf')).toBeTruthy();
  });

  it.each([[401, 'UNAUTHENTICATED'], [403, 'FORBIDDEN'], [403, 'ROOM_SUSPENDED'], [404, 'NOT_FOUND']])('refus %i %s, puis panne : aucun nom de document ne revient (contrôle F2, E1)', async (refusal, code) => {
    let status = 200;
    fakeApi({
      'GET /api/auth/me': { body: ME },
      [`GET /api/transfer/listings/${ID}/documents`]: () => (status === 200 ? { body: { role: 'viewer', items: [doc('d1', 'bilan-secret.pdf')] } } : { status, body: { code: status === 503 ? 'UNAVAILABLE' : code, message: 'x' } }),
    });
    const { client } = renderScreen(<DataRoomView />);
    await screen.findByText('bilan-secret.pdf');
    status = refusal;
    await client.refetchQueries({ queryKey: ['transfer-room', ID] });
    await waitFor(() => expect(screen.queryByText('bilan-secret.pdf')).toBeNull());
    status = 503;
    await client.refetchQueries({ queryKey: ['transfer-room', ID] });
    expect(await screen.findByTestId('unavailable')).toBeTruthy();
    expect(screen.queryByText('bilan-secret.pdf')).toBeNull();
  });

  it('repreneur : consulte seulement, aucun dépôt ni suppression', async () => {
    room('viewer');
    renderScreen(<DataRoomView />);
    expect(await screen.findByText('bail.pdf')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ouvrir' })).toBeTruthy();
    expect(screen.queryByLabelText('Choisir des documents à ajouter au dossier')).toBeNull();
    expect(screen.queryByRole('button', { name: /Supprimer/ })).toBeNull();
  });
});
