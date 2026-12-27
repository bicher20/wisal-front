// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QuoteForm } from '@/components/equip/quote-form';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';

const A = '22222222-2222-4222-8222-222222222222';
const B = '33333333-3333-4333-8333-333333333333';
const PRODUIT = '44444444-4444-4444-8444-444444444444';
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {} }), usePathname: () => '/equip/fauteuil', useSearchParams: () => new URLSearchParams() }));

const resume = (id: string, name: string, city: string, role = 'owner') => ({ id, name, city, role, kind: 'creation', status: 'active', steps: [], progress: { done: 0, total: 8 }, nextAction: null, openingDate: null, updatedAt: '' });
const api = (items: ReturnType<typeof resume>[], envoi: { status?: number; body?: unknown } = { status: 201, body: { reference: 'WSL-1' } }) =>
  fakeApi({
    'GET /api/auth/me': { body: ME },
    'GET /api/cabinet-projects': { body: { items } },
    ...Object.fromEntries(items.map((p) => [`GET /api/cabinet-projects/${p.id}`, { body: { ...p, steps: [] } }])),
    'POST /api/equip/requests': envoi,
  });
const envoyer = async () => fireEvent.click(await screen.findByRole('button', { name: 'Recevoir mon devis' }));
const ville = async () => (await screen.findByLabelText(/^Ville du cabinet/)) as HTMLInputElement;

beforeEach(() => {
  setupScreen();
  window.history.replaceState(null, '', '/equip/fauteuil');
});

describe('Rattacher une demande à mon projet', () => {
  it('un seul projet : rattachée, ville proposée avec son origine ; la ville effacée le reste', async () => {
    const reseau = api([resume(A, 'Cabinet de Fès', 'Fès')]);
    renderScreen(<QuoteForm productIds={[PRODUIT]} productName="Fauteuil" />);
    expect((await ville()).value).toBe('Fès');
    expect(screen.getByText('Repris de ce projet, à vérifier : ville.')).toBeTruthy();
    fireEvent.change(await ville(), { target: { value: '' } });
    expect((await ville()).value).toBe('');
    expect(screen.queryByText(/Repris de ce projet/)).toBeNull();
    await envoyer();
    await waitFor(() => expect(reseau.of('POST', '/api/equip/requests')[0]?.body).toMatchObject({ cabinetProjectId: A }));
    expect(reseau.of('POST', '/api/equip/requests')[0]!.body).not.toHaveProperty('city');
  });

  it('plusieurs projets : aucun choisi d’office ; celui de l’adresse l’est', async () => {
    const deux = [resume(A, 'Cabinet de Fès', 'Fès'), resume(B, 'Cabinet de Rabat', 'Rabat')];
    const sans = api(deux);
    const vue = renderScreen(<QuoteForm productIds={[PRODUIT]} productName="Fauteuil" />);
    await envoyer();
    await waitFor(() => expect(sans.of('POST', '/api/equip/requests')).toHaveLength(1));
    expect(sans.of('POST', '/api/equip/requests')[0]!.body).not.toHaveProperty('cabinetProjectId');
    vue.unmount();
    window.history.replaceState(null, '', `/equip/fauteuil?projet=${B}`);
    const avec = api(deux);
    renderScreen(<QuoteForm productIds={[PRODUIT]} productName="Fauteuil" />);
    expect((await ville()).value).toBe('Rabat');
    await envoyer();
    await waitFor(() => expect(avec.of('POST', '/api/equip/requests')[0]?.body).toMatchObject({ cabinetProjectId: B, city: 'Rabat' }));
  });

  it('projet partagé par un confrère, ou identifiant inconnu dans l’adresse : jamais proposé', async () => {
    window.history.replaceState(null, '', `/equip/fauteuil?projet=${B}`);
    const reseau = api([resume(B, 'Cabinet d’un confrère', 'Rabat', 'member')]);
    renderScreen(<QuoteForm productIds={[PRODUIT]} productName="Fauteuil" />);
    await envoyer();
    await waitFor(() => expect(reseau.of('POST', '/api/equip/requests')).toHaveLength(1));
    expect(reseau.of('POST', '/api/equip/requests')[0]!.body).not.toHaveProperty('cabinetProjectId');
    expect(screen.queryByTestId('rattacher-projet')).toBeNull();
  });
});
