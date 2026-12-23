// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { ApplyPanel } from './apply-panel';

beforeEach(setupScreen);

describe('Candidature : formats de CV (A03-18)', () => {
  it('propose et annonce seulement les formats acceptés par l’API', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/career/jobs/j1/my-application': { body: { application: null } }, 'GET /api/career/profile': { body: { profile: null, cv: null } } });
    renderScreen(<ApplyPanel jobId="j1" slug="offre" statuses={{}} />);
    const input = await screen.findByLabelText(/Choisir mon CV/);
    const accept = (input as HTMLInputElement).accept.split(',');
    expect(accept).not.toContain('.doc');
    expect(accept).toEqual(expect.arrayContaining(['.pdf', '.docx']));
    // Deux fois : le champ, et le gabarit invisible qui réserve la hauteur du panneau
    expect(screen.getAllByText('PDF ou Word (.docx), 5 Mo maximum').length).toBeGreaterThan(0);
  });
});
