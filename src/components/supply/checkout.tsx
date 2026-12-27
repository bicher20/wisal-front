'use client';

import { PaymentHelp } from '@/components/whatsapp/payment-help';
import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, Input, ListBox, Radio, RadioGroup, Select, TextArea, TextField, toast } from '@heroui/react';
import { ErreurChamp, Form } from '@/components/forms/form';
import { CaseAccord } from '@/components/consents/case-accord';
import { Label } from '@/components/ui/field-label';
import { RattacherProjet } from '@/components/cabinet/rattacher-projet';
import { useChampRepris, useRattachement } from '@/lib/cabinet/rattachement';
import { FieldError } from '@/components/forms/field-error';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ApiError } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { Unavailable } from '@/components/unavailable';
import { useMe } from '@/lib/session';
import { rememberOrderEmail, submitPaymentForm, supplyFetch } from '@/lib/supply/client';
import { formatMad } from '@/lib/supply/format';
import type { CheckoutTotals, PlacedOrder, SupplyMeta } from '@/lib/supply/types';
import { CART_KEY, useCart } from './cart-context';
import { CartLines, FreeShippingHint } from './cart-drawer';
import { downloadQuote } from './quote';

/** Devis PDF nominatif du panier (prix garantis pendant la durée de validité réglée par l'équipe). */
function QuoteButton({ days }: { days: number }) {
  const { t: tf } = useDictionary();
  const m = useMutation({
    mutationFn: () => supplyFetch<{ id: string; number: string }>('/api/supply/quotes', { method: 'POST' }),
    onSuccess: (q) => downloadQuote(q.id, q.number).catch((e) => toast.danger(errorMessage(e))),
    onError: (e) => toast.danger(errorMessage(e)),
  });
  return (
    <Button variant="ghost" isPending={m.isPending} onPress={() => m.mutate()} className="h-11 font-semibold text-brand-ink">
      {tf('site.fournitures.telecharger_un_devis_pdf_valable', 'Télécharger un devis PDF (valable') + ' '}{days}{' ' + tf('site.fournitures.jours', 'jours)')}</Button>
  );
}

const OTHER = '__autre__';

/** Pas de réponse, ou panne en répondant : la commande a pu être enregistrée. Un refus, lui, est sûr : rien n'est écrit. */
const maybePlaced = (e: unknown) => !(e instanceof ApiError) || e.status === 408 || (e.status >= 500 && e.code !== 'CARD_PAYMENT_UNAVAILABLE');

/** L'API lit le panier, puis refuse : aucune commande n'a été enregistrée pour lui (elle le vide dans la même transaction). */
const REFUS_DU_PANIER = new Set(['ITEM_UNAVAILABLE', 'OUT_OF_STOCK', 'PROMO_EXHAUSTED', 'PROMO_ALREADY_USED']);

