// @vitest-environment jsdom
import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import Overview from './page';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {} }), usePathname: () => '/espace', useSearchParams: () => new URLSearchParams() }));
beforeEach(setupScreen);

const D = '2026-12-26T10:00:00Z';
const demande = (id: string, o: object = {}) => ({ id, reference: `W-${id}`, rubric: 'finance', type: 'demande_financement', title: `Demande ${id}`, status: 'in_progress', createdAt: D, consentAsked: false, ...o });
const chantier = (id: string, reference: string, status: string) => ({ id, reference, status, rubric: 'design', city: 'Fès', createdAt: D, quotesCount: 2, cabinetProjectId: null });
const projet = (href: string) => ({ id: 'p', name: 'Mon cabinet', kind: 'creation', status: 'active', city: 'Fès', role: 'owner', steps: [{ key: 'design', state: 'answered' }], progress: { done: 0, total: 1 }, nextAction: { key: 'comparer_devis', step: 'design', href, vars: { total: 2 } }, openingDate: null, updatedAt: D });
const ouvrir = (leads: object[], { projets = [], chantiers = [] }: { projets?: object[]; chantiers?: object[] } = {}) => {
  fakeApi({
    'GET /api/auth/me': { body: ME },
    'GET /api/cabinet-projects': { body: { items: projets } },
    'GET /api/leads/mine': { body: { items: leads } },
    'GET /api/projects/mine': { body: { items: chantiers } },
    'GET /api/chat/unread': { body: { unread: 0 } },
  });
  renderScreen(<Overview />);
};
const lien = (nom: string) => screen.findByRole('link', { name: nom });

describe('Aperçu : ce qui attend une réponse', () => {
  it('offre envoyée ou accord demandé, hors de tout projet', async () => {
    ouvrir([demande('a', { status: 'answered' }), demande('b', { consentAsked: true }), demande('c')]);
    expect((await lien('Demande a : une réponse vous attend')).getAttribute('href')).toBe('/espace/demandes/a');
    expect((await lien('Demande b : votre accord est demandé')).getAttribute('href')).toBe('/espace/demandes/b');
    expect(screen.queryByText(/ne vous attend/)).toBeNull();
    expect(screen.queryByText(/Demande c :/)).toBeNull();
  });

  it('six actions d’abord, les autres à la demande', async () => {
    ouvrir([]);
    const liste = (await screen.findByRole('heading', { name: 'Que voulez-vous faire ?' })).closest('section')!;
    expect(liste.querySelectorAll('li')).toHaveLength(6);
    screen.getByRole('button', { name: /^Voir les \d+ autres$/ }).click();
    await waitFor(() => expect(liste.querySelectorAll('li').length).toBeGreaterThan(6));
  });

  it('devis : pas répété s’il est déjà la prochaine action, absent si une proposition est retenue', async () => {
    ouvrir([demande('a', { status: 'answered' }), demande('b', { status: 'answered' }), demande('c')], { projets: [projet('/espace/projets/demandes/x')], chantiers: [chantier('x', 'W-a', 'quoted'), chantier('y', 'W-b', 'in_progress'), chantier('z', 'W-c', 'quoted')] });
    expect((await lien('Demande c : une réponse vous attend')).getAttribute('href')).toBe('/espace/projets/demandes/z');
    expect(screen.queryByText(/Demande [ab] :/)).toBeNull();
  });

  it('l’API ne dit pas si un accord est demandé : la rubrique se tait ; sinon elle conclut', async () => {
    ouvrir([demande('a', { consentAsked: undefined })]);
    await screen.findByText('Demande a');
    await waitFor(() => expect(document.querySelector('[aria-busy]')).toBeNull());
    expect(screen.queryByText('Ce qui attend votre réponse')).toBeNull();
  });
  it('rien n’attend : dit', async () => {
    ouvrir([demande('a')]);
    expect(await screen.findByText('Rien ne vous attend pour le moment.')).toBeTruthy();
  });
});
