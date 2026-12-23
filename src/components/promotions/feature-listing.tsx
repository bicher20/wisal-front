'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, toast } from '@heroui/react';
import { Star } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNow } from '@/lib/academy/use-now';
import { ApiError, clientFetch } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { submitPaymentForm, type PaymentStart } from '@/lib/payments';
import { onRadioKeys, radioTab } from '@/lib/radio-keys';

type Offer = { key: string; label: string; days: number; priceMad: number };
type Offers = { cardPayment: boolean; offers: Offer[] };
type PromotionOrder = { id: string; listingId: string; label: string; status: 'pending' | 'paid' | 'cancelled'; startsAt: string | null; endsAt: string | null; live: boolean };

const mad = (n: number) => `${new Intl.NumberFormat('fr-FR').format(n)} MAD`;

/** Formules et achats de l'utilisateur : une seule requête pour toute la liste « Mes annonces ». */
export function usePromotionData() {
  const offers = useQuery({ queryKey: ['promotion-offers'], queryFn: () => clientFetch<Offers>('/api/promotions/offers'), staleTime: 60_000 });
  const mine = useQuery({ queryKey: ['promotion-orders'], queryFn: () => clientFetch<{ items: PromotionOrder[] }>('/api/promotions/mine') });
  return { offers: offers.data, orders: mine.data?.items ?? [] };
}

/** Fin de la mise en avant payée en cours ou programmée d'une annonce (null s'il n'y en a pas). */
export function featuredUntil(listingId: string, orders: PromotionOrder[], now = Date.now()): string | null {
  const ends = orders.filter((o) => o.listingId === listingId && o.status === 'paid' && o.endsAt && new Date(o.endsAt).getTime() > now).map((o) => o.endsAt!);
  return ends.sort().at(-1) ?? null;
}

/**
 * « Mettre à la une » une annonce en ligne : choix d'une formule (durée, prix TTC fixés par l'équipe Wisal),
 * paiement par carte sur la page sécurisée du CMI. La mise en avant démarre à l'accord de la banque,
 * ou à la fin de la période déjà achetée. Encart séparé des résultats, marqué « Sponsorisée ».
 */
export function FeatureListing({
  listingId,
  offers,
  orders,
  defaultOpen = false,
}: {
  listingId: string;
  offers: Offers | undefined;
  orders: PromotionOrder[];
  /** Ouvert d'emblée (lien « ?promouvoir= » du rappel de fin de mise en avant). */
  defaultOpen?: boolean;
}) {
  const { t: tf } = useDictionary();
  const [open, setOpen] = useState(defaultOpen);
  const [choice, setChoice] = useState<string | null>(null);
  const now = useNow();
  const buy = useMutation({
    mutationFn: (offerKey: string) => clientFetch<PaymentStart>(`/api/promotions/listings/${listingId}/buy`, { body: { offerKey } }),
    onSuccess: (r) => submitPaymentForm(r.form),
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : tf('espace.mise_en_avant.paiement_impossible_reessayez', 'Paiement impossible. Réessayez.')),
  });
  const paid = orders.filter((o) => o.listingId === listingId && o.status === 'paid' && o.endsAt && new Date(o.endsAt).getTime() > now);
  const until = paid.reduce<string | null>((m, o) => (!m || (o.endsAt && o.endsAt > m) ? o.endsAt : m), null);
  const live = paid.some((o) => o.live);
  if (!offers?.cardPayment || !offers.offers.length) {
    return until ? <Status live={live} until={until} /> : null;
  }
  const selected = offers.offers.find((o) => o.key === choice) ?? null;
  return (
    <div className="flex w-full flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {until && <Status live={live} until={until} />}
        <Button size="sm" variant="ghost" aria-expanded={open} onPress={() => setOpen((v) => !v)}>
          <Star size={16} aria-hidden /> {until ? tf('espace.mise_en_avant.prolonger_la_mise_a_la_une', 'Prolonger la mise à la une') : tf('espace.mise_en_avant.mettre_a_la_une', 'Mettre à la une')}
        </Button>
      </div>
      {open && (
        <div className="rounded-xl border border-line bg-page p-3">
          <p className="text-sm text-subtle">{tf('espace.mise_en_avant.votre_annonce_apparait_dans_l_encart_a', 'Votre annonce apparaît dans l’encart « À la une » au-dessus des résultats correspondants, avec la mention « Sponsorisée ». Le classement des résultats ne change pas.')}</p>
          <div role="radiogroup" onKeyDown={onRadioKeys} aria-label={tf('espace.mise_en_avant.duree_de_la_mise_a_la_une', 'Durée de la mise à la une')} className="mt-3 grid gap-2 sm:grid-cols-2">
            {offers.offers.map((o, i) => {
              const on = choice === o.key;
              return (
                <button key={o.key} type="button" role="radio" aria-checked={on} tabIndex={radioTab(on, i, offers.offers.some((x) => x.key === choice))} onClick={() => setChoice(o.key)} className={`rounded-xl border p-3 text-left transition-colors ${on ? 'border-brand bg-brand-soft' : 'border-line bg-card hover:border-line-strong'}`}>
                  <span className="block font-semibold text-ink">{o.label}</span>
                  <span className="text-sm text-subtle">{mad(o.priceMad)}{' ' + tf('espace.mise_en_avant.ttc', 'TTC')}</span>
                </button>
              );
            })}
          </div>
          <Button className="mt-3 bg-brand font-semibold text-white" isDisabled={!selected} isPending={buy.isPending} onPress={() => selected && buy.mutate(selected.key)}>
            {selected ? tf('espace.mise_en_avant.payer_mad_par_carte', 'Payer {mad} par carte', { mad: mad(selected.priceMad) }) : tf('espace.mise_en_avant.choisissez_une_duree', 'Choisissez une durée')}
          </Button>
        </div>
      )}
    </div>
  );
}

function Status({ live, until }: { live: boolean; until: string }) {
  const { t: tf } = useDictionary();
  return <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-ink">{live ? tf('espace.mise_en_avant.a_la_une', 'À la une') : tf('espace.mise_en_avant.a_la_une_programmee', 'À la une programmée')}{' ' + tf('espace.mise_en_avant.jusqu_au', 'jusqu’au') + ' '}{formatDate(until)}</span>;
}
