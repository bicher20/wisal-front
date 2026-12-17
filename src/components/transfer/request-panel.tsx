'use client';

import { Button, Checkbox, FieldError, Form, Input, Label, TextArea, TextField, toast } from '@heroui/react';
import { CheckCircle, FolderOpen, LockKey } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { ApiError, clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { loginHref, useMe } from '@/lib/session';
import type { DataRoom, Nda } from '@/lib/transfer/types';

type Props = { listingId: string; slug: string; wanted: boolean; nda: Nda | null };

/**
 * Demande de dossier en 3 temps : présentation du projet → engagement de confidentialité (versionné) → envoi.
 * Ensuite : validation du profil par l'équipe Wisal, puis ouverture du dossier par le cédant.
 */
export function RequestPanel({ listingId, slug, wanted, nda }: Props) {
  const { data: me, isPending } = useMe();
  const here = `/transfer/annonce/${slug}`;

  // Repreneur déjà approuvé : le dossier répond (sinon 403, ce qui est normal)
  const room = useQuery({
    queryKey: ['transfer-room', listingId],
    enabled: !!me,
    retry: false,
    queryFn: async () => {
      try {
        return await clientFetch<DataRoom>(`/api/transfer/listings/${listingId}/documents`);
      } catch (e) {
        if (e instanceof ApiError && (e.status === 403 || e.status === 404)) return null;
        throw e;
      }
    },
  });

  if (isPending) return <div className="h-72 animate-pulse rounded-[var(--radius)] bg-page" />;

  if (wanted)
    return (
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-bold text-ink">Vous cédez un cabinet qui correspond ?</h2>
        <p className="text-sm text-subtle">Ce repreneur cherche un cabinet. L’équipe Wisal fait l’intermédiaire en toute confidentialité.</p>
        <Link href={me ? '/espace/messages' : loginHref('/espace/messages')} className="flex h-12 items-center justify-center rounded-xl bg-brand font-semibold text-white hover:bg-brand-ink">
          Écrire à l’équipe Wisal
        </Link>
      </div>
    );

  if (!me)
    return (
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-bold text-ink">Recevoir le dossier complet</h2>
        <p className="text-sm text-subtle">Identité du cabinet, adresse, chiffres détaillés et documents : réservés aux repreneurs identifiés qui acceptent l’engagement de confidentialité.</p>
        <Link href={loginHref(here)} className="flex h-12 items-center justify-center rounded-xl bg-brand font-semibold text-white hover:bg-brand-ink">
          Se connecter pour demander le dossier
        </Link>
        <Link href={`/inscription?suite=${encodeURIComponent(here)}`} className="flex h-12 items-center justify-center rounded-xl border border-line font-semibold text-ink hover:bg-page">
          Créer un compte gratuit
        </Link>
      </div>
    );

  if (room.data)
    return (
      <div className="flex flex-col items-start gap-3">
        <FolderOpen size={34} weight="fill" className="text-ok" aria-hidden />
        <h2 className="text-lg font-bold text-ink">{room.data.role === 'editor' ? 'Votre annonce' : 'Accès au dossier accordé'}</h2>
        <p className="text-sm text-subtle">{room.data.items.length} document{room.data.items.length > 1 ? 's' : ''} dans le dossier.</p>
        <Link href={`/transfer/dossier/${listingId}`} className="flex h-12 w-full items-center justify-center rounded-xl bg-brand font-semibold text-white hover:bg-brand-ink">
          Ouvrir le dossier
        </Link>
      </div>
    );

  return <RequestForm listingId={listingId} nda={nda} />;
}

function RequestForm({ listingId, nda }: { listingId: string; nda: Nda | null }) {
  const qc = useQueryClient();
  const [step, setStep] = useState<'project' | 'nda' | 'sent' | 'already'>('project');
  const [message, setMessage] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const send = useMutation({
    mutationFn: () => clientFetch<{ id: string; status: string }>(`/api/transfer/listings/${listingId}/access`, { body: { message, acceptNda: true, ndaVersion: nda?.version ?? '' } }),
    onSuccess: () => {
      setStep('sent');
      void qc.invalidateQueries({ queryKey: ['my-requests'] });
    },
    onError: (e) => {
      if (e instanceof ApiError && e.code === 'ALREADY_REQUESTED') return setStep('already');
      if (e instanceof ApiError && e.code === 'NDA_OUTDATED') {
        toast.danger(e.message);
        window.location.reload();
        return;
      }
      setErrors(fieldErrors(e));
      if (fieldErrors(e).message) setStep('project');
      toast.danger(errorMessage(e));
    },
  });

  if (step === 'sent' || step === 'already')
    return (
      <div className="flex flex-col items-start gap-3" role="status">
        <CheckCircle size={36} weight="fill" className="text-ok" aria-hidden />
        <h2 className="text-lg font-bold text-ink">{step === 'sent' ? 'Demande envoyée' : 'Demande déjà envoyée'}</h2>
        <ol className="grid gap-2 text-sm text-subtle">
          <li className="flex gap-2"><span className="font-semibold text-ok">1.</span> Engagement de confidentialité accepté{step === 'sent' && nda ? ` (version ${nda.version})` : ''}</li>
          <li className="flex gap-2"><span className="font-semibold text-brand-ink">2.</span> L’équipe Wisal étudie votre profil et vous rappelle</li>
          <li className="flex gap-2"><span className="font-semibold text-subtle-2">3.</span> Le cédant ouvre son dossier : vous êtes prévenu par notification</li>
        </ol>
        <Link href="/espace/demandes" className="text-sm font-semibold text-brand-ink hover:underline">Suivre mes demandes</Link>
      </div>
    );

  if (step === 'nda')
    return (
      <div className="flex flex-col gap-4">
        <h2 className="flex items-center gap-2 text-lg font-bold text-ink"><LockKey size={20} aria-hidden /> Engagement de confidentialité</h2>
        {nda ? (
          <div tabIndex={0} aria-label="Texte de l’engagement de confidentialité" className="max-h-72 overflow-y-auto whitespace-pre-line rounded-xl border border-line bg-page p-4 text-xs leading-relaxed text-ink">
            {nda.text}
          </div>
        ) : (
          <p role="alert" className="text-sm text-danger">Texte indisponible pour le moment. Réessayez dans un instant.</p>
        )}
        <Checkbox isSelected={accepted} onChange={setAccepted} isDisabled={!nda}>
          <Checkbox.Content className="items-start text-sm text-ink">
            <Checkbox.Control className="mt-0.5">
              <Checkbox.Indicator />
            </Checkbox.Control>
            J’ai lu et j’accepte l’engagement de confidentialité{nda ? ` (version ${nda.version})` : ''}. Mon acceptation est enregistrée et vaut signature.
          </Checkbox.Content>
        </Checkbox>
        <div className="flex gap-2">
          <Button variant="secondary" onPress={() => setStep('project')}>Retour</Button>
          <Button isPending={send.isPending} isDisabled={!accepted || !nda} onPress={() => send.mutate()} className="flex-1 bg-brand font-semibold text-white">
            Accepter et envoyer
          </Button>
        </div>
      </div>
    );

  return (
    <Form
      validationErrors={errors}
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setStep('nda');
      }}
    >
      <h2 className="text-lg font-bold text-ink">Demander le dossier</h2>
      <p className="text-sm text-subtle">Étape 1 sur 2 — présentez votre projet de reprise : il est lu par l’équipe Wisal avant toute transmission au cédant.</p>
      <TextField name="message" value={message} onChange={setMessage} isRequired minLength={20} maxLength={3000}>
        <Label>Votre projet</Label>
        <TextArea rows={5} placeholder="Votre parcours, votre calendrier, votre financement (apport, banque)…" />
        <FieldError />
      </TextField>
      <Button type="submit" className="h-12 w-full bg-brand font-semibold text-white">Continuer</Button>
      <FinanceLink listingId={listingId} />
    </Form>
  );
}

