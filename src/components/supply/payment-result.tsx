'use client';

import { PaymentHelp } from '@/components/whatsapp/payment-help';
import { CheckCircle, Clock, XCircle } from '@phosphor-icons/react/dist/ssr';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { ApiError } from '@/lib/api';
import { Unavailable } from '@/components/unavailable';
import { useHydrated, useMe } from '@/lib/session';
import { recallOrderEmail, rememberOrderEmail, supplyFetch } from '@/lib/supply/client';
import { formatMad } from '@/lib/supply/format';
import type { PaymentStatus } from '@/lib/supply/types';
import { useDictionary } from '@/lib/content/use-dictionary';

const REF = /^[A-Z0-9]{6,64}$/;
const POLL_MS = 2000;
const POLL_MAX = 20;

/**
 * Retour de la banque : le statut affiché est TOUJOURS celui lu dans l'API (enregistré par le rappel serveur signé du CMI),
 * jamais déduit de l'adresse de retour. Tant que le rappel n'est pas arrivé, la page interroge l'API quelques secondes.
 */
export function PaymentResult() {
  const { t: tf } = useDictionary();
  // Textes modifiables dans l'admin (Libellés et listes > Paiement)
  const { t } = useDictionary();
  const sp = useSearchParams();
  const ref = (sp.get('ref') ?? '').toUpperCase();
  const hydrated = useHydrated();
  const { data: me, isPending: mePending, refetch, unreadable } = useMe();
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

  if (!valid) return <Box tone="neutral" title={tf('site.fournitures.reference_de_paiement_manquante', 'Référence de paiement manquante')} text={tf('site.fournitures.ouvrez_le_lien_depuis_votre_email_de', 'Ouvrez le lien depuis votre email de confirmation ou depuis votre espace.')} />;
  if (unreadable && !email) return <Unavailable onRetry={() => void refetch()} />;
  if (!hydrated || mePending || (q.isPending && (me || email))) return <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />;
  if (!q.data) {
    const notFound = q.error instanceof ApiError && q.error.status === 404;
    return (
      <form
        className="flex max-w-md flex-col gap-3 rounded-[var(--radius)] shadow-card bg-card p-5"
        onSubmit={(e) => {
          e.preventDefault();
          const v = String(new FormData(e.currentTarget).get('email') ?? '').trim();
          if (v) {
            rememberOrderEmail(ref, v);
            setEmail(v);
          }
        }}
      >
        {notFound && <p role="alert" className="text-sm text-danger">{tf('site.fournitures.paiement_introuvable_pour_cet_email', 'Paiement introuvable pour cet email.')}</p>}
        <label className="text-sm font-semibold text-ink" htmlFor="pay-email">{tf('site.fournitures.email_utilise_pour_la_commande', 'Email utilisé pour la commande')}</label>
        <input id="pay-email" name="email" type="email" required autoComplete="email" className="h-11 rounded-[var(--field-radius)] border border-line-strong bg-card px-3" />
        <button type="submit" className="h-11 rounded-full bg-brand font-semibold text-white">{tf('site.fournitures.voir_le_statut_du_paiement', 'Voir le statut du paiement')}</button>
      </form>
    );
  }
  const p = q.data;
  const next =
    p.payableType === 'supply_order' && p.order
      ? { href: `/supply/commande/${p.order.code}`, label: tf('site.fournitures.voir_la_commande_code', 'Voir la commande {code}', { code: p.order.code }) }
      : p.payableType === 'credit_pack'
        ? { href: '/espace/credits', label: tf('site.fournitures.voir_mes_credits', 'Voir mes crédits') }
        : p.payableType === 'academy_registration'
          ? { href: '/espace/academy', label: tf('site.fournitures.voir_mes_formations', 'Voir mes formations') }
          : p.payableType === 'promotion'
            ? { href: '/espace/annonces', label: tf('site.fournitures.voir_mes_annonces', 'Voir mes annonces') }
            : { href: '/espace', label: tf('site.fournitures.aller_a_mon_espace', 'Aller à mon espace') };
  // Ce qui a été payé, en clair
  const what = p.registration
    ? t('site.paiement.objet_inscription', 'Inscription : {formation}. ', { formation: p.registration.courseTitle })
    : p.promotion
      ? t('site.paiement.objet_une', 'À la une {formule} : {annonce}. ', { formule: p.promotion.label, annonce: p.promotion.listingTitle })
      : p.creditPack
        ? t('site.paiement.objet_pack', 'Pack {pack} ({credits} crédits). ', { pack: p.creditPack.label, credits: p.creditPack.credits })
        : '';

  if (p.status === 'paid')
    return (
      <Box tone="ok" title={t('paiement.accepte', 'Paiement accepté')} text={`${t('paiement.accepte_texte', '{objet}{montant} payés. Référence {reference}.', { objet: what, montant: formatMad(p.amountCents), reference: p.reference })}${p.payableType === 'supply_order' || p.payableType === 'academy_registration' ? ` ${t('paiement.email_envoye', 'Un email de confirmation vous a été envoyé.')}` : ''}`}>
        <Link href={next.href} className="inline-flex h-11 items-center rounded-full bg-brand px-4 text-sm font-semibold text-white">{next.label}</Link>
      </Box>
    );
  if (p.status === 'created')
    return (
      <Box tone="wait" title={t('paiement.attente', 'Paiement en cours de vérification')} text={polls >= POLL_MAX ? t('paiement.attente_longue', 'La banque n’a pas encore confirmé. Vous recevrez un email dès que le paiement sera validé ; vous pouvez fermer cette page.') : t('paiement.attente_texte', 'Nous attendons la confirmation de la banque, cela prend quelques secondes.')}>
        <Link href={next.href} className="text-sm font-semibold text-brand-ink underline">{next.label}</Link>
      </Box>
    );
  const text =
    p.status === 'failed'
      ? `${p.failureReason ?? t('paiement.echec_texte', 'Le paiement n’a pas abouti.')} ${t('paiement.aucun_debit', 'Aucun montant n’a été débité.')}`
      : p.status === 'expired'
        ? p.payableType === 'supply_order'
          ? t('site.paiement.expire_commande', 'Le délai de paiement est dépassé. Les articles ont été remis en vente.')
          : p.payableType === 'academy_registration'
            ? t('site.paiement.expire_formation', 'Le délai de paiement est dépassé. Si la place est encore réservée, vous pouvez payer depuis « Mes formations ».')
            : t('site.paiement.expire', 'Le délai de paiement est dépassé. Vous pouvez recommencer depuis votre espace.')
        : p.status === 'refunded'
          ? t('site.paiement.rembourse_texte', 'Ce paiement a été remboursé.')
          : t('site.paiement.annule_texte', 'Ce paiement a été annulé.');
  return (
    <Box tone="ko" title={p.status === 'refunded' ? t('paiement.rembourse', 'Paiement remboursé') : t('paiement.echec', 'Paiement non abouti')} text={tf('site.fournitures.text_reference_reference', '{text} Référence {reference}.', { text, reference: p.reference })}>
      <Link href={next.href} className="inline-flex h-11 items-center rounded-full bg-brand px-4 text-sm font-semibold text-white">
        {p.status === 'failed' && (p.payableType === 'supply_order' || p.payableType === 'academy_registration') ? (p.payableType === 'supply_order' ? tf('site.fournitures.reessayer_depuis_la_commande', 'Réessayer depuis la commande') : tf('site.fournitures.reessayer_depuis_mes_formations', 'Réessayer depuis mes formations')) : next.label}
      </Link>
      {/* Paiement non abouti : virement sur demande ou aide par WhatsApp, référence citée (21/12/2026) */}
      <PaymentHelp reference={p.reference} className="w-full" />
    </Box>
  );
}

function Box({ tone, title, text, children }: { tone: 'ok' | 'ko' | 'wait' | 'neutral'; title: string; text: string; children?: React.ReactNode }) {
  const Icon = tone === 'ok' ? CheckCircle : tone === 'ko' ? XCircle : Clock;
  const color = tone === 'ok' ? 'text-ok' : tone === 'ko' ? 'text-danger' : 'text-brand';
  return (
    <div role="status" className="flex max-w-xl flex-col items-start gap-3 rounded-[var(--radius)] shadow-card bg-card p-6 ">
      <Icon size={36} weight="fill" className={color} aria-hidden />
      <h2 className="text-xl font-bold text-brand-ink">{title}</h2>
      <p className="text-sm text-subtle">{text}</p>
      {children}
    </div>
  );
}
