'use client';
import { PaymentHelp } from '@/components/whatsapp/payment-help';
import { ct } from '@/lib/content/current';

import { Button, Form, Input, TextField, toast } from '@heroui/react';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
import { CheckCircle, DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { env } from '@/lib/env';
import { formatDate, formatPhone } from '@/lib/format';
import { Unavailable } from '@/components/unavailable';
import { useHydrated, useMe } from '@/lib/session';
import { recallOrderEmail, rememberOrderEmail, submitPaymentForm, supplyFetch } from '@/lib/supply/client';
import { formatMad, isRefundDue, ORDER_STATUS_LABEL as ORDER_STATUS_LABEL_DEFAULT, PAYMENT_STATE_LABEL as PAYMENT_STATE_LABEL_DEFAULT } from '@/lib/supply/format';
import type { OrderStatus, PaymentForm, SupplyOrder } from '@/lib/supply/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { fetchWithSession } from '@/lib/session-refresh';

const STEPS: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered'];

/** Formulaire d'accès sans compte : numéro de commande + email de la commande. */
export function OrderLookup({ initialCode = '', onFound }: { initialCode?: string; onFound?: (code: string, email: string) => void }) {
  const { t: tf } = useDictionary();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  return (
    <Form
      className="flex max-w-md flex-col gap-4 rounded-[var(--radius)] shadow-card bg-card p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        const code = String(f.code).trim().toUpperCase();
        const email = String(f.email).trim();
        setError(null);
        setPending(true);
        try {
          await supplyFetch<SupplyOrder>(`/api/supply/orders/${encodeURIComponent(code)}`, { query: { email } });
          rememberOrderEmail(code, email);
          if (onFound) onFound(code, email);
          else router.push(`/supply/commande/${code}`);
        } catch (err) {
          setError(errorMessage(err));
        } finally {
          setPending(false);
        }
      }}
    >
      <TextField name="code" isRequired defaultValue={initialCode} isReadOnly={!!initialCode} pattern="[Ss]-[A-Za-z0-9]{10}" autoComplete="off">
        <Label>{tf('site.fournitures.numero_de_commande', 'Numéro de commande')}</Label>
        <Input placeholder={tf('site.fournitures.s_xxxxxxxxxx', 'S-XXXXXXXXXX')} className="uppercase" />
        <FieldError>{tf('site.fournitures.format_attendu_s_suivi_de_10_caracteres', 'Format attendu : S- suivi de 10 caractères.')}</FieldError>
      </TextField>
      <TextField name="email" type="email" isRequired autoComplete="email">
        <Label>{tf('site.fournitures.email_utilise_pour_la_commande', 'Email utilisé pour la commande')}</Label>
        <Input />
        <FieldError />
      </TextField>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" isPending={pending} className="h-12 bg-brand font-semibold text-white">{tf('site.fournitures.voir_la_commande', 'Voir la commande')}</Button>
    </Form>
  );
}

