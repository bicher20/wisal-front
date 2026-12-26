// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import type { SupplyMeta } from '@/lib/supply/types';
import { CartProvider } from './cart-context';
import { Checkout } from './checkout';

const push = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }), usePathname: () => '/supply/panier', useSearchParams: () => new URLSearchParams() }));
const META = { categories: [], brands: [], seller: { name: 'Wisal', legalMentions: '' }, shipping: { freeThresholdCents: 0, defaultFeeCents: null, cities: [{ city: 'Rabat', feeCents: 0 }, { city: 'Salé', feeCents: 0 }] }, paymentMethods: { cod: true, cmi: false }, quoteValidityDays: 30 } as SupplyMeta;
const item = { variantId: 'v1', productId: 'p1', productSlug: 'gants', slug: 'gants', productName: 'Gants', name: 'Gants', variantLabel: 'M', sku: 'G-M', image: null, qty: 1, unitPriceCents: 1000, lineTotalCents: 1000, stock: 9, available: 9, problem: null };
const totals = { subtotalCents: 1000, discountCents: 0, shippingCents: 0, totalCents: 1000, promoCode: null, blockingItems: [] };
const PLACE = '/api/supply/checkout';

const FULL = { items: [item], count: 1, subtotalCents: 1000, freeShippingThresholdCents: 0, remainingForFreeShippingCents: 0 };
function open(reply: Parameters<typeof fakeApi>[0][string], cart: () => object = () => FULL) {
  const api = fakeApi({
    'GET /api/auth/me': { body: ME },
    'GET /api/supply/cart': () => ({ body: cart() }),
    'POST /api/supply/checkout/totals': { body: totals },
    [`POST ${PLACE}`]: reply,
  });
  renderScreen(<CartProvider><Checkout meta={META} /></CartProvider>);
  return api;
}
async function fill() {
  fireEvent.change(await screen.findByLabelText(/^Adresse/), { target: { value: '1 rue des Orangers' } });
  fireEvent.click(screen.getByRole('button', { name: /Ville/ }));
  fireEvent.click(await screen.findByRole('option', { name: /Rabat/ }));
  fireEvent.click(screen.getByRole('checkbox', { name: /conditions générales de vente/ }));
  return screen.getByRole('button', { name: 'Valider la commande' }).closest('form')!;
}

beforeEach(() => {
  setupScreen();
  push.mockClear();
});

describe('Refus de la commande', () => {
  const refused = (field: string, message: string) => ({ status: 400, body: { code: 'VALIDATION_ERROR', message: 'Certains champs sont incorrects.', details: [{ path: [field], message }] } });

  it('la personne est amenée au premier champ refusé', async () => {
    open(refused('phone', 'Numéro marocain invalide.'));
    const form = await fill();
    fireEvent.submit(form);
    expect(await screen.findByText('Numéro marocain invalide.')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText(/^Téléphone/));
  });

  it('ville refusée : focus sur la liste, et en choisir une autre lève l’erreur, sans quoi le navigateur bloquerait l’envoi', async () => {
    open(refused('city', 'Pas de livraison dans cette ville.'));
    const form = await fill();
    fireEvent.submit(form);
    expect(await screen.findByText('Pas de livraison dans cette ville.')).toBeTruthy();
    const list = screen.getByRole('button', { name: /Ville/ });
    expect(document.activeElement).toBe(list);
    fireEvent.click(list);
    fireEvent.click(await screen.findByRole('option', { name: /Salé/ }));
    await waitFor(() => expect(screen.queryByText('Pas de livraison dans cette ville.')).toBeNull());
    expect((form as HTMLFormElement).checkValidity()).toBe(true);
  });
});

describe('Produit sans photo', () => {
  it('visuel neutre du site au panier, pas un carré vide', async () => {
    open({ status: 500 });
    await screen.findByLabelText(/^Adresse/);
    expect(document.querySelectorAll('li [data-photo-absente]')).toHaveLength(1);
  });
});

