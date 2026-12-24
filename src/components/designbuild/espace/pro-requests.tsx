'use client';

import { Button, Input, TextArea, TextField, toast } from '@heroui/react';
import { Form } from '@/components/forms/form';
import { StaleNotice } from '@/components/stale-notice';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
import { ArrowLeft, Envelope, Phone } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { LoadFailure } from '@/components/load-failure';
import { RemovePiece } from '@/components/remove-piece';
import { ApiError, clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { mad, RUBRIC_COPY } from '@/lib/designbuild/format';
import type { ProRequestDetail, ProRequestItem } from '@/lib/designbuild/types';
import { formatDate } from '@/lib/format';
import { DocButton, Facts, FORWARD_STATUS as FORWARD_STATUS_DEFAULT, projectFacts, useDesignBuildMeta, useOpenDocument } from './shared';
import { useDictionary } from '@/lib/content/use-dictionary';

/** Demandes transmises par l'équipe Wisal au professionnel (jamais les autres). */
export function ProRequests() {
  const { t: tf } = useDictionary();
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const FORWARD_STATUS = dictionary.labels('statut.transmission', FORWARD_STATUS_DEFAULT);
  const meta = useDesignBuildMeta();
  const q = useQuery({ queryKey: ['pro-requests'], queryFn: () => clientFetch<{ items: ProRequestItem[] }>('/api/pros/me/requests') });
  return (
    <>
      <Link href="/espace/pro" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-subtle hover:text-ink">
        <ArrowLeft size={16} aria-hidden />{' ' + tf('espace.projets.espace_professionnel', 'Espace professionnel')}</Link>
      <PageTitle title={tf('espace.projets.demandes_recues', 'Demandes reçues')} subtitle={tf('espace.projets.projets_que_l_equipe_wisal_vous_a', 'Projets que l’équipe Wisal vous a transmis. Répondez par un devis PDF ou déclinez.')} />
      <StaleNotice query={q} />
      {q.isPending ? (
        <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : !q.data ? (
        <p role="alert" className="text-sm text-danger">{tf('espace.projets.chargement_impossible_reessayez_dans_un', 'Chargement impossible. Réessayez dans un instant.')}</p>
      ) : q.data.items.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] shadow-card bg-card">
          {q.data.items.map((r) => {
            const st = FORWARD_STATUS[r.status]!;
            const facts = projectFacts(r.details, meta.data).slice(0, 2).map(([, v]) => v).join(' · ');
            return (
              <li key={r.forwardId} className="relative flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-page">
                <div className="min-w-0">
                  <Link href={`/espace/pro/demandes/${r.forwardId}`} className="font-semibold text-ink after:absolute after:inset-0 after:content-['']">
                    {RUBRIC_COPY[r.rubric].short} · {r.city} · {r.reference}
                  </Link>
                  <p className="text-sm text-subtle">{facts}{' ' + tf('espace.projets.recue_le', '· reçue le') + ' '}{formatDate(r.forwardedAt)}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.tone}`}>{st.label}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title={tf('espace.projets.aucune_demande_pour_l_instant', 'Aucune demande pour l’instant')} text={tf('espace.projets.des_que_l_equipe_wisal_vous_transmet_un', 'Dès que l’équipe Wisal vous transmet un projet, vous êtes prévenu par email et il apparaît ici. Un profil complet, avec des photos de réalisations, est sélectionné plus souvent.')} action={<Link href="/espace/pro" className="rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white">{tf('espace.projets.completer_mon_profil', 'Compléter mon profil')}</Link>} />
      )}
    </>
  );
}

export function ProRequestView() {
  const { t: tf } = useDictionary();
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const FORWARD_STATUS = dictionary.labels('statut.transmission', FORWARD_STATUS_DEFAULT);
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const meta = useDesignBuildMeta();
  const openDoc = useOpenDocument();
  const key = ['pro-request', id];
  const q = useQuery({ queryKey: key, queryFn: () => clientFetch<ProRequestDetail>(`/api/pros/me/requests/${id}`) });
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: key });
    void qc.invalidateQueries({ queryKey: ['pro-requests'] });
  };
  if (q.isPending) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />;
  if (!q.data) return <LoadFailure error={q.error} onRetry={() => void q.refetch()}>{q.error instanceof ApiError && q.error.status === 404 ? tf('espace.projets.demande_introuvable', 'Demande introuvable.') : tf('espace.projets.chargement_impossible', 'Chargement impossible.')}</LoadFailure>;
  const r = q.data;
  const st = FORWARD_STATUS[r.status]!;
  const closed = r.projectStatus === 'cancelled' || r.projectStatus === 'completed';
  return (
    <div className="flex flex-col gap-6">
      <Link href="/espace/pro/demandes" className="inline-flex items-center gap-1 text-sm font-semibold text-subtle hover:text-ink">
        <ArrowLeft size={16} aria-hidden />{' ' + tf('espace.projets.demandes_recues', 'Demandes reçues')}</Link>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink sm:text-3xl">{RUBRIC_COPY[r.rubric].name} · {r.city}</h1>
          <p className="mt-1 text-sm text-subtle">{tf('espace.projets.demande', 'Demande') + ' '}{r.reference}{tf('espace.projets.transmise_le', ', transmise le') + ' '}{formatDate(r.forwardedAt)}</p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.tone}`}>{st.label}</span>
      </header>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="flex flex-col gap-4 rounded-[var(--radius)] shadow-card bg-card p-5">
          <h2 className="text-lg font-bold text-brand-ink">{tf('espace.projets.le_projet', 'Le projet')}</h2>
          <Facts items={projectFacts(r.details, meta.data)} />
          {r.message && <p className="whitespace-pre-line border-t border-line pt-3 text-sm text-ink">{r.message}</p>}
          {r.noteFromWisal && <p className="rounded-xl bg-brand-soft p-3 text-sm text-brand-ink"><strong>{tf('espace.projets.note_de_l_equipe_wisal', 'Note de l’équipe Wisal :')}</strong> {r.noteFromWisal}</p>}
          {r.documents.length > 0 && (
            <div className="flex flex-col gap-1 border-t border-line pt-3">
              <h3 className="text-sm font-semibold text-brand-ink">{tf('espace.projets.plans_et_photos_du_demandeur', 'Plans et photos du demandeur')}</h3>
              {r.documents.map((d) => <DocButton key={d.id} id={d.id} label={d.filename} open={openDoc} />)}
            </div>
          )}
        </section>
        <aside className="flex flex-col gap-4 self-start">
          <section className="rounded-[var(--radius)] shadow-card bg-card p-5">
            <h2 className="text-lg font-bold text-brand-ink">{tf('espace.projets.contact', 'Contact')}</h2>
            {r.contact ? (
              <div className="mt-2 flex flex-col gap-1 text-sm">
                <p className="font-semibold text-ink">{r.contact.name}</p>
                {r.contact.phone && <a href={`tel:${r.contact.phone}`} className="inline-flex items-center gap-1.5 text-brand-ink hover:underline"><Phone size={16} aria-hidden /> {r.contact.phone}</a>}
                {r.contact.email && <a href={`mailto:${r.contact.email}`} className="inline-flex items-center gap-1.5 text-brand-ink hover:underline"><Envelope size={16} aria-hidden /> {r.contact.email}</a>}
              </div>
            ) : (
              <p className="mt-2 text-sm text-subtle">{tf('espace.projets.le_demandeur_n_a_pas_souhaite_partager', 'Le demandeur n’a pas souhaité partager ses coordonnées. Envoyez votre devis : il le reçoit dans son espace Wisal et revient vers vous.')}</p>
            )}
          </section>
          {r.quote ? (
            <section className="rounded-[var(--radius)] shadow-card bg-card p-5">
              <h2 className="text-lg font-bold text-brand-ink">{tf('espace.projets.votre_devis', 'Votre devis')}</h2>
              <p className="mt-2 font-display text-xl font-bold text-ink">{r.quote.amountMad !== null ? mad(r.quote.amountMad) : tf('espace.projets.montant_dans_le_pdf', 'Montant dans le PDF')}</p>
              {r.quote.delayWeeks && <p className="text-sm text-subtle">{tf('espace.projets.delai', 'Délai :') + ' '}{r.quote.delayWeeks}{' ' + tf('espace.projets.semaines', 'semaines')}</p>}
              <p className="mt-2 whitespace-pre-line text-sm text-ink">{r.quote.message}</p>
              {r.quote.documentId && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <DocButton id={r.quote.documentId} label={tf('espace.projets.devis_pdf', 'Devis PDF')} open={openDoc} />
                  {!closed && <RemovePiece key={r.quote.documentId} path={`/api/pros/me/requests/${r.forwardId}/documents/${r.quote.documentId}`} name={tf('espace.projets.devis_pdf', 'Devis PDF')} onRemoved={() => qc.setQueryData<ProRequestDetail>(key, (x) => x && { ...x, quote: x.quote && { ...x.quote, documentId: null } })} onChange={refresh} />}
                </div>
              )}
            </section>
          ) : r.status === 'declined' ? (
            <p className="rounded-xl bg-card p-4 text-sm text-subtle">{tf('espace.projets.vous_avez_decline_cette_demande', 'Vous avez décliné cette demande.')}</p>
          ) : closed ? (
            <p className="rounded-xl bg-card p-4 text-sm text-subtle">{tf('espace.projets.ce_projet_est_cloture', 'Ce projet est clôturé.')}</p>
          ) : (
            <QuoteForm forwardId={r.forwardId} onDone={refresh} />
          )}
        </aside>
      </div>
    </div>
  );
}

function QuoteForm({ forwardId, onDone }: { forwardId: string; onDone: () => void }) {
  const { t: tf } = useDictionary();
  const [declining, setDeclining] = useState(false);
  const send = useMutation({
    mutationFn: (form: FormData) => clientFetch(`/api/pros/me/requests/${forwardId}/quote`, { form }),
    onSuccess: () => {
      toast.success(tf('espace.projets.devis_envoye_le_demandeur_est_prevenu', 'Devis envoyé. Le demandeur est prévenu.'));
      onDone();
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const decline = useMutation({
    mutationFn: (reason: string) => clientFetch(`/api/pros/me/requests/${forwardId}/decline`, { body: { reason } }),
    onSuccess: onDone,
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const errors = useMemo(() => fieldErrors(send.error), [send.error]);
  const declineErrors = useMemo(() => fieldErrors(decline.error), [decline.error]);
  if (declining)
    return (
      <Form
        saisie={{ nom: 'refus', pour: forwardId }}
        validationErrors={declineErrors}
        className="flex flex-col gap-3 rounded-[var(--radius)] shadow-card bg-card p-5"
        onSubmit={(e) => {
          e.preventDefault();
          decline.mutate(String(new FormData(e.currentTarget).get('reason') ?? '').trim());
        }}
      >
        <TextField name="reason" isRequired minLength={3} maxLength={500}>
          <Label>{tf('espace.projets.motif_lu_par_l_equipe_wisal', 'Motif (lu par l’équipe Wisal)')}</Label>
          <TextArea rows={3} placeholder={tf('espace.projets.planning_complet_hors_zone', 'Planning complet, hors zone…')} />
          <FieldError />
        </TextField>
        <div className="flex gap-2">
          <Button type="submit" variant="danger" isPending={decline.isPending}>{tf('espace.projets.decliner', 'Décliner')}</Button>
          <Button variant="secondary" onPress={() => setDeclining(false)}>{tf('espace.projets.retour', 'Retour')}</Button>
        </div>
      </Form>
    );
  return (
    <Form
      saisie={{ nom: 'reponse', pour: forwardId }}
      validationErrors={errors}
      encType="multipart/form-data"
      className="flex flex-col gap-4 rounded-[var(--radius)] shadow-card bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        const raw = new FormData(e.currentTarget);
        const form = new FormData();
        for (const k of ['amountMad', 'delayWeeks', 'message', 'validUntil']) {
          const v = String(raw.get(k) ?? '').trim();
          if (v) form.append(k, v);
        }
        const file = raw.get('file');
        if (file instanceof File && file.size > 0) form.append('file', file);
        send.mutate(form);
      }}
    >
      <h2 className="text-lg font-bold text-brand-ink">{tf('espace.projets.repondre_par_un_devis', 'Répondre par un devis')}</h2>
      <TextField name="amountMad" type="number">
        <Label>{tf('espace.projets.montant_ttc_mad', 'Montant TTC (MAD)')}</Label>
        <Input inputMode="numeric" min={0} />
        <FieldError />
      </TextField>
      <TextField name="delayWeeks" type="number">
        <Label>{tf('espace.projets.delai_de_realisation_semaines', 'Délai de réalisation (semaines)')}</Label>
        <Input inputMode="numeric" min={1} max={260} />
        <FieldError />
      </TextField>
      <TextField name="validUntil" type="date">
        <Label>{tf('espace.projets.valable_jusqu_au', 'Valable jusqu’au')}</Label>
        <Input />
        <FieldError />
      </TextField>
      <TextField name="message" isRequired minLength={10} maxLength={3000}>
        <Label>{tf('espace.projets.message_au_demandeur', 'Message au demandeur')}</Label>
        <TextArea rows={4} placeholder={tf('espace.projets.ce_que_comprend_votre_proposition_les', 'Ce que comprend votre proposition, les prochaines étapes…')} />
        <FieldError />
      </TextField>
      <div className="flex flex-col gap-1">
        <label htmlFor="quote-file" className="text-sm font-medium text-ink">{tf('espace.projets.devis_pdf', 'Devis PDF')}</label>
        <input id="quote-file" name="file" type="file" accept="application/pdf" className="text-sm text-subtle file:mr-3 file:rounded-lg file:border file:border-line file:bg-card file:px-3 file:py-2 file:text-sm file:font-semibold file:text-ink" />
        <p className="text-xs text-subtle-2">{tf('espace.projets.pdf_uniquement_analyse_avant_d_etre', 'PDF uniquement, analysé avant d’être transmis.')}</p>
      </div>
      <Button type="submit" isPending={send.isPending} className="h-11 bg-brand font-semibold text-white">{tf('espace.projets.envoyer_le_devis', 'Envoyer le devis')}</Button>
      <Button variant="ghost" onPress={() => setDeclining(true)} className="text-subtle">{tf('espace.projets.decliner_la_demande', 'Décliner la demande')}</Button>
    </Form>
  );
}
