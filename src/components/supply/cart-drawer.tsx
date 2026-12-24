"use client";

import { dictRecord } from '@/lib/content/current';
import { useDictionary } from '@/lib/content/use-dictionary';

import { Button, Drawer } from "@heroui/react";
import {
  Minus,
  Plus,
  ShoppingCart,
  Trash,
  Truck,
} from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { CardImage } from "@/components/ui/card-image";
import { PHOTO_ABSENTE } from "@/components/ui/photo-absente";
import { formatMad } from "@/lib/supply/format";
import type { CartLine } from "@/lib/supply/types";
import { useCart } from "./cart-context";

// @dictionnaire option.problemes_panier
const PROBLEM: Record<NonNullable<CartLine["problem"]>, string> = dictRecord('option.problemes_panier', {
  unavailable: "Produit plus disponible : retirez-le pour commander.",
  out_of_stock: "Rupture de stock : retirez-le pour commander.",
  insufficient_stock: "Stock insuffisant pour cette quantité.",
});

/** Bouton panier (avec nombre d'articles) : ouvre le tiroir. */
export function CartButton() {
  const { t: tf } = useDictionary();
  const { cart, setOpen } = useCart();
  const n = cart?.count ?? 0;
  return (
    <Button variant="outline" onPress={() => setOpen(true)} className="h-11 bg-card font-semibold">
      {/* Nom accessible = texte visible + nombre d'articles (axe : label-content-name-mismatch) */}
      <ShoppingCart size={20} aria-hidden />{' ' + tf('site.fournitures.panier', 'Panier')}{n > 0 && (
        <span aria-hidden className="rounded-full bg-brand px-1.5 text-xs font-bold text-white">
          {n}
        </span>
      )}
      <span className="sr-only">{' ' + (n ? (n > 1 ? tf('site.fournitures.panier_lecteur_n', '({n} articles)', { n: n }) : tf('site.fournitures.panier_lecteur_1', '({n} article)', { n: n })) : tf('site.fournitures.panier_lecteur_vide', '(vide)'))}</span>
    </Button>
  );
}

export function QtyStepper({
  value,
  max,
  onChange,
  disabled,
  label,
}: {
  value: number;
  max: number;
  onChange: (n: number) => void;
  disabled?: boolean;
  label: string;
}) {
  const { t: tf } = useDictionary();
  return (
    <div
      className="inline-flex h-10 items-center rounded-xl border border-line-strong bg-card"
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        className="flex h-full w-10 items-center justify-center text-ink disabled:opacity-40"
        onClick={() => onChange(value - 1)}
        disabled={disabled || value <= 1}
        aria-label={tf('site.fournitures.diminuer_la_quantite', 'Diminuer la quantité')}
      >
        <Minus size={16} aria-hidden />
      </button>
      <span
        className="min-w-8 text-center text-sm font-semibold tabular-nums"
        aria-live="polite"
      >
        {value}
      </span>
      <button
        type="button"
        className="flex h-full w-10 items-center justify-center text-ink disabled:opacity-40"
        onClick={() => onChange(value + 1)}
        disabled={disabled || value >= max}
        aria-label={tf('site.fournitures.augmenter_la_quantite', 'Augmenter la quantité')}
      >
        <Plus size={16} aria-hidden />
      </button>
    </div>
  );
}

