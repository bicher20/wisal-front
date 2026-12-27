'use client';

import { Button, TextArea, TextField, toast } from '@heroui/react';
import { CheckCircle } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { RattacherProjet } from '@/components/cabinet/rattacher-projet';
import { FieldError } from '@/components/forms/field-error';
import { Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { useParametre } from '@/lib/cabinet/adresse';
import { useRattachement } from '@/lib/cabinet/rattachement';
import { useDictionary } from '@/lib/content/use-dictionary';

/** Recrutement accompagné : la recherche est confiée à l'équipe Wisal (POST /api/career/assist). */
export function AccompagnementRecrutement() {
  const { t: tf } = useDictionary();
  const qc = useQueryClient();
  const lien = useRattachement();
  const ouvert = useParametre('recherche') === '1';
  const [message, setMessage] = useState('');
  const envoi = useMutation({
    mutationFn: () => clientFetch<{ reference: string }>('/api/career/assist', { body: { message: message.trim(), ...lien.corps() } }),
    onSuccess: () => {
      lien.envoye();
      void qc.invalidateQueries({ queryKey: ['my-requests'] });
    },
    onError: (e) => {
      lien.refuse(e);
      toast.danger(errorMessage(e));
    },
  });
  const erreurs = useMemo(() => fieldErrors(envoi.error), [envoi.error]);
  return (
    <details open={ouvert} className="rounded-[var(--radius)] bg-card shadow-card">
      <summary className="flex min-h-14 cursor-pointer flex-col justify-center px-5 py-4">
        <span className="font-semibold text-brand-ink">{tf('projet.recrutement.titre', 'Confier ma recherche à l’équipe Wisal')}</span>
        <span className="text-sm text-subtle">{tf('projet.recrutement.texte', 'Décrivez le poste : un conseiller vous recontacte.')}</span>
      </summary>
      <div className="px-5 pb-5">
        {envoi.data ? (
          <div role="status" className="flex items-start gap-3">
            <CheckCircle size={28} weight="fill" className="shrink-0 text-ok" aria-hidden />
            <p className="text-sm text-subtle"><strong className="block text-ink">{tf('projet.recrutement.envoyee', 'Demande {reference} envoyée', { reference: envoi.data.reference })}</strong> <Link href="/espace/demandes" className="font-semibold text-brand-ink hover:underline">{tf('projet.recrutement.suivre', 'Suivre ma demande')}</Link></p>
          </div>
        ) : (
          <Form saisie={{ nom: 'recrutement', pour: null }} validationErrors={erreurs} className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); envoi.mutate(); }}>
            <TextField name="message" value={message} onChange={setMessage} isRequired minLength={10} maxLength={3000}>
              <Label>{tf('projet.recrutement.besoin', 'Votre besoin')}</Label>
              <TextArea rows={4} placeholder={tf('projet.recrutement.exemple', 'Ex. : assistante dentaire à plein temps, à partir de septembre')} />
              <FieldError />
            </TextField>
            <RattacherProjet lien={lien} />
            <Button type="submit" isPending={envoi.isPending} className="h-12 bg-brand px-6 font-semibold text-white sm:self-start">{tf('projet.recrutement.envoyer', 'Envoyer ma demande')}</Button>
          </Form>
        )}
      </div>
    </details>
  );
}
