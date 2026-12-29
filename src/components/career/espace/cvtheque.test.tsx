// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import type { AnonymousCandidate } from '@/lib/career/types';
import { CandidateModal } from './cvtheque';

vi.mock('next/navigation', () => ({ usePathname: () => '/espace/career/cvtheque', useRouter: () => ({}), useSearchParams: () => new URLSearchParams() }));
beforeEach(setupScreen);

const meta = { professions: {}, experienceLevels: { junior: 'Débutant' }, contractTypes: {} } as unknown as Parameters<typeof CandidateModal>[0]['meta'];
const ouvrir = (over: Partial<AnonymousCandidate>) => {
  const profile = { id: 'c', headline: 'Assistante dentaire', profession: 'a', professionLabel: 'Assistante', specialties: [], experienceLevel: 'junior', yearsExperience: 1, city: 'Fès', mobilityCities: [], contractTypes: [], availableFrom: null, skills: [], languages: [], isStudent: false, graduationYear: null, hasCv: true, updatedAt: '2026-12-27T10:00:00.000Z', ...over };
  fakeApi({ 'GET /api/career/candidates/c': { body: { access: 'anonymous', profile, unlockCost: 1 } } });
  return renderScreen(<CandidateModal id="c" meta={meta} balance={5} onClose={() => {}} onUnlocked={() => {}} />);
};

describe('CVthèque : ce que l’on paie est dit avant de payer', () => {
  it('profil avec CV, puis sans CV', async () => {
    const { unmount } = ouvrir({ hasCv: true });
    expect(await screen.findByText(/au parcours complet et au CV/)).toBeTruthy();
    unmount();
    ouvrir({ hasCv: false });
    expect(await screen.findByText(/n’a pas déposé de CV/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Débloquer/ })).toBeTruthy();
  });

  it('profil d’exemple : dit, et aucun bouton de paiement', async () => {
    ouvrir({ isExample: true, hasCv: false });
    expect(await screen.findByText(/Ce profil est un exemple/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Débloquer/ })).toBeNull();
  });
});
