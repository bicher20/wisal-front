// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import type { Usages } from '@/lib/usages';
import { AccountShell } from './account-shell';

const nav = vi.hoisted(() => ({ router: { replace: vi.fn(), refresh: vi.fn() }, path: '/espace' }));
vi.mock('next/navigation', () => ({ useRouter: () => nav.router, usePathname: () => nav.path, useSearchParams: () => new URLSearchParams() }));

const RIEN: Usages['activity'] = { listings: false, transfers: false, resales: false, career: false, lab: false, academy: false, orders: false, pro: false };
const usages = (plus: Partial<Usages['activity']> = {}) => ({ body: { activity: { ...RIEN, ...plus }, canPublish: { listing: true, resale: true, job: true, course: false } } });
const ouvrir = (me: object, routes: Parameters<typeof fakeApi>[0] = {}) => {
  fakeApi({ 'GET /api/auth/me': { body: { ...ME, ...me } }, 'GET /api/account/usages': usages(), 'GET /api/chat/unread': { body: { unread: 0 } }, ...routes });
  renderScreen(<AccountShell>contenu</AccountShell>);
};
const liens = () => within(screen.getByRole('navigation')).getAllByRole('link').map((l) => l.getAttribute('href')).filter((h) => h?.startsWith('/espace'));
const volet = (nom: RegExp | string) => screen.getByRole('button', { name: nom });

beforeEach(() => {
  setupScreen();
  nav.router.replace.mockClear();
  nav.path = '/espace';
});

describe('Ouverture de l’espace', () => {
  it('API en panne : indisponibilité annoncée, pas de renvoi vers la connexion', async () => {
    fakeApi({ 'GET /api/auth/me': { status: 503, body: { code: 'ERROR', message: 'Panne' } } });
    renderScreen(<AccountShell>contenu</AccountShell>);
    expect(await screen.findByRole('button', { name: 'Réessayer' })).toBeTruthy();
    expect(nav.router.replace).not.toHaveBeenCalled();
  });

  it('un libellé long ne rétrécit aucune icône du menu', async () => {
    ouvrir({});
    const link = await screen.findByRole('link', { name: 'Mon projet de cabinet' });
    expect(link.querySelector('svg')!.getAttribute('class')).toContain('shrink-0');
    for (const svg of document.querySelectorAll('nav svg')) expect(svg.getAttribute('class')).toContain('shrink-0');
  });

  it('visiteur : renvoyé vers la connexion', async () => {
    fakeApi({ 'GET /api/auth/me': { status: 401 }, 'POST /api/auth/refresh': { status: 401 } });
    renderScreen(<AccountShell>contenu</AccountShell>);
    await waitFor(() => expect(nav.router.replace).toHaveBeenCalledWith('/connexion?suite=%2Fespace'));
  });
});

describe('Menu de l’espace', () => {
  it('dentiste qui commence : quatre entrées, et deux groupes repliés dont aucun n’est vide', async () => {
    ouvrir({});
    await screen.findByRole('link', { name: 'Mes échanges' });
    expect(liens()).toEqual(['/espace', '/espace/projets', '/espace/demandes', '/espace/messages']);
    for (const nom of ['Mes annonces et services', 'Mon compte']) expect(volet(nom).getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('button', { name: 'Autres services' })).toBeNull();
    fireEvent.click(volet('Mes annonces et services'));
    expect(screen.getByRole('link', { name: 'Annonces immobilières' })).toBeTruthy();
  });

  it('ce que le compte utilise vraiment est ouvert d’office, quel que soit son profil', async () => {
    ouvrir({ accountType: 'candidate' }, { 'GET /api/account/usages': usages({ lab: true }) });
    expect(await screen.findByRole('link', { name: 'Laboratoire' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Emploi' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Mes reventes' })).toBeNull();
  });

  it('aucune fonction introuvable : tout dépliés, chaque profil atteint toutes les pages utiles', async () => {
    for (const accountType of ['practitioner', 'candidate', 'agency', 'supplier', 'lab', 'buyer', 'training_org', 'designbuild_pro', 'advertiser', 'owner', 'student']) {
      ouvrir({ accountType });
      await screen.findByRole('link', { name: 'Mes échanges' });
      for (const b of within(screen.getByRole('navigation')).getAllByRole('button', { expanded: false })) if (b.getAttribute('aria-controls') !== 'espace-menu') fireEvent.click(b);
      const vus = liens();
      expect(new Set(vus).size, accountType).toBe(vus.length);
      for (const h of ['projets', 'demandes', 'messages', 'notifications', 'favoris', 'alertes', 'annonces', 'cessions', 'reventes', 'pro', 'career', 'lab', 'academy', 'commandes', 'profil', 'credits']) expect(vus, accountType).toContain(`/espace/${h}`);
      document.body.innerHTML = '';
    }
  });

  it('usages illisibles : le menu reste complet, d’après le profil', async () => {
    ouvrir({ accountType: 'agency' }, { 'GET /api/account/usages': { status: 503, body: { code: 'ERROR', message: 'Panne' } } });
    expect(await screen.findByRole('link', { name: 'Annonces immobilières' })).toBeTruthy();
    fireEvent.click(volet('Autres services'));
    expect(screen.getByRole('link', { name: 'Commandes' })).toBeTruthy();
  });

  it('groupe replié : ses non-lus restent visibles, puis passent sur l’entrée une fois déplié', async () => {
    ouvrir({}, { 'GET /api/notifications': { body: { items: [], unread: 3 } } });
    const compte = await screen.findByRole('button', { name: /Mon compte.*3 non lus/ });
    fireEvent.click(compte);
    expect(screen.getByRole('link', { name: /Notifications.*3 non lus/ })).toBeTruthy();
    expect(volet('Mon compte')).toBeTruthy();
  });

  it('page d’un groupe replié : le groupe s’ouvre, une seule entrée est active', async () => {
    nav.path = '/espace/pro/demandes/12';
    ouvrir({ accountType: 'designbuild_pro' });
    expect((await screen.findByRole('link', { name: 'Demandes de projet reçues' })).getAttribute('aria-current')).toBe('page');
    expect(document.querySelectorAll('nav [aria-current="page"]')).toHaveLength(1);
  });

  it('téléphone : le menu défile dans son cadre, Échap le ferme et rend le focus au bouton', async () => {
    ouvrir({});
    const bouton = await screen.findByRole('button', { name: /Mon espace/ });
    fireEvent.click(bouton);
    const cadre = document.getElementById('espace-menu')!;
    expect(bouton.getAttribute('aria-expanded')).toBe('true');
    expect(cadre.className).toMatch(/max-h-\S+.*overflow-y-auto.*overscroll-contain/);
    fireEvent.keyDown(screen.getByRole('link', { name: 'Mes demandes' }), { key: 'Escape' });
    expect(bouton.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(bouton);
  });
});
