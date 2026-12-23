// @vitest-environment jsdom
import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { getCartToken, setCartToken } from '@/lib/supply/client';
import { CART_KEY, CartProvider, useCart } from './cart-context';

const warning = vi.hoisted(() => vi.fn());
vi.mock('@heroui/react', async (original) => {
  const mod = await original<typeof import('@heroui/react')>();
  return { ...mod, toast: Object.assign(vi.fn(), { warning, danger: vi.fn(), success: vi.fn() }) };
});
const TOKEN = 'a'.repeat(40);
const cart = (count: number) => ({ items: [], count, subtotalCents: 0, freeShippingThresholdCents: 0, remainingForFreeShippingCents: 0 });
const Count = () => <output>{useCart().cart?.count ?? '…'}</output>;
const open = () => renderScreen(<CartProvider><Count /></CartProvider>);
const shows = (n: string) => waitFor(() => expect(screen.getByRole('status').textContent).toBe(n));

beforeEach(() => {
  setupScreen();
  warning.mockClear();
  setCartToken(TOKEN);
});

describe('Panier du visiteur à la connexion (A05-4)', () => {
  it('panne passagère : jeton gardé, avertissement, et le prochain essai fusionne', async () => {
    let down = true;
    const api = fakeApi({
      'GET /api/auth/me': { body: ME },
      'POST /api/supply/cart/merge': () => (down ? { status: 503, body: { code: 'ERROR', message: 'Panne' } } : { body: cart(3) }),
      'GET /api/supply/cart': { body: cart(0) },
    });
    const { client } = open();
    await shows('0');
    expect(getCartToken()).toBe(TOKEN);
    expect(warning).toHaveBeenCalledTimes(1);
    down = false;
    await client.invalidateQueries({ queryKey: CART_KEY });
    await shows('3');
    expect(getCartToken()).toBeNull();
    expect(api.of('POST', '/api/supply/cart/merge').map((c) => c.body)).toEqual([{ token: TOKEN }, { token: TOKEN }]);
  });

  it.each([400, 404, 410])('refus définitif (%i) : jeton oublié, sans avertissement', async (status) => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, 'POST /api/supply/cart/merge': { status, body: { code: 'NON', message: 'Non' } }, 'GET /api/supply/cart': { body: cart(1) } });
    open();
    await shows('1');
    expect(getCartToken()).toBeNull();
    expect(warning).not.toHaveBeenCalled();
  });
});
