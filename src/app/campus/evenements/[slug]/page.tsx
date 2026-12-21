import { dict } from '@/lib/content/dictionary';
import { ArrowSquareOut, CalendarBlank, MapPin, UsersThree } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import type { Event, WithContext } from 'schema-dts';
import { formatEventDate } from '@/components/campus/event-card';
import { getCampusEvent, getCareerMeta } from '@/lib/career/data';
import { breadcrumbLd, JsonLd } from '@/lib/seo/jsonld';
import { ExampleBadge } from '@/components/ui/example-badge';
import { Breadcrumb } from '@/components/breadcrumb';
import { withExampleRobots } from '@/lib/seo/example';
import { StatsFiche } from '@/components/stats/stats-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { t: tMeta } = await dict();
  const { slug } = await params;
  const e = await getCampusEvent(slug);
  if (!e) return { title: tMeta('site.campus.evenement_introuvable', 'Événement introuvable'), robots: { index: false } };
  return withExampleRobots(e.isExample, { title: `${e.title} — ${e.city}`, description: e.description.slice(0, 160), alternates: { canonical: `/campus/evenements/${e.slug}` } });
}

export default function EventPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-[800px] animate-pulse px-4 py-6" />}>
      <EventView params={params} />
    </Suspense>
  );
}

async function EventView({ params }: Props) {
  const { t: tf } = await dict();
  const { slug } = await params;
  const [e, meta] = await Promise.all([getCampusEvent(slug), getCareerMeta()]);
  if (!e) notFound();
  const jsonLd: WithContext<Event> = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: e.title,
    description: e.description,
    startDate: e.startsAt,
    ...(e.endsAt ? { endDate: e.endsAt } : {}),
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: e.venue ?? e.city, address: { '@type': 'PostalAddress', addressLocality: e.city, addressCountry: 'MA' } },
    ...(e.organizer ? { organizer: { '@type': 'Organization', name: e.organizer } } : {}),
  };
  return (
    <div className="mx-auto max-w-[800px] px-4 py-6 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <JsonLd data={breadcrumbLd([{ name: 'Accueil', path: '/' }, { name: 'Campus', path: '/campus' }, { name: e.title, path: `/campus/evenements/${e.slug}` }])} />
      <Breadcrumb className="mb-4 text-sm text-subtle-2" items={[{ rubric: 'campus', href: '/campus' }]} />
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-ink">{meta.campusEventKinds[e.kind] ?? e.kind}</p>
      <ExampleBadge show={e.isExample} className="self-start" />
      <StatsFiche rubrique="campus" ville={e.city} type="evenement" exemple={e.isExample} />
      <h1 className="mt-1 text-3xl font-bold text-brand-ink">{e.title}</h1>
      <ul className="mt-4 grid gap-2 text-ink">
        <li className="flex items-center gap-2"><CalendarBlank size={20} className="text-brand" aria-hidden /> {formatEventDate(e)}</li>
        <li className="flex items-center gap-2"><MapPin size={20} className="text-brand" aria-hidden /> {e.venue ? `${e.venue}, ` : ''}{e.city}</li>
        {e.organizer && <li className="flex items-center gap-2"><UsersThree size={20} className="text-brand" aria-hidden /> {e.organizer}</li>}
      </ul>
      <p className="mt-6 whitespace-pre-line leading-relaxed text-ink/90">{e.description}</p>
      {e.externalUrl && (
        <a href={e.externalUrl} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-brand px-5 font-semibold text-white hover:bg-brand-hover">
          {tf('site.campus.site_de_l_evenement', 'Site de l’événement') + ' '}<ArrowSquareOut size={18} aria-hidden />
        </a>
      )}
    </div>
  );
}
