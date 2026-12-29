import { ct } from '@/lib/content/current';
import { dict } from '@/lib/content/dictionary';
import { CheckCircle, Clock, GraduationCap, Translate, UsersThree } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import { imagesPartage } from '@/lib/seo/metadata';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import type { Course, CourseInstance, EducationEvent, WithContext } from 'schema-dts';
import { SessionsPanel } from '@/components/academy/sessions-panel';
import { RelatedBlock } from '@/components/tags/related-block';
import { TagChips } from '@/components/tags/tag-chips';
import { getAcademyMeta, getCourse } from '@/lib/academy/data';
import { FORMAT_SHORT, formatPriceMad } from '@/lib/academy/format';
import type { CourseDetail } from '@/lib/academy/types';
import { env } from '@/lib/env';
import { breadcrumbLd, JsonLd } from '@/lib/seo/jsonld';
import { ExampleBadge } from '@/components/ui/example-badge';
import { StatutConfiance } from '@/components/ui/statut-confiance';
import { Breadcrumb } from '@/components/breadcrumb';
import { withExampleRobots } from '@/lib/seo/example';
import { paragraphs } from '@/lib/academy/text';
import { StatsFiche } from '@/components/stats/stats-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { t: tMeta } = await dict();
  const { slug } = await params;
  const c = await getCourse(slug);
  if (!c) return { title: tMeta('site.formation.formation_introuvable', 'Formation introuvable'), robots: { index: false } };
  return withExampleRobots(c.isExample, {
    title: ct('site.formation.title_formation_v', '{title} — formation {format}', { title: c.title, format: FORMAT_SHORT[c.format]?.toLowerCase() ?? '' }),
    description: c.summary,
    alternates: { canonical: `/academy/${c.slug}` },
    openGraph: { title: c.title, description: c.summary, type: 'website', images: imagesPartage() },
  });
}

export default function CoursePage({ params }: Props) {
  return (
    <Suspense fallback={<div className="mx-auto h-[600px] max-w-[1280px] animate-pulse px-4 py-6" />}>
      <CourseView params={params} />
    </Suspense>
  );
}

// rien-en-dur: valeurs schema.org des données structurées (non affichées)
const MODE: Record<string, string> = { in_person: 'Onsite', live_online: 'Online', elearning: 'Online' };

/** Données structurées : Course + sessions (CourseInstance) et événements de formation pour les sessions datées. */
function jsonLd(c: CourseDetail, url: string): WithContext<Course>[] | object[] {
  const provider = { '@type': 'Organization' as const, name: c.organization.name ?? 'Wisal' };
  const instances: CourseInstance[] = c.format === 'elearning'
    ? [{ '@type': 'CourseInstance', courseMode: 'Online', courseWorkload: c.durationHours ? `PT${c.durationHours}H` : undefined } as CourseInstance]
    : c.sessions.filter((s) => s.status === 'scheduled').map((s) => ({
        '@type': 'CourseInstance',
        courseMode: MODE[c.format],
        startDate: s.startsAt,
        endDate: s.endsAt,
        ...(s.city ? { location: { '@type': 'Place', name: s.venue ?? s.city, address: { '@type': 'PostalAddress', addressLocality: s.city, addressCountry: 'MA' } } } : {}),
      }) as CourseInstance);
  const course: WithContext<Course> = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: c.title,
    description: c.summary,
    url,
    provider,
    inLanguage: c.language,
    educationalLevel: c.level,
    ...(instances.length ? { hasCourseInstance: instances } : {}),
    offers: { '@type': 'Offer', category: c.elearningPrice === 0 ? 'Free' : 'Paid', priceCurrency: 'MAD', ...(c.format === 'elearning' && c.elearningPrice !== null ? { price: c.elearningPrice } : {}) },
  };
  const events: WithContext<EducationEvent>[] = c.sessions
    .filter((s) => s.status === 'scheduled')
    .map((s) => ({
      '@context': 'https://schema.org',
      '@type': 'EducationEvent',
      name: c.title,
      description: c.summary,
      startDate: s.startsAt,
      endDate: s.endsAt,
      eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: s.city ? 'https://schema.org/OfflineEventAttendanceMode' : 'https://schema.org/OnlineEventAttendanceMode',
      location: s.city ? { '@type': 'Place', name: s.venue ?? s.city, address: { '@type': 'PostalAddress', addressLocality: s.city, addressCountry: 'MA' } } : { '@type': 'VirtualLocation', url },
      organizer: provider,
      offers: { '@type': 'Offer', price: s.price, priceCurrency: 'MAD', url, availability: s.full ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock' },
    }));
  return [course, ...events];
}

