// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { ProfileEditor } from './profile-editor';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {} }), usePathname: () => '/espace/career', useSearchParams: () => new URLSearchParams() }));
beforeEach(setupScreen);

describe('Profil candidat : texte de « Masqué » (A03-11)', () => {
  it('dit que les recruteurs qui ont déjà débloqué le profil le gardent, sauf suppression du compte', async () => {
    const labels = { x: 'X' };
    fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/career/meta': { body: { contractTypes: labels, professions: labels, experienceLevels: labels, schedules: labels, salaryPeriods: {}, specialties: labels, languages: labels, benefits: {}, applicationStatuses: {}, campusEventKinds: {}, cvUnlockCost: 1 } }, 'GET /api/career/profile': { body: { profile: null, cv: null, tags: [] } } });
    renderScreen(<ProfileEditor />);
    expect(await screen.findByText(/Les recruteurs qui l’ont déjà débloqué le voient encore, sauf si vous supprimez votre compte/)).toBeTruthy();
    expect(screen.queryByText(/visible par personne/)).toBeNull();
  });
});
