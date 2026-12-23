'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, toast } from '@heroui/react';
import { Heart, ShoppingCart } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { errorMessage } from '@/lib/auth';
import { loginHref, useMe } from '@/lib/session';
import { supplyFetch } from '@/lib/supply/client';
import { formatMad, unitFor } from '@/lib/supply/format';
import type { SupplyProduct } from '@/lib/supply/types';
import { useCart } from './cart-context';
import { QtyStepper } from './cart-drawer';
import { onRadioKeys } from '@/lib/radio-keys';

/** Informations propres au visiteur connecté (liste d'envies, droit de laisser un avis), jamais mises en cache côté serveur. */
export function useViewerProduct(slug: string) {
  const { data: me } = useMe();
  return useQuery({
    queryKey: ['supply-product-viewer', slug, me?.id],
    enabled: !!me,
    queryFn: () => supplyFetch<Pick<SupplyProduct, 'wished' | 'canReview'>>(`/api/supply/products/${encodeURIComponent(slug)}`),
  });
}

/** Choix de la déclinaison, prix dégressifs, quantité, ajout au panier. */
export function BuyBox({ product }: { product: SupplyProduct }) {
  const { t: tf } = useDictionary();
  const { setQty: setCartQty, cart, pending } = useCart();
  const firstAvailable = product.variants.find((v) => v.inStock) ?? product.variants[0];
  const [variantId, setVariantId] = useState(firstAvailable?.id);
  const [qty, setQty] = useState(1);
  const v = product.variants.find((x) => x.id === variantId);
  if (!v) return <p className="rounded-xl bg-page p-4 text-sm text-subtle">{tf('site.fournitures.ce_produit_n_est_pas_encore_disponible_a', 'Ce produit n’est pas encore disponible à la commande.')}</p>;
  const inCart = cart?.items.find((i) => i.variantId === v.id)?.qty ?? 0;
  const unit = unitFor(v, qty + inCart);
  const max = v.lowStock ?? 999;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-display text-3xl font-bold tabular-nums text-ink">{formatMad(unit)}</span>
          {v.compareAtCents && v.compareAtCents > v.priceCents && <s className="text-base tabular-nums text-subtle-2">{formatMad(v.compareAtCents)}</s>}
          {product.flash && <span className="rounded-full bg-navy px-2 py-0.5 text-xs font-semibold text-white">{tf('site.fournitures.vente_flash', 'Vente flash −')}{product.flash.percent} %</span>}
        </p>
        <p className="text-xs text-subtle">{tf('site.fournitures.prix_ttc_l_unite', 'Prix TTC l’unité')}{unit < v.priceCents ? tf('site.fournitures.pour_v_unites', ' pour {quantite} unités', { quantite: qty + inCart }) : ''}</p>
      </div>

      {product.variants.length > 1 && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-ink">{tf('site.fournitures.declinaison', 'Déclinaison')}</legend>
          <div role="radiogroup" onKeyDown={onRadioKeys} aria-label={tf('site.fournitures.declinaison', 'Déclinaison')} className="flex flex-wrap gap-2">
            {product.variants.map((x) => {
              const on = x.id === variantId;
              return (
                <button
                  key={x.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  tabIndex={on ? 0 : -1}
                  onClick={() => {
                    setVariantId(x.id);
                    setQty(1);
                  }}
                  className={`min-h-11 rounded-xl border px-3 py-2 text-left text-sm transition-colors ${on ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line bg-card text-ink hover:border-line-strong'} ${x.inStock ? '' : 'opacity-60'}`}
                >
                  <span className="block font-semibold">{x.label}</span>
                  <span className="text-xs text-subtle">{x.inStock ? formatMad(x.priceCents) : tf('site.fournitures.rupture', 'Rupture')}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {v.tiers.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-semibold text-ink">{tf('site.fournitures.prix_par_quantite', 'Prix par quantité')}</p>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-line">
              <tr className={unit === v.priceCents ? 'font-semibold text-ink' : 'text-subtle'}>
                <td className="py-1.5">1 à {v.tiers[0]!.minQty - 1}</td>
                <td className="py-1.5 text-right tabular-nums">{formatMad(v.priceCents)}</td>
              </tr>
              {v.tiers.map((t, i) => {
                const next = v.tiers[i + 1];
                return (
                  <tr key={t.minQty} className={unit === t.unitPriceCents ? 'font-semibold text-ink' : 'text-subtle'}>
                    <td className="py-1.5">{next ? `${t.minQty} à ${next.minQty - 1}` : tf('site.fournitures.minqty_et_plus', '{minQty} et plus', { minQty: t.minQty })}</td>
                    <td className="py-1.5 text-right tabular-nums">
                      {formatMad(t.unitPriceCents)} <span className="text-xs text-ok">−{Math.round((1 - t.unitPriceCents / v.priceCents) * 100)} %</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-sm">
        {!v.inStock ? <span className="font-semibold text-danger">{tf('site.fournitures.rupture_de_stock', 'Rupture de stock')}</span> : v.lowStock ? <span className="font-semibold text-navy">{tf('site.fournitures.plus_que', 'Plus que') + ' '}{v.lowStock}{' ' + tf('site.fournitures.en_stock', 'en stock')}</span> : <span className="font-semibold text-ok">{tf('site.fournitures.en_stock_2', 'En stock')}</span>}
        <span className="text-subtle">{' ' + tf('site.fournitures.ref', '· Réf.') + ' '}{v.sku}</span>
      </p>

      {v.inStock && (
        <div className="flex flex-wrap items-center gap-3">
          <QtyStepper value={qty} max={Math.max(1, max - inCart)} onChange={setQty} label={tf('site.fournitures.quantite', 'Quantité')} />
          <Button
            isPending={pending}
            isDisabled={inCart >= max}
            onPress={async () => {
              await setCartQty(v.id, inCart + qty, { openDrawer: true });
              setQty(1);
            }}
            className="h-12 flex-1 bg-brand font-semibold text-white"
          >
            <ShoppingCart size={20} aria-hidden />{' ' + tf('site.fournitures.ajouter_au_panier', 'Ajouter au panier')}</Button>
        </div>
      )}
      {inCart > 0 && <p className="text-xs text-subtle">{tf('site.fournitures.deja', 'Déjà') + ' '}{inCart}{' ' + tf('site.fournitures.dans_votre_panier', 'dans votre panier.')}</p>}
      <WishButton product={product} />
    </div>
  );
}

function WishButton({ product }: { product: SupplyProduct }) {
  const { t: tf } = useDictionary();
  const { data: me } = useMe();
  const viewer = useViewerProduct(product.slug);
  const router = useRouter();
  const pathname = usePathname();
  const qc = useQueryClient();
  const wished = viewer.data?.wished ?? false;
  const m = useMutation({
    mutationFn: (on: boolean) => supplyFetch<{ wished: boolean }>(`/api/supply/wishlist/${product.id}`, { method: on ? 'POST' : 'DELETE' }),
    onSuccess: (r) => {
      qc.setQueryData(['supply-product-viewer', product.slug, me?.id], { ...viewer.data, wished: r.wished });
      void qc.invalidateQueries({ queryKey: ['supply-wishlist'] });
      toast.success(r.wished ? tf('site.fournitures.ajoute_a_votre_liste_d_envies', 'Ajouté à votre liste d’envies.') : tf('site.fournitures.retire_de_votre_liste_d_envies', 'Retiré de votre liste d’envies.'));
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  return (
    <button
      type="button"
      onClick={() => (me ? m.mutate(!wished) : router.push(loginHref(pathname)))}
      aria-pressed={wished}
      disabled={m.isPending}
      className="flex h-11 items-center gap-2 self-start rounded-xl px-2 text-sm font-semibold text-brand-ink hover:bg-page"
    >
      <Heart size={20} weight={wished ? 'fill' : 'regular'} aria-hidden /> {wished ? tf('site.fournitures.dans_ma_liste_d_envies', 'Dans ma liste d’envies') : tf('site.fournitures.ajouter_a_ma_liste_d_envies', 'Ajouter à ma liste d’envies')}
    </button>
  );
}
