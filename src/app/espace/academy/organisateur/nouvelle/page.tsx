'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { toast } from '@heroui/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { PageTitle } from '@/components/account/account-shell';
import { CourseForm, type CoursePayload } from '@/components/academy/course-form';
import { useAcademyMeta, useOrganizerContext } from '@/lib/academy/client';
import type { ManagedCourse } from '@/lib/academy/types';
import { clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';

export default function NewCourse() {
  const { t: tf } = useDictionary();
  const router = useRouter();
  const qc = useQueryClient();
  const meta = useAcademyMeta();
  const { orgs, isStaff } = useOrganizerContext();
  const create = useMutation({
    mutationFn: (p: CoursePayload) => clientFetch<ManagedCourse>('/api/academy/manage/courses', { body: p }),
    onSuccess: (c) => {
      void qc.invalidateQueries({ queryKey: ['academy-my-courses'] });
      toast.success(tf('espace.formation.formation_enregistree_en_brouillon', 'Formation enregistrée en brouillon. Ajoutez maintenant les sessions.'));
      router.push(`/espace/academy/organisateur/${c.id}`);
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  if (orgs.isPending || !meta.data) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />;
  return (
    <>
      <PageTitle title={tf('espace.formation.nouvelle_formation', 'Nouvelle formation')} subtitle={tf('espace.formation.etape_1_sur_2_la_description_les_dates', 'Étape 1 sur 2 : la description. Les dates se programment ensuite.')} />
      <div className="rounded-[var(--radius)] border border-line bg-card p-5">
        <CourseForm meta={meta.data} organizations={orgs.data?.items ?? []} canPublishAsWisal={isStaff} submitLabel={tf('espace.formation.enregistrer_et_ajouter_les_sessions', 'Enregistrer et ajouter les sessions')} pending={create.isPending} error={create.error} onSubmit={(p) => create.mutate(p)} />
      </div>
    </>
  );
}
