// @vitest-environment jsdom
import { existsSync } from 'node:fs';
import path from 'node:path';
import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { DEFAULT_MENUS } from '@/lib/content/menus';
import { ChoixAnnonce, CHOIX } from './choix-annonce';

beforeEach(setupScreen);
const liens = () => screen.queryAllByRole('link').map((l) => l.getAttribute('href'));
const TOUS = CHOIX.map((c) => c.href);

describe('Publier une annonce : le type d’abord', () => {
  it('le bouton de l’en-tête mène au choix, et chaque choix à un formulaire qui existe', () => {
    expect(DEFAULT_MENUS.header_actions.at(-1)).toMatchObject({ label: 'Publier une annonce', href: '/publier' });
    for (const c of CHOIX) expect(existsSync(path.resolve(__dirname, `../../app${c.href}/page.tsx`)), c.href).toBe(true);
  });

  it('visiteur : tout est ouvert, le formulaire demandera la connexion ; les conditions sont dites', async () => {
    fakeApi({ 'GET /api/auth/me': { status: 401 }, 'POST /api/auth/refresh': { status: 401 } });
    renderScreen(<ChoixAnnonce />);
    expect(liens()).toEqual(TOUS);
    expect(screen.getByText('Réservé aux organismes de formation.')).toBeTruthy();
  });

  it('compte sans le droit : le choix est fermé et dit pourquoi ; la cession reste ouverte à tous', async () => {
    fakeApi({ 'GET /api/auth/me': { body: { ...ME, accountType: 'candidate' } }, 'GET /api/account/usages': { body: { activity: {}, canPublish: { listing: false, resale: false, job: false, course: false } } } });
    renderScreen(<ChoixAnnonce />);
    await waitFor(() => expect(liens()).toEqual(['/transfer/ceder']));
    expect(screen.getByText('Votre compte ne le permet pas. Réservé aux chirurgiens-dentistes.')).toBeTruthy();
  });

  it('droits illisibles : rien n’est fermé à tort', async () => {
    const api = fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/account/usages': { status: 503, body: { code: 'ERROR', message: 'Panne' } } });
    renderScreen(<ChoixAnnonce />);
    await waitFor(() => expect(api.of('GET', '/api/account/usages').length).toBeGreaterThan(0));
    expect(liens()).toEqual(TOUS);
  });
});
