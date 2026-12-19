'use client';

import { Button } from '@heroui/react';
import { LockKey, LockKeyOpen, Sparkle } from '@phosphor-icons/react/dist/ssr';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { JobCard } from '@/components/career/job-card';
import { clientFetch } from '@/lib/api';
import { label } from '@/lib/career/format';
import type { AnonymousCandidate, JobCard as JobCardData } from '@/lib/career/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { useMe } from '@/lib/session';
import type { TagChip } from '@/lib/tags/types';
import { CandidateModal } from './cvtheque';
import { useCareerMeta } from './use-meta';

/** Critères remplis (#52, API career.matching) : affichés tels quels, sans score opaque. */
type Match = { commonTags: TagChip[]; jobTagCount: number; sameCity: boolean; experience: boolean; profession: boolean };

/** Pastilles « 2 tags en commun sur 3 · Même ville · Expérience demandée · Même métier ». */
function MatchReasons({ match }: { match: Match }) {
  const { t } = useDictionary();
  const n = match.commonTags.length;
  const chips = [
    n > 0 ? (n === 1 ? t('espace.correspondance.tags_un', '1 tag en commun sur {total}', { total: match.jobTagCount }) : t('espace.correspondance.tags_n', '{n} tags en commun sur {total}', { n, total: match.jobTagCount })) : null,
    match.sameCity ? t('espace.correspondance.meme_ville', 'Même ville') : null,
    match.experience ? t('espace.correspondance.experience', 'Expérience demandée') : null,
    match.profession ? t('espace.correspondance.metier', 'Même métier') : null,
  ].filter((c): c is string => !!c);
  return (
    <div className="flex flex-col gap-1.5" data-match>
      <ul className="flex flex-wrap gap-1.5 text-xs">
        {chips.map((c) => (
          <li key={c} className="rounded-full bg-ok-soft px-2 py-0.5 font-semibold text-ok">{c}</li>
        ))}
      </ul>
      {n > 0 && <p className="text-xs text-subtle-2">{match.commonTags.map((x) => x.label).join(' · ')}</p>}
    </div>
  );
}

/**
 * Fiche offre du recruteur : profils de la CVthèque qui correspondent (tags communs, ville, expérience, métier), anonymes
 * jusqu'au déblocage — mêmes règles et même fenêtre de déblocage que la CVthèque.
 */
export function MatchingProfiles({ jobId }: { jobId: string }) {
  const { t } = useDictionary();
  const meta = useCareerMeta();
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [open, setOpen] = useState<string | null>(null);
  const q = useQuery({ queryKey: ['career-job-matches', jobId], queryFn: () => clientFetch<{ items: (AnonymousCandidate & { match: Match })[] }>(`/api/career/my-jobs/${jobId}/matches`) });
  if (q.isError) return null;
  const m = meta.data;
  return (
    <section className="mt-8" aria-labelledby="profils-correspondants" data-testid="matching-profiles">
      <h2 id="profils-correspondants" className="flex items-center gap-2 text-lg font-bold text-ink">
        <Sparkle size={20} className="text-brand" aria-hidden /> {t('espace.correspondance.titre_profils', 'Profils correspondants')}
      </h2>
      <p className="mb-3 mt-1 text-sm text-subtle">{t('espace.correspondance.intro_profils', 'Candidats de la CVthèque dont le profil correspond à cette offre : tags en commun, ville, expérience, métier. Anonymes jusqu’au déblocage.')}</p>
      {q.isPending || !m ? (
        <div className="h-40 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : q.data.items.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {q.data.items.map((c) => (
            <li key={c.id} className="flex flex-col gap-2 rounded-[var(--radius)] border border-line bg-card p-4" data-candidate={c.id}>
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-ink">{c.headline}</p>
                {c.unlocked ? <LockKeyOpen size={20} className="shrink-0 text-ok" aria-hidden /> : <LockKey size={20} className="shrink-0 text-subtle-2" aria-hidden />}
              </div>
              <p className="text-sm text-subtle">
                {c.professionLabel} · {label(m.experienceLevels, c.experienceLevel)} · {c.city}
              </p>
              <MatchReasons match={c.match} />
              <div className="mt-auto flex justify-end pt-2">
                <Button size="sm" variant={c.unlocked ? 'outline' : 'primary'} className={c.unlocked ? '' : 'bg-brand text-white'} onPress={() => setOpen(c.id)}>
                  {c.unlocked ? t('espace.correspondance.voir_debloque', 'Voir le profil') : t('espace.correspondance.voir', 'Voir et débloquer')}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-[var(--radius)] border border-line bg-card p-6 text-sm text-subtle">{t('espace.correspondance.aucun_profil', 'Aucun profil de la CVthèque ne correspond encore à cette offre. Ajoutez des tags (compétences, spécialités) à l’offre pour élargir la recherche.')}</p>
      )}
      {open && m && <CandidateModal id={open} meta={m} balance={me?.credits ?? 0} onClose={() => setOpen(null)} onUnlocked={() => void qc.invalidateQueries({ queryKey: ['career-job-matches', jobId] })} />}
    </section>
  );
}

/** Espace Emploi du candidat : « Offres pour vous », d'après son profil (tags, ville, expérience, métier). */
export function JobsForYou() {
  const { t } = useDictionary();
  const meta = useCareerMeta();
  const q = useQuery({ queryKey: ['career-recommended-jobs'], queryFn: () => clientFetch<{ profile: boolean; items: (JobCardData & { match: Match })[] }>('/api/career/recommended-jobs') });
  if (q.isError) return null;
  return (
    <section className="mt-8" aria-labelledby="offres-pour-vous" data-testid="jobs-for-you">
      <h2 id="offres-pour-vous" className="flex items-center gap-2 text-lg font-bold text-ink">
        <Sparkle size={20} className="text-brand" aria-hidden /> {t('espace.correspondance.titre_offres', 'Offres pour vous')}
      </h2>
      {q.isPending || !meta.data ? (
        <div className="mt-3 h-40 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : !q.data.profile ? (
        <p className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius)] border border-line bg-card p-4 text-sm text-subtle">
          {t('espace.correspondance.sans_profil', 'Créez votre profil candidat pour recevoir des offres qui vous correspondent.')}
          <Link href="/espace/career/profil" className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white">{t('espace.correspondance.creer_profil', 'Créer mon profil')}</Link>
        </p>
      ) : q.data.items.length ? (
        <>
          <p className="mb-3 mt-1 text-sm text-subtle">{t('espace.correspondance.intro_offres', 'Sélectionnées d’après votre profil : tags en commun, ville, expérience et métier.')}</p>
          <ul className="flex flex-col gap-3">
            {q.data.items.map((j) => (
              <li key={j.id} className="flex flex-col gap-2" data-job={j.id}>
                <JobCard job={j} meta={meta.data!} />
                <MatchReasons match={j.match} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-3 rounded-[var(--radius)] border border-line bg-card p-4 text-sm text-subtle">{t('espace.correspondance.aucune_offre', 'Aucune offre ne correspond à votre profil pour le moment. Ajoutez vos compétences à votre profil pour en recevoir davantage.')}</p>
      )}
    </section>
  );
}
