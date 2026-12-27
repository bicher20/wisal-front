// @vitest-environment jsdom
import { act, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { SiteInfoProvider } from '@/lib/site/context';
import type { SiteInfo } from '@/lib/site/types';
import { WhatsAppButton } from './whatsapp-button';

const page = vi.hoisted(() => ({ value: '/immo' }));
vi.mock('next/navigation', () => ({ usePathname: () => page.value }));

const info = { whatsapp: { number: '212600000000', floating: true, include: ['/'], exclude: [], paymentButton: true, messages: { page: 'Bonjour', listing: 'Bonjour {titre}', order: 'Bonjour {reference}', payment: 'Bonjour {titre}' } } } as unknown as SiteInfo;
let under: Element[] = [];
let narrow = true;
const bouton = () => document.querySelector<HTMLElement>('[data-e2e="whatsapp-flottant"]');
const attendre = () => act(() => vi.advanceTimersByTime(200));
const defiler = (y: number) => act(() => {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
  fireEvent.scroll(window);
});

beforeEach(() => {
  vi.useFakeTimers();
  setupScreen();
  under = [];
  narrow = true;
  page.value = '/immo';
  document.body.innerHTML = '';
  vi.stubGlobal('matchMedia', () => ({ matches: narrow }));
  document.elementsFromPoint = () => under;
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
  Object.defineProperty(document.documentElement, 'scrollHeight', { value: 5000, configurable: true });
  Element.prototype.getBoundingClientRect = () => ({ left: 320, right: 368, top: 700, bottom: 748, width: 48, height: 48 }) as DOMRect;
  return () => vi.useRealTimers();
});
const montrer = () => {
  renderScreen(<SiteInfoProvider value={info}><WhatsAppButton /></SiteInfoProvider>);
  attendre();
};

describe('bouton WhatsApp flottant', () => {
  it('visible à l’arrêt, effacé dès que l’on descend sur téléphone, de retour quand on remonte ou en fin de page', () => {
    montrer();
    expect(bouton()!.dataset.free).toBe('true');
    defiler(400);
    expect(bouton()!.dataset.free).toBe('false');
    attendre();
    expect(bouton()!.dataset.free).toBe('false');
    defiler(300);
    attendre();
    expect(bouton()!.dataset.free).toBe('true');
    defiler(5000 - window.innerHeight);
    attendre();
    expect(bouton()!.dataset.free).toBe('true');
  });

  it('grand écran : revient à l’arrêt, même en descendant', () => {
    narrow = false;
    montrer();
    defiler(400);
    attendre();
    expect(bouton()!.dataset.free).toBe('true');
  });

  it('jamais posé sur une commande, un choix ou une barre fixe ; un simple texte ne l’efface pas', () => {
    for (const [html, libre] of [['<button>Comparer</button>', false], ['<label>Pas concerné</label>', false], ['<a href="/x"><span>Annonce</span></a>', false], ['<div data-bottom-bar="always"><p>Barre</p></div>', false], ['<p>Texte</p>', true]] as const) {
      const box = document.createElement('div');
      box.innerHTML = html;
      under = [box.firstElementChild!.firstElementChild ?? box.firstElementChild!];
      montrer();
      expect(bouton()!.dataset.free, html).toBe(String(libre));
      document.body.innerHTML = '';
    }
  });

  it('effacé pendant une saisie', () => {
    montrer();
    const champ = document.body.appendChild(document.createElement('input'));
    act(() => champ.focus());
    attendre();
    expect(bouton()!.dataset.free).toBe('false');
    act(() => champ.blur());
    attendre();
    expect(bouton()!.dataset.free).toBe('true');
  });

  it('absent d’un parcours', () => {
    page.value = '/mon-projet';
    montrer();
    expect(bouton()).toBeNull();
  });
});
