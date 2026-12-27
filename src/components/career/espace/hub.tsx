'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { ArrowRight, Briefcase, FileText, MagnifyingGlass, PaperPlaneTilt, Plus, UserCircle } from '@phosphor-icons/react/dist/ssr';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { AccompagnementRecrutement } from '@/components/career/accompagnement';
import { PageTitle } from '@/components/account/account-shell';
import { clientFetch } from '@/lib/api';
import type { CandidateProfile, CvMeta, ManagedJob, MyApplication } from '@/lib/career/types';
import { useMe } from '@/lib/session';
import { RECRUITER_TYPES } from './form-bits';
import { JobsForYou } from './matching';

/** Accueil de l'espace Emploi : côté candidat pour tous, côté recrutement pour les structures qui recrutent. */
export function CareerHub() {
  const { t: tf } = useDictionary();
  const { data: me } = useMe();
  const recruiter = !!me && (me.kind === 'staff' || RECRUITER_TYPES.has(me.accountType));
  const profile = useQuery({ queryKey: ['career-profile'], queryFn: () => clientFetch<{ profile: CandidateProfile | null; cv: CvMeta }>('/api/career/profile') });
  const apps = useQuery({ queryKey: ['career-applications'], queryFn: () => clientFetch<{ items: MyApplication[] }>('/api/career/applications') });
  const jobs = useQuery({ queryKey: ['career-my-jobs'], enabled: recruiter, queryFn: () => clientFetch<{ items: ManagedJob[] }>('/api/career/my-jobs') });
  const fresh = jobs.data?.items.reduce((n, j) => n + j.newApplications, 0) ?? 0;

  const tile = (href: string, icon: React.ReactNode, title: string, text: string, badge?: number) => (
    <Link href={href} className="group flex flex-col gap-2 rounded-[var(--radius)] shadow-card bg-card p-5 transition-colors hover:shadow-raised">
      <span className="flex items-center justify-between text-brand">
        {icon}
        {badge ? <span className="rounded-full bg-brand px-2 py-0.5 text-sm font-bold text-white">{badge}</span> : null}
      </span>
      <span className="font-semibold text-ink">{title}</span>
      <span className="text-sm text-subtle">{text}</span>
      <span className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-brand-ink">
        {tf('espace.emploi.ouvrir', 'Ouvrir') + ' '}<ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
    </Link>
  );

  return (
    <>
      <PageTitle title={tf('espace.emploi.emploi', 'Emploi')} subtitle={tf('espace.emploi.votre_profil_vos_candidatures_et_si_vous', 'Votre profil, vos candidatures et, si vous recrutez, vos offres et la CVthèque.')} />
      {recruiter && (
        <section className="mb-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-brand-ink">{tf('espace.emploi.recrutement', 'Recrutement')}</h2>
            <Link href="/espace/career/offres/nouvelle" className="inline-flex h-10 items-center gap-1 rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover">
              <Plus size={16} aria-hidden />{' ' + tf('espace.emploi.publier_une_offre', 'Publier une offre')}</Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {tile('/espace/career/offres', <Briefcase size={28} aria-hidden />, tf('espace.emploi.tuile_offres', 'Mes offres et candidatures'), jobs.data ? `${(jobs.data.items.length > 1 ? tf('espace.emploi.nombre_offres_n', '{n} offres', { n: jobs.data.items.length }) : tf('espace.emploi.nombre_offres_1', '{n} offre', { n: jobs.data.items.length }))}${fresh ? (fresh > 1 ? tf('espace.emploi.nouvelles_candidatures_n', ' · {n} nouvelles candidatures', { n: fresh }) : tf('espace.emploi.nouvelles_candidatures_1', ' · {n} nouvelle candidature', { n: fresh })) : ''}` : tf('espace.emploi.tuile_offres_texte', 'Suivez vos offres et traitez les candidatures.'), fresh)}
            {tile('/espace/career/cvtheque', <MagnifyingGlass size={28} aria-hidden />, tf('espace.emploi.tuile_cvtheque', 'CVthèque'), tf('espace.emploi.tuile_cvtheque_texte', 'Trouvez des profils disponibles et débloquez leurs coordonnées avec vos crédits.'))}
          </div>
          <div className="mt-3"><AccompagnementRecrutement /></div>
        </section>
      )}
      <section>
        <h2 className="mb-3 text-lg font-bold text-brand-ink">{tf('espace.emploi.candidat', 'Candidat')}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {tile(
            '/espace/career/profil',
            <UserCircle size={28} aria-hidden />,
            tf('espace.emploi.tuile_profil', 'Mon profil candidat'),
            profile.data?.profile ? `${profile.data.profile.headline}${profile.data.cv ? '' : tf('espace.emploi.cv_manquant', ' · CV manquant')}` : tf('espace.emploi.tuile_profil_texte', 'Créez votre profil pour postuler en un clic.'),
          )}
          {tile('/espace/career/candidatures', <PaperPlaneTilt size={28} aria-hidden />, tf('espace.emploi.tuile_candidatures', 'Mes candidatures'), apps.data ? (apps.data.items.length > 1 ? tf('espace.emploi.nombre_candidatures_n', '{n} candidatures', { n: apps.data.items.length }) : tf('espace.emploi.nombre_candidatures_1', '{n} candidature', { n: apps.data.items.length })) : tf('espace.emploi.tuile_candidatures_texte', 'Suivez chaque étape.'))}
        </div>
        {!profile.isPending && !profile.data?.cv && (
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-brand-soft p-3 text-sm text-brand-ink">
            <FileText size={18} aria-hidden />{' ' + tf('espace.emploi.ajoutez_votre_cv_a_votre_profil_pour', 'Ajoutez votre CV à votre profil pour postuler en un clic.')}</p>
        )}
      </section>
      {/* #52 : offres qui correspondent au profil du candidat (un recruteur sans profil candidat n'est pas sollicité) */}
      {(!recruiter || !!profile.data?.profile) && <JobsForYou />}
    </>
  );
}
