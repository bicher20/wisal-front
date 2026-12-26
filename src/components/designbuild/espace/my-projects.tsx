'use client';

import { Button, toast } from '@heroui/react';
import { ArrowLeft, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useRef } from 'react';
import { StaleNotice } from '@/components/stale-notice';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { StatutConfiance } from '@/components/ui/statut-confiance';
import { LoadFailure } from '@/components/load-failure';
import { RemovePiece } from '@/components/remove-piece';
import { ApiError, clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { mad, PROJECT_STATUS as PROJECT_STATUS_DEFAULT, RUBRIC_COPY } from '@/lib/designbuild/format';
import type { MyProject, MyProjectItem } from '@/lib/designbuild/types';
import { readInOrder, sameReading } from '@/lib/reading-order';
import { formatDate } from '@/lib/format';
import { DocButton, Facts, projectFacts, useDesignBuildMeta, useOpenDocument } from './shared';
import { AccordLigne, useGestes } from '@/components/consents/accords-donnes';
import { useDictionary } from '@/lib/content/use-dictionary';

/** Liste des projets Design / Build du dentiste. */
export function MyProjects() {
  const { t: tf } = useDictionary();
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const PROJECT_STATUS = dictionary.labels('statut.projet', PROJECT_STATUS_DEFAULT);
  const q = useQuery({ queryKey: ['my-projects'], queryFn: () => clientFetch<{ items: MyProjectItem[] }>('/api/projects/mine') });
  return (
    <>
      <PageTitle
        title={tf('espace.projets.mes_projets_de_cabinet', 'Mes projets de cabinet')}
        subtitle={tf('espace.projets.amenagement_conception_et_travaux_suivez', 'Aménagement (conception) et travaux : suivez chaque demande et comparez les devis.')}
        action={<Link href="/espace/pro" className="text-sm font-semibold text-brand-ink hover:underline">{tf('espace.projets.vous_etes_un_professionnel', 'Vous êtes un professionnel ?')}</Link>}
      />
      <StaleNotice query={q} />
      {q.isPending ? (
        <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : !q.data ? (
        <p role="alert" className="text-sm text-danger">{tf('espace.projets.impossible_de_charger_vos_projets', 'Impossible de charger vos projets. Réessayez dans un instant.')}</p>
      ) : q.data.items.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] shadow-card bg-card">
          {q.data.items.map((p) => {
            const st = PROJECT_STATUS[p.status];
            return (
              <li key={p.id} className="relative flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-page">
                <div className="min-w-0">
                  <Link href={`/espace/projets/demandes/${p.id}`} className="font-semibold text-ink after:absolute after:inset-0 after:content-['']">
                    {RUBRIC_COPY[p.rubric].name} · {p.city}
                  </Link>
                  <p className="text-sm text-subtle">{p.reference} · {formatDate(p.createdAt)}{p.quotesCount ? tf('espace.projets.quotescount_devis', ' · {quotesCount} devis', { quotesCount: p.quotesCount }) : ''}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.tone}`}>{st.label}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          title={tf('espace.projets.aucun_projet_pour_l_instant', 'Aucun projet pour l’instant')}
          text={tf('espace.projets.decrivez_votre_futur_cabinet_ou_demandez', 'Décrivez votre futur cabinet ou demandez des devis de travaux : l’équipe Wisal vous met en relation avec des professionnels vérifiés.')}
          action={
            <div className="flex flex-wrap gap-2">
              <Link href="/design/projet" className="rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white">{tf('espace.projets.projet_de_conception', 'Projet de conception')}</Link>
              <Link href="/build/devis" className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-ink">{tf('espace.projets.devis_de_travaux', 'Devis de travaux')}</Link>
            </div>
          }
        />
      )}
    </>
  );
}

/** Détail d'un projet : étapes, devis reçus, fichiers joints, annulation. */
export function MyProjectDetail() {
  const { t: tf } = useDictionary();
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const PROJECT_STATUS = dictionary.labels('statut.projet', PROJECT_STATUS_DEFAULT);
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const meta = useDesignBuildMeta();
  const key = ['my-project', id];
  // Relu au retour sur l'onglet : un accord a pu être donné ou retiré ailleurs
  const q = useQuery({ queryKey: key, structuralSharing: false, refetchOnWindowFocus: 'always', queryFn: () => readInOrder(() => clientFetch<MyProject>(`/api/projects/mine/${id}`)) });
  const openDoc = useOpenDocument();
  const fileRef = useRef<HTMLInputElement>(null);
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: key });
    void qc.invalidateQueries({ queryKey: ['my-projects'] });
  };
  const gestes = useGestes(q.data, () => q.refetch({ throwOnError: true }));
  const upload = useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return clientFetch(`/api/projects/mine/${id}/documents`, { form });
    },
    onSuccess: () => {
      toast.success(tf('espace.projets.fichier_ajoute_il_est_analyse_puis', 'Fichier ajouté. Il est analysé puis réservé aux professionnels sélectionnés.'));
      refresh();
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const cancel = useMutation({
    mutationFn: () => clientFetch(`/api/projects/mine/${id}/cancel`, { method: 'POST' }),
    onSuccess: () => {
      toast.success(tf('espace.projets.demande_annulee', 'Demande annulée.'));
      refresh();
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });

  if (q.isPending) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />;
  if (!q.data) return <LoadFailure error={q.error} onRetry={() => void q.refetch()}>{q.error instanceof ApiError && q.error.status === 404 ? tf('espace.projets.projet_introuvable', 'Projet introuvable.') : tf('espace.projets.chargement_impossible', 'Chargement impossible.')}</LoadFailure>;
  const p = q.data;
  const st = PROJECT_STATUS[p.status];
  const open = p.status !== 'cancelled' && p.status !== 'completed';

  return (
    <div className="flex flex-col gap-6">
      <Link href="/espace/projets" className="inline-flex items-center gap-1 text-sm font-semibold text-subtle hover:text-ink">
        <ArrowLeft size={16} aria-hidden />{' ' + tf('espace.projets.mes_projets', 'Mes projets')}</Link>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink sm:text-3xl">{RUBRIC_COPY[p.rubric].name} · {p.city}</h1>
          <p className="mt-1 text-sm text-subtle">{tf('espace.projets.demande', 'Demande') + ' '}{p.reference}{' ' + tf('espace.projets.du', 'du') + ' '}{formatDate(p.createdAt)}</p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.tone}`}>{st.label}</span>
      </header>

      <section aria-labelledby="devis" className="flex flex-col gap-3">
        <h2 id="devis" className="text-lg font-bold text-brand-ink">{tf('espace.projets.propositions_recues', 'Propositions reçues')}</h2>
        {p.quotes.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {p.quotes.map((qt) => (
              <li key={qt.forwardId} className="flex flex-col gap-2 rounded-[var(--radius)] shadow-card bg-card p-4 ">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/${p.rubric}/pro/${qt.profileSlug}`} className="font-semibold text-ink hover:underline">{qt.proName}</Link>
                  <StatutConfiance statut={qt.verified && 'professionnel'} />
                </div>
                <p className="font-display text-xl font-bold text-ink">{qt.amountMad !== null ? mad(qt.amountMad) : tf('espace.projets.montant_dans_le_devis', 'Montant dans le devis')}</p>
                <p className="text-sm text-subtle">
                  {qt.delayWeeks ? (qt.delayWeeks > 1 ? tf('espace.projets.delai_semaines_n', 'Délai : {n} semaines', { n: qt.delayWeeks }) : tf('espace.projets.delai_semaines_1', 'Délai : {n} semaine', { n: qt.delayWeeks })) : tf('espace.projets.delai_a_preciser', 'Délai à préciser')}
                  {qt.validUntil ? tf('espace.projets.valable_jusqu_au_formatdate', ' · valable jusqu’au {formatDate}', { formatDate: formatDate(qt.validUntil) }) : ''}
                </p>
                {qt.message && <p className="whitespace-pre-line text-sm text-ink">{qt.message}</p>}
                {qt.documentId && <DocButton id={qt.documentId} label={tf('espace.projets.ouvrir_le_devis_pdf', 'Ouvrir le devis PDF')} open={openDoc} />}
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl bg-card p-4 text-sm text-subtle">
            {p.status === 'received' ? tf('espace.projets.l_equipe_wisal_etudie_votre_demande_et', 'L’équipe Wisal étudie votre demande et sélectionne les professionnels adaptés.') : p.status === 'cancelled' ? tf('espace.projets.demande_annulee', 'Demande annulée.') : tf('espace.projets.les_professionnels_selectionnes', 'Les professionnels sélectionnés préparent leur proposition. Vous êtes prévenu par email à chaque devis.')}
          </p>
        )}
      </section>

      {p.professionals && p.professionals.length > 0 && (
        <section aria-labelledby="accords" className="rounded-[var(--radius)] shadow-card bg-card p-5">
          <h2 id="accords" className="text-lg font-bold text-brand-ink">{tf('espace.accords.professionnels', 'Professionnels sollicités')}</h2>
          <p className="mb-4 mt-1 text-sm text-subtle">{tf('espace.accords.professionnels_aide', 'Chacun a reçu votre projet sans vos coordonnées. Vos coordonnées, votre message et vos fichiers ne s’ouvrent qu’à ceux que vous acceptez.')}</p>
          <ul className="divide-y divide-line">
            {p.professionals.map((x) => (
              <AccordLigne
                key={x.forwardId}
                id={x.forwardId}
                gestes={gestes}
                name={x.name}
                link={<Link href={`/${p.rubric}/pro/${x.slug}`} className="hover:underline">{x.name}</Link>}
                given={x.consentAt}
                offer={open && x.canConsent !== false ? x.consent : null}
                onAccept={(consentVersion) => clientFetch(`/api/projects/mine/${id}/professionals/${x.forwardId}/consent`, { body: { consentVersion } })}
                onWithdraw={() => clientFetch(`/api/projects/mine/${id}/professionals/${x.forwardId}/consent`, { method: 'DELETE' })}
              />
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="flex flex-col gap-4 rounded-[var(--radius)] shadow-card bg-card p-5">
          <h2 className="text-lg font-bold text-brand-ink">{tf('espace.projets.votre_demande', 'Votre demande')}</h2>
          <Facts items={projectFacts(p.details, meta.data)} />
          {p.message && <p className="whitespace-pre-line border-t border-line pt-3 text-sm text-ink">{p.message}</p>}
          {!p.professionals && <p className="text-xs text-subtle-2">{p.partnerConsent ? tf('espace.projets.vous_avez_accepte_que_vos_coordonnees', 'Vous avez accepté que vos coordonnées soient transmises aux professionnels sélectionnés.') : tf('espace.projets.vos_coordonnees_ne_sont_pas_transmises', 'Vos coordonnées ne sont pas transmises : les professionnels répondent via Wisal.')}</p>}
          <div className="flex flex-col gap-2 border-t border-line pt-3">
            <h3 className="text-sm font-semibold text-brand-ink">{tf('espace.projets.plans_et_photos', 'Plans et photos')}</h3>
            {p.documents.length ? (
              <ul className="flex flex-col gap-1">
                {p.documents.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center justify-between gap-2">
                    <DocButton id={d.id} label={d.filename} open={openDoc} />
                    {open && <RemovePiece path={`/api/projects/mine/${id}/documents/${d.id}`} name={d.filename} onRemoved={() => qc.setQueryData<MyProject>(key, (x) => x && sameReading(x, { ...x, documents: x.documents.filter((y) => y.id !== d.id) }))} onChange={refresh} />}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-subtle">{tf('espace.projets.aucun_fichier_des_plans_ou_photos_du', 'Aucun fichier. Des plans ou photos du local aident les professionnels à chiffrer juste.')}</p>
            )}
            {open && (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                  className="sr-only"
                  aria-label={tf('espace.projets.ajouter_un_plan_ou_une_photo', 'Ajouter un plan ou une photo')}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) upload.mutate(f);
                    e.target.value = '';
                  }}
                />
                <Button variant="outline" isPending={upload.isPending} onPress={() => fileRef.current?.click()} className="h-10 self-start bg-card">
                  <UploadSimple size={18} aria-hidden />{' ' + tf('espace.projets.ajouter_un_fichier_pdf_jpeg_png', 'Ajouter un fichier (PDF, JPEG, PNG)')}</Button>
              </>
            )}
          </div>
        </section>
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold text-brand-ink">{tf('espace.projets.suivi', 'Suivi')}</h2>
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
            <Button variant="ghost" isPending={cancel.isPending} onPress={() => { if (window.confirm(tf('espace.projets.annuler_cette_demande_les_professionnels', 'Annuler cette demande ? Les professionnels ne pourront plus y répondre.'))) cancel.mutate(); }} className="self-start text-danger">
              {tf('espace.projets.annuler_la_demande', 'Annuler la demande')}</Button>
          )}
        </section>
      </div>
    </div>
  );
}
