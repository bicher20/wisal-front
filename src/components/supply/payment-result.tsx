'use client';

import { CheckCircle, Clock, XCircle } from '@phosphor-icons/react/dist/ssr';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { ApiError } from '@/lib/api';
import { useHydrated, useMe } from '@/lib/session';
import { recallOrderEmail, rememberOrderEmail, supplyFetch } from '@/lib/supply/client';
import { formatMad } from '@/lib/supply/format';
import type { PaymentStatus } from '@/lib/supply/types';

const REF = /^[A-Z0-9]{6,64}$/;
const POLL_MS = 2000;
const POLL_MAX = 20;

/**
 * Retour de la banque : le statut affiché est TOUJOURS celui lu dans l'API (enregistré par le rappel serveur signé du CMI),
 * jamais déduit de l'adresse de retour. Tant que le rappel n'est pas arrivé, la page interroge l'API quelques secondes.
 */
export function PaymentResult() {
  const sp = useSearchParams();
  const ref = (sp.get('ref') ?? '').toUpperCase();
  const hydrated = useHydrated();
  const { data: me, isPending: mePending } = useMe();
  const [email, setEmail] = useState<string | null>(() => (typeof window === 'undefined' || !ref ? null : recallOrderEmail(ref)));
  const [polls, setPolls] = useState(0);
  const valid = REF.test(ref);
  const q = useQuery({
    queryKey: ['payment-status', ref, me?.id, email],
    enabled: hydrated && !mePending && valid && (!!me || !!email),
    retry: false,
    queryFn: async () => {
      setPolls((n) => n + 1);
      return supplyFetch<PaymentStatus>(`/api/payments/status/${ref}`, { query: { email: email ?? undefined } });
    },
    refetchInterval: (query) => (query.state.data?.status === 'created' && polls < POLL_MAX ? POLL_MS : false),
  });

  if (!valid) return <Box tone="neutral" title="Référence de paiement manquante" text="Ouvrez le lien depuis votre email de confirmation ou depuis votre espace." />;
  if (!hydrated || mePending || (q.isPending && (me || email))) return <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />;
  if (!q.data) {
    const notFound = q.error instanceof ApiError && q.error.status === 404;
    return (
      <form
        className="flex max-w-md flex-col gap-3 rounded-[var(--radius)] border border-line bg-card p-5"
        onSubmit={(e) => {
          e.preventDefault();
          const v = String(new FormData(e.currentTarget).get('email') ?? '').trim();
          if (v) {
            rememberOrderEmail(ref, v);
            setEmail(v);
          }
        }}
      >
        {notFound && <p role="alert" className="text-sm text-danger">Paiement introuvable pour cet email.</p>}
        <label className="text-sm font-semibold text-ink" htmlFor="pay-email">Email utilisé pour la commande</label>
        <input id="pay-email" name="email" type="email" required autoComplete="email" className="h-11 rounded-[var(--field-radius)] border border-line-strong bg-card px-3" />
        <button type="submit" className="h-11 rounded-xl bg-brand font-semibold text-white">Voir le statut du paiement</button>
      </form>
    );
  }
  const p = q.data;
  const next =
    p.payableType === 'supply_order' && p.order
      ? { href: `/supply/commande/${p.order.code}`, label: `Voir la commande ${p.order.code}` }
      : p.payableType === 'credit_pack'
        ? { href: '/espace/credits', label: 'Voir mes crédits' }
        : p.payableType === 'academy_registration'
          ? { href: '/espace/academy', label: 'Voir mes formations' }
          : p.payableType === 'promotion'
            ? { href: '/espace/annonces', label: 'Voir mes annonces' }
            : { href: '/espace', label: 'Aller à mon espace' };
  // Ce qui a été payé, en clair
  const what = p.registration ? `Inscription : ${p.registration.courseTitle}. ` : p.promotion ? `À la une ${p.promotion.label} : ${p.promotion.listingTitle}. ` : p.creditPack ? `Pack ${p.creditPack.label} (${p.creditPack.credits} crédits). ` : '';

  if (p.status === 'paid')
    return (
      <Box tone="ok" title="Paiement accepté" text={`${what}${formatMad(p.amountCents)} payés. Référence ${p.reference}.${p.payableType === 'supply_order' || p.payableType === 'academy_registration' ? ' Un email de confirmation vous a été envoyé.' : ''}`}>
        <Link href={next.href} className="inline-flex h-11 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-white">{next.label}</Link>
      </Box>
    );
  if (p.status === 'created')
    return (
      <Box tone="wait" title="Paiement en cours de vérification" text={polls >= POLL_MAX ? 'La banque n’a pas encore confirmé. Vous recevrez un email dès que le paiement sera validé ; vous pouvez fermer cette page.' : 'Nous attendons la confirmation de la banque, cela prend quelques secondes.'}>
        <Link href={next.href} className="text-sm font-semibold text-brand-ink underline">{next.label}</Link>
      </Box>
    );
  const text =
    p.status === 'failed'
      ? `${p.failureReason ?? 'Le paiement n’a pas abouti.'} Aucun montant n’a été débité.`
      : p.status === 'expired'
        ? p.payableType === 'supply_order'
          ? 'Le délai de paiement est dépassé. Les articles ont été remis en vente.'
          : p.payableType === 'academy_registration'
            ? 'Le délai de paiement est dépassé. Si la place est encore réservée, vous pouvez payer depuis « Mes formations ».'
            : 'Le délai de paiement est dépassé. Vous pouvez recommencer depuis votre espace.'
        : p.status === 'refunded'
          ? 'Ce paiement a été remboursé.'
          : 'Ce paiement a été annulé.';
  return (
    <Box tone="ko" title={p.status === 'refunded' ? 'Paiement remboursé' : 'Paiement non abouti'} text={`${text} Référence ${p.reference}.`}>
      <Link href={next.href} className="inline-flex h-11 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-white">
        {p.status === 'failed' && (p.payableType === 'supply_order' || p.payableType === 'academy_registration') ? (p.payableType === 'supply_order' ? 'Réessayer depuis la commande' : 'Réessayer depuis mes formations') : next.label}
      </Link>
    </Box>
  );
}

function Box({ tone, title, text, children }: { tone: 'ok' | 'ko' | 'wait' | 'neutral'; title: string; text: string; children?: React.ReactNode }) {
  const Icon = tone === 'ok' ? CheckCircle : tone === 'ko' ? XCircle : Clock;
  const color = tone === 'ok' ? 'text-ok' : tone === 'ko' ? 'text-danger' : 'text-brand';
  return (
    <div role="status" className="flex max-w-xl flex-col items-start gap-3 rounded-[var(--radius)] border border-line bg-card p-6 shadow-card">
      <Icon size={36} weight="fill" className={color} aria-hidden />
      <h2 className="text-xl font-bold text-ink">{title}</h2>
      <p className="text-sm text-subtle">{text}</p>
      {children}
    </div>
  );
}
