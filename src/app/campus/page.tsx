import { ArrowRight, BookOpen, CalendarBlank, GraduationCap, UserCircle } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CreateAlertButton } from '@/components/alerts/create-alert-button';
import { Breadcrumb } from '@/components/breadcrumb';
import { EmptyState } from '@/components/empty-state';
import { Suspense } from 'react';
import { EventCard } from '@/components/campus/event-card';
import { JobCard } from '@/components/career/job-card';
import { Unavailable } from '@/components/unavailable';
import { getCampusEvents, getCampusGuides, getCareerMeta, searchJobs } from '@/lib/career/data';
import { rubricMetadata } from '@/lib/seo/rubric';
import { dict } from '@/lib/content/dictionary';
import { getRubrics } from '@/lib/content/rubrics';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

/** Valeurs par défaut ; la rédaction peut les remplacer dans l’admin (SEO des rubriques). */
// @dictionnaire seo.rubrics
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
// @dictionnaire campus.avantages
const ADVANTAGES = [
  { value: 'profil', label: 'Un profil, toutes les offres', description: 'Postulez en un clic à chaque stage ou poste avec votre CV.' },
  { value: 'visible', label: 'Visible par les bons recruteurs', description: 'Vous choisissez qui voit votre profil : candidatures seulement, ou la CVthèque des cabinets.' },
  { value: 'guides', label: 'Des guides pour s’installer', description: 'Choisir son local, financer son matériel, reprendre un cabinet.' },
];

