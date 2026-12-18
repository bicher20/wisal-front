import { ArrowRight, BookOpen, CalendarBlank, GraduationCap, UserCircle } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CreateAlertButton } from '@/components/alerts/create-alert-button';
import { EmptyState } from '@/components/empty-state';
import { Suspense } from 'react';
import { EventCard } from '@/components/campus/event-card';
import { JobCard } from '@/components/career/job-card';
import { getCampusEvents, getCampusGuides, getCareerMeta, searchJobs } from '@/lib/career/data';
import { rubricMetadata } from '@/lib/seo/rubric';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

/** Valeurs par défaut ; la rédaction peut les remplacer dans l’admin (SEO des rubriques). */
const BASE_METADATA: Metadata = {
  title: 'Campus : stages et premiers emplois dentaires',
  description: 'Étudiants et jeunes diplômés en médecine dentaire, assistanat et prothèse : stages, premiers emplois, guides d’installation et événements au Maroc.',
  alternates: { canonical: '/campus' },
};

export function generateMetadata() {
  return rubricMetadata('campus', BASE_METADATA);
}

/**
 * Campus réutilise Career (offres filtrées : stages et premiers emplois, profil candidat étudiant)
 * et le CMS (guides), avec un agenda d'événements géré par l'équipe Wisal.
 */
export default function CampusPage() {
  return (
    <>
      <section className="border-b border-line bg-card">
        <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:px-8 lg:py-14">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-ink">
              <GraduationCap size={16} aria-hidden /> Campus
            </p>
            <h1 className="text-3xl font-bold leading-tight text-ink sm:text-5xl">Votre premier pas dans le dentaire.</h1>
            <p className="mt-4 max-w-xl text-lg text-subtle">Stages, premiers emplois, guides pratiques et événements pour les étudiants et jeunes diplômés en médecine dentaire, assistanat et prothèse.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/career?transaction=internship" className="inline-flex h-12 items-center rounded-xl bg-brand px-5 font-semibold text-white hover:bg-brand-ink">Trouver un stage</Link>
              <Link href="/candidats" className="inline-flex h-12 items-center gap-2 rounded-xl border border-line px-5 font-semibold text-ink hover:bg-page">
                <UserCircle size={20} aria-hidden /> Créer mon profil étudiant
              </Link>
            </div>
          </div>
          <ul className="grid gap-3 text-sm text-subtle">
            {[
              ['Un profil, toutes les offres', 'Postulez en un clic à chaque stage ou poste avec votre CV.'],
              ['Visible par les bons recruteurs', 'Vous choisissez qui voit votre profil : candidatures seulement, ou la CVthèque des cabinets.'],
              ['Des guides pour s’installer', 'Choisir son local, financer son matériel, reprendre un cabinet.'],
            ].map(([t, d]) => (
              <li key={t} className="rounded-[var(--radius)] border border-line bg-page p-4">
                <p className="font-semibold text-ink">{t}</p>
                <p className="mt-1">{d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-10 sm:px-6 lg:px-8">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-[var(--radius)] bg-card" />}>
          <Jobs />
        </Suspense>
        <Suspense fallback={<div className="h-40 animate-pulse rounded-[var(--radius)] bg-card" />}>
          <Agenda />
        </Suspense>
        <Suspense fallback={null}>
          <Guides />
        </Suspense>
      </div>
    </>
  );
}

function SectionHead({ id, title, href, cta }: { id?: string; title: string; href?: string | undefined; cta?: string | undefined }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
      <h2 id={id} className="text-2xl font-bold text-ink">{title}</h2>
      {href && (
        <Link href={href} className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-semibold text-brand-ink hover:underline">
          {cta} <ArrowRight size={14} aria-hidden />
        </Link>
      )}
    </div>
  );
}

/** Lien « Voir tout » : jamais « (0) » ; le nombre n'apparaît que s'il y a plus d'offres que celles affichées (Indeed, Welcome to the Jungle). */
function seeAll(total: number, shown: number, many: string) {
  if (total === 0) return undefined;
  return total > shown ? `Voir les ${total} ${many}` : `Tous les ${many}`;
}

async function Jobs() {
  const [meta, internships, junior] = await Promise.all([getCareerMeta(), searchJobs({ transaction: 'internship' }, 4), searchJobs({ experienceLevel: 'junior' }, 4)]);
  const stagesCta = seeAll(internships.total, internships.items.length, 'stages');
  const juniorCta = seeAll(junior.total, junior.items.length, 'premiers emplois');
  return (
    <>
      <section aria-labelledby="stages">
        <SectionHead id="stages" title="Stages" href={stagesCta ? '/career?transaction=internship' : undefined} cta={stagesCta} />
        {internships.items.length ? (
          <div className="grid gap-3 md:grid-cols-2">{internships.items.map((j) => <JobCard key={j.id} job={j} meta={meta} />)}</div>
        ) : (
          <EmptyState
            compact
            title="Pas de stage publié pour l’instant"
            text="Soyez prévenu(e) par email dès qu’un cabinet publie un stage, et créez votre profil étudiant : les cabinets peuvent vous trouver dans la CVthèque."
            action={<CreateAlertButton rubric="career" filters={{ transaction: 'internship' }} name="Stages dentaires" />}
            links={[{ href: '/candidats', label: 'Créer mon profil étudiant' }, { href: '/career', label: 'Voir toutes les offres d’emploi' }]}
          />
        )}
      </section>
      <section aria-labelledby="premiers">
        <SectionHead id="premiers" title="Premiers emplois" href={juniorCta ? '/career?experienceLevel=junior' : undefined} cta={juniorCta} />
        {junior.items.length ? (
          <div className="grid gap-3 md:grid-cols-2">{junior.items.map((j) => <JobCard key={j.id} job={j} meta={meta} />)}</div>
        ) : (
          <EmptyState
            compact
            title="Aucune offre débutant pour l’instant"
            text="Créez une alerte pour recevoir les premiers postes dès leur publication."
            action={<CreateAlertButton rubric="career" filters={{ experienceLevel: 'junior' }} name="Premiers emplois dentaires" />}
            links={[{ href: '/career', label: 'Voir toutes les offres d’emploi' }]}
          />
        )}
      </section>
    </>
  );
}

async function Agenda() {
  const [meta, events] = await Promise.all([getCareerMeta(), getCampusEvents()]);
  return (
    <section aria-labelledby="agenda">
      <SectionHead id="agenda" title="Agenda" />
      {events.length ? (
        <div className="grid gap-3 md:grid-cols-2">{events.slice(0, 6).map((e) => <EventCard key={e.id} event={e} kinds={meta.campusEventKinds} />)}</div>
      ) : (
        <p className="flex items-center gap-2 rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-6 text-sm text-subtle">
          <CalendarBlank size={18} aria-hidden /> Les prochains salons et journées portes ouvertes seront annoncés ici.
        </p>
      )}
    </section>
  );
}

async function Guides() {
  const guides = await getCampusGuides();
  if (!guides.length) return null;
  return (
    <section aria-labelledby="guides">
      <SectionHead id="guides" title="Guides" />
      <ul className="grid gap-3 md:grid-cols-3">
        {guides.map((g) => (
          <li key={g.slug}>
            <Link href={`/media/guides/${g.slug}`} className="flex h-full flex-col gap-2 rounded-[var(--radius)] border border-line bg-card p-4 hover:border-line-strong">
              <BookOpen size={22} className="text-brand" aria-hidden />
              <span className="font-semibold text-ink">{g.title}</span>
              {g.excerpt && <span className="text-sm text-subtle">{g.excerpt}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