describe('Commander (double clic)', () => {
  it('deux envois du formulaire coup sur coup : une seule commande', async () => {
    const api = open({ status: 201, body: { order: { code: 'S-ABCDEFGHJK' }, payment: null } });
    const form = await fill();
    // Les deux événements dans le même instant, avant que React n'affiche le bouton occupé
    const submit = () => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    submit();
    submit();
    await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
    expect(api.of('POST', PLACE)).toHaveLength(1);
  });

  it('commande refusée : un nouvel essai reste possible', async () => {
    let first = true;
    const api = open(() => {
      const failed = first;
      first = false;
      return failed ? { status: 503, body: { code: 'ERROR', message: 'Panne' } } : { status: 201, body: { order: { code: 'S-ABCDEFGHJK' }, payment: null } };
    });
    const form = await fill();
    fireEvent.submit(form);
    await waitFor(() => expect(api.of('POST', PLACE)).toHaveLength(1));
    await waitFor(() => {
      fireEvent.submit(form);
      expect(api.of('POST', PLACE)).toHaveLength(2);
    });
    await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
  });
});

describe('Réponse perdue (E11)', () => {
  const lost = () => Promise.reject(new TypeError('Failed to fetch'));

  it('commande enregistrée, panier vidé : dit que la commande existe sans doute, pas « Votre panier est vide »', async () => {
    let cart: object = FULL;
    open(() => {
      cart = { ...FULL, items: [], count: 0, subtotalCents: 0 };
      return lost();
    }, () => cart);
    fireEvent.submit(await fill());
    const message = (await screen.findByText('Votre commande est probablement enregistrée')).closest('[role="alert"]')!;
    expect(document.activeElement).toBe(message);
    expect(screen.getByRole('link', { name: 'Voir mes commandes' }).getAttribute('href')).toBe('/espace/commandes');
    expect(screen.queryByText('Votre panier est vide.')).toBeNull();
  });

  it('panier toujours plein : prévenue que la commande existe peut-être, la personne réessaie et arrive sur sa commande', async () => {
    let first = true;
    const api = open(() => {
      if (!first) return { status: 201, body: { order: { code: 'S-ABCDEFGHJK' }, payment: null } };
      first = false;
      return lost();
    });
    const form = await fill();
    fireEvent.submit(form);
    expect((await screen.findByText(/votre commande est peut-être déjà enregistrée/)).getAttribute('role')).toBe('alert');
    fireEvent.submit(form);
    await waitFor(() => expect(push).toHaveBeenCalledWith('/supply/commande/S-ABCDEFGHJK?confirmee=1'));
    expect(api.of('POST', PLACE)).toHaveLength(2);
  });

  it('réponse perdue, puis refus venu du panier : la première commande n’existe pas, le doute disparaît', async () => {
    let first = true;
    const api = open(() => {
      if (!first) return { status: 409, body: { code: 'OUT_OF_STOCK', message: 'Stock insuffisant.' } };
      first = false;
      return lost();
    });
    const form = await fill();
    fireEvent.submit(form);
    await screen.findByText(/peut-être déjà enregistrée/);
    fireEvent.submit(form);
    await waitFor(() => expect(api.of('POST', PLACE)).toHaveLength(2));
    await new Promise((ok) => setTimeout(ok, 100)); // envoi fini : pendant l'envoi, l'avertissement est masqué de toute façon
    expect(screen.queryByText(/peut-être déjà enregistrée/)).toBeNull();
  });

  it('refus de l’API : rien n’est enregistré, aucun doute affiché', async () => {
    const api = open({ status: 409, body: { code: 'OUT_OF_STOCK', message: 'Stock insuffisant.' } });
    fireEvent.submit(await fill());
    await waitFor(() => expect(api.of('GET', '/api/supply/cart').length).toBeGreaterThan(1));
    expect(screen.queryByText(/peut-être déjà enregistrée/)).toBeNull();
  });
});
