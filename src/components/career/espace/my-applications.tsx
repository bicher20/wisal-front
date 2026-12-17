'use client';

import { Button, toast } from '@heroui/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { label, STATUS_TONE } from '@/lib/career/format';
import type { MyApplication } from '@/lib/career/types';
import { formatDate } from '@/lib/format';
import { useCareerMeta } from './use-meta';

/** Candidatures du candidat, avec statut à jour et possibilité de retrait. */
export function MyApplications() {
  const meta = useCareerMeta();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['career-applications'], queryFn: () => clientFetch<{ items: MyApplication[] }>('/api/career/applications') });
  const withdraw = useMutation({
    mutationFn: (id: string) => clientFetch(`/api/career/applications/${id}/withdraw`, { method: 'POST' }),
    onSuccess: () => {
      toast('Candidature retirée');
      void qc.invalidateQueries({ queryKey: ['career-applications'] });
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const statuses = meta.data?.applicationStatuses ?? {};
  return (
    <>
      <PageTitle title="Mes candidatures" subtitle="Vous êtes prévenu par email à chaque étape importante." />
      {q.isPending ? (
        <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : q.isError ? (
        <p role="alert" className="text-sm text-danger">Impossible de charger vos candidatures.</p>
      ) : q.data.items.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] border border-line bg-card">
          {q.data.items.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <Link href={`/career/${a.job.slug}`} className="block truncate font-semibold text-ink hover:underline">{a.job.title}</Link>
                <p className="text-xs text-subtle">
                  {a.organization ? `${a.organization} · ` : ''}
                  {a.job.city} · {label(meta.data?.contractTypes ?? {}, a.job.transaction)} · envoyée le {formatDate(a.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_TONE[a.status] ?? 'bg-page text-subtle'}`}>{statuses[a.status] ?? a.status}</span>
                {!['hired', 'rejected', 'withdrawn'].includes(a.status) && (
                  <Button size="sm" variant="ghost" isPending={withdraw.isPending && withdraw.variables === a.id} onPress={() => withdraw.mutate(a.id)}>
                    Retirer
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="Aucune candidature" text="Trouvez une offre et postulez en un clic avec votre profil." action={<Link href="/career" className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white">Voir les offres</Link>} />
      )}
    </>
  );
}