/** Panier vidé après une réponse perdue : l'API le vide en enregistrant la commande. Le formulaire a disparu, le focus vient ici. */
function ProbablyPlaced({ title, children }: { title: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div ref={ref} role="alert" tabIndex={-1} className="rounded-[var(--radius)] shadow-card bg-card p-10 text-center">
      <p className="font-semibold text-ink">{title}</p>
      {children}
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-center justify-between ${strong ? 'text-base font-bold text-ink' : 'text-sm text-subtle'}`}>
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}

/** Panier + commande avec ou sans compte : adresse, ville (frais de livraison), code promo, paiement à la livraison ou par carte. */
export function Checkout({ meta }: { meta: SupplyMeta }) {
  const { t: tf } = useDictionary();
  const { cart, loading } = useCart();
  const { data: me, refetch, unreadable } = useMe();
  const router = useRouter();
  const qc = useQueryClient();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const lien = useRattachement();
  const ville = useChampRepris<string | null>(undefined, meta.shipping.cities.find((c) => c.city === lien.projet?.city)?.city, null);
  const citySel = ville.value;
  const [otherCity, setOtherCity] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState<string | undefined>();
  const [method, setMethod] = useState<'cod' | 'cmi'>(meta.paymentMethods.cod ? 'cod' : 'cmi');
  const [terms, setTerms] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  const canOtherCity = meta.shipping.defaultFeeCents !== null;
  const city = citySel === OTHER ? otherCity.trim() : (citySel ?? '');
  /** Champ affiché qui porte la ville : son erreur s'efface quand la personne le corrige. */
  const cityField = citySel === OTHER ? 'otherCity' : 'citySelect';
  const cartKey = cart ? `${cart.count}-${cart.subtotalCents}` : '';

  // Totaux calculés par l'API (seule autorité sur les prix, la livraison et les remises)
  const totalsQ = useQuery({
    queryKey: ['supply-totals', city, promo, cartKey],
    enabled: city.length >= 2 && !!cart?.items.length,
    retry: false,
    placeholderData: (prev) => prev,
    queryFn: () => supplyFetch<CheckoutTotals>('/api/supply/checkout/totals', { body: { city, promoCode: promo } }),
  });
  const totals = city.length >= 2 && !totalsQ.isError ? (totalsQ.data ?? null) : null;
  const totalsError = totalsQ.isError ? errorMessage(totalsQ.error) : null;

  const placing = useRef(false);
  /** Commande partie sans réponse reçue : son mode de paiement, pour dire quoi faire. */
  const [unanswered, setUnanswered] = useState<'cod' | 'cmi' | null>(null);
  const place = useMutation({
    mutationFn: (body: Record<string, unknown>) => supplyFetch<PlacedOrder>('/api/supply/checkout', { body }),
    onSuccess: (r, body) => {
      lien.envoye();
      const email = String(body.email);
      rememberOrderEmail(r.order.code, email);
      void qc.invalidateQueries({ queryKey: CART_KEY });
      if (r.payment) {
        rememberOrderEmail(r.payment.reference, email);
        setRedirecting(true);
        submitPaymentForm(r.payment.form);
        return;
      }
      router.push(`/supply/commande/${r.order.code}?confirmee=1`);
    },
    onError: (e, body) => {
      placing.current = false;
      lien.refuse(e);
      void qc.invalidateQueries({ queryKey: CART_KEY });
      if (maybePlaced(e)) return setUnanswered(body.paymentMethod as 'cod' | 'cmi');
      // Panier trouvé vide au nouvel essai : la première commande était bien passée, la relecture du panier l'affiche
      if (unanswered && e instanceof ApiError && e.code === 'CART_EMPTY') return;
      // Refus venu du contenu du panier : il est encore plein, donc la première commande n'existe pas
      if (e instanceof ApiError && REFUS_DU_PANIER.has(e.code)) setUnanswered(null);
      const { city: refusedCity, ...others } = fieldErrors(e);
      setErrors(refusedCity ? { ...others, [cityField]: refusedCity } : others);
      toast.danger(errorMessage(e));
    },
  });

  if (unreadable) return <Unavailable onRetry={() => void refetch()} />;
  if (loading || lien.attente) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />;
  const linkStyle = 'mt-4 inline-flex h-11 items-center rounded-full bg-brand px-4 text-sm font-semibold text-white';
  if (!cart?.items.length && unanswered)
    return (
      <ProbablyPlaced title={tf('site.fournitures.commande_probable_titre', 'Votre commande est probablement enregistrée')}>
        <p className="mx-auto mt-1 max-w-xl text-sm text-subtle">
          {me
            ? tf('site.fournitures.commande_probable_compte', 'La réponse du serveur s’est perdue, mais votre panier a été vidé, comme après une commande. Vérifiez dans vos commandes avant d’en passer une autre.')
            : unanswered === 'cod'
              ? tf('site.fournitures.commande_probable_livraison', 'La réponse du serveur s’est perdue, mais votre panier a été vidé, comme après une commande. Attendez l’email de confirmation, avec votre numéro de commande, avant d’en passer une autre.')
              : tf('site.fournitures.commande_probable_carte', 'La réponse du serveur s’est perdue avant l’ouverture de la page de paiement : votre carte n’a pas été débitée. Sans paiement, cette commande s’annule d’elle-même ; vous pouvez en passer une autre.')}
        </p>
        {me ? (
          <Link href="/espace/commandes" className={linkStyle}>{tf('site.fournitures.voir_mes_commandes', 'Voir mes commandes')}</Link>
        ) : unanswered === 'cod' ? (
          <Link href="/supply/suivi" className={linkStyle}>{tf('site.fournitures.suivre_une_commande', 'Suivre une commande')}</Link>
        ) : (
          <Link href="/supply" className={linkStyle}>{tf('site.fournitures.voir_le_catalogue', 'Voir le catalogue')}</Link>
        )}
      </ProbablyPlaced>
    );
  if (!cart?.items.length)
    return (
      <div className="rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-10 text-center">
        <p className="font-semibold text-ink">{tf('site.fournitures.votre_panier_est_vide', 'Votre panier est vide.')}</p>
        <Link href="/supply" className={linkStyle}>{tf('site.fournitures.voir_le_catalogue', 'Voir le catalogue')}</Link>
      </div>
    );

  const blocking = cart.items.some((i) => i.problem);
  const cityOptions: [string, string][] = [...meta.shipping.cities.map((c) => [c.city, `${c.city} · ${c.feeCents ? formatMad(c.feeCents) : tf('site.fournitures.livraison_offerte_ville', 'livraison offerte')}`] as [string, string]), ...(canOtherCity ? [[OTHER, tf('site.fournitures.autre_ville', 'Autre ville · {montant}', { montant: formatMad(meta.shipping.defaultFeeCents!) })] as [string, string]] : [])];

  return (
    <Form
      protege={!place.isPending && !place.isSuccess}
      saisie={{ nom: 'commande', pour: null }}
      validationErrors={errors}
      className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] [&>*]:min-w-0 lg:items-start"
      onSubmit={(e) => {
        e.preventDefault();
        // Double clic, ou Entrée pendant l'envoi : une seule commande
        if (placing.current) return;
        if (!city) return setErrors({ [cityField]: tf('site.fournitures.choisissez_ville_livraison', 'Choisissez votre ville de livraison.') });
        const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        setErrors({});
        placing.current = true;
        place.mutate({
          firstName: f.firstName,
          lastName: f.lastName,
          email: f.email,
          phone: f.phone,
          address: f.address,
          city,
          postalCode: f.postalCode || undefined,
          note: f.note || undefined,
          paymentMethod: method,
          promoCode: promo,
          acceptTerms: terms,
          ...lien.corps(),
        });
      }}
    >
      <div className="flex flex-col gap-6">
        <section aria-labelledby="panier-titre" className="rounded-[var(--radius)] shadow-card bg-card p-4 sm:p-5">
          <h2 id="panier-titre" className="text-lg font-bold text-brand-ink">{tf('site.fournitures.panier_2', 'Panier (')}{cart.count})</h2>
          <div className="mt-3 flex flex-col gap-3">
            <FreeShippingHint />
            <CartLines />
          </div>
        </section>

        <section aria-labelledby="livraison-titre" className="rounded-[var(--radius)] shadow-card bg-card p-4 sm:p-5">
          <h2 id="livraison-titre" className="text-lg font-bold text-brand-ink">{tf('site.fournitures.livraison', 'Livraison')}</h2>
          {!me && (
            <p className="mt-1 text-sm text-subtle">
              {tf('site.fournitures.commande_sans_compte_possible', 'Commande sans compte possible.') + ' '}<Link href="/connexion?suite=/supply/panier" className="font-semibold text-brand-ink underline">{tf('site.fournitures.se_connecter', 'Se connecter')}</Link>{' ' + tf('site.fournitures.pour_retrouver_vos_commandes_dans_votre', 'pour retrouver vos commandes dans votre espace.')}</p>
          )}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <TextField name="firstName" isRequired minLength={2} maxLength={60} autoComplete="given-name" defaultValue={me?.firstName}>
              <Label>{tf('site.fournitures.prenom', 'Prénom')}</Label>
              <Input />
              <FieldError />
            </TextField>
            <TextField name="lastName" isRequired minLength={2} maxLength={60} autoComplete="family-name" defaultValue={me?.lastName}>
              <Label>{tf('site.fournitures.nom', 'Nom')}</Label>
              <Input />
              <FieldError />
            </TextField>
            <TextField name="email" type="email" isRequired maxLength={200} autoComplete="email" defaultValue={me?.email}>
              <Label>{tf('site.fournitures.email', 'Email')}</Label>
              <Input placeholder={tf('site.fournitures.vous_exemple_ma', 'vous@exemple.ma')} />
              <FieldError />
            </TextField>
            <TextField name="phone" type="tel" isRequired autoComplete="tel" defaultValue={me?.phone ?? undefined}>
              <Label>{tf('site.fournitures.telephone', 'Téléphone')}</Label>
              <Input placeholder={tf('site.fournitures.ex_06_12_34_56_78', 'Ex. : 06 12 34 56 78')} />
              <FieldError />
            </TextField>
            <TextField name="address" isRequired minLength={5} maxLength={300} autoComplete="street-address" className="sm:col-span-2">
              <Label>{tf('site.fournitures.adresse', 'Adresse')}</Label>
              <Input placeholder={tf('site.fournitures.n_rue_quartier_cabinet', 'N°, rue, quartier, cabinet…')} />
              <FieldError />
            </TextField>
            <Select value={citySel ?? undefined} onChange={(v) => ville.set(v ? String(v) : null)} isRequired className="w-full" name="citySelect">
              <Label>{tf('site.fournitures.ville', 'Ville')}</Label>
              <Select.Trigger className="h-11">
                <Select.Value>{({ isPlaceholder, defaultChildren }) => (isPlaceholder ? tf('site.fournitures.choisir_la_ville', 'Choisir la ville') : defaultChildren)}</Select.Value>
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover>
                <ListBox>
                  {cityOptions.map(([v, l]) => (
                    <ListBox.Item key={v} id={v} textValue={l}>
                      {l}
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
              <FieldError />
            </Select>
            <TextField name="postalCode" maxLength={10} autoComplete="postal-code">
              <Label>{tf('site.fournitures.code_postal_facultatif', 'Code postal (facultatif)')}</Label>
              <Input inputMode="numeric" />
            </TextField>
            {citySel === OTHER && (
              <TextField name="otherCity" value={otherCity} onChange={setOtherCity} isRequired minLength={2} maxLength={80} autoComplete="address-level2" className="sm:col-span-2">
                <Label>{tf('site.fournitures.nom_de_la_ville', 'Nom de la ville')}</Label>
                <Input />
                <FieldError />
              </TextField>
            )}
            <TextField name="note" maxLength={500} className="sm:col-span-2">
              <Label>{tf('site.fournitures.instructions_de_livraison_facultatif', 'Instructions de livraison (facultatif)')}</Label>
              <TextArea rows={2} placeholder={tf('site.fournitures.horaires_du_cabinet_etage', 'Horaires du cabinet, étage…')} />
            </TextField>
          </div>
        </section>

        {lien.projets.length > 0 && (
          <section className="rounded-[var(--radius)] shadow-card bg-card p-4 sm:p-5">
            <RattacherProjet lien={lien} repris={[ville.repris && tf('projet.repris.ville_livraison', 'ville de livraison')]} />
          </section>
        )}

        <section aria-labelledby="paiement-titre" className="rounded-[var(--radius)] shadow-card bg-card p-4 sm:p-5">
          <h2 id="paiement-titre" className="text-lg font-bold text-brand-ink">{tf('site.fournitures.paiement', 'Paiement')}</h2>
          <RadioGroup value={method} onChange={(v) => setMethod(v as 'cod' | 'cmi')} name="paymentMethod" className="mt-3 gap-2">
            <Label className="sr-only">{tf('site.fournitures.mode_de_paiement', 'Mode de paiement')}</Label>
            {meta.paymentMethods.cod && (
              <Radio value="cod" className="rounded-xl border border-line p-3 data-[selected=true]:border-brand data-[selected=true]:bg-brand-soft">
                <Radio.Content>
                  <Radio.Control>
                    <Radio.Indicator />
                  </Radio.Control>
                  <span>
                    <span className="block font-semibold text-ink">{tf('site.fournitures.paiement_a_la_livraison', 'Paiement à la livraison')}</span>
                    <span className="text-sm text-subtle">{tf('site.fournitures.en_especes_ou_par_cheque_a_la_reception', 'En espèces ou par chèque, à la réception du colis.')}</span>
                  </span>
                </Radio.Content>
              </Radio>
            )}
            {meta.paymentMethods.cmi && (
              <Radio value="cmi" className="rounded-xl border border-line p-3 data-[selected=true]:border-brand data-[selected=true]:bg-brand-soft">
                <Radio.Content>
                  <Radio.Control>
                    <Radio.Indicator />
                  </Radio.Control>
                  <span>
                    <span className="block font-semibold text-ink">{tf('site.fournitures.carte_bancaire', 'Carte bancaire')}</span>
                    <span className="text-sm text-subtle">{tf('site.fournitures.paiement_securise_3_d_secure_sur_la_page', 'Paiement sécurisé 3-D Secure sur la page du CMI. Vos données de carte ne transitent pas par Wisal.')}</span>
                  </span>
                </Radio.Content>
              </Radio>
            )}
          </RadioGroup>
          {/* Virement sur demande et aide au paiement par WhatsApp (21/12/2026) */}
          <PaymentHelp className="mt-3" subject={tf('site.fournitures.objet_paiement', 'ma commande de fournitures ({total} TTC)', { total: formatMad(totals?.totalCents ?? cart.subtotalCents) })} />
        </section>
      </div>

      <aside aria-labelledby="recap-titre" className="flex flex-col gap-4 rounded-[var(--radius)] shadow-card bg-card p-4  sm:p-5 lg:sticky lg:top-24">
        <h2 id="recap-titre" className="text-lg font-bold text-brand-ink">{tf('site.fournitures.recapitulatif', 'Récapitulatif')}</h2>
        <div className="flex items-end gap-2">
          <TextField value={promoInput} onChange={setPromoInput} maxLength={40} className="min-w-0 flex-1">
            <Label className="text-sm">{tf('site.fournitures.code_promo', 'Code promo')}</Label>
            <Input className="h-11 uppercase" autoComplete="off" />
          </TextField>
          <Button
            variant="outline"
            className="h-11"
            isDisabled={!promoInput.trim() || !city}
            onPress={() => setPromo(promoInput.trim().toUpperCase())}
          >
            {tf('site.fournitures.appliquer', 'Appliquer')}</Button>
        </div>
        {!city && promoInput && <p className="text-xs text-subtle">{tf('site.fournitures.choisissez_d_abord_la_ville_pour', 'Choisissez d’abord la ville pour appliquer le code.')}</p>}
        {totalsError && (
          <p role="alert" className="text-sm text-danger">
            {totalsError}{' '}
            {promo && <button type="button" className="font-semibold underline" onClick={() => setPromo(undefined)}>{tf('site.fournitures.retirer_le_code', 'Retirer le code')}</button>}
          </p>
        )}
        <div className="flex flex-col gap-2 border-t border-line pt-3" aria-live="polite">
          <Row label={tf('site.fournitures.sous_total', 'Sous-total')} value={formatMad(totals?.subtotalCents ?? cart.subtotalCents)} />
          {totals && totals.discountCents > 0 && <Row label={tf('site.fournitures.remise_v', 'Remise {code}', { code: totals.promoCode ?? '' })} value={`− ${formatMad(totals.discountCents)}`} />}
          <Row label={tf('site.fournitures.livraison', 'Livraison')} value={totals ? (totals.shippingCents ? formatMad(totals.shippingCents) : tf('site.fournitures.offerte', 'Offerte')) : tf('site.fournitures.selon_la_ville', 'Selon la ville')} />
          <Row label={tf('site.fournitures.total_ttc', 'Total TTC')} value={formatMad(totals?.totalCents ?? cart.subtotalCents)} strong />
          {totals?.vat && totals.vat.totalVatCents > 0 && <Row label={tf('site.fournitures.dont_tva_v', 'dont TVA ({taux})', { taux: totals.vat.rates.map((r) => `${r.rateBp / 100} %`).join(', ') })} value={formatMad(totals.vat.totalVatCents)} />}
        </div>
        <CaseAccord checked={terms} onChange={setTerms} isRequired>
            <span>
              {tf('site.fournitures.j_accepte_les', 'J’accepte les') + ' '}<Link href="/cgv" target="_blank" className="font-semibold text-ink underline">{tf('site.fournitures.conditions_generales_de_vente', 'conditions générales de vente')}</Link>.
            </span>
        </CaseAccord>
        <ErreurChamp>{errors.acceptTerms}</ErreurChamp>
        {unanswered && !place.isPending && (
          <p role="alert" className="text-sm text-danger">{tf('site.fournitures.commande_incertaine', 'Nous n’avons pas reçu la réponse du serveur : votre commande est peut-être déjà enregistrée. Vérifiez votre réseau, puis validez de nouveau : ce panier ne donnera jamais deux commandes.')}</p>
        )}
        <Button type="submit" isDisabled={blocking || !terms} isPending={place.isPending || redirecting} className="h-12 w-full bg-brand font-semibold text-white">
          {method === 'cmi' ? tf('site.fournitures.payer_par_carte', 'Payer par carte') : tf('site.fournitures.valider_la_commande', 'Valider la commande')}
        </Button>
        {blocking && <p className="text-xs text-danger">{tf('site.fournitures.retirez_les_articles_indisponibles_pour', 'Retirez les articles indisponibles pour commander.')}</p>}
        {me && <QuoteButton days={meta.quoteValidityDays} />}
        <p className="text-xs text-subtle">{tf('site.fournitures.vendu_par', 'Vendu par') + ' '}{meta.seller.name}{tf('site.fournitures.vous_recevez_la_confirmation_et_le_suivi', '. Vous recevez la confirmation et le suivi par email.')}</p>
      </aside>
    </Form>
  );
}
