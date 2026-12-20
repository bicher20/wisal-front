import {
  ArrowRight,
  Briefcase,
  Buildings,
  ChartLineUp,
  Flask,
  GraduationCap,
  Hammer,
  Handshake,
  MagnifyingGlass,
  Newspaper,
  Package,
  PencilRuler,
  ShieldCheck,
  Student,
  Tooth,
} from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';
import Link from 'next/link';
import { Fragment, Suspense, type ReactNode } from 'react';
import type { FAQPage, WithContext } from 'schema-dts';
import { ListingCard } from '@/components/immo/listing-card';
import { TransferCard } from '@/components/transfer/transfer-card';
import { plainText, videoId, type Block, type HeroBlock, type MediaMap } from '@/lib/content/blocks';
import { VideoFacade } from './video-facade';
import { dict } from '@/lib/content/dictionary';
import type { DictTools } from '@/lib/content/shared';
import { env } from '@/lib/env';
import { searchImmo } from '@/lib/immo/data';
import type { Rubric } from '@/lib/rubrics';
import { getTransferMeta, searchTransfer } from '@/lib/transfer/data';

/**
 * Rendu des blocs de page du CMS (accueil, pages de rubrique). Les textes viennent de l'admin ; la mise en page reste celle
 * du design system : l'équipe compose et réordonne, sans pouvoir casser le design.
 * `layout` : « home » = chaque bloc est une bande pleine largeur avec son conteneur ; « rubric » = blocs dans le conteneur de la page.
 */
type Layout = 'home' | 'rubric';
type Ctx = { rubrics: readonly Rubric[]; layout: Layout; media: MediaMap; t: DictTools['t'] };

/** Rendu propre à une page pour certains types de blocs (mise en page de la page) ; `undefined` : rendu commun. */
export type BlockRender = (block: Block, index: number) => ReactNode | undefined;

const ICONS: Record<string, typeof Buildings> = {
  immo: Buildings,
  transfer: Handshake,
  finance: ChartLineUp,
  equip: Tooth,
  career: Briefcase,
  academy: GraduationCap,
  design: PencilRuler,
  build: Hammer,
  supply: Package,
  campus: Student,
  lab: Flask,
  media: Newspaper,
};

/** Image de la médiathèque : adresse versionnée (remplacement), texte alternatif et point focal ; repli sur la clé seule. */
function pic(key: string, ctx: Ctx, size: 'large' | 'small' = 'large') {
  const m = ctx.media[key];
  return {
    src: m?.[size] ?? `${env.NEXT_PUBLIC_MEDIA_URL}/${key}-${size === 'large' ? 'lg' : 'sm'}.webp`,
    alt: m?.alt ?? '',
    position: m ? `${m.focalX}% ${m.focalY}%` : '50% 50%',
  };
}
const isInternal = (href: string) => href.startsWith('/');
/** Lien vers une ancre de la page (#annuaire) : simple lien, sans navigation. */
const isAnchor = (href: string) => href.startsWith('#');
const PROSE = '[&_a]:font-medium [&_a]:text-brand-ink [&_a]:underline [&_li]:my-1 [&_ol]:list-decimal [&_ol]:ps-5 [&_p]:my-2 [&_ul]:list-disc [&_ul]:ps-5 [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink [&_h3]:mt-4 [&_h3]:font-semibold [&_h3]:text-ink';

export function SmartLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  if (isAnchor(href))
    return (
      <a href={href} className={className}>
        {children}
      </a>
    );
  return isInternal(href) ? (
    <Link href={href} className={className}>
      {children}
    </Link>
  ) : (
    <a href={href} className={className} rel="noopener noreferrer">
      {children}
    </a>
  );
}

export async function Blocks({ blocks, rubrics, layout, media = {}, render }: { blocks: Block[]; rubrics: readonly Rubric[]; layout: Layout; media?: MediaMap | undefined; render?: BlockRender }) {
  const { t } = await dict();
  const ctx = { rubrics, layout, media, t };
  return (
    <>
      {blocks.map((b, i) => {
        const own = render?.(b, i);
        return own !== undefined ? <Fragment key={i}>{own}</Fragment> : <BlockView key={i} block={b} index={i} ctx={ctx} />;
      })}
    </>
  );
}

