'use client';

import { Button, toast } from '@heroui/react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { useQuery } from '@tanstack/react-query';
import { CardImage } from '@/components/ui/card-image';
import { PHOTO_ABSENTE } from '@/components/ui/photo-absente';
import Link from 'next/link';
import { StaleNotice } from '@/components/stale-notice';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { downloadQuote } from '@/components/supply/quote';
import { errorMessage } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import { supplyFetch } from '@/lib/supply/client';
import { formatMad, isRefundDue, ORDER_STATUS_LABEL as ORDER_STATUS_LABEL_DEFAULT, PAYMENT_STATE_LABEL as PAYMENT_STATE_LABEL_DEFAULT } from '@/lib/supply/format';
import type { MyOrder, SupplyCard } from '@/lib/supply/types';
import { useDictionary } from '@/lib/content/use-dictionary';

type Quote = { id: string; number: string; subtotalCents: number; validUntil: string; createdAt: string };

const STATUS_TONE: Record<MyOrder['status'], string> = {
  pending: 'bg-page text-ink',
  confirmed: 'bg-brand-soft text-brand-ink',
  shipped: 'bg-brand-soft text-brand-ink',
  delivered: 'bg-ok-soft text-ok',
  cancelled: 'bg-page text-subtle',
};

/** Mes commandes Supply, ma liste d'envies et mes devis. */
export default function MyOrdersPage() {
  const { t: tf } = useDictionary();
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const PAYMENT_STATE_LABEL = dictionary.record('statut.paiement', PAYMENT_STATE_LABEL_DEFAULT);
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const ORDER_STATUS_LABEL = dictionary.record('statut.commande', ORDER_STATUS_LABEL_DEFAULT);
  const orders = useQuery({ queryKey: ['supply-my-orders'], queryFn: () => supplyFetch<{ items: MyOrder[] }>('/api/supply/orders') });
  const wishes = useQuery({ queryKey: ['supply-wishlist'], queryFn: () => supplyFetch<{ items: SupplyCard[] }>('/api/supply/wishlist') });
  const quotes = useQuery({ queryKey: ['supply-quotes'], queryFn: () => supplyFetch<{ items: Quote[] }>('/api/supply/quotes') });

  return (
    <>
      <PageTitle title={tf('espace.commandes.commandes', 'Commandes')} subtitle={tf('espace.commandes.vos_achats_de_fournitures_votre_liste_d', 'Vos achats de fournitures, votre liste d’envies et vos devis.')} action={<Link href="/supply" className="rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white">{tf('espace.commandes.boutique_supply', 'Voir les fournitures')}</Link>} />
      <section aria-labelledby="cmd" className="flex flex-col gap-3">
        <h2 id="cmd" className="sr-only">{tf('espace.commandes.mes_commandes', 'Mes commandes')}</h2>
        <StaleNotice query={orders} />
        {orders.isPending ? (
          <div className="h-40 animate-pulse rounded-[var(--radius)] bg-card" />
        ) : !orders.data ? (
          <p role="alert" className="text-sm text-danger">{tf('espace.commandes.impossible_de_charger_vos_commandes', 'Impossible de charger vos commandes.')}</p>
        ) : orders.data.items.length ? (
          <ul className="flex flex-col gap-2">
            {orders.data.items.map((o) => (
              <li key={o.code}>
                <Link href={`/supply/commande/${o.code}`} className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius)] shadow-card bg-card p-4 hover:shadow-raised">
                  <div>
                    <p className="font-semibold text-ink">{o.code}</p>
                    <p className="text-sm text-subtle">{formatDate(o.createdAt)} · {o.itemsCount}{' '}{o.itemsCount > 1 ? tf('espace.commandes.article_pluriel', 'articles') : tf('espace.commandes.article', 'article')} · {o.paymentMethod === 'cod' ? tf('espace.commandes.a_la_livraison', 'à la livraison') : tf('espace.commandes.par_carte', 'par carte')}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`rounded-full px-2.5 py-1 text-sm font-semibold ${STATUS_TONE[o.status]}`}>{ORDER_STATUS_LABEL[o.status]}</span>
                    {o.paymentMethod === 'cmi' && o.status !== 'cancelled' && o.paymentState !== 'paid' && <span className="text-sm font-semibold text-danger">{PAYMENT_STATE_LABEL[o.paymentState]}</span>}
                    {o.status === 'cancelled' && (isRefundDue(o) || o.paymentState === 'refunded') && <span className="text-sm font-semibold text-subtle">{isRefundDue(o) ? tf('site.fournitures.remboursement_en_cours', 'Remboursement en cours') : PAYMENT_STATE_LABEL.refunded}</span>}
                    <span className="font-semibold tabular-nums text-ink">{formatMad(o.totalCents)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title={tf('espace.commandes.aucune_commande', 'Aucune commande')} text={tf('espace.commandes.vos_commandes_de_consommables', 'Vos commandes de consommables apparaîtront ici, avec leur suivi et leur reçu.')} />
        )}
      </section>

      <section aria-labelledby="envies" className="mt-10">
        <h2 id="envies" className="mb-3 text-lg font-bold text-brand-ink">{tf('espace.commandes.liste_d_envies', 'Liste d’envies')}</h2>
        {wishes.data?.items.length ? (
          <ul className="grid gap-2 sm:grid-cols-2">
            {wishes.data.items.map((p) => (
              <li key={p.id}>
                <Link href={`/supply/${p.slug}`} className="flex items-center gap-3 rounded-[var(--radius)] shadow-card bg-card p-3 hover:shadow-raised">
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-page">{p.image ? <CardImage src={p.image.small} alt="" fill sizes="56px" className="object-cover" fallback={PHOTO_ABSENTE} /> : PHOTO_ABSENTE}</div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{p.name}</p>
                    <p className="text-sm text-subtle">{p.priceFromCents !== null ? formatMad(p.priceFromCents) : '—'}{p.inStock ? '' : tf('espace.commandes.rupture', ' · rupture')}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-subtle">{wishes.isPending ? tf('espace.commandes.chargement', 'Chargement…') : tf('espace.commandes.aucun_produit_pour_l_instant_touchez', 'Aucun produit pour l’instant : touchez « Ajouter à ma liste d’envies » sur une fiche produit.')}</p>
        )}
      </section>

      <section aria-labelledby="devis" className="mt-10">
        <h2 id="devis" className="mb-3 text-lg font-bold text-brand-ink">{tf('espace.commandes.devis', 'Devis')}</h2>
        {quotes.data?.items.length ? (
          <ul className="divide-y divide-line rounded-[var(--radius)] shadow-card bg-card">
            {quotes.data.items.map((q) => (
              <li key={q.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
                <div>
                  <p className="font-semibold text-ink">{q.number}</p>
                  <p className="text-sm text-subtle">{formatMad(q.subtotalCents)}{' ' + tf('espace.commandes.valable_jusqu_au', '· valable jusqu’au') + ' '}{formatDate(q.validUntil)}</p>
                </div>
                <Button variant="outline" size="sm" onPress={() => downloadQuote(q.id, q.number).catch((e) => toast.danger(errorMessage(e)))}>
                  <DownloadSimple size={16} aria-hidden />{' ' + tf('espace.commandes.pdf', 'PDF')}</Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-subtle">{quotes.isPending ? tf('espace.commandes.chargement', 'Chargement…') : tf('espace.commandes.generez_un_devis_pdf_depuis_votre_panier', 'Générez un devis PDF depuis votre panier de fournitures.')}</p>
        )}
      </section>
    </>
  );
}
