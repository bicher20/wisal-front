'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, toast } from '@heroui/react';
import { ArrowLeft, FileText, LockKey } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Unavailable } from '@/components/unavailable';
import { ApiError, clientFetch, isApiUnavailable } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { env } from '@/lib/env';
import { formatDate } from '@/lib/format';
import { isRefusal } from '@/lib/query-client';
import { loginHref, useMe } from '@/lib/session';
import { SALE_REASON } from '@/lib/transfer/labels';
import { isRoomSuspended, type DataRoom, type MyAccessRequest } from '@/lib/transfer/types';
import { DeleteDocument, DocumentUpload } from './data-room-editor';

const size = (b: number) => (b >= 1_048_576 ? `${(b / 1_048_576).toFixed(1).replace('.', ',')} Mo` : `${Math.max(1, Math.round(b / 1024))} Ko`);

/** Dossier de cession (data room) : visible du cédant et des repreneurs approuvés ; chaque ouverture est tracée. */
export function DataRoomView() {
  const { t: tf } = useDictionary();
  const { id } = useParams<{ id: string }>();
  const pathname = usePathname();
  const router = useRouter();
  const { data: me, isPending, refetch, unreadable } = useMe();
  useEffect(() => {
    if (!isPending && !unreadable && !me) router.replace(loginHref(pathname));
  }, [isPending, unreadable, me, pathname, router]);

  const q = useQuery({
    queryKey: ['transfer-room', id],
    enabled: !!me,
    retry: false,
    // Accès fermé par le cédant pendant la consultation : constaté en moins d'une minute, ou au retour sur l'onglet
    refetchInterval: (query) => (query.state.data?.role === 'viewer' && !isRefusal(query.state.error) ? 60_000 : false),
    refetchOnWindowFocus: 'always',
    queryFn: () => clientFetch<DataRoom | null>(`/api/transfer/listings/${id}/documents`),
  });
  const open = useMutation({
    mutationFn: (docId: string) => clientFetch<{ url: string; expiresAt: string }>(`/api/transfer/documents/${docId}/link`),
    onSuccess: (r) => window.open(`${env.NEXT_PUBLIC_API_URL}${r.url}`, '_blank', 'noopener'),
    onError: (e) => {
      toast.danger(errorMessage(e));
      // Accès fermé ou document supprimé entre-temps : la liste est relue tout de suite
      if (isRefusal(e)) void q.refetch();
    },
  });

  // Refus : la demande dit si elle est encore à l'étude, ou refusée (accès fermé par le cédant ou par l'équipe)
  const refused = !!me && (q.data === null || (q.error instanceof ApiError && q.error.status === 403 && !isRoomSuspended(q.error)));
  const requests = useQuery({ queryKey: ['my-transfer-requests'], enabled: refused, retry: false, queryFn: () => clientFetch<{ items: MyAccessRequest[] }>('/api/transfer/my-requests') });

  // Accès refusé : plus aucun nom de document à l'écran, même déjà lu (effacé aussi de la mémoire : createQueryClient)
  const d = isRefusal(q.error) ? null : q.data;
  // Donnée déjà lue : une relecture en panne ne fait pas disparaître le dossier. null : refus gardé en cache par la fiche.
  if (unreadable) return <Unavailable onRetry={() => void refetch()} />;
  if (isPending || !me || q.isPending || (!d && q.isFetching && !isRefusal(q.error)) || (refused && requests.isPending)) return <div className="h-80 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />;
  if (!d) {
    if (q.isError && isApiUnavailable(q.error)) return <Unavailable onRetry={() => void q.refetch()} />;
    const forbidden = !q.isError || (q.error instanceof ApiError && q.error.status === 403);
    const closed = forbidden && requests.data?.items.some((r) => r.listingId === id && r.status === 'declined');
    const [title, text] = isRoomSuspended(q.error)
      ? [tf('site.cession.dossier_suspendu', 'Dossier suspendu'), tf('site.cession.dossier_suspendu_texte', 'Cette cession n’est pas en ligne pour le moment. Votre accès reprendra tout seul à sa remise en ligne.')]
      : closed
        ? [tf('site.cession.acces_ferme', 'Accès au dossier fermé'), tf('site.cession.acces_ferme_texte', 'Votre demande n’a pas été retenue, ou votre accès a été fermé. Écrivez à l’équipe Wisal pour toute question.')]
        : forbidden
          ? [tf('site.cession.dossier_reserve_aux_repreneurs_approuves', 'Dossier réservé aux repreneurs approuvés'), tf('site.cession.votre_demande_est_en_cours_d_etude_vous', 'Votre demande est en cours d’étude : vous serez prévenu dès que le cédant ouvre son dossier.')]
          : [tf('site.cession.dossier_introuvable', 'Dossier introuvable'), tf('site.cession.cette_annonce_n_existe_plus_ou_a_ete', 'Cette annonce n’existe plus ou a été retirée.')];
    return (
      <div className="rounded-[var(--radius)] shadow-card bg-card p-8 text-center">
        <LockKey size={32} className="mx-auto text-subtle" aria-hidden />
        <p className="mt-3 font-semibold text-ink">{title}</p>
        <p className="mt-1 text-sm text-subtle">{text}</p>
        <Link href="/transfer" className="mt-5 inline-flex h-11 items-center rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-page">{tf('site.cession.voir_les_cabinets_a_reprendre', 'Voir les cabinets à reprendre')}</Link>
      </div>
    );
  }
  const editor = d.role === 'editor';
  return (
    <div>
      <Link href="/transfer" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-subtle hover:text-ink">
        <ArrowLeft size={16} aria-hidden />{' ' + tf('site.cession.cession_de_cabinets', 'Cession de cabinets')}</Link>
      <h1 className="text-2xl font-bold text-brand-ink sm:text-3xl">{tf('site.cession.dossier_de_cession', 'Dossier de cession')}</h1>
      <p className="mt-1 text-sm text-subtle">
        {editor ? tf('site.cession.vous_gerez_ce_dossier_les_ouvertures_de', 'Vous gérez ce dossier. Les ouvertures de documents sont enregistrées.') : tf('site.cession.informations_confidentielles_vous_etes', 'Informations confidentielles : vous êtes tenu par l’engagement de confidentialité accepté. Chaque ouverture est enregistrée.')}
      </p>
      {d.saleReason && SALE_REASON[d.saleReason] && (
        <dl className="mt-4 rounded-xl bg-card p-4 text-sm shadow-card">
          <dt className="text-subtle">{tf('site.cession.fait_motif', 'Motif de la cession')}</dt>
          <dd className="font-medium text-ink">{SALE_REASON[d.saleReason]}</dd>
        </dl>
      )}
      {editor && <DocumentUpload listingId={id} />}
      {d.items.length === 0 ? (
        <p className="mt-6 rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-8 text-center text-sm text-subtle">{editor ? tf('site.cession.aucun_document_cedant', 'Aucun document pour l’instant. Ajoutez par exemple vos bilans, votre bail et la liste du matériel.') : tf('site.cession.aucun_document_pour_l_instant_le_cedant', 'Aucun document pour l’instant. Le cédant ou l’équipe Wisal les ajoute au fil de l’étude.')}</p>
      ) : (
        <ul className="mt-6 divide-y divide-line overflow-hidden rounded-[var(--radius)] shadow-card bg-card">
          {d.items.map((doc) => (
            <li key={doc.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <span className="flex min-w-0 items-center gap-3">
                <FileText size={24} className="shrink-0 text-brand" aria-hidden />
                <span className="min-w-0">
                  <span className="block truncate font-medium text-ink">{doc.filename}</span>
                  <span className="text-xs text-subtle">{size(doc.sizeBytes)}{' ' + tf('site.cession.ajoute_le', '· ajouté le') + ' '}{formatDate(doc.createdAt)}</span>
                </span>
              </span>
              <span className="flex items-center gap-1">
                <Button size="sm" variant="outline" isPending={open.isPending && open.variables === doc.id} onPress={() => open.mutate(doc.id)}>
                  {tf('site.cession.ouvrir', 'Ouvrir')}</Button>
                {editor && <DeleteDocument listingId={id} doc={doc} />}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs text-subtle-2">{tf('site.cession.les_liens_d_ouverture_sont_personnels_et', 'Les liens d’ouverture sont personnels et expirent après quelques minutes.')}</p>
    </div>
  );
}