export function CartLines({ compact = false }: { compact?: boolean }) {
  const { t: tf } = useDictionary();
  const { cart, setQty, pending } = useCart();
  if (!cart?.items.length) return null;
  return (
    <ul className="divide-y divide-line">
      {cart.items.map((l) => (
        <li key={l.variantId} className="flex gap-3 py-3">
          <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-page">
            {l.image ? (
              <CardImage
                src={l.image}
                alt=""
                fill
                sizes="64px"
                className="object-cover"
                fallback={PHOTO_ABSENTE}
              />
            ) : (
              PHOTO_ABSENTE
            )}
          </div>
          <div className="min-w-0 flex-1">
            <Link
              href={`/supply/${l.slug}`}
              className="line-clamp-2 text-sm font-semibold text-ink hover:text-brand"
            >
              {l.productName}
            </Link>
            <p className="text-xs text-subtle">
              {l.variantLabel}{' ' + tf('site.fournitures.ref', '· Réf.') + ' '}{l.sku}
            </p>
            {l.problem && (
              <p className="mt-1 text-xs font-semibold text-danger">
                {PROBLEM[l.problem]}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              {l.problem === "unavailable" || l.problem === "out_of_stock" ? (
                <span />
              ) : (
                <QtyStepper
                  value={l.qty}
                  max={Math.max(l.maxQty, 1)}
                  disabled={pending}
                  onChange={(n) => void setQty(l.variantId, n)}
                  label={tf('site.fournitures.quantite_de_productname', 'Quantité de {productName}', { productName: l.productName })}
                />
              )}
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold tabular-nums text-ink">
                  {formatMad(l.lineTotalCents)}
                </span>
                <button
                  type="button"
                  onClick={() => void setQty(l.variantId, 0)}
                  disabled={pending}
                  className="flex size-9 items-center justify-center rounded-lg text-subtle hover:bg-page hover:text-danger"
                  aria-label={tf('site.fournitures.retirer_productname', 'Retirer {productName}', { productName: l.productName })}
                >
                  <Trash size={18} aria-hidden />
                </button>
              </div>
            </div>
            {!compact && l.qty > 1 && (
              <p className="mt-1 text-xs text-subtle">
                {formatMad(l.unitPriceCents)}{' ' + tf('site.fournitures.l_unite', 'l’unité')}</p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function FreeShippingHint() {
  const { t: tf } = useDictionary();
  const { cart } = useCart();
  if (!cart?.items.length || !cart.freeShippingThresholdCents) return null;
  const left = cart.remainingForFreeShippingCents;
  const pct = Math.min(
    100,
    Math.round((cart.subtotalCents / cart.freeShippingThresholdCents) * 100),
  );
  return (
    <div className="rounded-xl bg-page p-3 text-sm">
      <p className="flex items-center gap-2 text-ink">
        <Truck size={18} aria-hidden className="text-brand" />
        {left > 0 ? (
          <>
            {tf('site.fournitures.plus_que', 'Plus que') + ' '}<strong>{formatMad(left)}</strong>{' ' + tf('site.fournitures.pour_la_livraison_offerte', 'pour la livraison offerte')}</>
        ) : (
          <strong>{tf('site.fournitures.livraison_offerte', 'Livraison offerte')}</strong>
        )}
      </p>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"
        aria-hidden
      >
        <div
          className="h-full rounded-full bg-ok"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/** Tiroir du panier (droite sur ordinateur, bas sur mobile géré par la largeur). */
export function CartDrawer() {
  const { t: tf } = useDictionary();
  const { cart, open, setOpen } = useCart();
  const hasBlocking = !!cart?.items.some((i) => i.problem);
  return (
    <Drawer.Backdrop isOpen={open} onOpenChange={setOpen}>
      <Drawer.Content placement="right">
        <Drawer.Dialog className="flex h-dvh w-full max-w-md flex-col">
          <Drawer.CloseTrigger aria-label={tf('site.fournitures.fermer_le_panier', 'Fermer le panier')} />
          <Drawer.Header>
            <Drawer.Heading>
              {tf('site.fournitures.panier', 'Panier')}{cart?.count ? ` (${cart.count})` : ""}
            </Drawer.Heading>
          </Drawer.Header>
          <Drawer.Body className="flex-1 overflow-y-auto">
            {cart?.items.length ? (
              <div className="flex flex-col gap-3">
                <FreeShippingHint />
                <CartLines compact />
              </div>
            ) : (
              <div className="py-10 text-center">
                <p className="font-semibold text-ink">{tf('site.fournitures.votre_panier_est_vide', 'Votre panier est vide.')}</p>
                <p className="mt-1 text-sm text-subtle">
                  {tf('site.fournitures.ajoutez_des_consommables_depuis_le', 'Ajoutez des consommables depuis le catalogue.')}</p>
              </div>
            )}
          </Drawer.Body>
          {!!cart?.items.length && (
            <Drawer.Footer className="flex-col items-stretch gap-3 border-t border-line">
              <div className="flex items-center justify-between text-base">
                <span className="text-subtle">{tf('site.fournitures.sous_total', 'Sous-total')}</span>
                <strong className="tabular-nums text-ink">
                  {formatMad(cart.subtotalCents)}
                </strong>
              </div>
              <p className="text-xs text-subtle">
                {tf('site.fournitures.livraison_et_code_promo_calcules_a_l', 'Livraison et code promo calculés à l’étape suivante.')}</p>
              <Link
                href="/supply/panier"
                onClick={() => setOpen(false)}
                aria-disabled={hasBlocking}
                className={`flex h-12 items-center justify-center rounded-full bg-brand font-semibold text-white ${hasBlocking ? "pointer-events-none opacity-50" : ""}`}
              >
                {tf('site.fournitures.commander', 'Commander')}</Link>
            </Drawer.Footer>
          )}
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  );
}
