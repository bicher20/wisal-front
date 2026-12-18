'use client';

import { Button, FieldError, Form, Input, Label, TextArea, TextField, toast } from '@heroui/react';
import { ArrowLeft, Envelope, Phone } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { ApiError, clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { mad, RUBRIC_COPY } from '@/lib/designbuild/format';
import type { ProRequestDetail, ProRequestItem } from '@/lib/designbuild/types';
import { formatDate } from '@/lib/format';
import { DocButton, Facts, FORWARD_STATUS as FORWARD_STATUS_DEFAULT, projectFacts, useDesignBuildMeta, useOpenDocument } from './shared';
import { useDictionary } from '@/lib/content/use-dictionary';

/** Demandes transmises par l'équipe Wisal au professionnel (jamais les autres). */
export function ProRequests() {
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const FORWARD_STATUS = dictionary.labels('statut.transmission', FORWARD_STATUS_DEFAULT);
  const meta = useDesignBuildMeta();
  const q = useQuery({ queryKey: ['pro-requests'], queryFn: () => clientFetch<{ items: ProRequestItem[] }>('/api/pros/me/requests') });
  return (
    <>
      <Link href="/espace/pro" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-subtle hover:text-ink">
        <ArrowLeft size={16} aria-hidden /> Espace professionnel
      </Link>
      <PageTitle title="Demandes reçues" subtitle="Projets que l’équipe Wisal vous a transmis. Répondez par un devis PDF ou déclinez." />
      {q.isPending ? (
        <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : q.isError ? (
        <p role="alert" className="text-sm text-danger">Chargement impossible. Réessayez dans un instant.</p>
      ) : q.data.items.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] border border-line bg-card">
          {q.data.items.map((r) => {
            const st = FORWARD_STATUS[r.status]!;
            const facts = projectFacts(r.details, meta.data).slice(0, 2).map(([, v]) => v).join(' · ');
            return (
              <li key={r.forwardId} className="relative flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-page">
                <div className="min-w-0">
                  <Link href={`/espace/pro/demandes/${r.forwardId}`} className="font-semibold text-ink after:absolute after:inset-0 after:content-['']">
                    {RUBRIC_COPY[r.rubric].short} · {r.city} · {r.reference}
                  </Link>
                  <p className="text-sm text-subtle">{facts} · reçue le {formatDate(r.forwardedAt)}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.tone}`}>{st.label}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title="Aucune demande pour l’instant" text="Dès que l’équipe Wisal vous transmet un projet, vous êtes prévenu par email et il apparaît ici. Un profil complet, avec des photos de réalisations, est sélectionné plus souvent." action={<Link href="/espace/pro" className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white">Compléter mon profil</Link>} />
      )}
    </>
  );
}

export function ProRequestView() {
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
  if (q.isError) return <p role="alert" className="text-sm text-danger">{q.error instanceof ApiError && q.error.status === 404 ? 'Demande introuvable.' : 'Chargement impossible.'}</p>;
  const r = q.data;
  const st = FORWARD_STATUS[r.status]!;
  const closed = r.projectStatus === 'cancelled' || r.projectStatus === 'completed';
  return (
    <div className="flex flex-col gap-6">
      <Link href="/espace/pro/demandes" className="inline-flex items-center gap-1 text-sm font-semibold text-subtle hover:text-ink">
        <ArrowLeft size={16} aria-hidden /> Demandes reçues
      </Link>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">{RUBRIC_COPY[r.rubric].name} · {r.city}</h1>
          <p className="mt-1 text-sm text-subtle">Demande {r.reference}, transmise le {formatDate(r.forwardedAt)}</p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.tone}`}>{st.label}</span>
      </header>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="flex flex-col gap-4 rounded-[var(--radius)] border border-line bg-card p-5">
          <h2 className="text-lg font-bold text-ink">Le projet</h2>
          <Facts items={projectFacts(r.details, meta.data)} />
          {r.message && <p className="whitespace-pre-line border-t border-line pt-3 text-sm text-ink">{r.message}</p>}
          {r.noteFromWisal && <p className="rounded-xl bg-brand-soft p-3 text-sm text-brand-ink"><strong>Note de l’équipe Wisal :</strong> {r.noteFromWisal}</p>}
          {r.documents.length > 0 && (
            <div className="flex flex-col gap-1 border-t border-line pt-3">
              <h3 className="text-sm font-semibold text-ink">Plans et photos du demandeur</h3>
              {r.documents.map((d) => <DocButton key={d.id} id={d.id} label={d.filename} open={openDoc} />)}
            </div>
          )}
        </section>
        <aside className="flex flex-col gap-4 self-start">
          <section className="rounded-[var(--radius)] border border-line bg-card p-5">
            <h2 className="text-lg font-bold text-ink">Contact</h2>
            {r.contact ? (
              <div className="mt-2 flex flex-col gap-1 text-sm">
                <p className="font-semibold text-ink">{r.contact.name}</p>
                {r.contact.phone && <a href={`tel:${r.contact.phone}`} className="inline-flex items-center gap-1.5 text-brand-ink hover:underline"><Phone size={16} aria-hidden /> {r.contact.phone}</a>}
                {r.contact.email && <a href={`mailto:${r.contact.email}`} className="inline-flex items-center gap-1.5 text-brand-ink hover:underline"><Envelope size={16} aria-hidden /> {r.contact.email}</a>}
              </div>
            ) : (
              <p className="mt-2 text-sm text-subtle">Le demandeur n’a pas souhaité partager ses coordonnées. Envoyez votre devis : il le reçoit dans son espace Wisal et revient vers vous.</p>
            )}
          </section>
          {r.quote ? (
            <section className="rounded-[var(--radius)] border border-line bg-card p-5">
              <h2 className="text-lg font-bold text-ink">Votre devis</h2>
              <p className="mt-2 font-display text-xl font-bold text-ink">{r.quote.amountMad !== null ? mad(r.quote.amountMad) : 'Montant dans le PDF'}</p>
              {r.quote.delayWeeks && <p className="text-sm text-subtle">Délai : {r.quote.delayWeeks} semaines</p>}
              <p className="mt-2 whitespace-pre-line text-sm text-ink">{r.quote.message}</p>
              {r.quote.documentId && <div className="mt-2"><DocButton id={r.quote.documentId} label="Devis PDF" open={openDoc} /></div>}
            </section>
          ) : r.status === 'declined' ? (
            <p className="rounded-xl bg-card p-4 text-sm text-subtle">Vous avez décliné cette demande.</p>
          ) : closed ? (
            <p className="rounded-xl bg-card p-4 text-sm text-subtle">Ce projet est clôturé.</p>
          ) : (
            <QuoteForm forwardId={r.forwardId} onDone={refresh} />
          )}
        </aside>
      </div>
    </div>
  );
}

function QuoteForm({ forwardId, onDone }: { forwardId: string; onDone: () => void }) {
  const [declining, setDeclining] = useState(false);
  const send = useMutation({
    mutationFn: (form: FormData) => clientFetch(`/api/pros/me/requests/${forwardId}/quote`, { form }),
    onSuccess: () => {
      toast.success('Devis envoyé. Le demandeur est prévenu.');
      onDone();
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const decline = useMutation({
    mutationFn: (reason: string) => clientFetch(`/api/pros/me/requests/${forwardId}/decline`, { body: { reason } }),
    onSuccess: onDone,
    onError: (e) => toast.danger(errorMessage(e)),
  });
  if (declining)
    return (
      <Form
        className="flex flex-col gap-3 rounded-[var(--radius)] border border-line bg-card p-5"
        onSubmit={(e) => {
          e.preventDefault();
          decline.mutate(String(new FormData(e.currentTarget).get('reason') ?? '').trim());
        }}
      >
        <TextField name="reason" isRequired minLength={3} maxLength={500}>
          <Label>Motif (lu par l’équipe Wisal)</Label>
          <TextArea rows={3} placeholder="Planning complet, hors zone…" />
        </TextField>
        <div className="flex gap-2">
          <Button type="submit" variant="danger" isPending={decline.isPending}>Décliner</Button>
          <Button variant="secondary" onPress={() => setDeclining(false)}>Retour</Button>
        </div>
      </Form>
    );
  return (
    <Form
      validationErrors={fieldErrors(send.error)}
      encType="multipart/form-data"
      className="flex flex-col gap-4 rounded-[var(--radius)] border border-line bg-card p-5"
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
      <h2 className="text-lg font-bold text-ink">Répondre par un devis</h2>
      <TextField name="amountMad" type="number">
        <Label>Montant TTC (MAD)</Label>
        <Input inputMode="numeric" min={0} />
        <FieldError />
      </TextField>
      <TextField name="delayWeeks" type="number">
        <Label>Délai de réalisation (semaines)</Label>
        <Input inputMode="numeric" min={1} max={260} />
        <FieldError />
      </TextField>
      <TextField name="validUntil" type="date">
        <Label>Valable jusqu’au</Label>
        <Input />
        <FieldError />
      </TextField>
      <TextField name="message" isRequired minLength={10} maxLength={3000}>
        <Label>Message au demandeur</Label>
        <TextArea rows={4} placeholder="Ce que comprend votre proposition, les prochaines étapes…" />
        <FieldError />
      </TextField>
      <div className="flex flex-col gap-1">
        <label htmlFor="quote-file" className="text-sm font-medium text-ink">Devis PDF</label>
        <input id="quote-file" name="file" type="file" accept="application/pdf" className="text-sm text-subtle file:mr-3 file:rounded-lg file:border file:border-line file:bg-card file:px-3 file:py-2 file:text-sm file:font-semibold file:text-ink" />
        <p className="text-xs text-subtle-2">PDF uniquement, analysé avant d’être transmis.</p>
      </div>
      <Button type="submit" isPending={send.isPending} className="h-11 bg-brand font-semibold text-white">Envoyer le devis</Button>
      <Button variant="ghost" onPress={() => setDeclining(true)} className="text-subtle">Décliner la demande</Button>
    </Form>
  );
}
