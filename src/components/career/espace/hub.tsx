'use client';

import { ArrowRight, Briefcase, FileText, MagnifyingGlass, PaperPlaneTilt, Plus, UserCircle } from '@phosphor-icons/react/dist/ssr';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { PageTitle } from '@/components/account/account-shell';
import { clientFetch } from '@/lib/api';
import type { CandidateProfile, CvMeta, ManagedJob, MyApplication } from '@/lib/career/types';
import { useMe } from '@/lib/session';
import { RECRUITER_TYPES } from './form-bits';
import { JobsForYou } from './matching';

/** Accueil de l'espace Emploi : côté candidat pour tous, côté recrutement pour les structures qui recrutent. */
export function CareerHub() {
  const { data: me } = useMe();
  const recruiter = !!me && (me.kind === 'staff' || RECRUITER_TYPES.has(me.accountType));
  const profile = useQuery({ queryKey: ['career-profile'], queryFn: () => clientFetch<{ profile: CandidateProfile | null; cv: CvMeta }>('/api/career/profile') });
  const apps = useQuery({ queryKey: ['career-applications'], queryFn: () => clientFetch<{ items: MyApplication[] }>('/api/career/applications') });
  const jobs = useQuery({ queryKey: ['career-my-jobs'], enabled: recruiter, queryFn: () => clientFetch<{ items: ManagedJob[] }>('/api/career/my-jobs') });
  const fresh = jobs.data?.items.reduce((n, j) => n + j.newApplications, 0) ?? 0;

  const tile = (href: string, icon: React.ReactNode, title: string, text: string, badge?: number) => (
    <Link href={href} className="group flex flex-col gap-2 rounded-[var(--radius)] border border-line bg-card p-5 transition-colors hover:border-line-strong">
      <span className="flex items-center justify-between text-brand">
        {icon}
        {badge ? <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">{badge}</span> : null}
      </span>
      <span className="font-semibold text-ink">{title}</span>
      <span className="text-sm text-subtle">{text}</span>
      <span className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-brand-ink">
        Ouvrir <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
    </Link>
  );

  return (
    <>
      <PageTitle title="Emploi" subtitle="Votre profil, vos candidatures et, si vous recrutez, vos offres et la CVthèque." />
      {recruiter && (
        <section className="mb-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-ink">Recrutement</h2>
            <Link href="/espace/career/offres/nouvelle" className="inline-flex h-10 items-center gap-1 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-ink">
              <Plus size={16} aria-hidden /> Publier une offre
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {tile('/espace/career/offres', <Briefcase size={28} aria-hidden />, 'Mes offres et candidatures', jobs.data ? `${jobs.data.items.length} offre${jobs.data.items.length > 1 ? 's' : ''}${fresh ? ` · ${fresh} nouvelle${fresh > 1 ? 's' : ''} candidature${fresh > 1 ? 's' : ''}` : ''}` : 'Suivez vos offres et traitez les candidatures.', fresh)}
            {tile('/espace/career/cvtheque', <MagnifyingGlass size={28} aria-hidden />, 'CVthèque', 'Trouvez des profils disponibles et débloquez leurs coordonnées avec vos crédits.')}
          </div>
        </section>
      )}
      <section>
        <h2 className="mb-3 text-lg font-bold text-ink">Candidat</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {tile(
            '/espace/career/profil',
            <UserCircle size={28} aria-hidden />,
            'Mon profil candidat',
            profile.data?.profile ? `${profile.data.profile.headline}${profile.data.cv ? '' : ' · CV manquant'}` : 'Créez votre profil pour postuler en un clic.',
          )}
          {tile('/espace/career/candidatures', <PaperPlaneTilt size={28} aria-hidden />, 'Mes candidatures', apps.data ? `${apps.data.items.length} candidature${apps.data.items.length > 1 ? 's' : ''}` : 'Suivez chaque étape.')}
        </div>
        {!profile.isPending && !profile.data?.cv && (
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-brand-soft p-3 text-sm text-brand-ink">
            <FileText size={18} aria-hidden /> Ajoutez votre CV à votre profil pour postuler en un clic.
          </p>
        )}
      </section>
      {/* #52 : offres qui correspondent au profil du candidat (un recruteur sans profil candidat n'est pas sollicité) */}
      {(!recruiter || !!profile.data?.profile) && <JobsForYou />}
    </>
  );
}
