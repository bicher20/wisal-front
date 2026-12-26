// @vitest-environment jsdom
import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProSpace } from '@/components/designbuild/espace/pro-space';
import { fakeApi, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { NotificationPreferences } from './notification-preferences';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => {} }), usePathname: () => '/espace', useSearchParams: () => new URLSearchParams() }));
beforeEach(setupScreen);

const L = { x: 'X' };
const API = {
  'GET /api/account/notification-preferences': { body: { categories: [{ key: 'alertes', label: 'Alertes de recherche', description: 'Fictif', email: true, inApp: false, channels: ['email'] }], locked: [], emailPaused: false, emailBlocked: null } },
  'GET /api/pros/me/profiles': { body: { items: [] } },
  'GET /api/pros/meta': { body: { designServices: L, buildTrades: L, timelines: L, premises: L, priceUnits: L } },
};

describe('Espace au bureau (E10)', () => {
  it.each([
    ['préférences de notification', () => <NotificationPreferences />, () => screen.findByRole('table')],
    ['espace professionnel', () => <ProSpace />, () => screen.findByRole('heading', { level: 1 })],
  ])('%s : le squelette est retiré, jamais réutilisé pour le contenu (compté comme un décalage de tout le bloc)', async (_nom, ecran, contenu) => {
    fakeApi(API);
    renderScreen(ecran());
    const squelette = document.querySelector('.animate-pulse')!;
    expect(squelette).toBeTruthy();
    await contenu();
    await waitFor(() => expect(squelette.isConnected).toBe(false));
  });

  it('canal sans objet : « Non concerné » est un vrai texte, pas le nom interdit d’un simple <span>', async () => {
    fakeApi(API);
    renderScreen(<NotificationPreferences />);
    await screen.findByRole('table');
    expect(screen.getByRole('cell', { name: 'Non concerné' })).toBeTruthy();
    expect(document.querySelector('span[aria-label]:not([role])')).toBeNull();
  });
});
