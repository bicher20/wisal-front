'use client';
import { PaymentHelp } from '@/components/whatsapp/payment-help';
import { dictRecord } from '@/lib/content/current';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, TextArea, TextField, toast } from '@heroui/react';
import { Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { PageTitle } from '@/components/account/account-shell';
import { LoadFailure } from '@/components/load-failure';
import { clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import { submitPaymentForm, type PaymentStart } from '@/lib/payments';

type Pack = { key: string; label: string; credits: number; priceMad: number };
type Tx = { id: string; amount: number; reason: string; note: string | null; channel: string | null; createdAt: string };
type Credits = { balance: number; history: Tx[]; packs: Pack[]; costs: { cvUnlock: number }; cardPayment?: boolean };

// @dictionnaire option.motif_credits
const REASON: Record<string, string> = dictRecord('option.motif_credits', {
  welcome: 'Crédits de bienvenue',
  referral_sponsor: 'Parrainage : filleul inscrit',
  referral_referee: 'Parrainage : bonus d’inscription',
  purchase: 'Pack de crédits',
  admin_adjustment: 'Crédits attribués par l’équipe Wisal',
  spend: 'CV consulté',
});

export default function CreditsPage() {
  const { t: tf } = useDictionary();
  const qc = useQueryClient();
  const [pack, setPack] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const q = useQuery({ queryKey: ['credits'], queryFn: () => clientFetch<Credits>('/api/credits') });
  // Achat par carte : formulaire signé par l'API (prix du pack fixé côté serveur), crédits ajoutés au rappel de la banque
  const buy = useMutation({
    mutationFn: (packKey: string) => clientFetch<PaymentStart>('/api/payments/credit-packs', { body: { packKey } }),
    onSuccess: (r) => submitPaymentForm(r.form),
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const request = useMutation({
    mutationFn: () => clientFetch<{ reference: string }>('/api/credits/request', { body: { packKey: pack ?? undefined, message: message || undefined } }),
    onSuccess: (r) => {
      toast.success(tf('espace.credits.demande_reference_envoyee_l_equipe_wisal', 'Demande {reference} envoyée : l’équipe Wisal vous recontacte.', { reference: r.reference }));
      setMessage('');
      void qc.invalidateQueries({ queryKey: ['my-requests'] });
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  if (q.isPending) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />;
  if (!q.data) return <LoadFailure error={q.error} onRetry={() => void q.refetch()}>{tf('espace.credits.impossible_de_charger_vos_credits', 'Impossible de charger vos crédits.')}</LoadFailure>;
  const d = q.data;
  const selected = d.packs.find((p) => p.key === pack);
  const canBuy = !!d.cardPayment && !!selected && selected.priceMad > 0;
  const anyForSale = !!d.cardPayment && d.packs.some((p) => p.priceMad > 0);
  const mad = (n: number) => `${new Intl.NumberFormat('fr-FR').format(n)} MAD`;
  return (
    <>
      <PageTitle title={tf('espace.credits.credits', 'Crédits')} subtitle={tf('espace.credits.les_credits_servent_a_consulter_les_cv', 'Les crédits servent à consulter les CV de la rubrique Emploi ({cvUnlock} crédit par CV).', { cvUnlock: d.costs.cvUnlock })} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-[var(--radius)] shadow-card bg-card p-5">
          <h2 className="text-lg font-bold text-brand-ink">{anyForSale ? tf('espace.credits.acheter_des_credits', 'Acheter des crédits') : tf('espace.credits.demander_des_credits', 'Demander des crédits')}</h2>
          <p className="mt-1 text-sm text-subtle">
            {anyForSale
              ? tf('espace.credits.choisissez_un_pack_et_payez_par_carte', 'Choisissez un pack et payez par carte bancaire sur la page sécurisée du CMI : les crédits sont ajoutés dès l’accord de la banque. Vous préférez le virement ? Envoyez une demande à l’équipe.')
              : tf('espace.credits.choisissez_un_pack_un_conseiller_vous', 'Choisissez un pack : un conseiller vous contacte pour le règlement et crédite votre compte.')}
          </p>
          <div role="group" aria-label={tf('espace.credits.pack_de_credits', 'Pack de crédits')} className="mt-4 grid gap-2 sm:grid-cols-3">
            {d.packs.map((p) => {
              const on = pack === p.key;
              return (
                <button key={p.key} type="button" aria-pressed={on} onClick={() => setPack(on ? null : p.key)} className={`rounded-xl border p-4 text-left transition-colors ${on ? 'border-brand bg-brand-soft' : 'border-line hover:border-line-strong'}`}>
                  <span className="block font-semibold text-ink">{p.label}</span>
                  <span className="block font-display text-2xl font-bold text-ink">{p.credits}</span>
                  <span className="text-xs text-subtle">{tf('espace.credits.credits_2', 'crédits')}{p.priceMad ? ` · ${mad(p.priceMad)}` : ''}</span>
                </button>
              );
            })}
          </div>
          {anyForSale && (
            <div className="mt-4 flex flex-col gap-2 rounded-xl border border-line bg-page p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-ink">{canBuy ? tf('espace.credits.pack_label_credits_credits_pour_mad_ttc', 'Pack {label} : {credits} crédits pour {mad} TTC.', { label: selected!.label, credits: selected!.credits, mad: mad(selected!.priceMad) }) : selected ? tf('espace.credits.ce_pack_n_est_pas_vendu_en_ligne_envoyez', 'Ce pack n’est pas vendu en ligne : envoyez une demande ci-dessous.') : tf('espace.credits.selectionnez_un_pack_pour_le_payer_par', 'Sélectionnez un pack pour le payer par carte.')}</p>
              <Button isDisabled={!canBuy} isPending={buy.isPending} onPress={() => selected && buy.mutate(selected.key)} className="bg-brand font-semibold text-white">
                {canBuy ? tf('espace.credits.payer_mad_par_carte', 'Payer {mad} par carte', { mad: mad(selected!.priceMad) }) : tf('espace.credits.payer_par_carte', 'Payer par carte')}
              </Button>
            </div>
          )}
          <Form saisie={{ nom: 'credits', pour: null }} onSubmit={(e) => e.preventDefault()} className="mt-4 flex flex-col gap-3">
          <TextField value={message} onChange={setMessage} maxLength={1000}>
            <Label>{tf('espace.credits.message_facultatif', 'Message (facultatif)')}</Label>
            <TextArea rows={3} placeholder={tf('espace.credits.besoin_particulier_facture_au_nom_du', 'Besoin particulier, facture au nom du cabinet…')} />
          </TextField>
          </Form>
          <Button isPending={request.isPending} onPress={() => request.mutate()} variant={anyForSale ? 'outline' : 'primary'} className={`mt-4 font-semibold ${anyForSale ? '' : 'bg-brand text-white'}`}>
            {anyForSale ? tf('espace.credits.demander_a_l_equipe_virement', 'Demander à l’équipe (virement)') : tf('espace.credits.envoyer_la_demande', 'Envoyer la demande')}
          </Button>
          {/* Virement : coordonnées bancaires sur demande ; paiement ou question via WhatsApp (21/12/2026) */}
          <PaymentHelp className="mt-4" subject={selected ? tf('espace.credits.objet_paiement', 'le pack {label} ({credits} crédits{prix})', { label: selected.label, credits: selected.credits, prix: selected.priceMad ? ` · ${mad(selected.priceMad)}` : '' }) : tf('espace.credits.objet_paiement_general', 'un pack de crédits')} />
        </section>
        <aside className="rounded-[var(--radius)] shadow-card bg-card p-5 lg:self-start">
          <p className="text-sm text-subtle">{tf('espace.credits.solde_actuel', 'Solde actuel')}</p>
          <p className="font-display text-5xl font-bold text-ink">{d.balance}</p>
          <p className="text-sm text-subtle">{d.balance > 1 ? tf('espace.credits.credit_pluriel', 'crédits') : tf('espace.credits.credit', 'crédit')}</p>
        </aside>
      </div>
      <section className="mt-6">
        <h2 className="mb-3 text-lg font-bold text-brand-ink">{tf('espace.credits.historique', 'Historique')}</h2>
        {d.history.length ? (
          <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] shadow-card bg-card">
            {d.history.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span>
                  <span className="block text-ink">{REASON[t.reason] ?? t.reason}</span>
                  <span className="text-xs text-subtle">{formatDate(t.createdAt)}{t.note ? ` · ${t.note}` : ''}</span>
                </span>
                <span className={`font-semibold ${t.amount > 0 ? 'text-ok' : 'text-ink'}`}>{t.amount > 0 ? `+${t.amount}` : t.amount}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-[var(--radius)] shadow-card bg-card p-6 text-sm text-subtle">{tf('espace.credits.aucun_mouvement_pour_l_instant', 'Aucun mouvement pour l’instant.')}</p>
        )}
      </section>
    </>
  );
}
