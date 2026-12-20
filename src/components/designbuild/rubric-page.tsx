import { ArrowRight, ChatsCircle, ClipboardText, ShieldCheck } from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { Breadcrumb } from '@/components/breadcrumb';
import { Blocks, SmartLink, type BlockRender } from '@/components/content/blocks';
import type { Block, MediaMap } from '@/lib/content/blocks';
import { DEFAULT_BUILD, DEFAULT_DESIGN } from '@/lib/content/defaults';
import { dict } from '@/lib/content/dictionary';
import { getBlockPage } from '@/lib/content/pages';
import { getRubrics } from '@/lib/content/rubrics';
import { getDesignBuildMeta, listInspirations, searchPros, type ProFilters as Filters } from '@/lib/designbuild/data';
import { RUBRIC_COPY } from '@/lib/designbuild/format';
import type { Rubric } from '@/lib/designbuild/types';
import { ProCard } from './pro-card';
import { ProFilters } from './pro-filters';
import { ExampleBadge } from '@/components/ui/example-badge';

type SP = Promise<Record<string, string | string[] | undefined>>;
const KEYS = ['city', 'service', 'verified', 'page'] as const;

function pick(sp: Record<string, string | string[] | undefined>): Filters {
  const out: Filters = {};
  for (const k of KEYS) {
    const v = sp[k];
    if (typeof v === 'string' && v) out[k] = v.slice(0, 100);
  }
  return out;
}

/** Icônes des garanties : elles suivent la position. */
const GUARANTEE_ICONS = [
  { icon: ShieldCheck, cls: 'shrink-0 text-ok' },
  { icon: ChatsCircle, cls: 'shrink-0 text-brand' },
  { icon: ClipboardText, cls: 'shrink-0 text-brand' },
];

/**
 * Page d'accueil d'une rubrique (Design ou Build) : blocs de la page CMS « rubrique-design » / « rubrique-build »
 * (Contenus > Pages et blocs), réordonnables, autour du bloc « Contenu de la rubrique » (annuaire filtrable et inspirations).
 * Rendu identique à la page d'avant l'admin.
 */
export async function RubricPage({ rubric, searchParams }: { rubric: Rubric; searchParams: SP }) {
  const page = await getBlockPage(`rubrique-${rubric}`);
  const blocks = page?.blocks.some((b) => b.type === 'main') ? page.blocks : rubric === 'design' ? DEFAULT_DESIGN : DEFAULT_BUILD;
  return <DesignBuildBlocks rubric={rubric} blocks={blocks} media={page?.media} searchParams={searchParams} />;
}

