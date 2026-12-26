// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { TeamPage } from './team';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {}, replace: () => {} }), usePathname: () => '/espace/equipe', useSearchParams: () => new URLSearchParams() }));
beforeEach(setupScreen);

const O = '55555555-5555-4555-8555-555555555555';
const base = `/api/account/organizations/${O}`;
type Org = { name?: string; type?: string; role?: string; city?: string | null; verificationStatus?: string };
const start = (org: Org = {}, me: object = {}, reply: object = { body: {} }) => {
  const current = { id: O, name: 'Cabinet Fictif', type: 'cabinet', role: 'owner', city: 'Rabat', verificationStatus: 'approved', ...org };
  const api = fakeApi({ 'GET /api/auth/me': () => ({ body: { ...ME, ...me, organizations: [{ ...current }] } }), [`GET ${base}/members`]: { body: { items: [] } }, [`GET ${base}/invitations`]: { body: { items: [] } }, [`PATCH ${base}`]: reply });
  const { client } = renderScreen(<TeamPage />);
  return { client, current, sent: () => api.of('PATCH', base).map((c) => c.body) };
};
const section = async () => within((await screen.findByRole('heading', { name: 'Nom et ville' })).closest('section')!);
const rename = async (value: string) => fireEvent.change((await section()).getByLabelText(/^Nom de la structure/), { target: { value } });
const move = async (city: string) => {
  fireEvent.click((await section()).getByRole('button', { name: /^(.* )?Ville/ }));
  fireEvent.click(await screen.findByRole('option', { name: city }));
};
const save = async () => {
  fireEvent.submit((await section()).getByRole('button', { name: 'Enregistrer' }).closest('form')!);
  await act(() => new Promise((r) => setTimeout(r, 60)));
};
const CONFIRM = 'Enregistrer et repasser en vérification';

describe('Nom et ville d’une structure (H1, X2 à X4)', () => {
  it('structure vérifiée : prévenu avant, rien n’est enregistré sans confirmation', async () => {
    const { sent } = start();
    await rename('Nouveau Cabinet');
    await save();
    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toMatch(/badge est retiré jusqu’à la décision de l’équipe Wisal/);
    expect(dialog.textContent).toMatch(/nouvelles annonces sont de nouveau relues/);
    expect(dialog.textContent).not.toMatch(/bon de travail/);
    expect(sent()).toEqual([]);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Annuler' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sent()).toEqual([]);
    await save();
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: CONFIRM }));
    // Seulement ce qui a changé
    await waitFor(() => expect(sent()).toEqual([{ name: 'Nouveau Cabinet' }]));
  });

  it('laboratoire vérifié : plus de nouveau bon jusqu’à la décision, et c’est dit', async () => {
    const { sent } = start({ type: 'lab' });
    await move('Casablanca');
    await save();
    expect((await screen.findByRole('dialog')).textContent).toMatch(/ne reçoit plus de nouveau bon de travail/);
    expect(sent()).toEqual([]);
  });

  it('cabinet qui déménage : la vérification personnelle du praticien est annoncée, même si le cabinet n’est pas vérifié', async () => {
    const { sent } = start({ verificationStatus: 'pending' }, { professionalVerification: 'approved' });
    await move('Casablanca');
    await save();
    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toMatch(/ville d’exercice/);
    expect(dialog.textContent).not.toMatch(/nouvelles annonces/);
    expect(sent()).toEqual([]);
  });

  it.each<[string, Org, () => Promise<unknown>, object]>([
    ['casse, accents et espaces seulement', { name: 'Cabinet Béni' }, () => rename('  cabinet  beni '), { name: 'cabinet  beni' }],
    ['fournisseur qui déménage', { type: 'supplier' }, () => move('Casablanca'), { city: 'Casablanca' }],
    ['première ville connue', { city: null }, () => move('Casablanca'), { city: 'Casablanca' }],
    ['structure pas encore vérifiée', { verificationStatus: 'pending' }, () => rename('Autre nom'), { name: 'Autre nom' }],
  ])('%s : enregistré sans avertissement', async (_cas, org, change, body) => {
    const { sent } = start(org);
    await change();
    await save();
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => expect(sent()).toEqual([body]));
  });

  it('simple membre : rien à modifier', async () => {
    start({ role: 'member' });
    await screen.findByRole('heading', { name: 'Cabinet Fictif' });
    expect(screen.queryByRole('heading', { name: 'Nom et ville' })).toBeNull();
  });

  it('refus de l’API : dit sous le champ, saisie gardée', async () => {
    start({ verificationStatus: 'pending' }, {}, { status: 400, body: { code: 'VALIDATION_ERROR', message: 'Données invalides.', details: [{ code: 'custom', path: ['name'], message: 'Ce nom mélange plusieurs alphabets.' }] } });
    await rename('Autre nom');
    await save();
    expect(await (await section()).findByText('Ce nom mélange plusieurs alphabets.')).toBeTruthy();
    expect((await section()).getByLabelText<HTMLInputElement>(/^Nom de la structure/).value).toBe('Autre nom');
  });

  it('nom changé ailleurs, compte relu, puis ville changée ici : seule la ville part (V6)', async () => {
    const { client, current, sent } = start({ verificationStatus: 'pending' });
    await section();
    current.name = 'Nom changé ailleurs';
    await act(() => client.refetchQueries({ queryKey: ['me'] }));
    expect((await section()).getByLabelText<HTMLInputElement>(/^Nom de la structure/).value).toBe('Nom changé ailleurs');
    await move('Casablanca');
    await save();
    await waitFor(() => expect(sent()).toEqual([{ city: 'Casablanca' }]));
  });

  it('après un enregistrement, l’ancienne saisie ne repart pas (V6)', async () => {
    const { client, current, sent } = start({ verificationStatus: 'pending' });
    await rename('Nom enregistré ici');
    current.name = 'Nom enregistré ici';
    await save();
    await waitFor(() => expect(sent()).toHaveLength(1));
    current.name = 'Nom changé ailleurs';
    await act(() => client.refetchQueries({ queryKey: ['me'] }));
    await move('Casablanca');
    await save();
    await waitFor(() => expect(sent()).toEqual([{ name: 'Nom enregistré ici' }, { city: 'Casablanca' }]));
  });
});
