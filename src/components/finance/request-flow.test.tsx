// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FinanceMeta } from '@/lib/finance/types';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { FinanceRequestFlow } from './request-flow';

const SIMULATION = 'type=leasing&montant=300000&duree=60&apport=50000&objet=equipment';
const adresse = vi.hoisted(() => ({ valeur: '' }));
vi.mock('next/navigation', () => ({
  usePathname: () => '/finance/demande',
  useRouter: () => ({ replace: () => {}, refresh: () => {} }),
  useSearchParams: () => new URLSearchParams(adresse.valeur),
}));
vi.mock('@/components/auth/google-button', () => ({ GoogleButton: () => null }));
const META = { objects: { premises: 'Achat du local', equipment: 'Équipement' }, situations: { installed: 'Installé', installing: 'En installation' } } as unknown as FinanceMeta;

beforeEach(() => {
  adresse.valeur = SIMULATION;
  setupScreen();
  vi.stubGlobal('scrollTo', () => {});
});

async function choose(field: RegExp, option: string) {
  fireEvent.click(screen.getByRole('button', { name: field }));
  fireEvent.click(await screen.findByRole('option', { name: option }));
}

describe('Demande de financement (A14-6)', () => {
  it('la simulation est reprise, le corps suit les règles de l’API et le dossier est confirmé', async () => {
    const api = fakeApi({ 'GET /api/auth/me': { body: ME }, 'POST /api/finance/requests': { status: 201, body: { id: 'f1', reference: 'F-2026-1' } }, 'GET /api/finance/documents-checklist': { body: { documents: ['Diplôme'] } } });
    renderScreen(<FinanceRequestFlow meta={META} />);
    await screen.findByLabelText(/^Ville du projet/);
    await choose(/Votre situation/, 'Installé');
    fireEvent.change(screen.getByLabelText(/^Ville du projet/), { target: { value: ' Rabat ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continuer vers les pièces' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Terminer sans pièces pour l’instant' }));
    expect((await screen.findByRole('status')).textContent).toContain('F-2026-1');
    // financeRequestSchema (objet strict) : aucun champ en trop, et rien sur les accords quand aucun partenaire n'est proposé
    expect(api.of('POST', '/api/finance/requests').map((c) => c.body)).toEqual([
      { object: 'equipment', type: 'leasing', amount: 300000, durationMonths: 60, personalContribution: 50000, situation: 'installed', city: 'Rabat', source: { landingPage: '/finance/demande' } },
    ]);
  });

  it('refus de l’API : focus sur le premier champ en erreur, saisie gardée', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, 'POST /api/finance/requests': { status: 400, body: { code: 'VALIDATION_ERROR', message: 'Certains champs sont incorrects.', details: [{ path: ['message'], message: 'Texte refusé.' }, { path: ['amount'], message: 'Montant refusé.' }] } } });
    renderScreen(<FinanceRequestFlow meta={META} />);
    await screen.findByLabelText(/^Ville du projet/);
    await choose(/Votre situation/, 'Installé');
    fireEvent.click(screen.getByRole('button', { name: 'Continuer vers les pièces' }));
    expect(await screen.findByText('Montant refusé.')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText(/^Montant à financer/));
  });

  it('sans compte : l’inscription se fait sur place, avec retour à la demande et simulation conservée', async () => {
    fakeApi({ 'GET /api/auth/me': { status: 401 }, 'POST /api/auth/refresh': { status: 401 } });
    renderScreen(<FinanceRequestFlow meta={META} />);
    expect(await screen.findByRole('button', { name: 'Créer mon compte' })).toBeTruthy();
    expect(screen.getByText(/Votre simulation est conservée/).textContent).toMatch(/300.000/);
    const back = new URL(screen.getByRole('link', { name: 'Se connecter' }).getAttribute('href')!, 'http://site.test').searchParams.get('suite');
    expect(back).toBe('/finance/demande?type=leasing&montant=300000&duree=60&apport=50000&objet=equipment');
  });
});

