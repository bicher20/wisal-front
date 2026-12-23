// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { ReceivedApplicationView } from './recruiter';

vi.mock('next/navigation', () => ({ useParams: () => ({ id: 'a1' }), useRouter: () => ({}), usePathname: () => '/espace/career' }));
beforeEach(setupScreen);
const GONE = 'Coordonnées retirées : elles ne sont plus visibles après le retrait d’une candidature.';
const open = (status: string, email: string | null) => {
  const a = { id: 'a1', status, createdAt: '2026-07-01T10:00:00.000Z', coverLetter: null, recruiterNote: null, job: { id: 'j1', title: 'Assistante', slug: 'assistante' }, candidate: { id: 'u1', firstName: 'Candidate', lastName: 'Fictive', email, phone: null }, profile: null, cv: null, timeline: [] };
  fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/career/meta': { body: { applicationStatuses: {} } }, 'GET /api/career/received/a1': { body: a } });
  renderScreen(<ReceivedApplicationView />);
};

describe('Candidature reçue : coordonnées absentes (lot B1)', () => {
  it('candidature retirée : aucun lien vide, raison donnée', async () => {
    open('withdrawn', null);
    await screen.findByText('Candidate Fictive');
    expect(document.querySelector('a[href^="mailto:"]')).toBeNull();
    expect(screen.getByText(GONE)).toBeTruthy();
  });

  it('candidature en cours : coordonnées affichées, sans ce message', async () => {
    open('submitted', 'candidate@exemple.test');
    expect((await screen.findByText('candidate@exemple.test')).closest('a')!.getAttribute('href')).toBe('mailto:candidate@exemple.test');
    expect(screen.queryByText(GONE)).toBeNull();
  });
});
