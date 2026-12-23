// @vitest-environment jsdom
import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { LabMessages } from './order-detail';

vi.mock('next/navigation', () => ({ useParams: () => ({ id: 'b1' }), useRouter: () => ({ refresh: () => {} }) }));
beforeEach(setupScreen);

describe('Messages d’un bon de laboratoire : accès retiré (contrôle F2, E1)', () => {
  it('refus, puis panne : les messages ne reviennent pas, et l’écran ne dit pas « échangez ici »', async () => {
    let status = 200;
    const m = { id: 'm1', body: 'Message confidentiel fictif', mine: false, fromLab: true, createdAt: '2026-07-01T10:00:00Z' };
    fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/lab/orders/b1/messages': () => (status === 200 ? { body: { items: [m] } } : { status, body: { code: 'X', message: 'x' } }) });
    const { client } = renderScreen(<LabMessages orderId="b1" canWrite={false} closed={false} otherName="Labo fictif" />);
    await screen.findByText(m.body);
    for (status of [403, 503]) {
      await client.refetchQueries({ queryKey: ['lab-messages'] });
      await waitFor(() => expect(screen.queryByText(m.body)).toBeNull());
      expect(screen.queryByText(/Échangez ici/)).toBeNull();
    }
  });
});
