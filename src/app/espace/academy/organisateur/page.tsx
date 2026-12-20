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
  const { t: tf } = useDictionary();
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const COURSE_STATUS = dictionary.labels('statut.formation', COURSE_STATUS_DEFAULT);
  const { orgs, isStaff } = useOrganizerContext();
  const courses = useQuery({ queryKey: ['academy-my-courses'], queryFn: () => clientFetch<{ items: MyCourse[] }>('/api/academy/manage/courses') });
  const canPublish = isStaff || (orgs.data?.items.length ?? 0) > 0;

  return (
    <>
      <PageTitle
        title={tf('espace.formation.espace_organisateur', 'Espace organisateur')}
        subtitle={tf('espace.formation.publiez_vos_formations_programmez_les', 'Publiez vos formations, programmez les sessions et gérez les inscriptions.')}
        action={
          canPublish ? (
            <Link href="/espace/academy/organisateur/nouvelle" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover">
              <Plus size={18} aria-hidden />{' ' + tf('espace.formation.nouvelle_formation', 'Nouvelle formation')}</Link>
          ) : undefined
        }
      />
      {orgs.isPending || courses.isPending ? (
        <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : !canPublish ? (
        <EmptyState
          title={tf('espace.formation.reserve_aux_organismes_de_formation', 'Réservé aux organismes de formation')}
          text={tf('espace.formation.pour_publier_des_formations_votre_compte', 'Pour publier des formations, votre compte doit administrer un organisme de formation. Écrivez à l’équipe Wisal pour l’ajouter à votre compte.')}
          action={<Link href="/espace/messages" className="rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white">{tf('espace.formation.ecrire_a_l_equipe_wisal', 'Écrire à l’équipe Wisal')}</Link>}
        />
      ) : courses.data?.items.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] shadow-card bg-card">
          {courses.data.items.map((c) => {
            const st = COURSE_STATUS[c.status]!;
            return (
              <li key={c.id}>
                <Link href={`/espace/academy/organisateur/${c.id}`} className="flex flex-col gap-2 px-4 py-3 hover:bg-page sm:flex-row sm:items-center sm:justify-between">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-ink">{c.title}</span>
                    <span className="text-xs text-subtle">
                      {c.organizationName} · {FORMAT_SHORT[c.format]} · {c.format === 'elearning' ? tf('espace.formation.sans_date', 'sans date') : (c.upcomingSessions > 1 ? tf('espace.formation.sessions_a_venir_n', '{n} sessions à venir', { n: c.upcomingSessions }) : tf('espace.formation.sessions_a_venir_1', '{n} session à venir', { n: c.upcomingSessions }))} · {c.registrations}{' '}{c.registrations > 1 ? tf('espace.formation.inscrit_pluriel', 'inscrits') : tf('espace.formation.inscrit', 'inscrit')}
                      {c.waitlisted ? tf('espace.formation.waitlisted_en_attente', ' · {waitlisted} en attente', { waitlisted: c.waitlisted }) : ''}
                    </span>
                  </span>
                  <span className={`self-start rounded-full px-2.5 py-1 text-xs font-semibold sm:self-center ${st.tone}`}>{st.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title={tf('espace.formation.aucune_formation', 'Aucune formation')} text={tf('espace.formation.creez_votre_premiere_formation_elle_sera', 'Créez votre première formation : elle sera vérifiée par l’équipe Wisal avant sa mise en ligne.')} action={<Link href="/espace/academy/organisateur/nouvelle" className="rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white">{tf('espace.formation.nouvelle_formation', 'Nouvelle formation')}</Link>} />
      )}
    </>
  );
}
