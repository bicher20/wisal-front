// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { SellForm } from './sell-form';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {} }), usePathname: () => '/transfer/ceder', useSearchParams: () => new URLSearchParams() }));
beforeEach(setupScreen);

const O = '66666666-6666-4666-8666-666666666666';
const org = (role: string) => ({ id: O, name: 'Cabinet Fictif', type: 'cabinet', role });
const form = <SellForm meta={{ transactions: {}, revenueRanges: {} } as never} />;
const QUESTION = { name: 'Au nom de qui cédez-vous ?' };
const ok = { status: 201, body: { id: 'l', reference: 'C-1' } };
const start = (organizations: object[] | null, reply: Parameters<typeof fakeApi>[0][string] = ok) => {
  const api = fakeApi({ 'GET /api/auth/me': organizations ? { body: { ...ME, organizations } } : { status: 401 }, 'POST /api/auth/refresh': { status: 401 }, 'POST /api/leads': reply });
  renderScreen(form);
  return { api, bodies: () => api.of('POST', '/api/leads').map((c) => c.body as Record<string, unknown>) };
};
const send = async () => {
  fireEvent.change(await screen.findByLabelText(/^Votre projet/), { target: { value: 'Cession fictive de deux fauteuils.' } });
  fireEvent.submit(document.querySelector('form')!);
};

describe('Céder : au nom de qui (R3)', () => {
  it('structure administrée : question posée, sans réponse d’avance ; rien ne part sans réponse', async () => {
    const { bodies } = start([org('owner')]);
    await send();
    const group = screen.getByRole('radiogroup', QUESTION);
    expect(screen.getAllByRole('radio').filter((r) => r.getAttribute('aria-checked') === 'true')).toEqual([]);
    expect(await screen.findByText('Choisissez au nom de qui vous cédez.')).toBeTruthy();
    expect(group.contains(document.activeElement)).toBe(true);
    expect(bodies()).toEqual([]);
  });

  it.each([['Cabinet Fictif', O], ['En mon nom', null]])('« %s » : envoyé au premier niveau', async (name, organizationId) => {
    const { bodies } = start([org('admin')]);
    fireEvent.click(await screen.findByRole('radio', { name }));
    await send();
    await screen.findByText(/C-1/);
    expect(bodies()).toHaveLength(1);
    expect(bodies()[0]).toMatchObject({ organizationId });
  });

  it.each([['simple membre', [org('member')]], ['sans structure', []], ['visiteur', null]])('%s : pas de question, champ absent', async (_cas, organizations) => {
    const { bodies } = start(organizations);
    await send();
    await screen.findByText(/C-1/);
    expect(screen.queryByRole('radiogroup', QUESTION)).toBeNull();
    expect(bodies()[0]).not.toHaveProperty('organizationId');
  });

  it('API qui ne connaît pas encore ce champ : la demande part quand même, et l’équipe lit le choix', async () => {
    const { bodies } = start([org('owner')], (c) => ('organizationId' in (c.body as object) ? { status: 400, body: { code: 'VALIDATION_ERROR', message: 'Champ inconnu.', details: [{ code: 'unrecognized_keys', path: [], message: 'Champ inconnu.' }] } } : ok));
    fireEvent.click(await screen.findByRole('radio', { name: 'Cabinet Fictif' }));
    await send();
    await screen.findByText(/C-1/);
    expect(bodies()).toHaveLength(2);
    expect(bodies()[1]!.data).toMatchObject({ onBehalfOf: 'organization', organizationName: 'Cabinet Fictif' });
  });

  it('structure quittée entre-temps (403) : compte relu, question reposée', async () => {
    let organizations: object[] = [org('admin'), { ...org('owner'), id: 'autre', name: 'Autre Cabinet' }];
    const api = fakeApi({ 'GET /api/auth/me': () => ({ body: { ...ME, organizations } }), 'POST /api/leads': () => { organizations = organizations.slice(1); return { status: 403, body: { code: 'FORBIDDEN', message: 'Vous n’administrez plus cette structure.' } }; } });
    renderScreen(form);
    fireEvent.click(await screen.findByRole('radio', { name: 'Cabinet Fictif' }));
    await send();
    await waitFor(() => expect(screen.queryByRole('radio', { name: 'Cabinet Fictif' })).toBeNull());
    expect(await screen.findByText('Choisissez au nom de qui vous cédez.')).toBeTruthy();
    expect(api.of('POST', '/api/leads')).toHaveLength(1);
  });
});
