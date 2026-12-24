'use client';

import { StaleNotice } from '@/components/stale-notice';
import { useDictionary } from '@/lib/content/use-dictionary';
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
  const { t: tf } = useDictionary();
  const meta = useCareerMeta();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['career-applications'], queryFn: () => clientFetch<{ items: MyApplication[] }>('/api/career/applications') });
  const withdraw = useMutation({
    mutationFn: (id: string) => clientFetch(`/api/career/applications/${id}/withdraw`, { method: 'POST' }),
    onSuccess: () => {
      toast(tf('espace.emploi.candidature_retiree', 'Candidature retirée'));
      void qc.invalidateQueries({ queryKey: ['career-applications'] });
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const statuses = meta.data?.applicationStatuses ?? {};
  return (
    <>
      <PageTitle title={tf('espace.emploi.mes_candidatures', 'Mes candidatures')} subtitle={tf('espace.emploi.vous_etes_prevenu_par_email_a_chaque', 'Vous êtes prévenu par email à chaque étape importante.')} />
      <StaleNotice query={q} />
      {q.isPending ? (
        <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : !q.data ? (
        <p role="alert" className="text-sm text-danger">{tf('espace.emploi.impossible_de_charger_vos_candidatures', 'Impossible de charger vos candidatures.')}</p>
      ) : q.data.items.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] shadow-card bg-card">
          {q.data.items.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <Link href={`/career/${a.job.slug}`} className="block truncate font-semibold text-ink hover:underline">{a.job.title}</Link>
                <p className="text-xs text-subtle">
                  {a.organization ? `${a.organization} · ` : ''}
                  {a.job.city} · {label(meta.data?.contractTypes ?? {}, a.job.transaction)}{' ' + tf('espace.emploi.envoyee_le', '· envoyée le') + ' '}{formatDate(a.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_TONE[a.status] ?? 'bg-page text-subtle'}`}>{statuses[a.status] ?? a.status}</span>
                {!['hired', 'rejected', 'withdrawn'].includes(a.status) && (
                  <Button size="sm" variant="ghost" isPending={withdraw.isPending && withdraw.variables === a.id} onPress={() => withdraw.mutate(a.id)}>
                    {tf('espace.emploi.retirer', 'Retirer')}</Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={tf('espace.emploi.aucune_candidature', 'Aucune candidature')} text={tf('espace.emploi.trouvez_une_offre_et_postulez_en_un_clic', 'Trouvez une offre et postulez en un clic avec votre profil.')} action={<Link href="/career" className="rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white">{tf('espace.emploi.voir_les_offres', 'Voir les offres')}</Link>} />
      )}
    </>
  );
}