/** Bande de l'accueil : conteneur centré ; dans une page de rubrique : simple espacement vertical. */
function Band({ ctx, children, label }: { ctx: Ctx; children: ReactNode; label?: string }) {
  if (ctx.layout === 'rubric') return <section className="mt-12" aria-label={label}>{children}</section>;
  return (
    <section className="mx-auto max-w-[1200px] px-4 pb-16 sm:px-6 lg:px-8" aria-label={label}>
      {children}
    </section>
  );
}

function BlockView({ block: b, index, ctx }: { block: Block; index: number; ctx: Ctx }) {
  switch (b.type) {
    case 'hero':
      return <Hero b={b} ctx={ctx} />;
    case 'intro':
      return (
        <header className="mt-4 max-w-3xl">
          {b.eyebrow && <p className="inline-flex rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-ink">{b.eyebrow}</p>}
          <h1 className="mt-3 text-3xl font-bold leading-tight text-ink sm:text-4xl">{b.title}</h1>
          {b.text && <p className="mt-3 text-lg text-subtle">{b.text}</p>}
        </header>
      );
    case 'listings':
      return (
        <section className={ctx.layout === 'home' ? 'mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8' : 'mt-12'}>
          <div className="mb-5 flex items-end justify-between gap-4">
            {b.title && <h2 className="text-2xl font-bold text-ink sm:text-3xl">{b.title}</h2>}
            {b.moreLabel && b.moreHref && (
              <Link href={b.moreHref} className="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap text-sm font-semibold text-brand-ink hover:underline">
                {b.moreLabel}
              </Link>
            )}
          </div>
          <Suspense fallback={<div className="h-64 animate-pulse rounded-[var(--radius)] bg-card" />}>
            <LatestListings rubric={b.rubric} city={b.city} limit={b.limit ?? 6} emptyText={b.emptyText} />
          </Suspense>
        </section>
      );
    case 'rubric_grid': {
      const items = b.items.map((it) => ({ ...it, r: ctx.rubrics.find((r) => r.key === it.rubric) })).filter((it) => it.r);
      return (
        <section className={ctx.layout === 'home' ? 'mx-auto max-w-[1200px] px-4 pb-16 sm:px-6 lg:px-8' : 'mt-12'}>
          {b.title && <h2 className="mb-5 text-2xl font-bold text-ink sm:text-3xl">{b.title}</h2>}
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {items.map(({ r, badge }) => (
              <li key={r!.key}>
                <Link href={r!.href} className="flex h-full flex-col rounded-[var(--radius)] border border-line bg-card p-4 transition-colors hover:border-line-strong">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink">{r!.label}</span>
                    {badge && <span className="rounded-full bg-page px-2 py-0.5 text-[11px] font-medium text-subtle-2">{badge}</span>}
                  </span>
                  <span className="mt-1 text-sm text-subtle">{r!.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      );
    }
    case 'steps': {
      const id = `etapes-${index}`;
      return (
        <Band ctx={ctx}>
          {b.title && <h2 id={id} className="text-2xl font-bold text-ink">{b.title}</h2>}
          <ol className={`mt-5 grid gap-3 ${b.items.length === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'}`}>
            {b.items.map((s, i) => (
              <li key={i} className="rounded-[var(--radius)] border border-line bg-card p-5">
                {b.numbering === 'label' ? (
                  <p className="text-xs font-semibold text-subtle-2">{ctx.t('commun.etape', 'Étape {n}', { n: i + 1 })}</p>
                ) : (
                  <span className="flex size-8 items-center justify-center rounded-full bg-brand text-sm font-bold text-white" aria-hidden>
                    {i + 1}
                  </span>
                )}
                <p className={b.numbering === 'label' ? 'font-semibold text-ink' : 'mt-3 font-semibold text-ink'}>{s.title}</p>
                {s.text && <p className="mt-1 text-sm text-subtle">{s.text}</p>}
              </li>
            ))}
          </ol>
        </Band>
      );
    }
    case 'faq': {
      // FAQ balisée pour Google et les IA (FAQPage), texte brut des réponses
      const ld: WithContext<FAQPage> = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: b.items.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: plainText(f.answer) } })),
      };
      return (
        <Band ctx={ctx}>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
          <h2 className="text-2xl font-bold text-ink">{b.title ?? ctx.t('blocs.faq_titre', 'Questions fréquentes')}</h2>
          <div className="mt-5 divide-y divide-line rounded-[var(--radius)] border border-line bg-card">
            {b.items.map((f, i) => (
              <details key={i} className="group px-5 py-4">
                <summary className="cursor-pointer list-none font-semibold text-ink marker:hidden">
                  <span className="flex items-center justify-between gap-3">
                    {f.question}
                    <span aria-hidden className="text-subtle transition-transform group-open:rotate-45">+</span>
                  </span>
                </summary>
                {/* HTML nettoyé par l'API (liste blanche de balises) */}
                <div className={`mt-2 text-sm text-subtle ${PROSE} [&_p]:my-0`} dangerouslySetInnerHTML={{ __html: f.answer }} />
              </details>
            ))}
          </div>
        </Band>
      );
    }
    case 'notice':
      return (
        <p className={`${ctx.layout === 'home' ? 'mx-auto mb-16 max-w-[1200px]' : 'mt-10'} rounded-[var(--radius)] border border-line bg-card p-4 text-xs text-subtle`}>
          {b.label && <strong className="text-ink">{b.label}</strong>} {b.text}
        </p>
      );
    case 'rich_text':
      return (
        <Band ctx={ctx}>
          <div className={`max-w-[68ch] text-ink/90 ${PROSE}`} dangerouslySetInnerHTML={{ __html: b.html }} />
        </Band>
      );
    case 'stats':
      return (
        <Band ctx={ctx}>
          {b.title && <h2 className="mb-5 text-2xl font-bold text-ink">{b.title}</h2>}
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {b.items.map((s, i) => (
              <div key={i} className="rounded-[var(--radius)] border border-line bg-card p-5">
                <dt className="text-sm text-subtle">{s.label}</dt>
                <dd className="mt-1 font-display text-3xl font-bold text-ink">{s.value}</dd>
                {s.source && <dd className="mt-2 text-xs text-subtle-2">{ctx.t('blocs.source', 'Source : {source}', { source: s.source })}</dd>}
              </div>
            ))}
          </dl>
        </Band>
      );
    case 'cards':
      return (
        <Band ctx={ctx}>
          {b.title && <h2 className="mb-5 text-2xl font-bold text-ink">{b.title}</h2>}
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {b.items.map((c, i) => (
              <li key={i} className="relative rounded-[var(--radius)] border border-line bg-card p-5 transition-colors hover:border-line-strong">
                <p className="font-semibold text-ink">
                  {c.href ? (
                    <SmartLink href={c.href} className="after:absolute after:inset-0 after:content-['']">
                      {c.title}
                    </SmartLink>
                  ) : (
                    c.title
                  )}
                </p>
                {c.text && <p className="mt-1 text-sm text-subtle">{c.text}</p>}
              </li>
            ))}
          </ul>
        </Band>
      );
    case 'testimonials':
      return (
        <Band ctx={ctx}>
          <ul className="grid gap-3 md:grid-cols-3">
            {b.items.map((t, i) => (
              <li key={i} className="rounded-[var(--radius)] border border-line bg-card p-5">
                <blockquote className="text-ink">« {t.quote} »</blockquote>
                <p className="mt-3 text-sm font-semibold text-ink">{t.author}</p>
                {t.role && <p className="text-sm text-subtle">{t.role}</p>}
              </li>
            ))}
          </ul>
        </Band>
      );
    case 'cta':
      return (
        <Band ctx={ctx}>
          <div className="flex flex-col gap-3 rounded-[var(--radius)] border border-line bg-brand-soft p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-display text-xl font-bold text-ink">{b.title}</p>
              {b.text && <p className="mt-1 text-sm text-subtle">{b.text}</p>}
            </div>
            <SmartLink href={b.ctaHref} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-ink">
              {b.ctaLabel} <ArrowRight size={16} aria-hidden />
            </SmartLink>
          </div>
        </Band>
      );
    case 'image': {
      const p = pic(b.image, ctx);
      return (
        <Band ctx={ctx}>
          <figure>
            <Image src={p.src} alt={b.alt || p.alt} width={1600} height={900} sizes="(min-width: 1200px) 1200px, 100vw" style={{ objectPosition: p.position }} className="h-auto w-full rounded-[var(--radius)] bg-page" />
            {b.caption && <figcaption className="mt-2 text-sm text-subtle">{b.caption}</figcaption>}
          </figure>
        </Band>
      );
    }
    case 'video': {
      const id = b.source !== 'file' && b.url ? videoId(b.source, b.url) : null;
      const file = b.source === 'file' && b.media ? ctx.media[b.media] : undefined;
      if (!id && !file?.video) return null;
      return (
        <Band ctx={ctx}>
          <figure className="mx-auto max-w-4xl">
            {id ? (
              <VideoFacade source={b.source as 'youtube' | 'vimeo'} id={id} title={b.title} />
            ) : (
              <video controls preload="none" poster={file!.poster} playsInline className="aspect-video w-full rounded-[var(--radius)] border border-line bg-ink" aria-label={b.title}>
                <source src={file!.video} type="video/mp4" />
              </video>
            )}
            {b.caption && <figcaption className="mt-2 text-sm text-subtle">{b.caption}</figcaption>}
          </figure>
        </Band>
      );
    }
    case 'partners':
      return (
        <Band ctx={ctx}>
          {b.title && <h2 className="mb-5 text-2xl font-bold text-ink">{b.title}</h2>}
          <ul className="flex flex-wrap items-center gap-6">
            {b.items.map((p, i) => {
              const body = p.logo ? <Image src={pic(p.logo, ctx).src} alt={p.name} width={160} height={64} className="h-12 w-auto object-contain" /> : <span className="font-semibold text-subtle">{p.name}</span>;
              return <li key={i}>{p.href ? <SmartLink href={p.href} className="block">{body}</SmartLink> : body}</li>;
            })}
          </ul>
        </Band>
      );
    // Emplacement publicitaire : servi par le module publicité ; bloc « main » : rendu par la page elle-même
    default:
      return null;
  }
}

