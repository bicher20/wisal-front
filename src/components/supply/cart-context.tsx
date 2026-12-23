'use client';

import { toast } from '@heroui/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { ct } from '@/lib/content/current';
import { useHydrated, useMe } from '@/lib/session';
import { getCartToken, setCartToken, supplyFetch } from '@/lib/supply/client';
import type { Cart } from '@/lib/supply/types';

type CartCtx = {
  cart: Cart | undefined;
  loading: boolean;
  open: boolean;
  setOpen: (v: boolean) => void;
  /** Quantité finale de la ligne (0 = retirer). */
  setQty: (variantId: string, qty: number, opts?: { openDrawer?: boolean; label?: string }) => Promise<void>;
  pending: boolean;
};

const Ctx = createContext<CartCtx | null>(null);
export const CART_KEY = ['supply-cart'] as const;
const MERGE_REFUSED = new Set([400, 404, 410]);
const MERGE_RETRY = 30_000;

/**
 * Panier Supply : visiteur (jeton local) ou compte. À la connexion, le panier visiteur est fusionné
 * dans celui du compte puis le jeton local est oublié. En cas de panne, le jeton est gardé et la fusion réessayée (A05-4).
 */
export function CartProvider({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const { data: me, isPending: mePending } = useMe();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const merging = useRef(false);
  const warned = useRef(false);
  const ready = hydrated && !mePending;

  const q = useQuery({
    queryKey: [...CART_KEY, me?.id ?? 'guest'],
    enabled: ready,
    queryFn: async () => {
      const token = getCartToken();
      if (me && token && !merging.current) {
        merging.current = true;
        try {
          const merged = await supplyFetch<Cart>('/api/supply/cart/merge', { body: { token } });
          setCartToken(null);
          return merged;
        } catch (e) {
          // Panier refusé pour de bon (expiré, déjà fusionné) : inutile d'insister. Sinon, panne passagère : ne rien perdre
          if (e instanceof ApiError && MERGE_REFUSED.has(e.status)) setCartToken(null);
          else if (!warned.current) {
            warned.current = true;
            toast.warning(ct('site.fournitures.panier_visiteur_en_attente', 'Les articles choisis avant votre connexion ne sont pas encore dans ce panier. Ils sont gardés : nouvel essai automatique dans un instant.'));
          }
        } finally {
          merging.current = false;
        }
      }
      if (!me && !token) return { items: [], count: 0, subtotalCents: 0, freeShippingThresholdCents: 0, remainingForFreeShippingCents: 0 } satisfies Cart;
      return supplyFetch<Cart>('/api/supply/cart');
    },
    refetchInterval: () => (me && getCartToken() ? MERGE_RETRY : false),
  });

  const m = useMutation({
    mutationFn: (v: { variantId: string; qty: number }) => supplyFetch<Cart>('/api/supply/cart/items', { body: v }),
    onSuccess: (c) => {
      if (c.cartToken) setCartToken(c.cartToken);
      qc.setQueryData([...CART_KEY, me?.id ?? 'guest'], c);
    },
  });

  const setQty = useCallback<CartCtx['setQty']>(
    async (variantId, qty, opts) => {
      try {
        await m.mutateAsync({ variantId, qty });
        if (opts?.openDrawer) setOpen(true);
        else if (opts?.label) toast.success(opts.label);
      } catch (e) {
        toast.danger(errorMessage(e));
      }
    },
    [m],
  );

  const value = useMemo<CartCtx>(() => ({ cart: q.data, loading: !ready || q.isPending, open, setOpen, setQty, pending: m.isPending }), [q.data, q.isPending, ready, open, setQty, m.isPending]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart(): CartCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCart hors de CartProvider');
  return c;
}