async function CourseView({ params }: Props) {
  const { t: tf } = await dict();
  const { slug } = await params;
  const [c, meta] = await Promise.all([getCourse(slug), getAcademyMeta()]);
  if (!c) notFound();
  const url = `${env.NEXT_PUBLIC_SITE_URL}/academy/${c.slug}`;
  const facts: [React.ReactNode, string][] = [
    [<GraduationCap key="f" size={18} aria-hidden />, meta.formats[c.format] ?? FORMAT_SHORT[c.format] ?? c.format],
    ...(c.durationHours ? [[<Clock key="d" size={18} aria-hidden />, `${c.durationHours} heures`] as [React.ReactNode, string]] : []),
    [<UsersThree key="a" size={18} aria-hidden />, c.audiences.map((a) => meta.audiences[a] ?? a).join(', ')],
    [<Translate key="l" size={18} aria-hidden />, meta.languages[c.language] ?? c.language],
  ];

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(c, url)).replace(/</g, '\\u003c') }} />
      <JsonLd data={breadcrumbLd([{ name: 'Accueil', path: '/' }, { name: 'Formation', path: '/academy' }, { name: c.title, path: `/academy/${c.slug}` }])} />
      <Breadcrumb className="mb-4 text-sm text-subtle-2" items={[{ rubric: 'academy', href: '/academy' }, { label: meta.themes[c.theme] ?? c.theme, href: `/academy?theme=${c.theme}` }]} />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <article className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-ink">{meta.themes[c.theme] ?? c.theme} · {meta.levels[c.level] ?? c.level}</p>
          <ExampleBadge show={c.isExample} className="self-start" />
          <StatsFiche rubrique="academy" categorie={c.theme} exemple={c.isExample} />
          <h1 className="mt-2 text-2xl font-bold leading-tight text-brand-ink sm:text-3xl">{c.title}</h1>
          <p className="mt-3 text-lg text-subtle">{c.summary}</p>
          <p className="mt-4 flex flex-wrap items-center gap-1.5 text-sm text-ink">
            <span>{tf('site.formation.proposee_par', 'Proposée par') + ' '}<strong>{c.organization.name}</strong></span>
            {c.organization.city ? <span className="text-subtle"> · {c.organization.city}</span> : null}
            <StatutConfiance statut={c.organization.verified && 'organisme'} />
          </p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {facts.map(([icon, label], i) => (
              <li key={i} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-sm text-ink">
                {icon} {label}
              </li>
            ))}
          </ul>
          {c.accreditation && <p className="mt-4 rounded-xl bg-page p-3 text-sm text-subtle">{tf('site.formation.accreditation_declaree_par_l_organisme', 'Accréditation déclarée par l’organisme :') + ' '}<span className="text-ink">{c.accreditation}</span></p>}

          {c.objectives.length > 0 && (
            <section className="mt-8" aria-labelledby="objectifs">
              <h2 id="objectifs" className="text-xl font-bold text-brand-ink">{tf('site.formation.objectifs', 'Objectifs')}</h2>
              <ul className="mt-3 grid gap-2">
                {c.objectives.map((o) => (
                  <li key={o} className="flex gap-2 text-ink">
                    <CheckCircle size={20} weight="fill" className="mt-0.5 shrink-0 text-ok" aria-hidden /> {o}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-8" aria-labelledby="programme">
            <h2 id="programme" className="text-xl font-bold text-brand-ink">{tf('site.formation.programme', 'Programme')}</h2>
            <div className="mt-3 flex max-w-[68ch] flex-col gap-3 leading-relaxed text-ink/90">
              {paragraphs(c.description).map((p, i) => (
                <p key={i} className="whitespace-pre-line">{p}</p>
              ))}
            </div>
          </section>

          {c.trainers && (
            <section className="mt-8" aria-labelledby="formateurs">
              <h2 id="formateurs" className="text-xl font-bold text-brand-ink">{c.trainers.includes(',') ? tf('site.formation.formateur_pluriel', 'Formateurs') : tf('site.formation.formateur', 'Formateur')}</h2>
              <p className="mt-2 text-ink">{c.trainers}</p>
            </section>
          )}

          {c.tags?.length ? (
            <section className="mt-8" aria-labelledby="sujets">
              <h2 id="sujets" className="text-xl font-bold text-brand-ink">{tf('site.formation.sujets', 'Sujets')}</h2>
              <div className="mt-3">
                <TagChips tags={c.tags} hrefFor={(t) => `/academy?tag=${t}`} label={tf('site.formation.sujets_de_la_formation', 'Sujets de la formation')} />
              </div>
            </section>
          ) : null}
          {c.tags?.length ? (
            <div className="mt-10 border-t border-line pt-8">
              <Suspense fallback={null}>
                <RelatedBlock target="course" id={c.id} want={['page', 'listing', 'product']} />
              </Suspense>
            </div>
          ) : null}
        </article>

        <aside id="sessions" className="scroll-mt-20 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[var(--radius)] shadow-card bg-card p-5 ">
            <SessionsPanel initial={c} />
          </div>
          <p className="mt-3 px-1 text-xs text-subtle">{tf('site.formation.wisal_reference_les_formations_et', 'Wisal référence les formations et transmet votre inscription à l’organisateur. Le contenu et l’accréditation relèvent de l’organisme.')}</p>
        </aside>
      </div>

      {c.format !== 'elearning' && c.sessions.length > 0 && (
        <a data-bottom-bar="mobile" href="#sessions" className="fixed inset-x-4 bottom-4 z-30 flex h-12 items-center justify-center rounded-full bg-brand font-semibold text-white shadow-card lg:hidden">
          {tf('site.formation.voir_les_dates_et_s_inscrire', 'Voir les dates et s’inscrire ·') + ' '}{formatPriceMad(Math.min(...c.sessions.map((s) => s.price)))}
        </a>
      )}
    </div>
  );
}