/** « Financer cette reprise » : lead Finance prérempli pour l'équipe Wisal. */
function FinanceLink({ listingId }: { listingId: string }) {
  const [open, setOpen] = useState(false);
  const [contribution, setContribution] = useState('');
  const [done, setDone] = useState<string | null>(null);
  const send = useMutation({
    mutationFn: () => clientFetch<{ reference: string }>(`/api/transfer/listings/${listingId}/finance`, { body: { personalContribution: contribution ? Number(contribution.replace(/\D/g, '')) : undefined } }),
    onSuccess: (r) => setDone(r.reference),
    onError: (e) => toast.danger(errorMessage(e)),
  });
  if (done) return <p className="text-sm text-ok" role="status">Demande de financement {done} envoyée : l’équipe Wisal vous rappelle.</p>;
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="self-start text-sm font-semibold text-brand-ink hover:underline">
        Besoin d’un financement pour cette reprise ?
      </button>
    );
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line p-3">
      <TextField value={contribution} onChange={setContribution} inputMode="numeric">
        <Label>Apport personnel (MAD, facultatif)</Label>
        <Input placeholder="Ex. 300 000" />
      </TextField>
      <Button variant="outline" isPending={send.isPending} onPress={() => send.mutate()}>Être rappelé pour le financement</Button>
    </div>
  );
}
