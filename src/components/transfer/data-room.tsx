'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, toast } from '@heroui/react';
import { ArrowLeft, FileText, LockKey } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { ApiError, clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { env } from '@/lib/env';
import { formatDate } from '@/lib/format';
import { loginHref, useMe } from '@/lib/session';
import type { DataRoom } from '@/lib/transfer/types';

const size = (b: number) => (b >= 1_048_576 ? `${(b / 1_048_576).toFixed(1).replace('.', ',')} Mo` : `${Math.max(1, Math.round(b / 1024))} Ko`);

/** Dossier de cession (data room) : visible du cédant et des repreneurs approuvés ; chaque ouverture est tracée. */
export function DataRoomView() {
  const { t: tf } = useDictionary();
  const { id } = useParams<{ id: string }>();
  const pathname = usePathname();
  const router = useRouter();
  const { data: me, isPending } = useMe();
  useEffect(() => {
    if (!isPending && !me) router.replace(loginHref(pathname));
  }, [isPending, me, pathname, router]);

  const q = useQuery({
    queryKey: ['transfer-room', id],
    enabled: !!me,
    retry: false,
    queryFn: () => clientFetch<DataRoom>(`/api/transfer/listings/${id}/documents`),
  });
  const open = useMutation({
    mutationFn: (docId: string) => clientFetch<{ url: string; expiresAt: string }>(`/api/transfer/documents/${docId}/link`),
    onSuccess: (r) => window.open(`${env.NEXT_PUBLIC_API_URL}${r.url}`, '_blank', 'noopener'),
    onError: (e) => toast.danger(errorMessage(e)),
  });

  if (isPending || !me || q.isPending) return <div className="h-80 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />;
  if (q.isError) {
    const forbidden = q.error instanceof ApiError && q.error.status === 403;
    return (
      <div className="rounded-[var(--radius)] border border-line bg-card p-8 text-center">
        <LockKey size={32} className="mx-auto text-subtle" aria-hidden />
        <p className="mt-3 font-semibold text-ink">{forbidden ? tf('site.cession.dossier_reserve_aux_repreneurs_approuves', 'Dossier réservé aux repreneurs approuvés') : tf('site.cession.dossier_introuvable', 'Dossier introuvable')}</p>
        <p className="mt-1 text-sm text-subtle">{forbidden ? tf('site.cession.votre_demande_est_en_cours_d_etude_vous', 'Votre demande est en cours d’étude : vous serez prévenu dès que le cédant ouvre son dossier.') : tf('site.cession.cette_annonce_n_existe_plus_ou_a_ete', 'Cette annonce n’existe plus ou a été retirée.')}</p>
        <Link href="/transfer" className="mt-5 inline-flex h-11 items-center rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-page">{tf('site.cession.voir_les_cabinets_a_reprendre', 'Voir les cabinets à reprendre')}</Link>
      </div>
    );
  }
  const d = q.data;
  return (
    <div>
      <Link href="/transfer" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-subtle hover:text-ink">
        <ArrowLeft size={16} aria-hidden />{' ' + tf('site.cession.cession_de_cabinets', 'Cession de cabinets')}</Link>
      <h1 className="text-2xl font-bold text-ink sm:text-3xl">{tf('site.cession.dossier_de_cession', 'Dossier de cession')}</h1>
      <p className="mt-1 text-sm text-subtle">
        {d.role === 'editor' ? tf('site.cession.vous_gerez_ce_dossier_les_ouvertures_de', 'Vous gérez ce dossier. Les ouvertures de documents sont enregistrées.') : tf('site.cession.informations_confidentielles_vous_etes', 'Informations confidentielles : vous êtes tenu par l’engagement de confidentialité accepté. Chaque ouverture est enregistrée.')}
      </p>
      {d.items.length === 0 ? (
        <p className="mt-6 rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-8 text-center text-sm text-subtle">{tf('site.cession.aucun_document_pour_l_instant_le_cedant', 'Aucun document pour l’instant. Le cédant ou l’équipe Wisal les ajoute au fil de l’étude.')}</p>
      ) : (
        <ul className="mt-6 divide-y divide-line overflow-hidden rounded-[var(--radius)] border border-line bg-card">
          {d.items.map((doc) => (
            <li key={doc.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <span className="flex min-w-0 items-center gap-3">
                <FileText size={24} className="shrink-0 text-brand" aria-hidden />
                <span className="min-w-0">
                  <span className="block truncate font-medium text-ink">{doc.filename}</span>
                  <span className="text-xs text-subtle">{size(doc.sizeBytes)}{' ' + tf('site.cession.ajoute_le', '· ajouté le') + ' '}{formatDate(doc.createdAt)}</span>
                </span>
              </span>
              <Button size="sm" variant="outline" isPending={open.isPending && open.variables === doc.id} onPress={() => open.mutate(doc.id)}>
                {tf('site.cession.ouvrir', 'Ouvrir')}</Button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs text-subtle-2">{tf('site.cession.les_liens_d_ouverture_sont_personnels_et', 'Les liens d’ouverture sont personnels et expirent après quelques minutes.')}</p>
    </div>
  );
}
