// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { RegisterFlow } from './register-flow';

const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router, useSearchParams: () => new URLSearchParams(), usePathname: () => '/inscription' }));
vi.mock('./google-button', () => ({ GoogleButton: () => null }));

const type = (name: RegExp, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
function fill(cabinet = 'Cabinet Test') {
  type(/^Prénom/, 'Test');
  type(/^Nom$/, 'Wisal');
  type(/^Nom du cabinet/, cabinet);
  type(/^(Adresse )?e-?mail/i, 'Nouveau@Exemple.test');
  type(/^Téléphone/, '06 12 34 56 78');
  type(/^Mot de passe/, 'motdepasse1');
  fireEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }));
}

beforeEach(() => {
  setupScreen();
  router.replace.mockClear();
  document.elementFromPoint ??= () => null;
});

describe('Inscription avec code reçu par e-mail (A14-6)', () => {
  it('formulaire, puis code : les deux corps suivent les règles de l’API et le parcours reprend là où il était', async () => {
    const api = fakeApi({ 'POST /api/auth/register': { status: 201, body: {} }, 'POST /api/auth/verify-email': { body: {} } });
    renderScreen(<RegisterFlow suite="/finance/demande?montant=500000" />);
    fill();
    const code = await screen.findByRole('textbox');
    // registerSchema (objet strict) : aucun champ en trop
    expect(api.of('POST', '/api/auth/register').map((c) => c.body)).toEqual([
      { email: 'Nouveau@Exemple.test', password: 'motdepasse1', firstName: 'Test', lastName: 'Wisal', phone: '06 12 34 56 78', accountType: 'practitioner', organizationName: 'Cabinet Test' },
    ]);
    fireEvent.change(code, { target: { value: '123456' } });
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/finance/demande?montant=500000'));
    expect(api.of('POST', '/api/auth/verify-email')[0]!.body).toEqual({ email: 'nouveau@exemple.test', code: '123456' });
  });

  it('praticien sans cabinet : le nom reste vide, rien n’est inventé, et la suite est le projet de cabinet', async () => {
    const api = fakeApi({ 'POST /api/auth/register': { status: 201, body: {} }, 'POST /api/auth/verify-email': { body: {} } });
    renderScreen(<RegisterFlow />);
    fill('');
    fireEvent.change(await screen.findByRole('textbox'), { target: { value: '123456' } });
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/mon-projet'));
    expect(api.of('POST', '/api/auth/register')[0]!.body).not.toHaveProperty('organizationName');
  });

  it('code refusé : message affiché, on reste sur l’écran du code', async () => {
    fakeApi({ 'POST /api/auth/register': { status: 201, body: {} }, 'POST /api/auth/verify-email': { status: 400, body: { code: 'INVALID_CODE', message: 'Code incorrect ou expiré.' } } });
    renderScreen(<RegisterFlow />);
    fill();
    fireEvent.change(await screen.findByRole('textbox'), { target: { value: '000000' } });
    expect((await screen.findByRole('alert')).textContent).toBe('Code incorrect ou expiré.');
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('adresse déjà utilisée ou champ refusé : l’erreur est sous le champ, le code n’est pas demandé', async () => {
    fakeApi({ 'POST /api/auth/register': { status: 400, body: { code: 'VALIDATION_ERROR', message: 'Incorrect.', details: [{ path: ['phone'], message: 'Numéro marocain invalide.' }] } } });
    renderScreen(<RegisterFlow />);
    fill();
    expect((await screen.findAllByText('Numéro marocain invalide.')).length).toBeGreaterThan(0);
    expect(screen.queryByText('Confirmer mon adresse')).toBeNull();
  });
});
