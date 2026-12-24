// @vitest-environment jsdom
import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { AccountShell } from './account-shell';

const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router, usePathname: () => '/espace', useSearchParams: () => new URLSearchParams() }));

beforeEach(() => {
  setupScreen();
  router.replace.mockClear();
});

describe('Ouverture de l’espace', () => {
  it('API en panne : indisponibilité annoncée, pas de renvoi vers la connexion', async () => {
    fakeApi({ 'GET /api/auth/me': { status: 503, body: { code: 'ERROR', message: 'Panne' } } });
    renderScreen(<AccountShell>contenu</AccountShell>);
    expect(await screen.findByRole('button', { name: 'Réessayer' })).toBeTruthy();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('un libellé long ne rétrécit aucune icône du menu', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME } });
    renderScreen(<AccountShell>contenu</AccountShell>);
    const link = await screen.findByRole('link', { name: 'Aménagement et travaux' });
    expect(link.querySelector('svg')!.getAttribute('class')).toContain('shrink-0');
    for (const svg of document.querySelectorAll('nav svg')) expect(svg.getAttribute('class')).toContain('shrink-0');
  });

  it('visiteur : renvoyé vers la connexion', async () => {
    fakeApi({ 'GET /api/auth/me': { status: 401 }, 'POST /api/auth/refresh': { status: 401 } });
    renderScreen(<AccountShell>contenu</AccountShell>);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/connexion?suite=%2Fespace'));
  });
});
