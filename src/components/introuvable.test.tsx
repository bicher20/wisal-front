// @vitest-environment jsdom
import { cleanup, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { Introuvable } from './introuvable';

const page = vi.hoisted(() => ({ value: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => page.value }));
beforeEach(setupScreen);
const ouvrir = (chemin: string, routes: Parameters<typeof fakeApi>[0] = {}) => {
  cleanup();
  page.value = chemin;
  const api = fakeApi({ 'GET /api/auth/me': { status: 401 }, 'POST /api/auth/refresh': { status: 401 }, ...routes });
  renderScreen(<Introuvable />);
  return api;
};
const titre = () => screen.getByRole('heading', { level: 1 }).textContent;
const finie = { status: 404, body: { code: 'LISTING_ENDED', message: 'x' } };

describe('Page introuvable', () => {
  it('texte neutre partout, sauf sur l’adresse d’une annonce', () => {
    for (const p of ['/une-page', '/equip/fauteuil', '/career/metier', '/career/ville/', '/immo', '/immo/annonce']) {
      ouvrir(p);
      expect(titre(), p).toBe('Cette page est introuvable');
    }
    ouvrir('/transfer/annonce/cabinet-x');
    expect(titre()).toBe('Cette annonce est introuvable');
    expect(screen.getByRole('link', { name: 'Voir les cabinets à reprendre' }).getAttribute('href')).toBe('/transfer');
  });

  it('« plus en ligne » seulement si l’API le confirme', async () => {
    ouvrir('/immo/annonce/local', { 'GET /api/immo/listings/local': finie });
    await waitFor(() => expect(titre()).toBe('Cette annonce n’est plus en ligne'));
    ouvrir('/career/poste', { 'GET /api/career/jobs/poste': finie });
    await waitFor(() => expect(titre()).toBe('Cette annonce n’est plus en ligne'));
    for (const r of [{ status: 404, body: { code: 'NOT_FOUND', message: 'x' } }, { status: 503, body: { code: 'ERROR', message: 'x' } }]) {
      const api = ouvrir('/immo/annonce/local', { 'GET /api/immo/listings/local': r });
      await waitFor(() => expect(api.of('GET', '/api/immo/listings/local')).toHaveLength(1));
      await new Promise((ok) => setTimeout(ok, 20));
      expect(titre()).toBe('Cette annonce est introuvable');
    }
  });

  it('cession : aucune question posée à l’API, donc aucun indice', async () => {
    const api = ouvrir('/transfer/annonce/cabinet-x');
    await waitFor(() => expect(api.of('GET', '/api/auth/me').length).toBeGreaterThan(0));
    expect(api.calls.filter((c) => c.path.startsWith('/api/transfer'))).toEqual([]);
  });

  it('connecté : l’espace est proposé ; visiteur : non', async () => {
    ouvrir('/x');
    expect(screen.queryByRole('link', { name: 'Mon espace' })).toBeNull();
    ouvrir('/x', { 'GET /api/auth/me': { body: ME } });
    expect(await screen.findByRole('link', { name: 'Mon espace' })).toBeTruthy();
  });
});
