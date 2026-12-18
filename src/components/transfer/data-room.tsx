'use client';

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
        <p className="mt-3 font-semibold text-ink">{forbidden ? 'Dossier réservé aux repreneurs approuvés' : 'Dossier introuvable'}</p>
        <p className="mt-1 text-sm text-subtle">{forbidden ? 'Votre demande est en cours d’étude : vous serez prévenu dès que le cédant ouvre son dossier.' : 'Cette annonce n’existe plus ou a été retirée.'}</p>
        <Link href="/transfer" className="mt-5 inline-flex h-11 items-center rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-page">Voir les cabinets à reprendre</Link>
      </div>
    );
  }
  const d = q.data;
  return (
    <div>
      <Link href="/transfer" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-subtle hover:text-ink">
        <ArrowLeft size={16} aria-hidden /> Cession de cabinets
      </Link>
      <h1 className="text-2xl font-bold text-ink sm:text-3xl">Dossier de cession</h1>
      <p className="mt-1 text-sm text-subtle">
        {d.role === 'editor' ? 'Vous gérez ce dossier. Les ouvertures de documents sont enregistrées.' : 'Informations confidentielles : vous êtes tenu par l’engagement de confidentialité accepté. Chaque ouverture est enregistrée.'}
      </p>
      {d.items.length === 0 ? (
        <p className="mt-6 rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-8 text-center text-sm text-subtle">Aucun document pour l’instant. Le cédant ou l’équipe Wisal les ajoute au fil de l’étude.</p>
      ) : (
        <ul className="mt-6 divide-y divide-line overflow-hidden rounded-[var(--radius)] border border-line bg-card">
          {d.items.map((doc) => (
            <li key={doc.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <span className="flex min-w-0 items-center gap-3">
                <FileText size={24} className="shrink-0 text-brand" aria-hidden />
                <span className="min-w-0">
                  <span className="block truncate font-medium text-ink">{doc.filename}</span>
                  <span className="text-xs text-subtle">{size(doc.sizeBytes)} · ajouté le {formatDate(doc.createdAt)}</span>
                </span>
              </span>
              <Button size="sm" variant="outline" isPending={open.isPending && open.variables === doc.id} onPress={() => open.mutate(doc.id)}>
                Ouvrir
              </Button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs text-subtle-2">Les liens d’ouverture sont personnels et expirent après quelques minutes.</p>
    </div>
  );
}
