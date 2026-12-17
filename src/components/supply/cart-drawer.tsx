"use client";

import { Button, Drawer } from "@heroui/react";
import {
  Minus,
  Plus,
  ShoppingCart,
  Trash,
  Truck,
} from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import Link from "next/link";
import { formatMad } from "@/lib/supply/format";
import type { CartLine } from "@/lib/supply/types";
import { useCart } from "./cart-context";

const PROBLEM: Record<NonNullable<CartLine["problem"]>, string> = {
  unavailable: "Produit plus disponible : retirez-le pour commander.",
  out_of_stock: "Rupture de stock : retirez-le pour commander.",
  insufficient_stock: "Stock insuffisant pour cette quantité.",
};

/** Bouton panier (avec nombre d'articles) : ouvre le tiroir. */
export function CartButton() {
  const { cart, setOpen } = useCart();
  const n = cart?.count ?? 0;
  return (
    <Button
      variant="outline"
      onPress={() => setOpen(true)}
      className="h-11 bg-card font-semibold"
      aria-label={n ? `Panier, ${n} article${n > 1 ? "s" : ""}` : "Panier vide"}
    >
      <ShoppingCart size={20} aria-hidden /> Panier
      {n > 0 && (
        <span className="rounded-full bg-brand px-1.5 text-xs font-bold text-white">
          {n}
        </span>
      )}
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
        aria-label="Diminuer la quantité"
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
        aria-label="Augmenter la quantité"
      >
        <Plus size={16} aria-hidden />
      </button>
    </div>
  );
}

export function CartLines({ compact = false }: { compact?: boolean }) {
  const { cart, setQty, pending } = useCart();
  if (!cart?.items.length) return null;
  return (
    <ul className="divide-y divide-line">
      {cart.items.map((l) => (
        <li key={l.variantId} className="flex gap-3 py-3">
          <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-page">
            {l.image && (
              <Image
                src={l.image}
                alt=""
                fill
                sizes="64px"
                className="object-cover"
              />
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
              {l.variantLabel} · Réf. {l.sku}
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
                  label={`Quantité de ${l.productName}`}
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
                  aria-label={`Retirer ${l.productName}`}
                >
                  <Trash size={18} aria-hidden />
                </button>
              </div>
            </div>
            {!compact && l.qty > 1 && (
              <p className="mt-1 text-xs text-subtle">
                {formatMad(l.unitPriceCents)} l’unité
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function FreeShippingHint() {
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
            Plus que <strong>{formatMad(left)}</strong> pour la livraison
            offerte
          </>
        ) : (
          <strong>Livraison offerte</strong>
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
  const { cart, open, setOpen } = useCart();
  const hasBlocking = !!cart?.items.some((i) => i.problem);
  return (
    <Drawer.Backdrop isOpen={open} onOpenChange={setOpen}>
      <Drawer.Content placement="right">
        <Drawer.Dialog className="flex h-dvh w-full max-w-md flex-col">
          <Drawer.CloseTrigger aria-label="Fermer le panier" />
          <Drawer.Header>
            <Drawer.Heading>
              Panier{cart?.count ? ` (${cart.count})` : ""}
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
                <p className="font-semibold text-ink">Votre panier est vide.</p>
                <p className="mt-1 text-sm text-subtle">
                  Ajoutez des consommables depuis le catalogue.
                </p>
              </div>
            )}
          </Drawer.Body>
          {!!cart?.items.length && (
            <Drawer.Footer className="flex-col items-stretch gap-3 border-t border-line">
              <div className="flex items-center justify-between text-base">
                <span className="text-subtle">Sous-total</span>
                <strong className="tabular-nums text-ink">
                  {formatMad(cart.subtotalCents)}
                </strong>
              </div>
              <p className="text-xs text-subtle">
                Livraison et code promo calculés à l’étape suivante.
              </p>
              <Link
                href="/supply/panier"
                onClick={() => setOpen(false)}
                aria-disabled={hasBlocking}
                className={`flex h-12 items-center justify-center rounded-xl bg-brand font-semibold text-white ${hasBlocking ? "pointer-events-none opacity-50" : ""}`}
              >
                Commander
              </Link>
            </Drawer.Footer>
          )}
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  );
}
