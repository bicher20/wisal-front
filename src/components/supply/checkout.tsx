'use client';

import { Button, Checkbox, FieldError, Form, Input, Label, ListBox, Radio, RadioGroup, Select, TextArea, TextField, toast } from '@heroui/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { useMe } from '@/lib/session';
import { rememberOrderEmail, submitPaymentForm, supplyFetch } from '@/lib/supply/client';
import { formatMad } from '@/lib/supply/format';
import type { CheckoutTotals, PlacedOrder, SupplyMeta } from '@/lib/supply/types';
import { CART_KEY, useCart } from './cart-context';
import { CartLines, FreeShippingHint } from './cart-drawer';
import { downloadQuote } from './quote';

/** Devis PDF nominatif du panier (prix garantis pendant la durée de validité réglée par l'équipe). */
function QuoteButton({ days }: { days: number }) {
  const m = useMutation({
    mutationFn: () => supplyFetch<{ id: string; number: string }>('/api/supply/quotes', { method: 'POST' }),
    onSuccess: (q) => downloadQuote(q.id, q.number).catch((e) => toast.danger(errorMessage(e))),
    onError: (e) => toast.danger(errorMessage(e)),
  });
  return (
    <Button variant="ghost" isPending={m.isPending} onPress={() => m.mutate()} className="h-11 font-semibold text-brand-ink">
      Télécharger un devis PDF (valable {days} jours)
    </Button>
  );
}

