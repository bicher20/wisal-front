import { ct } from '@/lib/content/current';
import { Briefcase, CheckCircle, Clock, MapPin, Lightning } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { TagChips } from '@/components/tags/tag-chips';
import { formatDate } from '@/lib/format';
import { formatSalary, label } from '@/lib/career/format';
import type { CareerMeta, JobCard as Card } from '@/lib/career/types';
import { ExampleBadge } from '@/components/ui/example-badge';

/** Carte d'offre : métier, contrat, ville, salaire si affiché, structure (vérifiée ou non). Lien sur toute la carte. */
/** Synchrone (affichée aussi par des composants du navigateur : « Offres pour vous ») : dictionnaire courant. */
export function JobCard({ job, meta }: { job: Card; meta: CareerMeta }) {
  const tf = ct;
  const salary = formatSalary(job);
  return (
    <article className="relative flex flex-col gap-3 rounded-[var(--radius)] border border-line bg-card p-4 shadow-card transition-colors hover:border-line-strong sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-ink">{label(meta.contractTypes, job.transaction)}</span>
        {job.job?.schedule && <span className="rounded-full bg-page px-2.5 py-0.5 text-xs font-medium text-subtle">{label(meta.schedules, job.job.schedule)}</span>}
        {job.featured && <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-semibold text-white">{tf('site.emploi.a_la_une', 'À la une')}</span>}
      </div>
      <ExampleBadge show={job.isExample} className="self-start" />
      <h3 className="text-lg font-semibold leading-snug text-ink" style={{ fontFamily: 'var(--font-sans)', letterSpacing: 0 }}>
        <Link href={`/career/${job.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
          {job.title}
        </Link>
      </h3>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-subtle">
        <span className="inline-flex items-center gap-1">
          <Briefcase size={16} aria-hidden /> {label(meta.professions, job.category)}
        </span>
        <span className="inline-flex items-center gap-1">
          <MapPin size={16} aria-hidden /> {job.district ? `${job.district}, ` : ''}
          {job.city}
        </span>
        {job.job?.experienceLevel && (
          <span className="inline-flex items-center gap-1">
            <Lightning size={16} aria-hidden /> {label(meta.experienceLevels, job.job.experienceLevel)}
          </span>
        )}
      </p>
      {job.tags?.length ? (
        <div className="relative z-10">
          <TagChips tags={job.tags} hrefFor={(t) => `/career?tag=${t}`} max={3} label={tf('site.emploi.specialites_et_competences', 'Spécialités et compétences')} />
        </div>
      ) : null}
      <div className="mt-auto flex flex-wrap items-end justify-between gap-2 border-t border-line pt-3">
        <p className="font-semibold text-ink">{salary ?? <span className="font-normal text-subtle">{tf('site.emploi.salaire_selon_profil', 'Salaire selon profil')}</span>}</p>
        <p className="flex items-center gap-2 text-xs text-subtle-2">
          {job.publisher && (
            <span className="inline-flex items-center gap-1 font-medium text-subtle">
              {job.publisher}
              {job.verified && <CheckCircle size={14} weight="fill" className="text-ok" aria-label={tf('site.emploi.structure_verifiee', 'Structure vérifiée')} />}
            </span>
          )}
          {job.publishedAt && (
            <span className="inline-flex items-center gap-1">
              <Clock size={14} aria-hidden /> {formatDate(job.publishedAt)}
            </span>
          )}
        </p>
      </div>
    </article>
  );
}
