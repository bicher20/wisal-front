import { Briefcase, GraduationCap, Handshake, ShieldCheck } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CreateAlertButton } from '@/components/alerts/create-alert-button';
import { Breadcrumb } from '@/components/breadcrumb';
import { broaden, EmptyState } from '@/components/empty-state';
import { Pagination } from '@/components/pagination';
import { dict } from '@/lib/content/dictionary';
import { Suspense } from 'react';
import { JobCard } from '@/components/career/job-card';
import { JobFilters, JobSort } from '@/components/career/job-filters';
import { ALaUne, ALaUneSuite, dontUne } from '@/components/annonces/a-la-une';
import { getCareerMeta, searchJobs, type JobFilters as Filters } from '@/lib/career/data';
import { label } from '@/lib/career/format';
import { withLink } from '@/lib/content/with-link';
import { formatNumber } from '@/lib/format';
import { CoutCvtheque } from '@/components/tarifs/cout-cvtheque';
import { getPricing } from '@/lib/site/pricing';
import { rubricMetadata } from '@/lib/seo/rubric';
import { citySearchMetadata } from '@/lib/seo/search-metadata';
import { Unavailable } from '@/components/unavailable';
import { StatsSearch } from '@/components/stats/stats-page';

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
// @dictionnaire seo.rubrics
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
    <div className="mx-auto flex max-w-[1280px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ rubric: 'career' }]} />
      <Suspense fallback={<Skeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: Props) {
  const { t: tf } = await dict();
  const filters = pick(await searchParams);
  const [meta, result, { t }, pricing] = await Promise.all([getCareerMeta(), searchJobs(filters), dict(), getPricing()]);
  const page = Number(filters.page ?? 1);
  const tagLabel = filters.tag ? result.items.flatMap((i) => i.tags ?? []).find((x) => x.slug === filters.tag)?.label : undefined;
  // Textes modifiables dans l'admin (Libellés et listes > Pages de recherche, États vides)
  const what = filters.category ? label(meta.professions, filters.category) : tagLabel ? t('career.recherche.quoi_tag', 'Emplois dentaires · {tag}', { tag: tagLabel }) : t('career.recherche.quoi', 'Emplois dentaires');
  const where = filters.city ? t('commun.lieu_ville', 'à {ville}', { ville: filters.city }) : t('commun.lieu_maroc', 'au Maroc');
  const title = t('career.recherche.titre', '{quoi} {lieu}', { quoi: what, lieu: where });
  const n = formatNumber(result.total);
  const featured = result.featured ?? [];
  const dont = await dontUne(result.featuredTotal);
  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink sm:text-3xl">{title}</h1>
          {!result.unavailable && <StatsSearch rubrique="career" filtres={filters} resultats={result.total} />}
          <p className="mt-1 text-subtle" data-testid="total">{result.unavailable ? null : (result.total > 1 ? t('career.total_n', '{n} offres', { n }) : t('career.total_1', '{n} offre', { n })) + dont}</p>
        </div>
        <div className="hidden shrink-0 lg:block">
          <JobSort />
        </div>
      </div>
      <JobFilters meta={meta} />
      {filters.tag ? (
        <p className="flex flex-wrap items-center gap-2 text-sm text-subtle">
          <span>{t('career.filtre_tag', 'Filtré par tag :')}</span>
          <Link href={{ query: { ...filters, tag: undefined, page: undefined } }} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-line bg-card px-3 font-medium text-ink hover:border-line-strong" aria-label={tf('site.emploi.retirer_le_filtre_v', 'Retirer le filtre {tag}', { tag: tagLabel ?? filters.tag })}>
            {tagLabel ?? filters.tag} <span aria-hidden>×</span>
          </Link>
          <Link href={`/tags/${filters.tag}`} className="inline-flex min-h-11 items-center font-semibold text-brand-ink underline-offset-2 hover:underline">
            {t('career.filtre_tag_lien', 'Formations et articles sur ce sujet')}
          </Link>
        </p>
      ) : null}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section aria-label={tf('site.emploi.offres', 'Offres')} className="flex min-w-0 flex-col gap-4">
          <ALaUne items={featured} rendre={(j) => <JobCard job={{ ...j, featured: false }} meta={meta} />} />
          {result.unavailable ? (
            <Unavailable />
          ) : result.items.length === 0 && featured.length === 0 ? (
            <EmptyState
              title={t('vide.career.titre', 'Aucune offre ne correspond à ces critères pour l’instant')}
              text={t('vide.career.texte', 'Créez une alerte : vous recevrez un email dès qu’une offre correspondante est publiée. Votre profil candidat permet aussi aux recruteurs de vous trouver.')}
              action={<CreateAlertButton rubric="career" filters={filters} name={title} />}
              links={broaden('/career', filters, [{ href: '/candidats', label: t('career.candidat_bouton', 'Créer mon profil candidat') }], { allCities: t('commun.toutes_villes', 'Toutes les villes'), clear: t('commun.effacer_filtres', 'Effacer les filtres') })}
            />
          ) : (
            result.items.map((j) => <JobCard key={j.id} job={j} meta={meta} />)
          )}
          <ALaUneSuite items={featured} colonnes="sm:grid-cols-1" rendre={(j) => <JobCard job={{ ...j, featured: false }} meta={meta} />} />
          {result.pages > 1 && <Pagination page={page} pages={result.pages} prev={{ query: { ...filters, page: page - 1 } }} next={{ query: { ...filters, page: page + 1 } }} />}
        </section>
        <aside className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[var(--radius)] shadow-card bg-card p-5">
            <Briefcase size={28} className="text-brand" aria-hidden />
            <h2 className="mt-2 text-lg font-bold text-brand-ink">{t('career.recruteur_titre', 'Vous recrutez ?')}</h2>
            <p className="mt-1 text-sm text-subtle">{t('career.recruteur_texte', 'Publiez votre offre et recevez les candidatures avec CV, gratuitement.')}</p>
            <CoutCvtheque pricing={pricing} t={t} />
            <Link href="/espace/career/offres/nouvelle" className="mt-4 flex h-11 items-center justify-center rounded-full bg-brand font-semibold text-white hover:bg-brand-hover">
              {t('career.recruteur_bouton', 'Publier une offre')}
            </Link>
          </div>
          <div className="rounded-[var(--radius)] shadow-card bg-card p-5">
            <h2 className="text-lg font-bold text-brand-ink">{t('career.candidat_titre', 'Vous cherchez un poste ?')}</h2>
            <ul className="mt-3 grid gap-2 text-sm text-subtle">
              <li className="flex gap-2"><ShieldCheck size={18} className="mt-px shrink-0 text-ok" aria-hidden />{t('career.candidat_profil', 'Profil visible seulement par les recruteurs choisis')}</li>
              <li className="flex gap-2"><Handshake size={18} className="mt-px shrink-0 text-ok" aria-hidden />{t('career.candidat_suivi', 'Suivi de chaque candidature, étape par étape')}</li>
              <li className="flex gap-2"><GraduationCap size={18} className="mt-px shrink-0 text-ok" aria-hidden /><span>{withLink(t('career.candidat_campus', 'Étudiant ? Stages et premiers emplois sur {campus}'), 'campus', <Link href="/campus" className="font-semibold text-brand-ink hover:underline">{t('career.candidat_campus_lien', 'le Campus Wisal')}</Link>)}</span></li>
            </ul>
            <Link href="/candidats" className="mt-4 flex h-11 items-center justify-center rounded-xl border border-line font-semibold text-ink hover:bg-page">
              {t('career.candidat_bouton', 'Créer mon profil candidat')}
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
