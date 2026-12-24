// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FinanceMeta } from '@/lib/finance/types';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { FinanceRequestFlow } from './request-flow';

vi.mock('next/navigation', () => ({
  usePathname: () => '/finance/demande',
  useRouter: () => ({ replace: () => {}, refresh: () => {} }),
  useSearchParams: () => new URLSearchParams('type=leasing&montant=300000&duree=60&apport=50000&objet=equipment'),
}));
vi.mock('@/components/auth/google-button', () => ({ GoogleButton: () => null }));
const META = { objects: { premises: 'Achat du local', equipment: 'Équipement' }, situations: { installed: 'Installé', installing: 'En installation' } } as unknown as FinanceMeta;

beforeEach(() => {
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
    // financeRequestSchema (objet strict) : aucun champ en trop, consentement faux tant que la case n'est pas cochée
    expect(api.of('POST', '/api/finance/requests').map((c) => c.body)).toEqual([
      { object: 'equipment', type: 'leasing', amount: 300000, durationMonths: 60, personalContribution: 50000, situation: 'installed', city: 'Rabat', partnerConsent: false, source: { landingPage: '/finance/demande' } },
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
