'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, Input, TextField, toast } from '@heroui/react';
import { Label } from '@/components/ui/field-label';
import { EnvelopeSimple } from '@phosphor-icons/react/dist/ssr';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError, clientFetch } from '@/lib/api';

/** Inscription à la newsletter (double opt-in : un email de confirmation est envoyé). */
export function NewsletterBox({ source = 'media' }: { source?: string }) {
  const { t: tf } = useDictionary();
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const sub = useMutation({
    mutationFn: () => clientFetch('/api/newsletter/subscribe', { body: { email, source } }),
    onSuccess: () => setDone(true),
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : tf('site.actualites.inscription_impossible_reessayez', 'Inscription impossible. Réessayez.')),
  });
  return (
    <section aria-labelledby="nl-title" className="@container rounded-[var(--radius)] border border-line bg-brand-soft p-5">
      <p id="nl-title" className="flex items-center gap-2 font-display text-lg font-bold text-ink">
        <EnvelopeSimple size={22} className="text-brand" aria-hidden />{' ' + tf('site.actualites.la_lettre_de_wisal', 'La lettre de Wisal')}</p>
      {done ? (
        <p role="status" className="mt-2 text-sm text-ink">
          {tf('site.actualites.merci_confirmez_votre_inscription_grace', 'Merci ! Confirmez votre inscription grâce au lien envoyé à') + ' '}<strong>{email}</strong>.
        </p>
      ) : (
        <>
          <p className="mt-1 text-sm text-subtle">{tf('site.actualites.les_nouveaux_articles_et_guides_du', 'Les nouveaux articles et guides du dentaire au Maroc, une fois par mois. Désinscription en un clic.')}</p>
          <form
            className="mt-3 flex flex-col gap-2 @md:flex-row @md:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              sub.mutate();
            }}
          >
            <TextField value={email} onChange={setEmail} type="email" isRequired autoComplete="email" aria-label={tf('site.actualites.votre_email', 'Votre email')} className="flex-1">
              <Label className="sr-only">{tf('site.actualites.votre_email', 'Votre email')}</Label>
              <Input placeholder={tf('site.actualites.vous_exemple_ma', 'vous@exemple.ma')} className="bg-card" />
            </TextField>
            <Button type="submit" isPending={sub.isPending} className="h-10 shrink-0 bg-brand font-semibold text-white">
              {tf('site.actualites.s_inscrire', 'S’inscrire')}</Button>
          </form>
        </>
      )}
    </section>
  );
}
