import { Briefcase, GraduationCap, Handshake, ShieldCheck } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CreateAlertButton } from '@/components/alerts/create-alert-button';
import { broaden, EmptyState } from '@/components/empty-state';
import { Suspense } from 'react';
import { JobCard } from '@/components/career/job-card';
import { JobFilters, JobSort } from '@/components/career/job-filters';
import { getCareerMeta, searchJobs, type JobFilters as Filters } from '@/lib/career/data';
import { label } from '@/lib/career/format';
import { formatNumber } from '@/lib/format';
import { rubricMetadata } from '@/lib/seo/rubric';
import { citySearchMetadata } from '@/lib/seo/search-metadata';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const KEYS = ['city', 'transaction', 'category', 'experienceLevel', 'schedule', 'q', 'tag', 'sort', 'page'] as const;

function pick(sp: Record<string, string | string[] | undefined>): Filters {
  const out: Filters = {};
  for (const k of KEYS) {
    const v = sp[k];
    if (typeof v === 'string' && v) out[k] = v.slice(0, 100);
  }
  return out;
}

/** Valeurs par défaut ; la rédaction peut les remplacer dans l’admin (SEO des rubriques). */
const BASE_METADATA: Metadata = {
  title: 'Emplois et remplacements dentaires au Maroc',
  description: 'Offres d’emploi pour dentistes, assistant(e)s, secrétaires et prothésistes : CDI, CDD, remplacements et stages en cabinet au Maroc. Candidature gratuite.',
  alternates: { canonical: '/career' },
};

/** Même règle que /immo : ville seule → /career/ville/<ville>, tri et recherche libre en noindex (src/lib/seo/search-metadata.ts). */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return citySearchMetadata('career', await searchParams, KEYS, await rubricMetadata('career', BASE_METADATA));
}

export default function CareerPage({ searchParams }: Props) {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <nav aria-label="Fil d’Ariane" className="text-sm text-subtle-2">
        <Link href="/" className="hover:text-ink">Accueil</Link> <span aria-hidden>/</span> <span className="text-subtle">Emploi</span>
      </nav>
      <Suspense fallback={<Skeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: Props) {
  const filters = pick(await searchParams);
  const [meta, result] = await Promise.all([getCareerMeta(), searchJobs(filters)]);
  const page = Number(filters.page ?? 1);
  const tagLabel = filters.tag ? result.items.flatMap((i) => i.tags ?? []).find((t) => t.slug === filters.tag)?.label : undefined;
  const what = filters.category ? label(meta.professions, filters.category) : tagLabel ? `Emplois dentaires · ${tagLabel}` : 'Emplois dentaires';
  const where = filters.city ? ` à ${filters.city}` : ' au Maroc';
  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">
            {what}
            {where}
          </h1>
          <p className="mt-1 text-sm text-subtle">
            {formatNumber(result.total)} offre{result.total > 1 ? 's' : ''}
          </p>
        </div>
        <JobSort />
      </div>
      <JobFilters meta={meta} />
      {filters.tag ? (
        <p className="flex flex-wrap items-center gap-2 text-sm text-subtle">
          <span>Filtré par tag :</span>
          <Link href={{ query: { ...filters, tag: undefined, page: undefined } }} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-line bg-card px-3 font-medium text-ink hover:border-line-strong" aria-label={`Retirer le filtre ${tagLabel ?? filters.tag}`}>
            {tagLabel ?? filters.tag} <span aria-hidden>×</span>
          </Link>
          <Link href={`/tags/${filters.tag}`} className="inline-flex min-h-11 items-center font-semibold text-brand-ink underline-offset-2 hover:underline">
            Formations et articles sur ce sujet
          </Link>
        </p>
      ) : null}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section aria-label="Offres" className="flex flex-col gap-3">
          {result.items.length === 0 ? (
            <EmptyState
              title="Aucune offre ne correspond à ces critères pour l’instant"
              text="Créez une alerte : vous recevrez un email dès qu’une offre correspondante est publiée. Votre profil candidat permet aussi aux recruteurs de vous trouver."
              action={<CreateAlertButton rubric="career" filters={filters} name={`${what}${where}`} />}
              links={broaden('/career', filters, [{ href: '/candidats', label: 'Créer mon profil candidat' }])}
            />
          ) : (
            result.items.map((j) => <JobCard key={j.id} job={j} meta={meta} />)
          )}
          {result.pages > 1 && (
            <nav aria-label="Pagination" className="flex items-center justify-between pt-2 text-sm">
              {page > 1 ? <Link href={{ query: { ...filters, page: page - 1 } }} className="rounded-xl border border-line bg-card px-4 py-2 font-semibold">Précédent</Link> : <span />}
              <span className="text-subtle">Page {page} sur {result.pages}</span>
              {page < result.pages ? <Link href={{ query: { ...filters, page: page + 1 } }} className="rounded-xl border border-line bg-card px-4 py-2 font-semibold">Suivant</Link> : <span />}
            </nav>
          )}
        </section>
        <aside className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[var(--radius)] border border-line bg-card p-5">
            <Briefcase size={28} className="text-brand" aria-hidden />
            <h2 className="mt-2 text-lg font-bold text-ink">Vous recrutez ?</h2>
            <p className="mt-1 text-sm text-subtle">Publiez votre offre gratuitement, recevez les candidatures avec CV et consultez la CVthèque.</p>
            <Link href="/espace/career/offres/nouvelle" className="mt-4 flex h-11 items-center justify-center rounded-xl bg-brand font-semibold text-white hover:bg-brand-ink">
              Publier une offre
            </Link>
          </div>
          <div className="rounded-[var(--radius)] border border-line bg-card p-5">
            <h2 className="text-lg font-bold text-ink">Vous cherchez un poste ?</h2>
            <ul className="mt-3 grid gap-2 text-sm text-subtle">
              <li className="flex gap-2"><ShieldCheck size={18} className="mt-px shrink-0 text-ok" aria-hidden />Profil visible seulement par les recruteurs choisis</li>
              <li className="flex gap-2"><Handshake size={18} className="mt-px shrink-0 text-ok" aria-hidden />Suivi de chaque candidature, étape par étape</li>
              <li className="flex gap-2"><GraduationCap size={18} className="mt-px shrink-0 text-ok" aria-hidden /><span>Étudiant ? Stages et premiers emplois sur <Link href="/campus" className="font-semibold text-brand-ink hover:underline">le Campus Wisal</Link></span></li>
            </ul>
            <Link href="/candidats" className="mt-4 flex h-11 items-center justify-center rounded-xl border border-line font-semibold text-ink hover:bg-page">
              Créer mon profil candidat
            </Link>
          </div>
        </aside>
      </div>
    </>
  );
}

function Skeleton() {
  return (
    <div className="grid gap-3" aria-busy>
      <div className="h-9 w-2/3 animate-pulse rounded-lg bg-card" />
      <div className="h-16 animate-pulse rounded-[var(--radius)] bg-card" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-36 animate-pulse rounded-[var(--radius)] bg-card" />
      ))}
    </div>
  );
}
