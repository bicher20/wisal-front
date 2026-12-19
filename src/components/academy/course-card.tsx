import { dict } from '@/lib/content/dictionary';
import { CalendarBlank, Clock, MapPin, SealCheck, Video } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { FORMAT_SHORT, formatDay, formatPriceMad } from '@/lib/academy/format';
import type { CourseCard as Card } from '@/lib/academy/types';
import { ExampleBadge } from '@/components/ui/example-badge';

/** Carte formation : thème, format, prochaine session, prix « à partir de ». */
export async function CourseCard({ course, themes }: { course: Card; themes: Record<string, string> }) {
  const { t: tf } = await dict();
  const c = course;
  const elearning = c.format === 'elearning';
  return (
    <article className="group relative flex h-full flex-col gap-3 rounded-[var(--radius)] border border-line bg-card p-4 shadow-card transition-colors hover:border-line-strong sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-brand-ink">{themes[c.theme] ?? c.theme}</span>
        <span className="rounded-full bg-page px-2 py-0.5 text-xs font-medium text-subtle">{FORMAT_SHORT[c.format]}</span>
      </div>
      <ExampleBadge show={course.isExample} className="self-start" />
      <h3 className="text-lg font-semibold leading-snug text-ink" style={{ fontFamily: 'var(--font-sans)', letterSpacing: 0 }}>
        <Link href={`/academy/${c.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
          {c.title}
        </Link>
      </h3>
      <p className="line-clamp-2 text-sm text-subtle">{c.summary}</p>
      <p className="flex items-center gap-1 text-sm text-subtle">
        {c.organizationVerified && <SealCheck size={16} weight="fill" className="text-ok" aria-label={tf('site.formation.organisme_verifie', 'Organisme vérifié')} />}
        {c.organizationName}
      </p>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-2 border-t border-line pt-3">
        <div className="flex flex-col gap-1 text-sm text-ink">
          {elearning ? (
            <span className="flex items-center gap-1.5"><Video size={16} aria-hidden />{' ' + tf('site.formation.acces_immediat_a_votre_rythme', 'Accès immédiat, à votre rythme')}</span>
          ) : c.nextStartsAt ? (
            <>
              <span className="flex items-center gap-1.5"><CalendarBlank size={16} aria-hidden /> {formatDay(c.nextStartsAt)}{c.upcomingSessions > 1 ? tf('site.formation.upcomingsessions_dates', ' · {upcomingSessions} dates', { upcomingSessions: c.upcomingSessions }) : ''}</span>
              <span className="flex items-center gap-1.5 text-subtle">
                {c.format === 'live_online' ? <Video size={16} aria-hidden /> : <MapPin size={16} aria-hidden />}
                {c.format === 'live_online' ? tf('site.formation.en_ligne_en_direct', 'En ligne, en direct') : c.nextCity}
              </span>
            </>
          ) : null}
          {c.durationHours && <span className="flex items-center gap-1.5 text-subtle"><Clock size={16} aria-hidden /> {c.durationHours} h</span>}
        </div>
        <p className="font-display text-lg font-bold text-ink">
          {c.minPrice !== null && c.minPrice > 0 && !elearning && c.upcomingSessions > 1 && <span className="mr-1 text-xs font-medium text-subtle">{tf('site.formation.des', 'dès')}</span>}
          {formatPriceMad(c.minPrice)}
        </p>
      </div>
    </article>
  );
}
