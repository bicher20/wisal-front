'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, Checkbox, TextArea, TextField, toast } from '@heroui/react';
import { Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
import { CheckCircle } from '@phosphor-icons/react/dist/ssr';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { GuestContactFields, guestContactFrom } from '@/components/forms/guest-contact-fields';
import { FilterSelect } from '@/components/ui/filter-select';
import { clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { loginHref, useMe } from '@/lib/session';
import { TIMELINE } from '@/lib/transfer/labels';
import type { TransferMeta } from '@/lib/transfer/types';
import { useCities } from '@/lib/content/use-dictionary';

/**
 * « Céder mon cabinet » : demande confidentielle traitée par l'équipe Wisal (comme un cabinet de transmission).
 * Rien n'est publié : l'équipe rappelle, aide à préparer l'annonce anonyme et le dossier.
 * Sans compte : nom, téléphone et email (la demande rejoint l'espace du compte créé plus tard avec le même email).
 */
export function SellForm({ meta }: { meta: TransferMeta }) {
  const { t: tf } = useDictionary();
  // Villes : liste unique modifiable dans l'admin (Libellés et listes > Villes proposées)
  const CITIES = useCities();
  const { data: me, isPending } = useMe();
  const [city, setCity] = useState<string | null>(null);
  const [tx, setTx] = useState<string | null>('full_sale');
  const [revenue, setRevenue] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const send = useMutation({
    mutationFn: ({ message, guest }: { message: string; guest?: ReturnType<typeof guestContactFrom> }) =>
      clientFetch<{ reference: string }>('/api/leads', {
        body: {
          ...guest,
          rubric: 'transfer',
          type: 'cession_cabinet',
          city: city ?? undefined,
          message,
          data: { transaction: tx, revenueRange: revenue, timeline },
          source: { landingPage: '/transfer/ceder' },
          partnerConsent: consent,
        },
      }),
    onError: (e) => {
      setErrors(fieldErrors(e));
      toast.danger(errorMessage(e));
    },
  });

  if (isPending) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />;
  if (send.isSuccess)
    return (
      <div className="flex flex-col items-start gap-3 rounded-[var(--radius)] shadow-card bg-card p-6" role="status">
        <CheckCircle size={36} weight="fill" className="text-ok" aria-hidden />
        <h2 className="text-lg font-bold text-brand-ink">{tf('form.cession.demande', 'Demande')}{' '}{send.data.reference} {' '}{tf('form.cession.recue', 'reçue')}</h2>
        <p className="text-sm text-subtle">{tf('form.cession.un_conseiller_wisal_vous_rappelle_sous_2', 'Un conseiller Wisal vous rappelle sous 2 heures ouvrées pour préparer votre annonce anonyme et votre dossier. Rien n’est publié sans votre accord.')}</p>
        {me ? (
          <Link href="/espace/demandes" className="text-sm font-semibold text-brand-ink hover:underline">{tf('form.cession.suivre_mes_demandes', 'Suivre mes demandes')}</Link>
        ) : (
          <p className="text-sm text-subtle">
            {tf('form.cession.pour_suivre_votre_demande_en_ligne', 'Pour suivre votre demande en ligne,')}{' '}<Link href={`/inscription?suite=${encodeURIComponent('/espace/demandes')}`} className="font-semibold text-brand-ink hover:underline">{tf('form.cession.creez_votre_compte', 'créez votre compte')}</Link> {' '}{tf('form.cession.avec_le_meme_email', 'avec le même email.')}</p>
        )}
      </div>
    );
  return (
    <Form
      saisie="ceder"
      validationErrors={errors}
      className="relative grid gap-4 rounded-[var(--radius)] shadow-card bg-card p-5 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget));
        send.mutate({ message: String(f.message ?? ''), guest: me ? undefined : guestContactFrom(f) });
      }}
    >
      {!me && <GuestContactFields />}
      {!me && (
        <p className="self-end text-xs text-subtle-2">
          {tf('form.cession.deja_inscrit', 'Déjà inscrit ?')}{' '}<Link href={loginHref('/transfer/ceder')} className="font-semibold text-brand-ink hover:underline">{tf('form.cession.se_connecter', 'Se connecter')}</Link> {' '}{tf('form.cession.pour_suivre_la_demande_dans_votre_espace', 'pour suivre la demande dans votre espace.')}</p>
      )}
      <FilterSelect label={tf('form.cession.type_d_operation', 'Type d’opération')} value={tx} onChange={setTx} options={Object.entries(meta.transactions).filter(([k]) => k !== 'wanted')} allLabel={tf('form.cession.je_ne_sais_pas_encore', 'Je ne sais pas encore')} optional />
      <FilterSelect label={tf('form.cession.ville_du_cabinet', 'Ville du cabinet')} value={city} onChange={setCity} options={CITIES.map((c) => [c, c])} allLabel={tf('form.cession.choisir_une_ville', 'Choisir une ville')} optional />
      <FilterSelect label={tf('form.cession.chiffre_d_affaires_annuel', 'Chiffre d’affaires annuel')} value={revenue} onChange={setRevenue} options={Object.entries(meta.revenueRanges)} allLabel={tf('form.cession.prefere_ne_pas_indiquer', 'Préfère ne pas indiquer')} optional />
      <FilterSelect label={tf('form.cession.calendrier_souhaite', 'Calendrier souhaité')} value={timeline} onChange={setTimeline} options={Object.entries(TIMELINE)} allLabel={tf('form.cession.a_definir', 'À définir')} optional />
      <TextField name="message" isRequired minLength={20} maxLength={3000} className="sm:col-span-2">
        <Label>{tf('form.cession.votre_projet', 'Votre projet')}</Label>
        <TextArea rows={5} placeholder={tf('form.cession.activite_nombre_de_fauteuils_equipe', 'Activité, nombre de fauteuils, équipe, raisons de la cession, accompagnement envisagé…')} />
        <FieldError />
      </TextField>
      <Checkbox isSelected={consent} onChange={setConsent} className="sm:col-span-2">
        <Checkbox.Content className="items-start text-sm text-subtle">
          <Checkbox.Control className="mt-0.5">
            <Checkbox.Indicator />
          </Checkbox.Control>
          {tf('form.cession.j_accepte_d_etre_recontacte_par_des', 'J’accepte d’être recontacté par des partenaires Wisal (expert-comptable, financement).')}</Checkbox.Content>
      </Checkbox>
      <Button type="submit" isPending={send.isPending} className="h-12 w-full bg-brand font-semibold text-white sm:col-span-2">{tf('form.cession.envoyer_ma_demande_confidentielle', 'Envoyer ma demande confidentielle')}</Button>
    </Form>
  );
}