/** Blocs de la page avec la mise en page propre à Aménagement / Travaux (page publique et aperçu des brouillons). */
export async function DesignBuildBlocks({ rubric, blocks, media, searchParams }: { rubric: Rubric; blocks: Block[]; media?: MediaMap | undefined; searchParams: SP }) {
  const [{ t }, rubrics] = await Promise.all([dict(), getRubrics()]);
  const base = RUBRIC_COPY[rubric];
  const name = rubrics.find((r) => r.key === rubric)?.label ?? base.name;
  const pros = t(`${rubric}.pros`, base.pros);
  const render: BlockRender = (b, i) => {
    switch (b.type) {
      case 'hero':
        return (
          <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-end">
            <div className="flex flex-col gap-4">
              <p className="text-sm font-semibold uppercase tracking-wide text-brand-ink">{b.eyebrow || name}</p>
              <h1 className="max-w-3xl text-3xl font-bold text-ink sm:text-4xl">{b.title}</h1>
              {b.subtitle && <p className="max-w-2xl text-base text-subtle">{b.subtitle}</p>}
              <div className="flex flex-wrap gap-3">
                {b.ctaLabel && b.ctaHref && (
                  <SmartLink href={b.ctaHref} className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand px-5 font-semibold text-white">
                    {b.ctaLabel} <ArrowRight size={18} aria-hidden />
                  </SmartLink>
                )}
                {b.secondaryLabel && b.secondaryHref && (
                  <SmartLink href={b.secondaryHref} className="inline-flex h-12 items-center rounded-xl border border-line bg-card px-5 font-semibold text-ink hover:bg-page">
                    {b.secondaryLabel}
                  </SmartLink>
                )}
              </div>
            </div>
            {!!b.bullets?.length && (
              <ul className="flex flex-col gap-2 rounded-[var(--radius)] border border-line bg-card p-4 text-sm text-subtle shadow-card">
                {b.bullets.map((g, n) => {
                  const G = GUARANTEE_ICONS[n] ?? GUARANTEE_ICONS[0]!;
                  return (
                    <li key={g} className="flex gap-2"><G.icon size={20} className={G.cls} aria-hidden /> {g}</li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      case 'steps': {
        const id = i === blocks.findIndex((x) => x.type === 'steps') ? 'comment' : `comment-${i}`;
        return (
          <section aria-labelledby={id} className="flex flex-col gap-4">
            {b.title && <h2 id={id} className="text-2xl font-bold text-ink">{b.title}</h2>}
            <ol className="grid gap-3 sm:grid-cols-3">
              {b.items.map((s, n) => (
                <li key={s.title} className="flex flex-col gap-1 rounded-[var(--radius)] border border-line bg-card p-4">
                  <span className="font-display text-2xl font-bold text-brand">{n + 1}</span>
                  <span className="font-semibold text-ink">{s.title}</span>
                  {s.text && <span className="text-sm text-subtle">{s.text}</span>}
                </li>
              ))}
            </ol>
          </section>
        );
      }
      case 'main':
        return (
          <>
            <section id="annuaire" aria-labelledby="annuaire-titre" className="flex scroll-mt-24 flex-col gap-4">
              <h2 id="annuaire-titre" className="text-2xl font-bold text-ink">{t('designbuild.annuaire_titre', 'Les {pros}', { pros })}</h2>
              <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
                <Directory rubric={rubric} searchParams={searchParams} />
              </Suspense>
            </section>
            <Suspense fallback={null}>
              <Inspirations rubric={rubric} />
            </Suspense>
          </>
        );
      case 'cta':
        return (
          <section className="flex flex-col items-start gap-3 rounded-[var(--radius)] bg-brand-soft p-6">
            <h2 className="text-xl font-bold text-brand-ink">{b.title}</h2>
            {b.text && <p className="max-w-2xl text-sm text-ink">{b.text}</p>}
            <SmartLink href={b.ctaHref} className="inline-flex h-11 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-white">
              {b.ctaLabel}
            </SmartLink>
          </section>
        );
      default:
        return undefined;
    }
  };
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-10 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <Breadcrumb items={[{ rubric }]} />
      <Blocks blocks={blocks} rubrics={rubrics} layout="rubric" media={media} render={render} />
    </div>
  );
}

async function Directory({ rubric, searchParams }: { rubric: Rubric; searchParams: SP }) {
  const { t: tf } = await dict();
  const filters = pick(await searchParams);
  const [meta, result, { t }] = await Promise.all([getDesignBuildMeta(), searchPros(rubric, filters), dict()]);
  const n = result.total;
  const services = rubric === 'design' ? meta.designServices : meta.buildTrades;
  const page = Number(filters.page ?? 1);
  const qs = (p: number) => {
    const u = new URLSearchParams(Object.entries({ ...filters, page: String(p) }).filter(([, v]) => v) as [string, string][]);
    return `?${u.toString()}#annuaire`;
  };
  return (
    <>
      <ProFilters services={services} serviceLabel={rubric === 'design' ? tf('site.projets.prestation', 'Prestation') : tf('site.projets.corps_de_metier', 'Corps de métier')} />
      <p className="text-sm text-subtle" aria-live="polite">{n ? (n > 1 ? t('designbuild.total_n', '{n} professionnels', { n }) : t('designbuild.total_1', '{n} professionnel', { n })) : ''}</p>
      {result.items.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {result.items.map((p, i) => (
            <li key={p.id} className="flex">
              <ProCard pro={p} rubric={rubric} meta={meta} priority={i < 3} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-start gap-3 rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-6">
          <p className="font-semibold text-ink">{t('vide.designbuild.titre', 'Aucun professionnel ne correspond encore à ces critères.')}</p>
          <p className="text-sm text-subtle">{t('vide.designbuild.texte', 'Envoyez quand même votre demande : l’équipe Wisal cherche pour vous parmi son réseau.')}</p>
          <Link href={RUBRIC_COPY[rubric].requestPath} className="text-sm font-semibold text-brand-ink hover:underline">{t(`${rubric}.bouton`, RUBRIC_COPY[rubric].request)}</Link>
        </div>
      )}
      {result.pages > 1 && (
        <nav aria-label={tf('site.projets.pagination', 'Pagination')} className="flex items-center justify-center gap-3 text-sm">
          {page > 1 && <Link href={qs(page - 1)} className="rounded-xl border border-line bg-card px-4 py-2 font-semibold text-ink">{t('commun.precedent', 'Précédent')}</Link>}
          <span className="text-subtle">{t('commun.page', 'Page {page} sur {pages}', { page, pages: result.pages })}</span>
          {page < result.pages && <Link href={qs(page + 1)} className="rounded-xl border border-line bg-card px-4 py-2 font-semibold text-ink">{t('commun.suivant', 'Suivant')}</Link>}
        </nav>
      )}
    </>
  );
}

async function Inspirations({ rubric }: { rubric: Rubric }) {
  const [all, { t }] = await Promise.all([listInspirations(rubric), dict()]);
  const items = all.filter((i) => i.image);
  if (!items.length) return null;
  return (
    <section aria-labelledby="inspi" className="flex flex-col gap-4">
      <h2 id="inspi" className="text-2xl font-bold text-ink">{t('designbuild.inspirations', 'Inspirations')}</h2>
      <ul tabIndex={0} aria-labelledby="inspi" className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 focus-visible:outline-offset-[-2px] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
        {items.slice(0, 6).map((i) => (
          <li key={i.id} className="w-72 shrink-0 snap-start sm:w-auto">
            <figure className="overflow-hidden rounded-[var(--radius)] border border-line bg-card">
              <div className="relative aspect-[4/3] bg-page">
                <Image src={i.image!.large} alt={i.title} fill sizes="(min-width: 640px) 380px, 288px" className="object-cover" />
              </div>
              <figcaption className="flex flex-col gap-1 p-3">
                <ExampleBadge show={i.isExample} className="self-start" />
                <span className="font-semibold text-ink">{i.title}</span>
                {i.description && <span className="line-clamp-2 text-sm text-subtle">{i.description}</span>}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