async function Hero({ b, ctx }: { b: HeroBlock; ctx: Ctx }) {
  const { t: tf } = await dict();
  const tiles = (b.tiles ?? []).map((k) => ctx.rubrics.find((r) => r.key === k)).filter((r): r is Rubric => Boolean(r));
  return (
    <section className="border-b border-line bg-card">
      <div className={`mx-auto grid max-w-[1200px] gap-10 px-4 py-12 sm:px-6 lg:items-center lg:py-20 lg:px-8 ${tiles.length || b.image || b.video ? 'lg:grid-cols-[1.1fr_0.9fr]' : ''}`}>
        <div>
          {b.eyebrow && <p className="mb-4 inline-flex rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-ink">{b.eyebrow}</p>}
          <h1 className="text-4xl font-bold leading-[1.05] text-ink sm:text-5xl lg:text-6xl">{b.title}</h1>
          {b.subtitle && <p className="mt-5 max-w-xl text-lg text-subtle">{b.subtitle}</p>}
          {b.withSearch ? (
            <form action={b.ctaHref ?? '/immo'} className="mt-8 flex max-w-xl flex-col gap-2 rounded-2xl border border-line bg-page p-2 sm:flex-row">
              <label htmlFor="ville" className="sr-only">{b.searchLabel ?? tf('site.commun.ville', 'Ville')}</label>
              <div className="flex flex-1 items-center gap-2 px-3">
                <MagnifyingGlass size={20} className="text-subtle-2" aria-hidden />
                <input id="ville" name="city" placeholder={b.searchPlaceholder} className="h-12 w-full bg-transparent text-base text-ink outline-none placeholder:text-subtle-2" />
              </div>
              <button className="h-12 rounded-xl bg-brand px-6 font-semibold text-white hover:bg-brand-ink">{b.ctaLabel ?? tf('site.commun.chercher', 'Chercher')}</button>
            </form>
          ) : (
            b.ctaLabel &&
            b.ctaHref && (
              <div className="mt-8 flex flex-wrap gap-3">
                <SmartLink href={b.ctaHref} className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand px-6 font-semibold text-white hover:bg-brand-ink">
                  {b.ctaLabel} <ArrowRight size={18} aria-hidden />
                </SmartLink>
                {b.secondaryLabel && b.secondaryHref && (
                  <SmartLink href={b.secondaryHref} className="inline-flex h-12 items-center rounded-xl border border-line bg-card px-5 font-semibold text-ink hover:bg-page">
                    {b.secondaryLabel}
                  </SmartLink>
                )}
              </div>
            )
          )}
          {!!b.bullets?.length && (
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-subtle">
              {b.bullets.map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <ShieldCheck size={18} className="text-ok" aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
          )}
        </div>
        {tiles.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            {tiles.map((r) => {
              const Icon = ICONS[r.key] ?? Buildings;
              return (
                <Link key={r.key} href={r.href} className="group flex aspect-square flex-col justify-between rounded-[var(--radius)] border border-line bg-page p-4 transition-colors hover:border-brand sm:p-5">
                  <Icon size={30} className="text-brand" aria-hidden />
                  <span>
                    <span className="block font-display text-xl font-bold text-ink">{r.label}</span>
                    <span className="mt-1 flex items-center justify-between text-sm text-subtle">
                      {r.description}
                      <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        )}
        {!tiles.length && (b.video || b.image) && <HeroMedia b={b} ctx={ctx} />}
      </div>
    </section>
  );
}

/**
 * Visuel du bandeau : vidéo courte hébergée (muette, en boucle, sans contrôle ; affiche à la place si le visiteur
 * a demandé de réduire les animations) ou image avec point focal. L'affiche / l'image est prioritaire (LCP).
 */
function HeroMedia({ b, ctx }: { b: HeroBlock; ctx: Ctx }) {
  const v = b.video ? ctx.media[b.video] : undefined;
  const frame = 'relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius)] bg-page';
  if (v?.video && v.poster)
    return (
      <div className={frame}>
        <Image src={v.poster} alt={v.alt} fill priority sizes="(min-width: 1024px) 520px, 100vw" style={{ objectPosition: `${v.focalX}% ${v.focalY}%` }} className="object-cover" />
        <video autoPlay muted loop playsInline preload="metadata" poster={v.poster} aria-hidden className="absolute inset-0 size-full object-cover motion-reduce:hidden" style={{ objectPosition: `${v.focalX}% ${v.focalY}%` }}>
          <source src={v.video} type="video/mp4" />
        </video>
      </div>
    );
  if (!b.image) return null;
  const p = pic(b.image, ctx);
  return (
    <div className={frame}>
      <Image src={p.src} alt={p.alt} fill priority sizes="(min-width: 1024px) 520px, 100vw" style={{ objectPosition: p.position }} className="object-cover" />
    </div>
  );
}

async function LatestListings({ rubric, city, limit, emptyText }: { rubric: 'immo' | 'transfer'; city?: string | undefined; limit: number; emptyText?: string | undefined }) {
  const filters = city ? { city } : {};
  if (rubric === 'transfer') {
    const [{ items }, meta] = await Promise.all([searchTransfer(filters), getTransferMeta()]);
    if (!items.length) return emptyText ? <p className="text-subtle">{emptyText}</p> : null;
    return (
      <div className="grid gap-3 lg:grid-cols-2">
        {items.slice(0, limit).map((l) => (
          <TransferCard key={l.id} listing={l} practiceTypes={meta.practiceTypes} revenueRanges={meta.revenueRanges} />
        ))}
      </div>
    );
  }
  const { items } = await searchImmo(filters);
  if (!items.length) return emptyText ? <p className="text-subtle">{emptyText}</p> : null;
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {items.slice(0, limit).map((l) => (
        <ListingCard key={l.id} listing={l} />
      ))}
    </div>
  );
}
