'use client';

import { Button, toast } from '@heroui/react';
import { ArrowLeft, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useRef } from 'react';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { ApiError, clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { mad, PROJECT_STATUS as PROJECT_STATUS_DEFAULT, RUBRIC_COPY } from '@/lib/designbuild/format';
import type { MyProject, MyProjectItem } from '@/lib/designbuild/types';
import { formatDate } from '@/lib/format';
import { DocButton, Facts, projectFacts, useDesignBuildMeta, useOpenDocument } from './shared';
import { useDictionary } from '@/lib/content/use-dictionary';

/** Liste des projets Design / Build du dentiste. */
export function MyProjects() {
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const PROJECT_STATUS = dictionary.labels('statut.projet', PROJECT_STATUS_DEFAULT);
  const q = useQuery({ queryKey: ['my-projects'], queryFn: () => clientFetch<{ items: MyProjectItem[] }>('/api/projects/mine') });
  return (
    <>
      <PageTitle
        title="Mes projets de cabinet"
        subtitle="Aménagement (conception) et travaux : suivez chaque demande et comparez les devis."
        action={<Link href="/espace/pro" className="text-sm font-semibold text-brand-ink hover:underline">Vous êtes un professionnel ?</Link>}
      />
      {q.isPending ? (
        <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : q.isError ? (
        <p role="alert" className="text-sm text-danger">Impossible de charger vos projets. Réessayez dans un instant.</p>
      ) : q.data.items.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] border border-line bg-card">
          {q.data.items.map((p) => {
            const st = PROJECT_STATUS[p.status];
            return (
              <li key={p.id} className="relative flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-page">
                <div className="min-w-0">
                  <Link href={`/espace/projets/${p.id}`} className="font-semibold text-ink after:absolute after:inset-0 after:content-['']">
                    {RUBRIC_COPY[p.rubric].name} · {p.city}
                  </Link>
                  <p className="text-sm text-subtle">{p.reference} · {formatDate(p.createdAt)}{p.quotesCount ? ` · ${p.quotesCount} devis` : ''}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.tone}`}>{st.label}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          title="Aucun projet pour l’instant"
          text="Décrivez votre futur cabinet ou demandez des devis de travaux : l’équipe Wisal vous met en relation avec des professionnels vérifiés."
          action={
            <div className="flex flex-wrap gap-2">
              <Link href="/design/projet" className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white">Projet de conception</Link>
              <Link href="/build/devis" className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-ink">Devis de travaux</Link>
            </div>
          }
        />
      )}
    </>
  );
}

/** Détail d'un projet : étapes, devis reçus, fichiers joints, annulation. */
export function MyProjectDetail() {
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const PROJECT_STATUS = dictionary.labels('statut.projet', PROJECT_STATUS_DEFAULT);
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const meta = useDesignBuildMeta();
  const key = ['my-project', id];
  const q = useQuery({ queryKey: key, queryFn: () => clientFetch<MyProject>(`/api/projects/mine/${id}`) });
  const openDoc = useOpenDocument();
  const fileRef = useRef<HTMLInputElement>(null);
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: key });
    void qc.invalidateQueries({ queryKey: ['my-projects'] });
  };
  const upload = useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return clientFetch(`/api/projects/mine/${id}/documents`, { form });
    },
    onSuccess: () => {
      toast.success('Fichier ajouté. Il est analysé puis réservé aux professionnels sélectionnés.');
      refresh();
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const cancel = useMutation({
    mutationFn: () => clientFetch(`/api/projects/mine/${id}/cancel`, { method: 'POST' }),
    onSuccess: () => {
      toast.success('Demande annulée.');
      refresh();
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });

  if (q.isPending) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />;
  if (q.isError) return <p role="alert" className="text-sm text-danger">{q.error instanceof ApiError && q.error.status === 404 ? 'Projet introuvable.' : 'Chargement impossible.'}</p>;
  const p = q.data;
  const st = PROJECT_STATUS[p.status];
  const open = p.status !== 'cancelled' && p.status !== 'completed';

  return (
    <div className="flex flex-col gap-6">
      <Link href="/espace/projets" className="inline-flex items-center gap-1 text-sm font-semibold text-subtle hover:text-ink">
        <ArrowLeft size={16} aria-hidden /> Mes projets
      </Link>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">{RUBRIC_COPY[p.rubric].name} · {p.city}</h1>
          <p className="mt-1 text-sm text-subtle">Demande {p.reference} du {formatDate(p.createdAt)}</p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.tone}`}>{st.label}</span>
      </header>

      <section aria-labelledby="devis" className="flex flex-col gap-3">
        <h2 id="devis" className="text-lg font-bold text-ink">Propositions reçues</h2>
        {p.quotes.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {p.quotes.map((qt) => (
              <li key={qt.forwardId} className="flex flex-col gap-2 rounded-[var(--radius)] border border-line bg-card p-4 shadow-card">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/${p.rubric}/pro/${qt.profileSlug}`} className="font-semibold text-ink hover:underline">{qt.proName}</Link>
                  {qt.verified && <span className="rounded-full bg-ok-soft px-2 py-0.5 text-xs font-semibold text-ok">Vérifié</span>}
                </div>
                <p className="font-display text-xl font-bold text-ink">{qt.amountMad !== null ? mad(qt.amountMad) : 'Montant dans le devis'}</p>
                <p className="text-sm text-subtle">
                  {qt.delayWeeks ? `Délai : ${qt.delayWeeks} semaine${qt.delayWeeks > 1 ? 's' : ''}` : 'Délai à préciser'}
                  {qt.validUntil ? ` · valable jusqu’au ${formatDate(qt.validUntil)}` : ''}
                </p>
                {qt.message && <p className="whitespace-pre-line text-sm text-ink">{qt.message}</p>}
                {qt.documentId && <DocButton id={qt.documentId} label="Ouvrir le devis PDF" open={openDoc} />}
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl bg-card p-4 text-sm text-subtle">
            {p.status === 'received' ? 'L’équipe Wisal étudie votre demande et sélectionne les professionnels adaptés.' : p.status === 'cancelled' ? 'Demande annulée.' : 'Les professionnels sélectionnés préparent leur proposition. Vous êtes prévenu par email à chaque devis.'}
          </p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="flex flex-col gap-4 rounded-[var(--radius)] border border-line bg-card p-5">
          <h2 className="text-lg font-bold text-ink">Votre demande</h2>
          <Facts items={projectFacts(p.details, meta.data)} />
          {p.message && <p className="whitespace-pre-line border-t border-line pt-3 text-sm text-ink">{p.message}</p>}
          <p className="text-xs text-subtle-2">{p.partnerConsent ? 'Vous avez accepté que vos coordonnées soient transmises aux professionnels sélectionnés.' : 'Vos coordonnées ne sont pas transmises : les professionnels répondent via Wisal.'}</p>
          <div className="flex flex-col gap-2 border-t border-line pt-3">
            <h3 className="text-sm font-semibold text-ink">Plans et photos</h3>
            {p.documents.length ? (
              <ul className="flex flex-col gap-1">
                {p.documents.map((d) => (
                  <li key={d.id}><DocButton id={d.id} label={d.filename} open={openDoc} /></li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-subtle">Aucun fichier. Des plans ou photos du local aident les professionnels à chiffrer juste.</p>
            )}
            {open && (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                  className="sr-only"
                  aria-label="Ajouter un plan ou une photo"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) upload.mutate(f);
                    e.target.value = '';
                  }}
                />
                <Button variant="outline" isPending={upload.isPending} onPress={() => fileRef.current?.click()} className="h-10 self-start bg-card">
                  <UploadSimple size={18} aria-hidden /> Ajouter un fichier (PDF, JPEG, PNG)
                </Button>
              </>
            )}
          </div>
        </section>
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold text-ink">Suivi</h2>
          <ol className="relative flex flex-col gap-4 border-l border-line pl-5">
            {p.timeline.map((ev, i) => (
              <li key={i} className="relative">
                <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full bg-brand" aria-hidden />
                <p className="text-sm text-ink">{ev.note ?? PROJECT_STATUS[ev.type as keyof typeof PROJECT_STATUS]?.label ?? ev.type}</p>
                <p className="text-xs text-subtle-2">{formatDate(ev.createdAt)}</p>
              </li>
            ))}
          </ol>
          {open && p.status !== 'in_progress' && (
            <Button variant="ghost" isPending={cancel.isPending} onPress={() => { if (window.confirm('Annuler cette demande ? Les professionnels ne pourront plus y répondre.')) cancel.mutate(); }} className="self-start text-danger">
              Annuler la demande
            </Button>
          )}
        </section>
      </div>
    </div>
  );
}
