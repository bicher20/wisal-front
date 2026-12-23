import { dictRecord } from '@/lib/content/current';
import type { OrderStatus, PaymentState } from './types';

const mad = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 12 345,50 MAD à partir de centimes (l'API ne manipule que des entiers). */
export function formatMad(cents: number): string {
  return `${mad.format(cents / 100).replace(/[\u202f\u00a0]/g, ' ')} MAD`;
}

// @dictionnaire statut.commande
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = dictRecord('statut.commande', {
  pending: 'En attente',
  confirmed: 'Confirmée',
  shipped: 'Expédiée',
  delivered: 'Livrée',
  cancelled: 'Annulée',
});

// @dictionnaire statut.paiement
export const PAYMENT_STATE_LABEL: Record<PaymentState, string> = dictRecord('statut.paiement', {
  unpaid: 'À payer',
  pending: 'Paiement en cours',
  paid: 'Payée',
  failed: 'Paiement refusé',
  refunded: 'Remboursée',
});

/**
 * Commande annulée après paiement, remboursement pas encore constaté : l'API laisse `paymentState` à `paid`, puis passe à
 * `refunded` quand l'équipe enregistre le remboursement. Elle ne donne au client ni date prévue ni étape intermédiaire.
 */
export const isRefundDue = (o: { status: OrderStatus; paymentState: PaymentState }) => o.status === 'cancelled' && o.paymentState === 'paid';

/** Prix unitaire applicable pour une quantité (paliers dégressifs). */
export function unitFor(variant: { priceCents: number; tiers: { minQty: number; unitPriceCents: number }[] }, qty: number): number {
  let best = variant.priceCents;
  for (const t of variant.tiers) if (qty >= t.minQty && t.unitPriceCents < best) best = t.unitPriceCents;
  return best;
}
