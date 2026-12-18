import { CalendarBlank, MapPin } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import type { CampusEvent } from '@/lib/career/types';
import { ExampleBadge } from '@/components/ui/example-badge';

const day = new Intl.DateTimeFormat('fr-MA', { day: 'numeric', month: 'short', timeZone: 'Africa/Casablanca' });
const full = new Intl.DateTimeFormat('fr-MA', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Africa/Casablanca' });

export const formatEventDate = (e: Pick<CampusEvent, 'startsAt' | 'endsAt'>) =>
  e.endsAt && new Date(e.endsAt).toDateString() !== new Date(e.startsAt).toDateString() ? `${day.format(new Date(e.startsAt))} → ${day.format(new Date(e.endsAt))}` : full.format(new Date(e.startsAt));

/** Carte d'événement Campus (salon, journée portes ouvertes, congrès). */
export function EventCard({ event, kinds }: { event: CampusEvent; kinds: Record<string, string> }) {
  const d = new Date(event.startsAt);
  return (
    <article className="relative flex gap-4 rounded-[var(--radius)] border border-line bg-card p-4 transition-colors hover:border-line-strong">
      <div className="flex size-16 shrink-0 flex-col items-center justify-center rounded-xl bg-brand-soft text-brand-ink" aria-hidden>
        <span className="font-display text-2xl font-bold leading-none">{new Intl.DateTimeFormat('fr-MA', { day: 'numeric', timeZone: 'Africa/Casablanca' }).format(d)}</span>
        <span className="text-xs font-semibold uppercase">{new Intl.DateTimeFormat('fr-MA', { month: 'short', timeZone: 'Africa/Casablanca' }).format(d)}</span>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand-ink">{kinds[event.kind] ?? event.kind}</p>
        <ExampleBadge show={event.isExample} className="self-start" />
        <h3 className="font-semibold leading-snug text-ink" style={{ fontFamily: 'var(--font-sans)', letterSpacing: 0 }}>
          <Link href={`/campus/evenements/${event.slug}`} className="after:absolute after:inset-0 after:content-['']">{event.title}</Link>
        </h3>
        <p className="mt-1 flex flex-wrap gap-x-3 text-sm text-subtle">
          <span className="inline-flex items-center gap-1"><MapPin size={14} aria-hidden /> {event.venue ? `${event.venue}, ` : ''}{event.city}</span>
          <span className="inline-flex items-center gap-1"><CalendarBlank size={14} aria-hidden /> {formatEventDate(event)}</span>
        </p>
      </div>
    </article>
  );
}
