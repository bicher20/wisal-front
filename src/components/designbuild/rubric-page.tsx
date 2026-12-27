import { ArrowRight, ChatsCircle, ClipboardText, ShieldCheck } from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { Breadcrumb } from '@/components/breadcrumb';
import { Blocks, SmartLink, type BlockRender } from '@/components/content/blocks';
import { RubricIcon, rubricTone } from '@/components/ui/rubric-icon';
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
import { Ambiance } from '@/components/ui/ambiance';
import { ExampleBadge } from '@/components/ui/example-badge';
import { Unavailable } from '@/components/unavailable';
import { StatsSearch } from '@/components/stats/stats-page';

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
      case 'hero': {
        // Visuel du bandeau : photo choisie dans l'admin (champ « Image » du bloc), sinon illustration par défaut
        const m = b.image ? media?.[b.image] : undefined;
        return (
          <section className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center">
            <div className="flex flex-col gap-4">
              <p className="inline-flex items-center gap-2 self-start rounded-full px-3.5 py-1.5 text-sm font-semibold" style={rubricTone(rubric)}>
                <RubricIcon rubric={rubric} size="sm" className="!size-5 !bg-transparent" />
                {b.eyebrow || name}
              </p>
              <h1 className="max-w-3xl text-[2rem] font-bold leading-tight text-brand-ink sm:text-[2.75rem]">{b.title}</h1>
              {b.subtitle && <p className="max-w-2xl text-lg leading-relaxed text-subtle">{b.subtitle}</p>}
              <div className="flex flex-wrap gap-3 pt-1">
                {b.ctaLabel && b.ctaHref && (
                  <SmartLink href={b.ctaHref} className="inline-flex h-13 items-center gap-2 rounded-full bg-brand px-6 font-semibold text-white shadow-cta hover:bg-brand-hover">
                    {b.ctaLabel} <ArrowRight size={18} aria-hidden />
                  </SmartLink>
                )}
                {b.secondaryLabel && b.secondaryHref && (
                  <SmartLink href={b.secondaryHref} className="inline-flex h-13 items-center rounded-full border-[1.5px] border-line-strong bg-card px-6 font-semibold text-brand-ink hover:border-brand">
                    {b.secondaryLabel}
                  </SmartLink>
                )}
              </div>
              {!!b.bullets?.length && (
                <ul className="mt-2 flex flex-col gap-2 text-[0.9375rem] text-subtle">
                  {b.bullets.map((g, n) => {
                    const G = GUARANTEE_ICONS[n] ?? GUARANTEE_ICONS[0]!;
                    return (
                      <li key={g} className="flex gap-2"><G.icon size={20} className={G.cls} aria-hidden /> {g}</li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-surface-tertiary">
              {m?.large ? (
                <Image src={m.large} alt={m.alt} fill priority sizes="(min-width: 1024px) 520px, 100vw" style={{ objectPosition: `${m.focalX}% ${m.focalY}%` }} className="object-cover" />
              ) : (
                <Ambiance scene={rubric === 'design' ? 'amenagement' : 'travaux'} priority sizes="(min-width: 1024px) 520px, 100vw" />
              )}
            </div>
          </section>
        );
      }
      case 'steps': {
        const id = i === blocks.findIndex((x) => x.type === 'steps') ? 'comment' : `comment-${i}`;
        return (
          <section aria-labelledby={id} className="flex flex-col gap-4">
            {b.title && <h2 id={id} className="text-2xl font-bold text-brand-ink">{b.title}</h2>}
            <ol className="grid gap-3 sm:grid-cols-3">
              {b.items.map((s, n) => (
                <li key={s.title} className="flex flex-col gap-1.5 rounded-[var(--radius)] bg-card p-6 shadow-card">
                  <span className="flex size-10 items-center justify-center rounded-full bg-brand-soft font-display text-base font-bold text-brand" aria-hidden>{n + 1}</span>
                  <span className="mt-2 font-display text-lg font-semibold text-brand-ink">{s.title}</span>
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
              <h2 id="annuaire-titre" className="text-2xl font-bold text-brand-ink">{t('designbuild.annuaire_titre', 'Les {pros}', { pros })}</h2>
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
          <section className="flex flex-col items-start gap-3 rounded-[1.75rem] bg-brand-soft p-6 sm:p-8">
            <h2 className="text-2xl font-semibold text-brand-ink">{b.title}</h2>
            {b.text && <p className="max-w-2xl text-[0.9375rem] text-ink">{b.text}</p>}
            <SmartLink href={b.ctaHref} className="inline-flex h-12 items-center rounded-full bg-brand px-6 font-semibold text-white shadow-cta hover:bg-brand-hover">
              {b.ctaLabel}
            </SmartLink>
          </section>
        );
      default:
        return undefined;
    }
  };
  return (
    <div className="mx-auto flex max-w-[1280px] flex-col gap-10 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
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
      {!result.unavailable && <StatsSearch rubrique={rubric} filtres={filters} resultats={n} />}
      <p className="text-sm text-subtle" aria-live="polite">{n ? (n > 1 ? t('designbuild.total_n', '{n} professionnels', { n }) : t('designbuild.total_1', '{n} professionnel', { n })) : ''}</p>
      {result.unavailable ? (
        <Unavailable />
      ) : result.items.length ? (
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
  // Une galerie d'inspirations se regarde : sans vraie photo, rien à montrer
  const items = all.filter((i) => i.image);
  if (!items.length) return null;
  return (
    <section aria-labelledby="inspi" className="flex flex-col gap-4">
      <h2 id="inspi" className="text-2xl font-bold text-brand-ink">{t('designbuild.inspirations', 'Inspirations')}</h2>
      <ul tabIndex={0} aria-labelledby="inspi" className="bande focus-visible:outline-offset-[-2px] sm:bande-fin sm:grid sm:grid-cols-3 sm:gap-4">
        {items.slice(0, 6).map((i) => (
          <li key={i.id} className="w-72 shrink-0 sm:w-auto">
            <figure className="overflow-hidden rounded-[var(--radius)] shadow-card bg-card">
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
