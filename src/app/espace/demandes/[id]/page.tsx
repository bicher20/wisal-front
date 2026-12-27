'use client';
import { ct, dictRecord } from '@/lib/content/current';

import { Button, toast } from '@heroui/react';
import { ArrowLeft, FileText, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useRef } from 'react';
import { AccordsDonnes } from '@/components/consents/accords-donnes';
import { PageTitle } from '@/components/account/account-shell';
import { journeyOf, PastilleEtape, SuiviDemande } from '@/components/account/suivi-demande';
import type { MyLeadDetail } from '@/lib/account';
import { LoadFailure } from '@/components/load-failure';
import { clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { env } from '@/lib/env';
import { formatDate } from '@/lib/format';
import { readInOrder } from '@/lib/reading-order';
import { useDictionary } from '@/lib/content/use-dictionary';

/** Libellés des données courantes d'une demande ; les autres clés ne sont pas affichées. */
// @dictionnaire option.donnees_demande
const DATA_LABELS: Record<string, string> = dictRecord('option.donnees_demande', {
  listingTitle: 'Annonce',
  montant: 'Montant',
  objet: 'Objet',
  purpose: 'Objet',
  askingPrice: 'Prix demandé',
  personalContribution: 'Apport personnel',
  revenueRange: 'Chiffre d’affaires',
  transaction: 'Opération',
  timeline: 'Calendrier',
  wantsFinancing: 'Financement souhaité',
  financement: 'Type de financement',
  duree: 'Durée',
  situation: 'Situation',
});
const MAX_BYTES = 25 * 1024 * 1024;
const MONEY = new Set(['montant', 'askingPrice', 'personalContribution']);

function show(v: unknown, key: string): string | null {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'boolean') return v ? ct('espace.demandes.oui', 'Oui') : ct('espace.demandes.non', 'Non');
  if (typeof v === 'number') return `${new Intl.NumberFormat('fr-FR').format(v)}${MONEY.has(key) ? ct('espace.demandes.suffixe_mad', ' MAD') : ''}`;
  if (typeof v === 'string') return v;
  return null;
}

