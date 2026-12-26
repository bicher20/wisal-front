// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { useMutation } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Thread } from '@/app/espace/messages/[id]/thread';
import { LabMessages } from '@/components/lab/order-detail';
import { clientFetch } from '../api';
import { fakeApi, ME, renderScreen, setupScreen } from './ecran';

vi.mock('next/navigation', () => ({ useParams: () => ({ id: 'c1' }), useRouter: () => ({ refresh: () => {} }), usePathname: () => '/espace', useSearchParams: () => new URLSearchParams() }));
beforeEach(setupScreen);

const ECRANS = [
  ['messagerie', '/api/chat/c1/messages', () => <Thread />],
  ['bon de laboratoire', '/api/lab/orders/c1/messages', () => <LabMessages orderId="c1" canWrite closed={false} otherName="Labo fictif" />],
] as const;

describe.each(ECRANS)('Message envoyé par la touche Entrée : %s', (_nom, chemin, ecran) => {
  it('touche répétée pendant l’envoi : un seul message ; ce qui est écrit pendant l’envoi reste', async () => {
    let repondre = () => {};
    const api = fakeApi({
      'GET /api/auth/me': { body: ME },
      'GET /api/chat/c1': { body: { conversation: { id: 'c1', subject: 'Question fictive', status: 'open' }, messages: [] } },
      'GET /api/lab/orders/c1/messages': { body: { items: [] } },
      [`POST ${chemin}`]: () => new Promise((ok) => (repondre = () => ok({ status: 201, body: { id: 'm1' } }))),
    });
    renderScreen(ecran());
    const champ = await screen.findByRole<HTMLTextAreaElement>('textbox', { name: 'Votre message' });
    fireEvent.change(champ, { target: { value: 'Première question' } });
    fireEvent.keyDown(champ, { key: 'Enter' });
    fireEvent.keyDown(champ, { key: 'Enter' });
    await waitFor(() => expect(api.of('POST', chemin)).toHaveLength(1));
    fireEvent.change(champ, { target: { value: 'Première question et la suite' } });
    fireEvent.keyDown(champ, { key: 'Enter' });
    repondre();
    await waitFor(() => expect(champ.value).toBe('et la suite'));
    expect(api.of('POST', chemin).map((c) => c.body)).toEqual([{ body: 'Première question' }]);
    // Envoi fini : le message suivant part
    fireEvent.keyDown(champ, { key: 'Enter' });
    await waitFor(() => expect(api.of('POST', chemin).map((c) => c.body)).toEqual([{ body: 'Première question' }, { body: 'et la suite' }]));
    repondre();
    await waitFor(() => expect(champ.value).toBe(''));
  });
});

describe('Réponse perdue', () => {
  it('même message renvoyé avec la même clé ; le suivant a la sienne', async () => {
    const cles: (string | null)[] = [];
    let perdue = true;
    vi.stubGlobal('fetch', async (u: string, init: RequestInit = {}) => {
      const path = new URL(u).pathname;
      if (init.method === 'POST') {
        cles.push(new Headers(init.headers).get('Idempotency-Key'));
        if (perdue) throw new TypeError('Failed to fetch');
      }
      return Response.json(path === '/api/auth/csrf' ? { csrfToken: 'j', idempotency: true } : path === '/api/auth/me' ? ME : { items: [] }, { status: path.startsWith('/api/content/') ? 404 : 200 });
    });
    renderScreen(<LabMessages orderId="c1" canWrite closed={false} otherName="Labo fictif" />);
    const champ = await screen.findByRole<HTMLTextAreaElement>('textbox', { name: 'Votre message' });
    const envoyer = async (texte: string, n: number) => {
      fireEvent.change(champ, { target: { value: texte } });
      fireEvent.keyDown(champ, { key: 'Enter' });
      await waitFor(() => expect(cles).toHaveLength(n));
      await new Promise((ok) => setTimeout(ok, 50));
    };
    await envoyer('Bonjour', 1);
    expect(champ.value).toBe('Bonjour');
    perdue = false;
    await envoyer('Bonjour', 2);
    await envoyer('Bonjour', 3);
    expect(cles[0]).toMatch(/^[\w-]{16,128}$/);
    expect(cles[1]).toBe(cles[0]);
    expect(cles[2]).not.toBe(cles[0]);
  });

  it('message abandonné (champ vidé), puis même texte écrit plus tard : un nouveau message, pas l’ancien rejoué', async () => {
    const cles: (string | null)[] = [];
    vi.stubGlobal('fetch', async (u: string, init: RequestInit = {}) => {
      const path = new URL(u).pathname;
      if (init.method === 'POST' && cles.push(new Headers(init.headers).get('Idempotency-Key')) === 1) throw new TypeError('Failed to fetch');
      return Response.json(path === '/api/auth/csrf' ? { csrfToken: 'j', idempotency: true } : path === '/api/auth/me' ? ME : { items: [] }, { status: path.startsWith('/api/content/') ? 404 : 200 });
    });
    renderScreen(<LabMessages orderId="c1" canWrite closed={false} otherName="Labo fictif" />);
    const champ = await screen.findByRole<HTMLTextAreaElement>('textbox', { name: 'Votre message' });
    fireEvent.change(champ, { target: { value: 'Merci' } });
    fireEvent.keyDown(champ, { key: 'Enter' });
    await waitFor(() => expect(cles).toHaveLength(1));
    await new Promise((ok) => setTimeout(ok, 50));
    // La relecture montre le message, en fait reçu : la personne vide le champ, et répond « Merci » de nouveau plus tard
    fireEvent.change(champ, { target: { value: '' } });
    fireEvent.change(champ, { target: { value: 'Merci' } });
    fireEvent.keyDown(champ, { key: 'Enter' });
    await waitFor(() => expect(cles).toHaveLength(2));
    expect(cles[1]).not.toBe(cles[0]);
  });
});

describe('Écriture hors ligne', () => {
  afterEach(() => void fireEvent(window, new Event('online')));
  it('échoue tout de suite, et ne part pas seule au retour du réseau', async () => {
    const api = fakeApi({ 'POST /api/leads': { status: 201, body: {} } });
    const reseau = globalThis.fetch;
    let coupe = true;
    vi.stubGlobal('fetch', (...a: Parameters<typeof fetch>) => (coupe ? Promise.reject(new TypeError('Failed to fetch')) : reseau(...a)));
    function Envoi() {
      const m = useMutation({ mutationFn: () => clientFetch('/api/leads', { body: {} }) });
      return <button onClick={() => m.mutate()}>{m.isError ? 'échec dit' : m.isPending ? 'occupé' : 'envoyer'}</button>;
    }
    renderScreen(<Envoi />);
    fireEvent(window, new Event('offline'));
    fireEvent.click(screen.getByRole('button'));
    await screen.findByText('échec dit');
    coupe = false;
    fireEvent(window, new Event('online'));
    await new Promise((ok) => setTimeout(ok, 50));
    expect(api.of('POST', '/api/leads')).toHaveLength(0);
  });
});
