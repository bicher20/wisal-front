// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import type { ComponentType } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import Alerts from './alertes/page';
import Favorites from './favoris/page';
import Messages from './messages/page';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => {}, push: () => {} }), usePathname: () => '/espace', useSearchParams: () => new URLSearchParams() }));
beforeEach(setupScreen);

describe('Favoris, alertes et messages impossibles à charger (A05-8)', () => {
  it.each<[string, ComponentType, string, string]>([
    ['favoris', Favorites, '/api/favorites', 'Aucun favori'],
    ['alertes', Alerts, '/api/alerts', 'Aucune alerte'],
    ['messages', Messages, '/api/chat', 'Aucune conversation'],
  ])('%s : panne annoncée avec « Réessayer », puis vraie liste vide', async (_nom, Screen, path, empty) => {
    let down = true;
    fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET ${path}`]: () => (down ? { status: 503, body: { code: 'UNAVAILABLE', message: 'Indisponible' } } : { body: { items: [] } }) });
    renderScreen(<Screen />);
    expect(await screen.findByTestId('unavailable')).toBeTruthy();
    expect(screen.queryByText(empty)).toBeNull();
    down = false;
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByText(empty)).toBeTruthy();
    expect(screen.queryByTestId('unavailable')).toBeNull();
  });

  it('messages : une relecture en panne garde les conversations déjà lues', async () => {
    let down = false;
    const c = { id: 'c1', subject: 'Question fictive', status: 'open', userUnread: 0, lastMessageAt: '2026-07-01T10:00:00.000Z' };
    fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/chat': () => (down ? { status: 503 } : { body: { items: [c] } }) });
    const { client } = renderScreen(<Messages />);
    expect(await screen.findByText('Question fictive')).toBeTruthy();
    down = true;
    await client.refetchQueries({ queryKey: ['conversations'] });
    expect(screen.getByText('Question fictive')).toBeTruthy();
    expect(screen.queryByTestId('unavailable')).toBeNull();
  });
});