async function downloadReceipt(code: string, email?: string) {
  const url = new URL(`${env.NEXT_PUBLIC_API_URL}/api/supply/orders/${code}/recu.pdf`);
  if (email) url.searchParams.set('email', email);
  const res = await fetchWithSession('GET', () => fetch(url, { credentials: 'include' }));
  if (!res.ok) throw new ApiError(res.status, 'PDF', ct('site.fournitures.telechargement_impossible', 'Téléchargement impossible. Réessayez.'));
  const blob = await res.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `recu-${code}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function Timeline({ order }: { order: SupplyOrder }) {
  const { t: tf } = useDictionary();
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const ORDER_STATUS_LABEL = dictionary.record('statut.commande', ORDER_STATUS_LABEL_DEFAULT);
  if (order.status === 'cancelled')
    return (
      <p className="rounded-xl bg-page p-3 text-sm text-ink">
        {tf('site.fournitures.commande_annulee', 'Commande annulée')}{order.cancelReason ? ` : ${order.cancelReason}` : ''}.
      </p>
    );
  const at = STEPS.indexOf(order.status);
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label={tf('site.fournitures.avancement_de_la_commande', 'Avancement de la commande')}>
      {STEPS.map((s, i) => {
        const done = i <= at;
        const when = order.history.find((h) => h.status === s)?.at;
        return (
          <li key={s} aria-current={i === at ? 'step' : undefined} className="flex flex-col gap-1">
            <span className={`h-1.5 rounded-full ${done ? 'bg-ok' : 'bg-line'}`} aria-hidden />
            <span className={`text-xs font-semibold sm:text-sm ${done ? 'text-ink' : 'text-subtle-2'}`}>{ORDER_STATUS_LABEL[s]}</span>
            {when && <span className="hidden text-xs text-subtle sm:block">{formatDate(when)}</span>}
          </li>
        );
      })}
    </ol>
  );
}

/** Détail d'une commande : titulaire connecté, ou visiteur avec l'email de la commande. */
export function OrderView({ code, justPlaced }: { code: string; justPlaced?: boolean }) {
  const { t: tf } = useDictionary();
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const PAYMENT_STATE_LABEL = dictionary.record('statut.paiement', PAYMENT_STATE_LABEL_DEFAULT);
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const ORDER_STATUS_LABEL = dictionary.record('statut.commande', ORDER_STATUS_LABEL_DEFAULT);
  const hydrated = useHydrated();
  const { data: me, isPending: mePending, refetch, unreadable } = useMe();
  const qc = useQueryClient();
  const [email, setEmail] = useState<string | null>(() => (typeof window === 'undefined' ? null : recallOrderEmail(code)));
  const ready = hydrated && !mePending;
  const q = useQuery({
    queryKey: ['supply-order', code, me?.id, email],
    enabled: ready && (!!me || !!email),
    retry: false,
    queryFn: () => supplyFetch<SupplyOrder>(`/api/supply/orders/${encodeURIComponent(code)}`, { query: { email: email ?? undefined } }),
  });
  const cancel = useMutation({
    mutationFn: () => supplyFetch<SupplyOrder>(`/api/supply/orders/${code}/cancel`, { body: { email: email ?? undefined } }),
    onSuccess: (o) => {
      qc.setQueryData(['supply-order', code, me?.id, email], o);
      toast.success(tf('site.fournitures.commande_annulee_2', 'Commande annulée.'));
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const pay = useMutation({
    mutationFn: () => supplyFetch<{ reference: string; form: PaymentForm }>(`/api/supply/orders/${code}/pay`, { body: { email: email ?? undefined } }),
    onSuccess: (r) => {
      if (email) rememberOrderEmail(r.reference, email);
      submitPaymentForm(r.form);
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const [confirmCancel, setConfirmCancel] = useState(false);

  // Avec l'e-mail de la commande, elle se lit sans compte
  if (unreadable && !email) return <Unavailable onRetry={() => void refetch()} />;
  if (!ready || (q.isPending && (me || email))) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />;
  if (!q.data) {
    const notMine = q.error instanceof ApiError && q.error.status === 404;
    return (
      <div className="flex flex-col gap-3">
        {notMine && <p role="alert" className="text-sm text-danger">{q.error?.message}</p>}
        <p className="text-sm text-subtle">{tf('site.fournitures.saisissez_l_email_utilise_pour_la', 'Saisissez l’email utilisé pour la commande') + ' '}{code}.</p>
        <OrderLookup initialCode={code} onFound={(_, e) => setEmail(e)} />
      </div>
    );
  }
  const o = q.data;
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="flex flex-col gap-5">
        {justPlaced && (
          <div role="status" className="flex items-start gap-3 rounded-[var(--radius)] border border-ok bg-ok-soft p-4 text-ink">
            <CheckCircle size={24} weight="fill" className="shrink-0 text-ok" aria-hidden />
            <div>
              <p className="font-semibold">{tf('site.fournitures.commande', 'Commande') + ' '}{o.code}{' ' + tf('site.fournitures.enregistree', 'enregistrée')}</p>
              <p className="text-sm">{tf('site.fournitures.un_email_de_confirmation_a_ete_envoye_a', 'Un email de confirmation a été envoyé à') + ' '}{o.contact.email}{tf('site.fournitures.gardez_le_numero_de_commande_pour_la', '. Gardez le numéro de commande pour la suivre sans compte.')}</p>
            </div>
          </div>
        )}
        <section className="rounded-[var(--radius)] shadow-card bg-card p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold text-brand-ink">{tf('site.fournitures.commande', 'Commande') + ' '}{o.code}</h2>
            <span className="text-sm text-subtle">{tf('site.fournitures.passee_le', 'Passée le') + ' '}{formatDate(o.createdAt)}</span>
          </div>
          <Timeline order={o} />
          {o.shipping.trackingNumber && <p className="mt-3 text-sm text-ink">{tf('site.fournitures.numero_de_suivi_transporteur', 'Numéro de suivi transporteur :') + ' '}<strong>{o.shipping.trackingNumber}</strong></p>}
        </section>
        <section className="rounded-[var(--radius)] shadow-card bg-card p-4 sm:p-5" aria-labelledby="articles">
          <h2 id="articles" className="text-lg font-bold text-brand-ink">{tf('site.fournitures.articles', 'Articles')}</h2>
          <ul className="mt-2 divide-y divide-line">
            {o.items.map((i) => (
              <li key={i.sku} className="flex justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-semibold text-ink">{i.productName}</p>
                  <p className="text-subtle">{i.variantLabel} · {i.qty} × {formatMad(i.unitPriceCents)}</p>
                </div>
                <span className="tabular-nums font-semibold text-ink">{formatMad(i.lineTotalCents)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-[var(--radius)] shadow-card bg-card p-4 text-sm sm:p-5" aria-labelledby="adresse">
          <h2 id="adresse" className="text-lg font-bold text-brand-ink">{tf('site.fournitures.livraison', 'Livraison')}</h2>
          <p className="mt-2 text-ink">{o.contact.firstName} {o.contact.lastName} · {formatPhone(o.contact.phone)}</p>
          <p className="text-subtle">{o.shipping.address}, {o.shipping.postalCode ? `${o.shipping.postalCode} ` : ''}{o.shipping.city}</p>
        </section>
      </div>
      <aside className="flex flex-col gap-3 rounded-[var(--radius)] shadow-card bg-card p-4  sm:p-5 lg:sticky lg:top-24">
        <p className="text-sm text-subtle">
          {ORDER_STATUS_LABEL[o.status]} · {o.paymentMethod === 'cod' ? tf('site.fournitures.paiement_a_la_livraison', 'Paiement à la livraison') : tf('site.fournitures.carte_bancaire', 'Carte bancaire')} · <strong className="text-ink">{isRefundDue(o) ? tf('site.fournitures.remboursement_en_cours', 'Remboursement en cours') : PAYMENT_STATE_LABEL[o.paymentState]}</strong>
        </p>
        {isRefundDue(o) && <p className="text-sm text-subtle">{tf('site.fournitures.annulation_remboursement', 'Votre paiement vous sera remboursé : l’équipe Wisal s’en occupe.')}</p>}
        <div className="flex flex-col gap-1.5 border-t border-line pt-3 text-sm">
          <div className="flex justify-between text-subtle"><span>{tf('site.fournitures.sous_total', 'Sous-total')}</span><span className="tabular-nums">{formatMad(o.subtotalCents)}</span></div>
          {o.discountCents > 0 && <div className="flex justify-between text-subtle"><span>{tf('site.fournitures.remise', 'Remise') + ' '}{o.promoCode}</span><span className="tabular-nums">− {formatMad(o.discountCents)}</span></div>}
          <div className="flex justify-between text-subtle"><span>{tf('site.fournitures.livraison', 'Livraison')}</span><span className="tabular-nums">{o.shippingCents ? formatMad(o.shippingCents) : tf('site.fournitures.offerte', 'Offerte')}</span></div>
          <div className="flex justify-between text-base font-bold text-ink"><span>{tf('site.fournitures.total_ttc', 'Total TTC')}</span><span className="tabular-nums">{formatMad(o.totalCents)}</span></div>
          {o.vat && (
            <>
              <div className="flex justify-between text-subtle"><span>{tf('site.fournitures.total_ht', 'Total HT')}</span><span className="tabular-nums">{formatMad(o.vat.totalHtCents)}</span></div>
              {o.vat.rates.map((r) => (
                <div key={r.rateBp} className="flex justify-between text-subtle"><span>{tf('site.fournitures.tva', 'TVA') + ' '}{r.rateBp / 100} %</span><span className="tabular-nums">{formatMad(r.vatCents)}</span></div>
              ))}
            </>
          )}
        </div>
        {o.canPay && (
          <Button isPending={pay.isPending} onPress={() => pay.mutate()} className="h-12 bg-brand font-semibold text-white">
            {o.paymentState === 'failed' ? tf('site.fournitures.reessayer_le_paiement', 'Réessayer le paiement') : tf('site.fournitures.payer_par_carte', 'Payer par carte')}
          </Button>
        )}
        <Button variant="outline" onPress={() => downloadReceipt(o.code, email ?? undefined).catch((e) => toast.danger(errorMessage(e)))} className="h-11">
          <DownloadSimple size={18} aria-hidden />{' ' + tf('site.fournitures.recu_pdf', 'Reçu PDF')}</Button>
        {o.canCancel &&
          (confirmCancel ? (
            <div className="rounded-xl bg-page p-3 text-sm">
              <p className="text-ink">{tf('site.fournitures.annuler_la_commande', 'Annuler la commande') + ' '}{o.code}{' ' + tf('site.fournitures.les_articles_seront_remis_en_stock', '? Les articles seront remis en stock.')}{o.paymentState === 'paid' && ` ${tf('site.fournitures.annulation_remboursement', 'Votre paiement vous sera remboursé : l’équipe Wisal s’en occupe.')}`}</p>
              <div className="mt-2 flex gap-2">
                <Button size="sm" isPending={cancel.isPending} onPress={() => cancel.mutate()} className="bg-danger font-semibold text-white">{tf('site.fournitures.oui_annuler', 'Oui, annuler')}</Button>
                <Button size="sm" variant="ghost" onPress={() => setConfirmCancel(false)}>{tf('site.fournitures.non', 'Non')}</Button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmCancel(true)} className="h-11 text-sm font-semibold text-subtle hover:text-danger">{tf('site.fournitures.annuler_la_commande', 'Annuler la commande')}</button>
          ))}
        {/* Question sur le paiement ou la commande : WhatsApp (référence citée), téléphone, e-mail (21/12/2026) */}
        <PaymentHelp reference={o.code} transfer={false} />
        <p className="text-xs text-subtle">{tf('site.fournitures.vendu_par', 'Vendu par') + ' '}{o.seller}{tf('site.fournitures.le_recu_et_chaque_etape_de_la_livraison', '. Le reçu et chaque étape de la livraison vous sont aussi envoyés par email.')}</p>
      </aside>
    </div>
  );
}
