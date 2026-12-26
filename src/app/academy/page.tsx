import { GraduationCap } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { AcademyFilters, AcademySort } from '@/components/academy/catalog-filters';
import { CourseCard } from '@/components/academy/course-card';
import { Breadcrumb } from '@/components/breadcrumb';
import { Pagination } from '@/components/pagination';
import { dict } from '@/lib/content/dictionary';
import { getAcademyMeta, searchCourses, type AcademyFilters as Filters } from '@/lib/academy/data';
import { formatNumber } from '@/lib/format';
import { rubricMetadata } from '@/lib/seo/rubric';
import { listSearchMetadata } from '@/lib/seo/search-metadata';
import { Unavailable } from '@/components/unavailable';
import { StatsSearch } from '@/components/stats/stats-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Valeurs par défaut ; la rédaction peut les remplacer dans l’admin (SEO des rubriques). */
// @dictionnaire seo.rubrics
const BASE_METADATA: Metadata = {
  title: 'Formations continues pour dentistes et assistant(e)s au Maroc',
  description: 'Formations dentaires en implantologie, endodontie, orthodontie, prothèse et gestion du cabinet, en présentiel au Maroc ou en ligne.',
  alternates: { canonical: '/academy' },
};

/** Paramètres lus dans l'adresse ; `mois` et `prix` sont traduits en filtres de l'API par toFilters. */
const DIRECT_KEYS = ['q', 'theme', 'tag', 'format', 'audience', 'city', 'sort', 'page'] as const;
const KEYS = [...DIRECT_KEYS, 'mois', 'prix'] as const;

/** Même règle que les autres listes : pagination seule en canonical propre, tri et recherche en noindex (A05-7). */
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  return listSearchMetadata('/academy', await searchParams, KEYS, await rubricMetadata('academy', BASE_METADATA));
}

const one = (v: string | string[] | undefined) => (typeof v === 'string' && v ? v.slice(0, 100) : undefined);

/** Paramètres d'URL lisibles (mois, prix) → filtres de l'API. */
function toFilters(sp: Record<string, string | string[] | undefined>): Filters {
  const f: Filters = {};
  for (const k of DIRECT_KEYS) {
    const v = one(sp[k]);
    if (v) f[k] = v;
  }
  const mois = one(sp.mois);
  if (mois && /^\d{4}-\d{2}$/.test(mois)) {
    const [y, m] = mois.split('-').map(Number) as [number, number];
    f.from = new Date(Date.UTC(y, m - 1, 1)).toISOString();
    f.to = new Date(Date.UTC(y, m, 1) - 1).toISOString();
  }
  const prix = one(sp.prix);
  if (prix === 'gratuit') f.free = 'true';
  else if (prix && /^\d+$/.test(prix)) f.maxPrice = prix;
  return f;
}

export default function AcademyPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ rubric: 'academy' }]} />
      <Suspense fallback={<Skeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const { t: tf } = await dict();
  const sp = await searchParams;
  const filters = toFilters(sp);
  const [meta, result, { t }] = await Promise.all([getAcademyMeta(), searchCourses(filters), dict()]);
  const n = formatNumber(result.total);
  const page = Number(filters.page ?? 1);
  const linkTo = (p: number) => ({ query: { ...Object.fromEntries(Object.entries(sp).filter(([, v]) => typeof v === 'string')), page: p } });
  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink sm:text-3xl">
            {filters.city ? t('academy.recherche.titre_ville', 'Formations continues {lieu}', { lieu: t('commun.lieu_ville', 'à {ville}', { ville: filters.city }) }) : t('academy.recherche.titre', 'Formations continues')}
          </h1>
          {!result.unavailable && <StatsSearch rubrique="academy" filtres={filters} resultats={result.total} />}
          <p className="mt-1 text-sm text-subtle">
            {result.unavailable ? null : result.total > 1
              ? t('academy.total_n', '{n} formations pour chirurgiens-dentistes, assistant(e)s et prothésistes. Inscription gratuite sur Wisal, règlement auprès de l’organisateur.', { n })
              : t('academy.total_1', '{n} formation pour chirurgiens-dentistes, assistant(e)s et prothésistes. Inscription gratuite sur Wisal, règlement auprès de l’organisateur.', { n })}
          </p>
        </div>
        <div className="hidden shrink-0 lg:block">
          <AcademySort />
        </div>
      </div>
      <AcademyFilters meta={meta} />
      {result.unavailable ? (
        <Unavailable />
      ) : result.items.length === 0 ? (
        <div className="rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-10 text-center">
          <GraduationCap size={32} className="mx-auto text-subtle-2" aria-hidden />
          <p className="mt-2 font-semibold text-ink">{t('vide.academy.titre', 'Aucune formation ne correspond à ces critères.')}</p>
          <p className="mt-1 text-sm text-subtle">{t('vide.academy.texte', 'Élargissez la période ou le thème. Vous êtes un organisme de formation ? Publiez vos formations depuis votre espace.')}</p>
        </div>
      ) : (
        <section aria-label={tf('site.formation.formations', 'Formations')} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {result.items.map((c) => (
            <CourseCard key={c.id} course={c} themes={meta.themes} />
          ))}
        </section>
      )}
      {result.pages > 1 && <Pagination page={page} pages={result.pages} prev={linkTo(page - 1)} next={linkTo(page + 1)} />}
      <aside className="flex flex-col items-start gap-3 rounded-[var(--radius)] shadow-card bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold text-ink">{t('academy.organisateur_titre', 'Vous organisez des formations ?')}</p>
          <p className="text-sm text-subtle">{t('academy.organisateur_texte', 'Publiez vos sessions, gérez les inscriptions et la liste d’attente, exportez vos inscrits.')}</p>
        </div>
        <Link href="/espace/academy/organisateur" className="inline-flex h-11 items-center rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-page">
          {t('academy.organisateur_bouton', 'Publier une formation')}
        </Link>
      </aside>
    </>
  );
}

function Skeleton() {
  return (
    <div className="grid gap-3" aria-busy>
      <div className="h-9 w-2/3 animate-pulse rounded-lg bg-card" />
      <div className="h-16 animate-pulse rounded-[var(--radius)] bg-card" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-56 animate-pulse rounded-[var(--radius)] bg-card" />
        ))}
      </div>
    </div>
  );
}
