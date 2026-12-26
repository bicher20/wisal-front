// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import Profile from './page';

const toasts = vi.hoisted(() => vi.fn());
vi.mock('@heroui/react', async (original) => ({ ...(await original<typeof import('@heroui/react')>()), toast: Object.assign(toasts, { danger: vi.fn(), success: vi.fn(), warning: vi.fn() }) }));
beforeEach(setupScreen);
const PROFILE = '/api/account/profile';
const start = async (professionalVerification: string | null, change: Record<string, string>) => {
  const api = fakeApi({ 'GET /api/auth/me': { body: { ...ME, professionalVerification } }, 'GET /api/account/sessions': { body: { items: [] } }, [`PATCH ${PROFILE}`]: { body: {} } });
  renderScreen(<Profile />);
  await screen.findByLabelText(/^Prénom/);
  for (const [label, value] of Object.entries(change)) fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), { target: { value } });
  fireEvent.submit(document.querySelector('form')!);
  await act(() => new Promise((r) => setTimeout(r, 60)));
  return { api, sent: () => api.of('PATCH', PROFILE).map((c) => c.body as Record<string, string>) };
};

describe('Identité vérifiée puis modifiée (décision du 24/12/2026)', () => {
  it('nom d’un praticien vérifié : prévenu avant, rien n’est enregistré sans confirmation', async () => {
    const { sent } = await start('approved', { Nom: 'Nouveau' });
    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toMatch(/badge est retiré/);
    expect(sent()).toEqual([]);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Annuler' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sent()).toEqual([]);
    expect(screen.getByLabelText<HTMLInputElement>(/^Nom/).value).toBe('Nouveau');
    fireEvent.submit(document.querySelector('form')!);
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Enregistrer et repasser en vérification' }));
    await waitFor(() => expect(sent()).toHaveLength(1));
    expect(sent()[0]).toMatchObject({ lastName: 'Nouveau' });
  });

  it.each([['téléphone seul', 'approved', { Téléphone: '0611111111' }], ['compte non vérifié', null, { Nom: 'Nouveau' }], ['accents, casse et espaces seulement (X2)', 'approved', { Prénom: ' tést ' }], ['déjà en vérification', 'pending', { Prénom: 'Nouveau' }]])('%s : enregistré sans avertissement', async (_cas, status, change) => {
    const { sent } = await start(status, change as unknown as Record<string, string>);
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => expect(sent()).toHaveLength(1));
  });
});

describe('Profil : seulement ce que la personne a changé (V6)', () => {
  it('nom changé ailleurs, puis téléphone changé ici : l’ancien nom ne repart pas', async () => {
    let me = { ...ME };
    const api = fakeApi({ 'GET /api/auth/me': () => ({ body: me }), 'GET /api/account/sessions': { body: { items: [] } }, [`PATCH ${PROFILE}`]: { body: {} } });
    const { client } = renderScreen(<Profile />);
    await screen.findByLabelText(/^Prénom/);
    me = { ...ME, lastName: 'Changé' };
    await act(() => client.refetchQueries({ queryKey: ['me'] }));
    fireEvent.change(screen.getByLabelText(/^Téléphone/), { target: { value: '0611111111' } });
    fireEvent.submit(document.querySelector('form')!);
    await waitFor(() => expect(api.of('PATCH', PROFILE).map((c) => c.body)).toEqual([{ phone: '0611111111' }]));
  });

  it('rien de changé : aucune requête, et c’est dit', async () => {
    const { sent } = await start(null, {});
    expect(sent()).toEqual([]);
    expect(toasts).toHaveBeenCalledWith('Aucun changement à enregistrer.');
  });
});