const OTHER = '__autre__';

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
  const { cart, loading } = useCart();
  const { data: me } = useMe();
  const router = useRouter();
  const qc = useQueryClient();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [citySel, setCitySel] = useState<string | null>(null);
  const [otherCity, setOtherCity] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState<string | undefined>();
  const [method, setMethod] = useState<'cod' | 'cmi'>(meta.paymentMethods.cod ? 'cod' : 'cmi');
  const [terms, setTerms] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  const canOtherCity = meta.shipping.defaultFeeCents !== null;
  const city = citySel === OTHER ? otherCity.trim() : (citySel ?? '');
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

  const place = useMutation({
    mutationFn: (body: Record<string, unknown>) => supplyFetch<PlacedOrder>('/api/supply/checkout', { body }),
    onSuccess: (r, body) => {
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
    onError: (e) => {
      setErrors(fieldErrors(e));
      toast.danger(errorMessage(e));
      void qc.invalidateQueries({ queryKey: CART_KEY });
    },
  });

  if (loading) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />;
  if (!cart?.items.length)
    return (
      <div className="rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-10 text-center">
        <p className="font-semibold text-ink">Votre panier est vide.</p>
        <Link href="/supply" className="mt-4 inline-flex h-11 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-white">Voir le catalogue</Link>
      </div>
    );

  const blocking = cart.items.some((i) => i.problem);
  const cityOptions: [string, string][] = [...meta.shipping.cities.map((c) => [c.city, `${c.city} · ${c.feeCents ? formatMad(c.feeCents) : 'livraison offerte'}`] as [string, string]), ...(canOtherCity ? [[OTHER, `Autre ville · ${formatMad(meta.shipping.defaultFeeCents!)}`] as [string, string]] : [])];

  return (
    <Form
      validationErrors={errors}
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start"
      onSubmit={(e) => {
        e.preventDefault();
        if (!city) return setErrors({ city: 'Choisissez votre ville de livraison.' });
        const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        setErrors({});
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
        });
      }}
    >
      <div className="flex flex-col gap-6">
        <section aria-labelledby="panier-titre" className="rounded-[var(--radius)] border border-line bg-card p-4 sm:p-5">
          <h2 id="panier-titre" className="text-lg font-bold text-ink">Panier ({cart.count})</h2>
          <div className="mt-3 flex flex-col gap-3">
            <FreeShippingHint />
            <CartLines />
          </div>
        </section>

        <section aria-labelledby="livraison-titre" className="rounded-[var(--radius)] border border-line bg-card p-4 sm:p-5">
          <h2 id="livraison-titre" className="text-lg font-bold text-ink">Livraison</h2>
          {!me && (
            <p className="mt-1 text-sm text-subtle">
              Commande sans compte possible. <Link href="/connexion?suite=/supply/panier" className="font-semibold text-brand-ink underline">Se connecter</Link> pour retrouver vos commandes dans votre espace.
            </p>
          )}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <TextField name="firstName" isRequired minLength={2} maxLength={60} autoComplete="given-name" defaultValue={me?.firstName}>
              <Label>Prénom</Label>
              <Input />
              <FieldError />
            </TextField>
            <TextField name="lastName" isRequired minLength={2} maxLength={60} autoComplete="family-name" defaultValue={me?.lastName}>
              <Label>Nom</Label>
              <Input />
              <FieldError />
            </TextField>
            <TextField name="email" type="email" isRequired maxLength={200} autoComplete="email" defaultValue={me?.email}>
              <Label>Email</Label>
              <Input placeholder="vous@exemple.ma" />
              <FieldError />
            </TextField>
            <TextField name="phone" type="tel" isRequired autoComplete="tel" defaultValue={me?.phone ?? undefined}>
              <Label>Téléphone</Label>
              <Input placeholder="Ex. : 06 12 34 56 78" />
              <FieldError />
            </TextField>
            <TextField name="address" isRequired minLength={5} maxLength={300} autoComplete="street-address" className="sm:col-span-2">
              <Label>Adresse</Label>
              <Input placeholder="N°, rue, quartier, cabinet…" />
              <FieldError />
            </TextField>
            <Select value={citySel ?? undefined} onChange={(v) => setCitySel(v ? String(v) : null)} isRequired isInvalid={!!errors.city} className="w-full" name="citySelect">
              <Label>Ville</Label>
              <Select.Trigger className="h-11">
                <Select.Value>{({ isPlaceholder, defaultChildren }) => (isPlaceholder ? 'Choisir la ville' : defaultChildren)}</Select.Value>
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
              {errors.city && <p className="text-xs text-danger">{errors.city}</p>}
            </Select>
            <TextField name="postalCode" maxLength={10} autoComplete="postal-code">
              <Label>Code postal (facultatif)</Label>
              <Input inputMode="numeric" />
            </TextField>
            {citySel === OTHER && (
              <TextField value={otherCity} onChange={setOtherCity} isRequired minLength={2} maxLength={80} autoComplete="address-level2" className="sm:col-span-2">
                <Label>Nom de la ville</Label>
                <Input />
              </TextField>
            )}
            <TextField name="note" maxLength={500} className="sm:col-span-2">
              <Label>Instructions de livraison (facultatif)</Label>
              <TextArea rows={2} placeholder="Horaires du cabinet, étage…" />
            </TextField>
          </div>
        </section>

        <section aria-labelledby="paiement-titre" className="rounded-[var(--radius)] border border-line bg-card p-4 sm:p-5">
          <h2 id="paiement-titre" className="text-lg font-bold text-ink">Paiement</h2>
          <RadioGroup value={method} onChange={(v) => setMethod(v as 'cod' | 'cmi')} name="paymentMethod" className="mt-3 gap-2">
            <Label className="sr-only">Mode de paiement</Label>
            {meta.paymentMethods.cod && (
              <Radio value="cod" className="rounded-xl border border-line p-3 data-[selected=true]:border-brand data-[selected=true]:bg-brand-soft">
                <Radio.Content>
                  <Radio.Control>
                    <Radio.Indicator />
                  </Radio.Control>
                  <span>
                    <span className="block font-semibold text-ink">Paiement à la livraison</span>
                    <span className="text-sm text-subtle">En espèces ou par chèque, à la réception du colis.</span>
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
                    <span className="block font-semibold text-ink">Carte bancaire</span>
                    <span className="text-sm text-subtle">Paiement sécurisé 3-D Secure sur la page du CMI. Vos données de carte ne transitent pas par Wisal.</span>
                  </span>
                </Radio.Content>
              </Radio>
            )}
          </RadioGroup>
        </section>
      </div>

      <aside aria-labelledby="recap-titre" className="flex flex-col gap-4 rounded-[var(--radius)] border border-line bg-card p-4 shadow-card sm:p-5 lg:sticky lg:top-24">
        <h2 id="recap-titre" className="text-lg font-bold text-ink">Récapitulatif</h2>
        <div className="flex items-end gap-2">
          <TextField value={promoInput} onChange={setPromoInput} maxLength={40} className="flex-1">
            <Label className="text-sm">Code promo</Label>
            <Input className="h-11 uppercase" autoComplete="off" />
          </TextField>
          <Button
            variant="outline"
            className="h-11"
            isDisabled={!promoInput.trim() || !city}
            onPress={() => setPromo(promoInput.trim().toUpperCase())}
          >
            Appliquer
          </Button>
        </div>
        {!city && promoInput && <p className="text-xs text-subtle">Choisissez d’abord la ville pour appliquer le code.</p>}
        {totalsError && (
          <p role="alert" className="text-sm text-danger">
            {totalsError}{' '}
            {promo && <button type="button" className="font-semibold underline" onClick={() => setPromo(undefined)}>Retirer le code</button>}
          </p>
        )}
        <div className="flex flex-col gap-2 border-t border-line pt-3" aria-live="polite">
          <Row label="Sous-total" value={formatMad(totals?.subtotalCents ?? cart.subtotalCents)} />
          {totals && totals.discountCents > 0 && <Row label={`Remise ${totals.promoCode ?? ''}`} value={`− ${formatMad(totals.discountCents)}`} />}
          <Row label="Livraison" value={totals ? (totals.shippingCents ? formatMad(totals.shippingCents) : 'Offerte') : 'Selon la ville'} />
          <Row label="Total TTC" value={formatMad(totals?.totalCents ?? cart.subtotalCents)} strong />
          {totals?.vat && totals.vat.totalVatCents > 0 && <Row label={`dont TVA (${totals.vat.rates.map((r) => `${r.rateBp / 100} %`).join(', ')})`} value={formatMad(totals.vat.totalVatCents)} />}
        </div>
        <Checkbox isSelected={terms} onChange={setTerms} isRequired>
          <Checkbox.Content className="items-start text-sm text-subtle">
            <Checkbox.Control className="mt-0.5">
              <Checkbox.Indicator />
            </Checkbox.Control>
            <span>
              J’accepte les <Link href="/cgv" target="_blank" className="font-semibold text-ink underline">conditions générales de vente</Link>.
            </span>
          </Checkbox.Content>
        </Checkbox>
        {errors.acceptTerms && <p className="text-xs text-danger">{errors.acceptTerms}</p>}
        <Button type="submit" isDisabled={blocking || !terms} isPending={place.isPending || redirecting} className="h-12 w-full bg-brand font-semibold text-white">
          {method === 'cmi' ? 'Payer par carte' : 'Valider la commande'}
        </Button>
        {blocking && <p className="text-xs text-danger">Retirez les articles indisponibles pour commander.</p>}
        {me && <QuoteButton days={meta.quoteValidityDays} />}
        <p className="text-xs text-subtle">Vendu par {meta.seller.name}. Vous recevez la confirmation et le suivi par email.</p>
      </aside>
    </Form>
  );
}
