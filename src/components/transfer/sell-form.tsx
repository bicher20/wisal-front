'use client';

import { Button, Checkbox, FieldError, Form, Label, TextArea, TextField, toast } from '@heroui/react';
import { CheckCircle } from '@phosphor-icons/react/dist/ssr';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { FilterSelect } from '@/components/ui/filter-select';
import { clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { loginHref, useMe } from '@/lib/session';
import { CITIES, TIMELINE } from '@/lib/transfer/labels';
import type { TransferMeta } from '@/lib/transfer/types';

/**
 * « Céder mon cabinet » : demande confidentielle traitée par l'équipe Wisal (comme un cabinet de transmission).
 * Rien n'est publié : l'équipe rappelle, aide à préparer l'annonce anonyme et le dossier.
 */
export function SellForm({ meta }: { meta: TransferMeta }) {
  const { data: me, isPending } = useMe();
  const [city, setCity] = useState<string | null>(null);
  const [tx, setTx] = useState<string | null>('full_sale');
  const [revenue, setRevenue] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const send = useMutation({
    mutationFn: (message: string) =>
      clientFetch<{ reference: string }>('/api/leads', {
        body: {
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
  if (!me)
    return (
      <div className="flex flex-col gap-3 rounded-[var(--radius)] border border-line bg-card p-6">
        <p className="font-semibold text-ink">Connectez-vous pour transmettre votre projet en toute confidentialité.</p>
        <p className="text-sm text-subtle">Votre demande est rattachée à votre compte : vous suivez son avancement et échangez avec votre conseiller Wisal.</p>
        <div className="flex flex-wrap gap-2">
          <Link href={loginHref('/transfer/ceder')} className="flex h-11 items-center rounded-xl bg-brand px-5 font-semibold text-white">Se connecter</Link>
          <Link href={`/inscription?suite=${encodeURIComponent('/transfer/ceder')}`} className="flex h-11 items-center rounded-xl border border-line px-5 font-semibold text-ink">Créer un compte</Link>
        </div>
      </div>
    );
  if (send.isSuccess)
    return (
      <div className="flex flex-col items-start gap-3 rounded-[var(--radius)] border border-line bg-card p-6" role="status">
        <CheckCircle size={36} weight="fill" className="text-ok" aria-hidden />
        <h2 className="text-lg font-bold text-ink">Demande {send.data.reference} reçue</h2>
        <p className="text-sm text-subtle">Un conseiller Wisal vous rappelle sous 2 heures ouvrées pour préparer votre annonce anonyme et votre dossier. Rien n’est publié sans votre accord.</p>
        <Link href="/espace/demandes" className="text-sm font-semibold text-brand-ink hover:underline">Suivre mes demandes</Link>
      </div>
    );
  return (
    <Form
      validationErrors={errors}
      className="grid gap-4 rounded-[var(--radius)] border border-line bg-card p-5 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        send.mutate(String(new FormData(e.currentTarget).get('message') ?? ''));
      }}
    >
      <FilterSelect label="Type d’opération" value={tx} onChange={setTx} options={Object.entries(meta.transactions).filter(([k]) => k !== 'wanted')} allLabel="Je ne sais pas encore" />
      <FilterSelect label="Ville du cabinet" value={city} onChange={setCity} options={CITIES.map((c) => [c, c])} allLabel="Choisir une ville" />
      <FilterSelect label="Chiffre d’affaires annuel" value={revenue} onChange={setRevenue} options={Object.entries(meta.revenueRanges)} allLabel="Préfère ne pas indiquer" />
      <FilterSelect label="Calendrier souhaité" value={timeline} onChange={setTimeline} options={Object.entries(TIMELINE)} allLabel="À définir" />
      <TextField name="message" isRequired minLength={20} maxLength={3000} className="sm:col-span-2">
        <Label>Votre projet</Label>
        <TextArea rows={5} placeholder="Activité, nombre de fauteuils, équipe, raisons de la cession, accompagnement envisagé…" />
        <FieldError />
      </TextField>
      <Checkbox isSelected={consent} onChange={setConsent} className="sm:col-span-2">
        <Checkbox.Content className="items-start text-sm text-subtle">
          <Checkbox.Control className="mt-0.5">
            <Checkbox.Indicator />
          </Checkbox.Control>
          J’accepte d’être recontacté par des partenaires Wisal (expert-comptable, financement).
        </Checkbox.Content>
      </Checkbox>
      <Button type="submit" isPending={send.isPending} className="h-12 w-full bg-brand font-semibold text-white sm:col-span-2">Envoyer ma demande confidentielle</Button>
    </Form>
  );
}
