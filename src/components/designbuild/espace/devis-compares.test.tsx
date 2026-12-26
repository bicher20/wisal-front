// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { MyProjectDetail } from './my-projects';

vi.mock('next/navigation', () => ({ useParams: () => ({ id: 'p1' }), useRouter: () => ({ refresh: () => {} }), usePathname: () => '/espace/projets/p1', useSearchParams: () => new URLSearchParams() }));
const quote = (id: string, over: object = {}) => ({ forwardId: id, profileSlug: id, proName: `Atelier ${id}`, verified: false, quoteId: `q-${id}`, amountMad: null, delayWeeks: null, message: null, validUntil: null, documentId: null, quotedAt: '2026-12-20T10:00:00Z', ...over });
const project = (quotes: object[], over: object = {}) => ({ id: 'p1', reference: 'WSL-1', rubric: 'design', city: 'Rabat', status: 'quoted', details: {}, message: null, listingId: null, partnerConsent: false, professionals: [], createdAt: '2026-12-20T10:00:00Z', timeline: [], documents: [], quotes, ...over });
beforeEach(setupScreen);

describe('Propositions reçues (27/12/2026)', () => {
  it('mêmes lignes pour chacune, « Non précisé » quand la donnée manque', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/projects/mine/p1': { body: project([quote('A', { amountMad: 380000, delayWeeks: 14 }), quote('B')]) } });
    renderScreen(<MyProjectDetail />);
    const [a, b] = (await screen.findAllByRole('listitem')).filter((li) => li.textContent?.includes('Montant'));
    expect(within(a!).getByText('380 000 MAD')).toBeTruthy();
    expect(within(a!).getByText('14 semaines')).toBeTruthy();
    expect(within(b!).getAllByText('Non précisé')).toHaveLength(4);
    expect(within(b!).getByText('Non joint')).toBeTruthy();
    // API antérieure (champ absent) : pas de bouton qui échouerait
    expect(screen.queryByRole('button', { name: /Je retiens/ })).toBeNull();
  });

  it('retenir : confirmation qui rappelle que les coordonnées ne partent pas, puis un seul envoi', async () => {
    const quotes = [{ ...quote('A'), chosen: false }, { ...quote('B'), chosen: false }];
    const api = fakeApi({
      'GET /api/auth/me': { body: ME },
      'GET /api/projects/mine/p1': () => ({ body: project(quotes) }),
      'POST /api/projects/mine/p1/choose': () => {
        quotes[1]!.chosen = true;
        return { body: project(quotes, { status: 'in_progress' }) };
      },
    });
    renderScreen(<MyProjectDetail />);
    fireEvent.click(await screen.findByRole('button', { name: 'Je retiens la proposition de Atelier B' }));
    const box = await screen.findByRole('dialog');
    expect(box.textContent).toContain('Vos coordonnées ne partent pas avec ce choix');
    expect(api.of('POST', '/api/projects/mine/p1/choose')).toHaveLength(0);
    fireEvent.click(within(box).getByRole('button', { name: 'Retenir' }));
    expect(await screen.findByText('Proposition retenue')).toBeTruthy();
    expect(api.of('POST', '/api/projects/mine/p1/choose').map((c) => c.body)).toEqual([{ forwardId: 'B' }]);
    await waitFor(() => expect(screen.queryByRole('button', { name: /proposition de Atelier B/ })).toBeNull());
    expect(screen.getByRole('button', { name: /proposition de Atelier A/ })).toBeTruthy();
  });
});
