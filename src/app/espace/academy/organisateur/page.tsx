'use client';

import { Plus } from '@phosphor-icons/react/dist/ssr';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { useOrganizerContext } from '@/lib/academy/client';
import { COURSE_STATUS as COURSE_STATUS_DEFAULT, FORMAT_SHORT } from '@/lib/academy/format';
import type { MyCourse } from '@/lib/academy/types';
import { clientFetch } from '@/lib/api';
import { useDictionary } from '@/lib/content/use-dictionary';

export default function OrganizerHome() {
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const COURSE_STATUS = dictionary.labels('statut.formation', COURSE_STATUS_DEFAULT);
  const { orgs, isStaff } = useOrganizerContext();
  const courses = useQuery({ queryKey: ['academy-my-courses'], queryFn: () => clientFetch<{ items: MyCourse[] }>('/api/academy/manage/courses') });
  const canPublish = isStaff || (orgs.data?.items.length ?? 0) > 0;

  return (
    <>
      <PageTitle
        title="Espace organisateur"
        subtitle="Publiez vos formations, programmez les sessions et gérez les inscriptions."
        action={
          canPublish ? (
            <Link href="/espace/academy/organisateur/nouvelle" className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-ink">
              <Plus size={18} aria-hidden /> Nouvelle formation
            </Link>
          ) : undefined
        }
      />
      {orgs.isPending || courses.isPending ? (
        <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : !canPublish ? (
        <EmptyState
          title="Réservé aux organismes de formation"
          text="Pour publier des formations, votre compte doit administrer un organisme de formation. Écrivez à l’équipe Wisal pour l’ajouter à votre compte."
          action={<Link href="/espace/messages" className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white">Écrire à l’équipe Wisal</Link>}
        />
      ) : courses.data?.items.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] border border-line bg-card">
          {courses.data.items.map((c) => {
            const st = COURSE_STATUS[c.status]!;
            return (
              <li key={c.id}>
                <Link href={`/espace/academy/organisateur/${c.id}`} className="flex flex-col gap-2 px-4 py-3 hover:bg-page sm:flex-row sm:items-center sm:justify-between">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-ink">{c.title}</span>
                    <span className="text-xs text-subtle">
                      {c.organizationName} · {FORMAT_SHORT[c.format]} · {c.format === 'elearning' ? 'sans date' : `${c.upcomingSessions} session${c.upcomingSessions > 1 ? 's' : ''} à venir`} · {c.registrations} inscrit{c.registrations > 1 ? 's' : ''}
                      {c.waitlisted ? ` · ${c.waitlisted} en attente` : ''}
                    </span>
                  </span>
                  <span className={`self-start rounded-full px-2.5 py-1 text-xs font-semibold sm:self-center ${st.tone}`}>{st.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title="Aucune formation" text="Créez votre première formation : elle sera vérifiée par l’équipe Wisal avant sa mise en ligne." action={<Link href="/espace/academy/organisateur/nouvelle" className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white">Nouvelle formation</Link>} />
      )}
    </>
  );
}