const size = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} Mo` : `${Math.max(1, Math.round(n / 1024))} Ko`);

export default function RequestDetail() {
  const { t: tf } = useDictionary();
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  // Relue au retour sur l'onglet : un accord a pu être donné ou retiré ailleurs
  const q = useQuery({ queryKey: ['my-request', id], structuralSharing: false, refetchOnWindowFocus: 'always', queryFn: () => readInOrder(() => clientFetch<MyLeadDetail>(`/api/leads/mine/${encodeURIComponent(id)}`)) });
  const upload = useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return clientFetch<{ id: string; filename: string }>(`/api/finance/requests/${encodeURIComponent(id)}/documents`, { form });
    },
    onSuccess: (d) => {
      toast.success(tf('espace.demandes.filename_ajoute_a_votre_demande', '{filename} ajouté à votre demande.', { filename: d.filename }));
      void qc.invalidateQueries({ queryKey: ['my-request', id] });
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const openDoc = useMutation({
    mutationFn: (docId: string) => clientFetch<{ url: string }>(`/api/finance/documents/${docId}/link`),
    onSuccess: (d) => window.open(`${env.NEXT_PUBLIC_API_URL}${d.url}`, '_blank', 'noopener'),
    onError: (e) => toast.danger(errorMessage(e)),
  });

  const back = (
    <Link href="/espace/demandes" className="inline-flex min-h-11 items-center gap-1 text-base font-semibold text-brand-ink hover:underline">
      <ArrowLeft size={16} aria-hidden />{' ' + tf('espace.demandes.mes_demandes', 'Mes demandes')}</Link>
  );
  if (q.isPending) return <div className="h-80 animate-pulse rounded-[var(--radius)] bg-card" />;
  if (!q.data)
    return (
      <div className="flex flex-col gap-3">
        {back}
        <LoadFailure error={q.error} onRetry={() => void q.refetch()}>{errorMessage(q.error)}</LoadFailure>
      </div>
    );
  const l = q.data;
  const suite = journeyOf(l);
  const rows = Object.entries(DATA_LABELS)
    .map(([k, label]) => ({ label, value: show(l.data[k], k) }))
    .filter((r): r is { label: string; value: string } => r.value !== null);

  return (
    <div className="flex flex-col gap-5">
      {back}
      <PageTitle title={l.title} subtitle={tf('espace.demandes.rubriclabel_ref_reference_envoyee_le', '{rubricLabel} · Réf. {reference} · envoyée le {formatDate}', { rubricLabel: l.rubricLabel, reference: l.reference, formatDate: formatDate(l.createdAt) })} action={<PastilleEtape step={suite.step} label={l.journey?.stepLabel} />} />

      <section className="rounded-[var(--radius)] shadow-card bg-card p-5" aria-labelledby="suivi">
        <h2 id="suivi" className="mb-3 font-bold text-brand-ink">{tf('espace.demandes.suivi', 'Suivi')}</h2>
        <SuiviDemande journey={suite} />
        {l.projectRequestId && (
          <Link href={`/espace/projets/demandes/${l.projectRequestId}`} className="mt-4 inline-flex min-h-11 items-center rounded-full border-[1.5px] border-line-strong px-5 font-semibold text-brand-ink hover:bg-page">
            {tf('suivi.voir_projet', 'Voir les propositions')}
          </Link>
        )}
      </section>

      {(rows.length > 0 || l.message || l.city) && (
        <section className="rounded-[var(--radius)] shadow-card bg-card p-5" aria-labelledby="contenu">
          <h2 id="contenu" className="mb-3 font-bold text-brand-ink">{tf('espace.demandes.votre_demande', 'Votre demande')}</h2>
          <dl className="grid gap-x-6 gap-y-2 text-base sm:grid-cols-[180px_1fr]">
            {l.city && (
              <>
                <dt className="text-subtle">{tf('espace.demandes.ville', 'Ville')}</dt>
                <dd className="text-ink">{l.city}</dd>
              </>
            )}
            {rows.map((r) => (
              <div key={r.label} className="contents">
                <dt className="text-subtle">{r.label}</dt>
                <dd className="text-ink">{r.value}</dd>
              </div>
            ))}
          </dl>
          {l.message && <p className="mt-4 whitespace-pre-line rounded-xl bg-page p-3 text-base text-ink">{l.message}</p>}
        </section>
      )}

      {l.consents && (
        <section className="rounded-[var(--radius)] shadow-card bg-card p-5" aria-labelledby="accords">
          <h2 id="accords" className="mb-3 font-bold text-brand-ink">{tf('espace.accords.titre', 'Partage de vos coordonnées')}</h2>
          <AccordsDonnes
            data={{ consents: l.consents, consentRequests: l.consentRequests ?? [], generalConsentAt: l.generalConsentAt ?? null }}
            reading={l}
            closed={!!l.closedAt}
            grant={(partnerId, consentVersion) => clientFetch(`/api/leads/mine/${encodeURIComponent(id)}/consents`, { body: { partnerId, consentVersion } })}
            withdraw={(partnerId) => clientFetch(`/api/leads/mine/${encodeURIComponent(id)}/consents${partnerId ? `/${partnerId}` : ''}`, { method: 'DELETE' })}
            reload={() => q.refetch({ throwOnError: true })}
          />
        </section>
      )}

      {(l.documents.length > 0 || l.canAddDocuments) && (
        <section className="rounded-[var(--radius)] shadow-card bg-card p-5" aria-labelledby="pieces">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 id="pieces" className="font-bold text-brand-ink">{tf('espace.demandes.pieces_jointes', 'Pièces jointes')}</h2>
            {l.canAddDocuments && (
              <>
                <input
                  ref={input}
                  type="file"
                  accept="application/pdf,image/jpeg,image/png"
                  className="sr-only"
                  aria-label={tf('espace.demandes.ajouter_une_piece', 'Ajouter une pièce')}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    if (file.size > MAX_BYTES) return void toast.danger(tf('espace.demandes.fichier_trop_volumineux_25_mo_maximum', 'Fichier trop volumineux (25 Mo maximum).'));
                    upload.mutate(file);
                  }}
                />
                <Button variant="outline" isPending={upload.isPending} onPress={() => input.current?.click()} className="h-11 font-semibold">
                  <UploadSimple size={18} aria-hidden />{' ' + tf('espace.demandes.ajouter_une_piece', 'Ajouter une pièce')}</Button>
              </>
            )}
          </div>
          {l.documents.length ? (
            <ul className="divide-y divide-line">
              {l.documents.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 py-2 text-base">
                  <button type="button" onClick={() => openDoc.mutate(d.id)} className="flex min-h-11 min-w-0 items-center gap-2 text-left font-medium text-brand-ink hover:underline">
                    <FileText size={18} aria-hidden className="shrink-0" />
                    <span className="truncate">{d.filename}</span>
                  </button>
                  <span className="shrink-0 text-sm text-subtle">
                    {size(d.sizeBytes)} · {formatDate(d.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-base text-subtle">{tf('espace.demandes.aucune_piece_pour_l_instant_formats', 'Aucune pièce pour l’instant. Formats acceptés : PDF, JPEG, PNG (25 Mo maximum), analysés par un antivirus.')}</p>
          )}
        </section>
      )}
    </div>
  );
}