describe('Montant à financer (UX-019)', () => {
  const montant = () => screen.getByLabelText<HTMLInputElement>(/^Montant à financer/);
  const chiffres = () => montant().value.replace(/\D/g, '');
  const envoyer = () => fireEvent.click(screen.getByRole('button', { name: 'Continuer vers les pièces' }));
  const routes = { 'GET /api/auth/me': { body: ME }, 'POST /api/finance/requests': { status: 201, body: { id: 'f1', reference: 'F-2026-1' } }, 'GET /api/finance/documents-checklist': { body: { documents: [] } } };

  it('arrivée directe : champ vide, rien n’est envoyé tant que la personne n’a pas donné de montant', async () => {
    adresse.valeur = 'objet=equipment';
    const api = fakeApi(routes);
    renderScreen(<FinanceRequestFlow meta={META} />);
    await screen.findByLabelText(/^Ville du projet/);
    expect(montant().value).toBe('');
    expect(screen.queryByTestId('simulation-reprise')).toBeNull();
    await choose(/Votre situation/, 'Installé');
    envoyer();
    await waitFor(() => expect(montant().getAttribute('aria-invalid')).toBe('true'));
    expect(api.of('POST', '/api/finance/requests')).toHaveLength(0);
    fireEvent.change(montant(), { target: { value: '250000' } });
    fireEvent.blur(montant());
    envoyer();
    await waitFor(() => expect(api.of('POST', '/api/finance/requests')).toHaveLength(1));
    expect(api.of('POST', '/api/finance/requests')[0]!.body).toMatchObject({ amount: 250000 });
    expect(api.of('POST', '/api/finance/requests')[0]!.body).not.toHaveProperty('durationMonths');
  });

  it('après une simulation : valeurs reprises, dites, modifiables ; une valeur changée n’est plus dite « reprise »', async () => {
    fakeApi(routes);
    renderScreen(<FinanceRequestFlow meta={META} />);
    expect((await screen.findByTestId('simulation-reprise')).textContent).toBe('Repris de votre simulation, à vérifier : montant, durée, apport.');
    expect(chiffres()).toBe('300000');
    expect(screen.getByLabelText<HTMLInputElement>(/^Durée souhaitée/).value).toBe('5');
    expect(screen.getByText('soit 60 mois')).toBeTruthy();
    fireEvent.change(montant(), { target: { value: '320000' } });
    fireEvent.blur(montant());
    await waitFor(() => expect(screen.getByTestId('simulation-reprise').textContent).toBe('Repris de votre simulation, à vérifier : durée, apport.'));
  });

  it('visiteur sans simulation : aucun montant annoncé ; connecté sur place, le champ est toujours vide', async () => {
    adresse.valeur = '';
    let connecte = false;
    fakeApi({ ...routes, 'GET /api/auth/me': () => (connecte ? { body: ME } : { status: 401 }), 'POST /api/auth/refresh': { status: 401 } });
    const { client } = renderScreen(<FinanceRequestFlow meta={META} />);
    await screen.findByRole('button', { name: 'Créer mon compte' });
    expect(screen.queryByText(/Votre simulation est conservée/)).toBeNull();
    connecte = true;
    await act(() => client.invalidateQueries());
    await screen.findByLabelText(/^Ville du projet/);
    expect(montant().value).toBe('');
  });

  it('projet rattaché : son budget est proposé, dit et modifiable', async () => {
    adresse.valeur = '';
    const projet = { id: 'p1', name: 'Mon cabinet', kind: 'creation', status: 'active', role: 'owner', city: 'Rabat', budgetMad: 700000, steps: [] };
    fakeApi({ ...routes, 'GET /api/cabinet-projects': { body: { items: [projet] } }, 'GET /api/cabinet-projects/p1': { body: projet } });
    renderScreen(<FinanceRequestFlow meta={META} />);
    await waitFor(() => expect(chiffres()).toBe('700000'));
    expect(screen.getByText(/Repris de ce projet, à vérifier/).textContent).toContain('montant');
    expect(screen.queryByTestId('simulation-reprise')).toBeNull();
  });
});
