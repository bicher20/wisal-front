import { dict } from '@/lib/content/dictionary';
import { Briefcase, CalendarBlank, CheckCircle, Clock, Lightning, MapPin, Translate, UsersThree } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { APPLY_ANCHOR_SCRIPT } from '@/lib/career/apply-anchor';
import type { JobPosting, WithContext } from 'schema-dts';
import { ApplyPanel } from '@/components/career/apply-panel';
import { RelatedBlock } from '@/components/tags/related-block';
import { TagChips } from '@/components/tags/tag-chips';
import { MobileApplyBar } from '@/components/career/mobile-apply-bar';
import { SessionHintScript } from '@/components/career/session-hint-script';
import { env } from '@/lib/env';
import { formatDate } from '@/lib/format';
import { getCareerMeta, getJob } from '@/lib/career/data';
import { formatSalary, label } from '@/lib/career/format';
import { breadcrumbLd, JsonLd } from '@/lib/seo/jsonld';
import { citySlug } from '@/lib/seo/site';
import { ExampleBadge } from '@/components/ui/example-badge';
import { Breadcrumb } from '@/components/breadcrumb';
import { withExampleRobots } from '@/lib/seo/example';
import { StatsFiche } from '@/components/stats/stats-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ slug: string }> };

/** Correspondance avec les types d'emploi reconnus par Google pour les offres. */
const EMPLOYMENT: Record<string, 'FULL_TIME' | 'PART_TIME' | 'CONTRACTOR' | 'TEMPORARY' | 'INTERN'> = {
  cdi: 'FULL_TIME',
  cdd: 'TEMPORARY',
  replacement: 'TEMPORARY',
  shift: 'PART_TIME',
  collaboration: 'CONTRACTOR',
  internship: 'INTERN',
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { t: tMeta } = await dict();
  const { slug } = await params;
  const [j, meta] = await Promise.all([getJob(slug), getCareerMeta()]);
  if (!j) return { title: tMeta('site.emploi.offre_introuvable', 'Offre introuvable'), robots: { index: false } };
  const salary = formatSalary(j, j.details.salaryMax);
  const description = tMeta('site.emploi.meta_description_offre', '{contrat} · {metier} à {ville}{salaire}. Postulez en ligne sur Wisal.', { contrat: label(meta.contractTypes, j.transaction), metier: label(meta.professions, j.category), ville: j.city, salaire: salary ? ` · ${salary}` : '' });
  return withExampleRobots(j.isExample, { title: `${j.title} — ${j.city}`, description, alternates: { canonical: `/career/${j.slug}` }, openGraph: { title: j.title, description, type: 'website' } });
}

export default function JobPage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto h-[600px] max-w-[1100px] animate-pulse px-4 py-6">
          {/* Ouverture directe sur #postuler : défilement différé après l'affichage de la fiche (src/lib/career/apply-anchor.ts) */}
          <script dangerouslySetInnerHTML={{ __html: APPLY_ANCHOR_SCRIPT }} />
        </div>
      }
    >
      <Job params={params} />
    </Suspense>
  );
}