/** Textes modifiables dans l'admin (Libellés et listes > Textes des pages de rubrique > Campus, États vides). */
export default async function CampusPage() {
  const { t: tf } = await dict();
  const [{ t, free }, rubrics] = await Promise.all([dict(), getRubrics()]);
  return (
    <>
      <section className="border-b border-line bg-card">
        <div className="mx-auto max-w-[1280px] px-4 pt-6 sm:px-6 lg:px-8">
          <Breadcrumb items={[{ rubric: 'campus' }]} />
        </div>
        <div className="mx-auto grid max-w-[1280px] gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:px-8 lg:pb-14 lg:pt-10">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand-ink">
              <GraduationCap size={16} aria-hidden /> {rubrics.find((r) => r.key === 'campus')?.label ?? tf('site.campus.campus', 'Campus')}
            </p>
            <h1 className="text-3xl font-bold leading-tight text-brand-ink sm:text-5xl">{t('campus.titre', 'Votre premier pas dans le dentaire.')}</h1>
            <p className="mt-4 max-w-xl text-lg text-subtle">{t('campus.texte', 'Stages, premiers emplois, guides pratiques et événements pour les étudiants et jeunes diplômés en médecine dentaire, assistanat et prothèse.')}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/career?transaction=internship" className="inline-flex h-12 items-center rounded-full bg-brand px-5 font-semibold text-white hover:bg-brand-hover">{t('campus.bouton_stage', 'Trouver un stage')}</Link>
              <Link href="/candidats" className="inline-flex h-12 items-center gap-2 rounded-full border-[1.5px] border-line-strong bg-card px-5 font-semibold text-brand-ink hover:bg-page">
                <UserCircle size={20} aria-hidden /> {t('campus.bouton_profil', 'Créer mon profil étudiant')}
              </Link>
            </div>
          </div>
          <ul className="grid gap-3 text-sm text-subtle">
            {free('campus.avantages', ADVANTAGES).map((a) => (
              <li key={a.value} className="rounded-[var(--radius)] border border-line bg-page p-4">
                <p className="font-semibold text-ink">{a.label}</p>
                {a.description && <p className="mt-1">{a.description}</p>}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <div className="mx-auto grid max-w-[1280px] gap-10 px-4 py-10 sm:px-6 lg:px-8">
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
      <h2 id={id} className="text-2xl font-bold text-brand-ink">{title}</h2>
      {href && (
        <Link href={href} className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-semibold text-brand-ink hover:underline">
          {cta} <ArrowRight size={14} aria-hidden />
        </Link>
      )}
    </div>
  );
}

/** Lien « Voir tout » : jamais « (0) » ; le nombre n'apparaît que s'il y a plus d'offres que celles affichées (Indeed, Welcome to the Jungle). */
function seeAll(total: number, shown: number, many: string, all: string) {
  if (total === 0) return undefined;
  return total > shown ? many : all;
}

async function Jobs() {
  const [meta, internships, junior, { t }] = await Promise.all([getCareerMeta(), searchJobs({ transaction: 'internship', featured: 'false' }, 4), searchJobs({ experienceLevel: 'junior', featured: 'false' }, 4), dict()]);
  const stagesCta = seeAll(internships.total, internships.items.length, t('campus.stages_voir_n', 'Voir les {n} stages', { n: internships.total }), t('campus.stages_tous', 'Tous les stages'));
  const juniorCta = seeAll(junior.total, junior.items.length, t('campus.premiers_voir_n', 'Voir les {n} premiers emplois', { n: junior.total }), t('campus.premiers_tous', 'Tous les premiers emplois'));
  const offers = t('vide.lien_offres_emploi', 'Voir toutes les offres d’emploi');
  return (
    <>
      <section aria-labelledby="stages">
        <SectionHead id="stages" title={t('campus.stages_titre', 'Stages')} href={stagesCta ? '/career?transaction=internship' : undefined} cta={stagesCta} />
        {internships.unavailable ? (
          <Unavailable />
        ) : internships.items.length ? (
          <div className="grid gap-3 md:grid-cols-2">{internships.items.map((j) => <JobCard key={j.id} job={j} meta={meta} />)}</div>
        ) : (
          <EmptyState
            compact
            title={t('vide.campus_stages.titre', 'Pas de stage publié pour l’instant')}
            text={t('vide.campus_stages.texte', 'Soyez prévenu(e) par email dès qu’un cabinet publie un stage, et créez votre profil étudiant : les cabinets peuvent vous trouver dans la CVthèque.')}
            action={<CreateAlertButton rubric="career" filters={{ transaction: 'internship' }} name={t('campus.alerte_stages', 'Stages dentaires')} />}
            links={[{ href: '/candidats', label: t('campus.bouton_profil', 'Créer mon profil étudiant') }, { href: '/career', label: offers }]}
          />
        )}
      </section>
      <section aria-labelledby="premiers">
        <SectionHead id="premiers" title={t('campus.premiers_titre', 'Premiers emplois')} href={juniorCta ? '/career?experienceLevel=junior' : undefined} cta={juniorCta} />
        {junior.unavailable ? (
          <Unavailable />
        ) : junior.items.length ? (
          <div className="grid gap-3 md:grid-cols-2">{junior.items.map((j) => <JobCard key={j.id} job={j} meta={meta} />)}</div>
        ) : (
          <EmptyState
            compact
            title={t('vide.campus_premiers.titre', 'Aucune offre débutant pour l’instant')}
            text={t('vide.campus_premiers.texte', 'Créez une alerte pour recevoir les premiers postes dès leur publication.')}
            action={<CreateAlertButton rubric="career" filters={{ experienceLevel: 'junior' }} name={t('campus.alerte_premiers', 'Premiers emplois dentaires')} />}
            links={[{ href: '/career', label: offers }]}
          />
        )}
      </section>
    </>
  );
}

async function Agenda() {
  const [meta, events, { t }] = await Promise.all([getCareerMeta(), getCampusEvents(), dict()]);
  return (
    <section aria-labelledby="agenda">
      <SectionHead id="agenda" title={t('campus.agenda_titre', 'Agenda')} />
      {!events ? (
        <Unavailable />
      ) : events.length ? (
        <div className="grid gap-3 md:grid-cols-2">{events.slice(0, 6).map((e) => <EventCard key={e.id} event={e} kinds={meta.campusEventKinds} />)}</div>
      ) : (
        <p className="flex items-center gap-2 rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-6 text-sm text-subtle">
          <CalendarBlank size={18} aria-hidden /> {t('vide.campus_agenda', 'Les prochains salons et journées portes ouvertes seront annoncés ici.')}
        </p>
      )}
    </section>
  );
}

async function Guides() {
  const [guides, { t }] = await Promise.all([getCampusGuides(), dict()]);
  if (!guides.length) return null;
  return (
    <section aria-labelledby="guides">
      <SectionHead id="guides" title={t('campus.guides_titre', 'Guides')} />
      <ul className="grid gap-3 md:grid-cols-3">
        {guides.map((g) => (
          <li key={g.slug}>
            <Link href={`/media/guides/${g.slug}`} className="flex h-full flex-col gap-2 rounded-[var(--radius)] shadow-card bg-card p-4 hover:shadow-raised">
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
