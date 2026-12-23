// @vitest-environment jsdom
import { cleanup, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { CreateAlertButton } from './create-alert-button';

vi.mock('next/navigation', () => ({ usePathname: () => window.location.pathname, useSearchParams: () => new URLSearchParams(window.location.search) }));

const open = () => renderScreen(<CreateAlertButton rubric="immo" name="Locaux à Rabat" filters={{ city: 'Rabat' }} />);
const alerts = (reply: { status?: number; body?: unknown }) => fakeApi({ 'GET /api/auth/me': { body: ME }, 'POST /api/alerts': reply });

beforeEach(() => {
  setupScreen();
  window.history.replaceState(null, '', '/immo?city=Rabat&alerte=1');
});
afterEach(() => window.history.replaceState(null, '', '/'));

describe('Alerte créée au retour de la connexion (A05-5)', () => {
  it('une seule création : « alerte » quitte l’adresse, la recharger ne crée rien', async () => {
    const api = alerts({ status: 201, body: { id: 'a1' } });
    open();
    expect(await screen.findByTestId('alert-created')).toBeTruthy();
    expect(window.location.pathname + window.location.search).toBe('/immo?city=Rabat');
    cleanup();
    open();
    await waitFor(() => expect((screen.getByTestId('create-alert') as HTMLButtonElement).disabled).toBe(false));
    expect(api.of('POST', '/api/alerts')).toHaveLength(1);
  });

  it('échec : message affiché, bouton disponible, adresse nettoyée', async () => {
    alerts({ status: 409, body: { code: 'ALERT_LIMIT', message: 'Vous avez atteint le nombre maximum d’alertes.' } });
    open();
    expect((await screen.findByRole('alert')).textContent).toContain('nombre maximum');
    expect(window.location.search).toBe('?city=Rabat');
    expect(screen.getByTestId('create-alert').tagName).toBe('BUTTON');
  });
});