async function Job({ params }: Props) {
  const { t: tf } = await dict();
  const { slug } = await params;
  const [j, meta] = await Promise.all([getJob(slug), getCareerMeta()]);
  if (!j) notFound();
  const d = j.details;
  const salary = formatSalary(j, d.salaryMax);
  const jsonLd: WithContext<JobPosting> = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: j.title,
    description: j.description.replace(/\n/g, '<br>'),
    url: `${env.NEXT_PUBLIC_SITE_URL}/career/${j.slug}`,
    ...(j.publishedAt ? { datePosted: j.publishedAt } : {}),
    // Recommandé par Google : date de fin (l'offre disparaît des résultats à expiration) et candidature directe sur la page
    ...(j.expiresAt ? { validThrough: j.expiresAt } : {}),
    directApply: true,
    employmentType: EMPLOYMENT[j.transaction] ?? 'OTHER',
    hiringOrganization: { '@type': 'Organization', name: j.publisher ?? 'Cabinet dentaire (recrutement via Wisal)' },
    jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: j.city, ...(j.district ? { addressRegion: j.district } : {}), addressCountry: 'MA' } },
    ...(j.price !== null && j.priceUnit !== 'percent'
      ? { baseSalary: { '@type': 'MonetaryAmount', currency: 'MAD', value: { '@type': 'QuantitativeValue', minValue: j.price, ...(d.salaryMax ? { maxValue: d.salaryMax } : {}), unitText: j.priceUnit === 'day' ? 'DAY' : 'MONTH' } } }
      : {}),
  };
  const facts: [React.ReactNode, string, string][] = [
    [<Briefcase key="b" size={18} aria-hidden />, tf('site.emploi.fait_metier', 'Métier'), label(meta.professions, j.category)],
    [<Clock key="c" size={18} aria-hidden />, tf('site.emploi.fait_temps_de_travail', 'Temps de travail'), `${label(meta.schedules, d.schedule)}${d.daysPerWeek ? tf('site.emploi.jours_par_semaine', ' · {n} j/semaine', { n: d.daysPerWeek }) : ''}`],
    [<Lightning key="l" size={18} aria-hidden />, tf('site.emploi.fait_experience', 'Expérience'), label(meta.experienceLevels, d.experienceLevel)],
    ...(d.startDate ? [[<CalendarBlank key="s" size={18} aria-hidden />, tf('site.emploi.fait_debut', 'Début'), `${formatDate(d.startDate)}${d.endDate ? tf('site.emploi.date_fin', ' au {date}', { date: formatDate(d.endDate) }) : ''}`] as [React.ReactNode, string, string]] : []),
    ...(d.positions && d.positions > 1 ? [[<UsersThree key="p" size={18} aria-hidden />, tf('site.emploi.fait_postes', 'Postes'), String(d.positions)] as [React.ReactNode, string, string]] : []),
    ...(d.languages?.length ? [[<Translate key="t" size={18} aria-hidden />, tf('site.emploi.fait_langues', 'Langues'), d.languages.map((x) => label(meta.languages, x)).join(', ')] as [React.ReactNode, string, string]] : []),
  ];

  return (
    <div className="mx-auto max-w-[1100px] px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <JsonLd data={breadcrumbLd([{ name: 'Accueil', path: '/' }, { name: 'Emploi', path: '/career' }, { name: j.city, path: `/career/ville/${citySlug(j.city)}` }, { name: j.title, path: `/career/${j.slug}` }])} />
      <Breadcrumb className="mb-4 text-sm text-subtle-2" items={[{ rubric: 'career', href: '/career' }, { label: j.city, href: `/career/ville/${citySlug(j.city)}` }]} />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <article className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-ink">{label(meta.contractTypes, j.transaction)}</span>
            {d.urgent && <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-semibold text-white">{tf('site.emploi.urgent', 'Urgent')}</span>}
            {j.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-ok-soft px-2 py-0.5 text-xs font-semibold text-ok">
                <CheckCircle size={14} weight="bold" aria-hidden />{' ' + tf('site.emploi.structure_verifiee', 'Structure vérifiée')}</span>
            )}
          </div>
          <ExampleBadge show={j.isExample} className="self-start" />
          <StatsFiche rubrique="career" categorie={j.category} ville={j.city} type={j.transaction} aLaUne={j.featured} exemple={j.isExample} />
          <h1 className="mt-2 text-2xl font-bold leading-tight text-brand-ink sm:text-3xl">{j.title}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-subtle">
            {j.publisher && <span className="font-medium text-ink">{j.publisher}</span>}
            <span className="inline-flex items-center gap-1">
              <MapPin size={18} aria-hidden /> {j.district ? `${j.district}, ` : ''}
              {j.city}
            </span>
          </p>
          <div className="mt-4 border-y border-line py-4">
            <p className="font-display text-2xl font-bold text-ink">{salary ?? tf('site.emploi.salaire_selon_profil', 'Salaire selon profil')}</p>
          </div>
          <dl className="mt-6 grid gap-3 sm:grid-cols-2">
            {facts.map(([icon, k, v]) => (
              <div key={k} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 rounded-xl border border-line bg-card p-3">
                {/* parcours-13 : dt et dd enfants directs du groupe (l'icône est dans le dt) */}
                <dt className="contents">
                  <span className="row-span-2 mt-0.5 text-brand" aria-hidden>{icon}</span>
                  <span className="text-xs text-subtle">{k}</span>
                </dt>
                <dd className="col-start-2 font-semibold text-ink">{v}</dd>
              </div>
            ))}
          </dl>
          <section className="mt-8" aria-labelledby="poste">
            <h2 id="poste" className="text-xl font-bold text-brand-ink">{tf('site.emploi.le_poste', 'Le poste')}</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-ink/90">{j.description}</p>
          </section>
          {(d.specialties?.length ?? 0) + (j.tags?.length ?? 0) + (d.benefits?.length ?? 0) > 0 && (
            <section className="mt-8 grid gap-6 sm:grid-cols-2">
              {j.tags?.length ? (
                <div>
                  <h2 className="text-lg font-bold text-brand-ink">{tf('site.emploi.specialites_et_competences', 'Spécialités et compétences')}</h2>
                  <div className="mt-2">
                    <TagChips tags={j.tags} hrefFor={(t) => `/career?tag=${t}`} label={tf('site.emploi.specialites_et_competences', 'Spécialités et compétences')} />
                  </div>
                </div>
              ) : d.specialties?.length ? (
                <div>
                  <h2 className="text-lg font-bold text-brand-ink">{tf('site.emploi.activites_du_cabinet', 'Activités du cabinet')}</h2>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {d.specialties.map((s) => (
                      <li key={s} className="rounded-full bg-page px-3 py-1 text-sm text-ink">{label(meta.specialties, s)}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {d.benefits?.length ? (
                <div>
                  <h2 className="text-lg font-bold text-brand-ink">{tf('site.emploi.avantages', 'Avantages')}</h2>
                  <ul className="mt-2 grid gap-1 text-sm text-ink">
                    {d.benefits.map((b) => (
                      <li key={b} className="flex items-center gap-2">
                        <CheckCircle size={16} className="text-ok" aria-hidden /> {label(meta.benefits, b)}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>
          )}
          {j.publishedAt && <p className="mt-8 text-sm text-subtle-2">{tf('site.emploi.publiee_le', 'Publiée le') + ' '}{formatDate(j.publishedAt)}</p>}
          {j.tags?.length ? (
            <div className="mt-10 border-t border-line pt-8">
              <Suspense fallback={null}>
                <RelatedBlock target="listing" id={j.id} want={['course', 'page']} />
              </Suspense>
            </div>
          ) : null}
        </article>
        <aside id="postuler" className="scroll-mt-20 lg:sticky lg:top-24 lg:self-start">
          <SessionHintScript />
          <div className="rounded-[var(--radius)] shadow-card bg-card p-5 ">
            <ApplyPanel jobId={j.id} slug={j.slug} statuses={meta.applicationStatuses} />
          </div>
        </aside>
      </div>
      <MobileApplyBar price={salary ?? label(meta.contractTypes, j.transaction)} targetId="postuler" />
    </div>
  );
}
