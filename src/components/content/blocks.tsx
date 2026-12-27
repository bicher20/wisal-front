import { ArrowRight, LockKey, PhoneCall, Plus, SealCheck, ShieldCheck, Sparkle } from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';
import { Unavailable } from '@/components/unavailable';
import { Ambiance, type Scene } from '@/components/ui/ambiance';
import { VariantImage } from '@/components/ui/variant-image';
import Link from 'next/link';
import { Fragment, Suspense, type ReactNode } from 'react';
import type { FAQPage, WithContext } from 'schema-dts';
import { aDesEtiquettes, EtiquetteUne } from '@/components/annonces/a-la-une';
import { ListingCard } from '@/components/immo/listing-card';
import { TransferCard } from '@/components/transfer/transfer-card';
import { plainText, videoId, type Block, type HeroBlock, type MediaMap } from '@/lib/content/blocks';
import { HeroVideo } from './hero-video';
import { VideoCourte } from './video-courte';
import { VideoFacade } from './video-facade';
import { HeroSearch } from './hero-search';
import { RUBRIC_ICONS, RubricIcon, rubricInk } from '@/components/ui/rubric-icon';
import { getRubricCounts } from '@/lib/content/counts';
import { msg, type Msg } from '@/lib/content/shared';
import { dict } from '@/lib/content/dictionary';
import type { DictTools } from '@/lib/content/shared';
import { env } from '@/lib/env';
import { searchImmo } from '@/lib/immo/data';
import { IconeDemarches } from '@/components/ui/icone-demarches';
import { PROJECT_PATH, type Rubric } from '@/lib/rubrics';
import { getTransferMeta, searchTransfer } from '@/lib/transfer/data';

/**
 * Rendu des blocs de page du CMS (accueil, pages de rubrique). Les textes viennent de l'admin ; la mise en page reste celle
 * du design system : l'équipe compose et réordonne, sans pouvoir casser le design.
 * `layout` : « home » = chaque bloc est une bande pleine largeur avec son conteneur ; « rubric » = blocs dans le conteneur de la page.
 */
type Layout = 'home' | 'rubric';
type Ctx = { rubrics: readonly Rubric[]; layout: Layout; media: MediaMap; t: DictTools['t']; art: Art };

/** Rendu propre à une page pour certains types de blocs (mise en page de la page) ; `undefined` : rendu commun. */
export type BlockRender = (block: Block, index: number) => ReactNode | undefined;

/** Image d'ambiance par défaut d'un bandeau : affichée tant que l'équipe n'a pas choisi de photo dans l'admin (Contenus > Pages et blocs, champ « Image » du bloc). */
export type Art = Scene;

/** Image de la médiathèque : adresse versionnée (remplacement), texte alternatif et point focal ; repli sur la clé seule. */
function pic(key: string, ctx: Ctx, size: 'large' | 'small' = 'large') {
  const m = ctx.media[key];
  return {
    src: m?.[size] ?? `${env.NEXT_PUBLIC_MEDIA_URL}/${key}-${size === 'large' ? 'lg' : 'sm'}.webp`,
    alt: m?.alt ?? '',
    position: m ? `${m.focalX}% ${m.focalY}%` : '50% 50%',
    /** Variantes de largeur (22/12/2026) pour la grande taille ; absentes : `src` seule (next/image habituel). */
    variants: size === 'large' ? m?.variants : undefined,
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

export async function Blocks({ blocks, rubrics, layout, media = {}, render, art = 'accueil' }: { blocks: Block[]; rubrics: readonly Rubric[]; layout: Layout; media?: MediaMap | undefined; render?: BlockRender; art?: Art }) {
  const { t } = await dict();
  const ctx: Ctx = { rubrics, layout, media, t, art };
  return (
    <>
      {blocks.map((b, i) => {
        const own = render?.(b, i);
        return own !== undefined ? <Fragment key={i}>{own}</Fragment> : <BlockView key={i} block={b} index={i} ctx={ctx} />;
      })}
    </>
  );
}

/**
 * Bande de l'accueil : conteneur centré (1280 px), fond blanc ou gris bleuté très clair (`tone`) pour alterner les sections ;
 * dans une page de rubrique : simple espacement vertical.
 */
function Band({ ctx, children, label, tone = 'page' }: { ctx: Ctx; children: ReactNode; label?: string; tone?: 'page' | 'alt' }) {
  if (ctx.layout === 'rubric') return <section className="mt-12" aria-label={label}>{children}</section>;
  const inner = <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">{children}</div>;
  return tone === 'alt' ? (
    <section className="bg-page py-14 sm:py-16" aria-label={label}>{inner}</section>
  ) : (
    <section className="py-10 sm:py-14" aria-label={label}>{inner}</section>
  );
}

/** En-tête de section : titre (h2), phrase d'accroche, lien « tout voir » en pilule à droite. */
function SectionHead({ title, text, more, id }: { title?: string | undefined; text?: string | undefined; more?: { label: string; href: string } | undefined; id?: string }) {
  if (!title && !text && !more) return null;
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {title && <h2 id={id} className="text-[1.75rem] font-semibold leading-tight text-brand-ink sm:text-[2.125rem]">{title}</h2>}
        {text && <p className="mt-2 text-[1.0625rem] text-subtle">{text}</p>}
      </div>
      {more && (
        <SmartLink href={more.href} className="inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border-[1.5px] border-brand/25 px-5 text-[0.9375rem] font-semibold text-brand hover:border-brand">
          {more.label}
        </SmartLink>
      )}
    </div>
  );
}


function BlockView({ block: b, index, ctx }: { block: Block; index: number; ctx: Ctx }) {
  switch (b.type) {
    case 'hero':
      return <Hero b={b} ctx={ctx} />;
    case 'intro':
      return (
        <header className="mt-4 max-w-3xl">
          {b.eyebrow && <p className="inline-flex rounded-full bg-brand-soft px-3.5 py-1.5 text-sm font-semibold text-brand">{b.eyebrow}</p>}
          <h1 className="mt-4 text-[2rem] font-bold leading-tight text-brand-ink sm:text-[2.75rem]">{b.title}</h1>
          {b.text && <p className="mt-3 text-lg leading-relaxed text-subtle">{b.text}</p>}
        </header>
      );
    case 'listings': {
      const more = b.moreLabel && b.moreHref ? { label: b.moreLabel, href: b.moreHref } : undefined;
      const body = (
        <Suspense fallback={<div className="h-72 animate-pulse rounded-[var(--radius)] bg-page" />}>
          <LatestListings rubric={b.rubric} city={b.city} limit={b.limit ?? 6} emptyText={b.emptyText} featured={b.featured === true} head={<SectionHead title={b.title} text={b.text} more={more} />} />
        </Suspense>
      );
      // Accueil : dernières annonces sur une bande gris bleuté (sections alternées) ; « À la une » sur le fond blanc
      return ctx.layout === 'home' ? <Band ctx={ctx} tone={b.featured ? 'page' : 'alt'}>{body}</Band> : <section className="mt-12">{body}</section>;
    }
    case 'rubric_grid':
      return (
        <Band ctx={ctx}>
          <RubricGrid b={b} ctx={ctx} />
        </Band>
      );
    case 'steps': {
      const id = `etapes-${index}`;
      return (
        <Band ctx={ctx}>
          <SectionHead title={b.title} id={id} />
          <ol className={`grid gap-4 ${b.items.length === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'}`}>
            {b.items.map((s, i) => (
              <li key={i} className="rounded-[var(--radius)] bg-card p-6 shadow-card">
                {b.numbering === 'label' ? (
                  <p className="text-sm font-semibold uppercase tracking-[0.06em] text-brand">{ctx.t('commun.etape', 'Étape {n}', { n: i + 1 })}</p>
                ) : (
                  <span className="flex size-10 items-center justify-center rounded-full bg-brand-soft font-display text-base font-bold text-brand" aria-hidden>
                    {i + 1}
                  </span>
                )}
                <p className={`font-display text-lg font-semibold text-brand-ink ${b.numbering === 'label' ? 'mt-1' : 'mt-4'}`}>{s.title}</p>
                {s.text && <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-subtle">{s.text}</p>}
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
          <SectionHead title={b.title ?? ctx.t('blocs.faq_titre', 'Questions fréquentes')} />
          <div className="flex flex-col gap-3">
            {b.items.map((f, i) => (
              <details key={i} className="group rounded-[1.25rem] bg-card px-5 py-4 shadow-card open:pb-5">
                <summary className="cursor-pointer list-none font-semibold text-brand-ink marker:hidden">
                  <span className="flex items-center justify-between gap-3">
                    {f.question}
                    <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand transition-transform group-open:rotate-45">
                      <Plus size={16} weight="bold" />
                    </span>
                  </span>
                </summary>
                {/* HTML nettoyé par l'API (liste blanche de balises) */}
                <div className={`mt-2 text-[0.9375rem] leading-relaxed text-subtle ${PROSE} [&_p]:my-0`} dangerouslySetInnerHTML={{ __html: f.answer }} />
              </details>
            ))}
          </div>
        </Band>
      );
    }
    case 'notice':
      return (
        <p className={`${ctx.layout === 'home' ? 'mx-auto mb-16 max-w-[1280px]' : 'mt-10'} rounded-[1.25rem] bg-surface-tertiary p-5 text-sm leading-relaxed text-subtle`}>
          {b.label && <strong className="text-brand-ink">{b.label}</strong>} {b.text}
        </p>
      );
    case 'rich_text':
      return (
        <Band ctx={ctx}>
          <div className={`max-w-[68ch] text-ink/90 ${PROSE}`} dangerouslySetInnerHTML={{ __html: b.html }} />
        </Band>
      );
    case 'stats':
      // Bande de chiffres clés (emprunt de la piste B) : grands chiffres en Lexend sur une carte blanche
      return (
        <Band ctx={ctx}>
          <SectionHead title={b.title} />
          <dl className={`grid grid-cols-1 gap-x-6 gap-y-5 rounded-[1.75rem] bg-card p-6 shadow-card sm:p-8 ${b.items.length >= 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'}`}>
            {b.items.map((s, i) => (
              <div key={i} className={`flex flex-row-reverse items-center justify-end gap-4 sm:flex-col-reverse sm:items-start sm:gap-1 ${i > 0 ? 'sm:border-s sm:border-line sm:ps-6' : ''}`}>
                <dt className="text-[0.9375rem] text-subtle">{s.label}</dt>
                <dd className="min-w-[5.5rem] font-display text-[2rem] font-bold leading-none text-brand-ink">{s.value}</dd>
                {s.source && <dd className="order-first text-sm text-subtle-2">{ctx.t('blocs.source', 'Source : {source}', { source: s.source })}</dd>}
              </div>
            ))}
          </dl>
        </Band>
      );
    case 'cards':
      return <Cards b={b} ctx={ctx} />;
    case 'testimonials':
      return (
        <Band ctx={ctx}>
          <ul className="grid gap-4 md:grid-cols-3">
            {b.items.map((t, i) => (
              <li key={i} className="rounded-[var(--radius)] bg-card p-6 shadow-card">
                <blockquote className="text-[1.0625rem] leading-relaxed text-ink">« {t.quote} »</blockquote>
                <p className="mt-4 font-semibold text-brand-ink">{t.author}</p>
                {t.role && <p className="text-sm text-subtle">{t.role}</p>}
              </li>
            ))}
          </ul>
        </Band>
      );
    case 'cta':
      return (
        <Band ctx={ctx}>
          <Cta b={b} ctx={ctx} />
        </Band>
      );
    case 'image': {
      const p = pic(b.image, ctx);
      return (
        <Band ctx={ctx}>
          <figure>
            <VariantImage variants={p.variants} src={p.src} alt={b.alt || p.alt} width={1600} height={900} sizes="(min-width: 1280px) 1280px, 100vw" style={{ objectPosition: p.position }} className="h-auto w-full rounded-[1.75rem] bg-page" />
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
              <VideoCourte
                src={file!.video!}
                poster={file!.poster}
                captions={file!.captions}
                title={b.title}
                width={file!.width}
                height={file!.height}
                autoplayMuted={b.autoplayMuted}
                labels={{
                  play: ctx.t('site.commun.lire_la_video_title', 'Lire la vidéo : {title}', { title: b.title }),
                  playWithSound: ctx.t('site.commun.video_lire_avec_le_son_title', 'Lire avec le son : {title}', { title: b.title }),
                  pause: ctx.t('site.commun.video_mettre_en_pause', 'Mettre la vidéo en pause'),
                  resume: ctx.t('site.commun.video_reprendre', 'Reprendre la vidéo'),
                  subtitles: ctx.t('site.commun.video_sous_titres', 'Français'),
                  error: ctx.t('site.commun.video_illisible', 'Cette vidéo ne peut pas être lue pour le moment.'),
                }}
              />
            )}
            {b.caption && <figcaption className="mt-2 text-sm text-subtle">{b.caption}</figcaption>}
          </figure>
        </Band>
      );
    }
    case 'partners':
      return (
        <Band ctx={ctx}>
          <SectionHead title={b.title} />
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

/** Icônes des cartes d'engagement (sans lien) ; une clé de rubrique donne l'icône et la couleur de la rubrique. */
const TRUST_ICONS: Record<string, typeof ShieldCheck> = { verifie: SealCheck, confidentiel: LockKey, coordonnees: ShieldCheck, rappel: PhoneCall };

/**
 * Cartes. Toutes avec une rubrique en icône et un lien : entrées par projet, fond commun et icône au ton de la rubrique. Toutes avec une icône
 * d'engagement et sans lien : bande « pourquoi Wisal ». Sinon : cartes simples, comme avant.
 */
function Cards({ b, ctx }: { b: Extract<Block, { type: 'cards' }>; ctx: Ctx }) {
  if (b.items.every((c) => c.href && c.icon && c.icon in RUBRIC_ICONS))
    return (
      <Band ctx={ctx}>
        <SectionHead title={b.title} />
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {b.items.map((c) => (
            <li key={c.title} className="group relative flex items-center gap-4 rounded-[1.75rem] bg-page p-4 transition-shadow hover:shadow-raised sm:flex-col sm:items-start sm:p-6 lg:min-h-56">
              <RubricIcon rubric={c.icon!} size="lg" />
              <div className="min-w-0 flex-1 sm:mt-auto sm:flex-none">
                <p className="font-display text-lg font-semibold leading-snug text-brand-ink sm:text-[1.375rem]">
                  <SmartLink href={c.href!} className="after:absolute after:inset-0 after:rounded-[inherit] after:content-['']">
                    {c.title}
                  </SmartLink>
                </p>
                {c.text && <p className="mt-1 text-[0.9375rem] leading-normal text-ink sm:mt-2">{c.text}</p>}
              </div>
              <ArrowRight size={20} aria-hidden className="shrink-0 text-brand-ink transition-transform group-hover:translate-x-0.5 sm:absolute sm:end-6 sm:top-8" />
            </li>
          ))}
        </ul>
      </Band>
    );
  if (b.items.every((c) => !c.href && c.icon && c.icon in TRUST_ICONS))
    return (
      <Band ctx={ctx} tone="alt">
        <SectionHead title={b.title} />
        <ul className="grid gap-6 sm:grid-cols-2 sm:gap-8 lg:grid-cols-4">
          {b.items.map((c) => {
            const Icon = TRUST_ICONS[c.icon!]!;
            return (
              <li key={c.title} className="flex gap-4 lg:flex-col">
                <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-[0.875rem] bg-brand-soft text-brand">
                  <Icon size={24} weight="duotone" />
                </span>
                <div>
                  <p className="font-display text-lg font-semibold text-brand-ink">{c.title}</p>
                  {c.text && <p className="mt-1 text-[0.9375rem] leading-normal text-subtle">{c.text}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </Band>
    );
  return (
    <Band ctx={ctx}>
      <SectionHead title={b.title} />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {b.items.map((c, i) => (
          <li key={i} className="relative rounded-[var(--radius)] bg-card p-6 shadow-card transition-shadow hover:shadow-raised">
            <p className="font-display text-lg font-semibold text-brand-ink">
              {c.href ? (
                <SmartLink href={c.href} className="after:absolute after:inset-0 after:rounded-[inherit] after:content-['']">
                  {c.title}
                </SmartLink>
              ) : (
                c.title
              )}
            </p>
            {c.text && <p className="mt-1.5 text-[0.9375rem] text-subtle">{c.text}</p>}
          </li>
        ))}
      </ul>
    </Band>
  );
}

/** Titre du bandeau : la partie après la dernière virgule passe à la ligne, en sarcelle (« Tout le dentaire, / connecté. »). */
function HeroTitle({ title }: { title: string }) {
  const i = title.lastIndexOf(', ');
  if (i < 8 || i > title.length - 4) return <>{title}</>;
  return (
    <>
      {title.slice(0, i + 1)}
      <br className="hidden sm:inline" /> <span className="text-brand">{title.slice(i + 2)}</span>
    </>
  );
}

async function Hero({ b, ctx }: { b: HeroBlock; ctx: Ctx }) {
  const { t: tf } = await dict();
  const tiles = (b.tiles ?? []).map((k) => ctx.rubrics.find((r) => r.key === k)).filter((r): r is Rubric => Boolean(r));
  // Recherche : les tuiles de rubriques deviennent les choix de « Je cherche » (les rubriques sans filtre ville sont écartées)
  const targets = tiles.filter((r) => CITY_SEARCH.has(r.key)).map((r) => ({ key: r.key, label: r.label, href: r.href }));
  const action = b.ctaHref ?? '/immo';
  const floating = (b.bullets ?? []).slice(0, 2);
  const rest = (b.bullets ?? []).slice(2);
  // Dessin par défaut : décoratif, masqué au téléphone pour que les projets arrivent plus tôt ; ses deux arguments passent alors dans la liste
  const decorative = !b.image && !b.video;
  // Bandeau qui mène au projet, sans photo choisie : les étapes du projet à la place du dessin
  const project = decorative && ctx.layout === 'home' && b.ctaHref === PROJECT_PATH;
  return (
    <section className="mx-auto grid max-w-[1280px] gap-10 px-4 pb-12 pt-8 sm:px-6 sm:pt-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center lg:gap-12 lg:px-8 lg:pb-16">
      <div className="min-w-0">
        {b.eyebrow && (
          <p className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3.5 py-2 text-sm font-semibold text-brand">
            <Sparkle size={16} weight="fill" aria-hidden />
            {b.eyebrow}
          </p>
        )}
        <h1 className={`mt-5 font-bold leading-[1.08] tracking-[-0.02em] text-brand-ink ${b.title.length > 32 ? 'text-[2.25rem] sm:text-[2.875rem] lg:text-[3.25rem]' : 'text-[2.5rem] sm:text-[3.25rem] lg:text-[4rem]'}`}>
          <HeroTitle title={b.title} />
        </h1>
        {b.subtitle && <p className="mt-5 max-w-[34rem] text-lg leading-relaxed text-subtle sm:text-[1.1875rem]">{b.subtitle}</p>}
        {b.withSearch ? (
          <div className="mt-8">
            <HeroSearch targets={targets.length ? targets : []} action={action} cityLabel={b.searchLabel ?? tf('site.commun.ville', 'Ville')} placeholder={b.searchPlaceholder} submitLabel={tf('site.accueil.rechercher', 'Rechercher')} />
          </div>
        ) : (
          b.ctaLabel &&
          b.ctaHref && (
            <div className="mt-8 flex flex-wrap gap-3">
              <SmartLink href={b.ctaHref} className="inline-flex h-13 items-center gap-2 rounded-full bg-brand px-6 font-semibold text-white shadow-cta hover:bg-brand-hover">
                {b.ctaLabel} <ArrowRight size={18} aria-hidden />
              </SmartLink>
              {b.secondaryLabel && b.secondaryHref && (
                <SmartLink href={b.secondaryHref} className="inline-flex h-13 items-center rounded-full border-[1.5px] border-line-strong bg-card px-6 font-semibold text-brand-ink hover:border-brand">
                  {b.secondaryLabel}
                </SmartLink>
              )}
            </div>
          )
        )}
        {!!b.links?.length && (
          <ul className="mt-5 flex flex-wrap gap-2.5">
            {b.links.map((l) => (
              <li key={l.href + l.label}>
                <SmartLink href={l.href} className="inline-flex min-h-10 items-center rounded-full border border-line bg-card px-4 text-sm font-medium text-brand-ink transition-colors hover:border-brand hover:text-brand">
                  {l.label}
                </SmartLink>
              </li>
            ))}
          </ul>
        )}
        {!!(b.bullets ?? []).length && (
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-subtle">
            {[...(decorative ? floating : []), ...rest].map((t) => (
              <li key={t} className={`flex items-center gap-2 ${floating.includes(t) && !project ? 'lg:hidden' : ''}`}>
                <ShieldCheck size={18} className="text-brand" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        )}
      </div>
      {tiles.length > 0 && !b.withSearch ? (
        <div className="grid grid-cols-2 gap-3">
          {tiles.map((r) => (
            <Link key={r.key} href={r.href} className="group flex aspect-square flex-col justify-between rounded-[var(--radius)] bg-card p-4 shadow-card transition-shadow hover:shadow-raised sm:p-5">
              <RubricIcon rubric={r.key} size="lg" />
              <span>
                <span className="block font-display text-xl font-semibold text-brand-ink">{r.label}</span>
                <span className="mt-1 flex items-center justify-between text-sm text-subtle">
                  {r.description}
                  <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </span>
            </Link>
          ))}
        </div>
      ) : project ? (
        <ProjectSteps ctx={ctx} />
      ) : (
        <div className={`relative mx-2 sm:mx-6 lg:mx-0 ${decorative ? 'hidden lg:block' : ''}`}>
          <HeroMedia b={b} ctx={ctx} />
          {floating[0] && (
            <p className="absolute -bottom-5 start-2 flex items-center gap-3 rounded-[1.375rem] bg-card px-4 py-3 shadow-float sm:bottom-14 sm:-start-7">
              <span className="flex size-11 items-center justify-center rounded-[0.875rem] bg-brand-soft text-brand" aria-hidden>
                <ShieldCheck size={22} weight="bold" />
              </span>
              <strong className="max-w-[12rem] text-[0.9375rem] font-semibold leading-snug text-brand-ink">{floating[0]}</strong>
            </p>
          )}
          {floating[1] && (
            <p className="absolute -top-4 end-2 max-w-[13rem] rounded-[1.375rem] bg-navy px-5 py-4 text-[0.9375rem] font-semibold leading-snug text-white shadow-float sm:top-12 sm:-end-4">{floating[1]}</p>
          )}
        </div>
      )}
    </section>
  );
}

/** Étapes d'un projet de cabinet, dans l'ordre conseillé, avec la rubrique qui y répond ; les démarches n'en ont pas, elles mènent au projet. */
const PROJECT_STEPS: [string, Msg][] = [
  ['immo', msg('site.accueil.projet_local', 'Le local')],
  ['finance', msg('site.accueil.projet_finance', 'Le financement')],
  ['design', msg('site.accueil.projet_design', 'L’aménagement')],
  ['demarches', msg('site.accueil.projet_formalities', 'Les démarches')],
  ['build', msg('site.accueil.projet_build', 'Les travaux')],
  ['equip', msg('site.accueil.projet_equip', 'L’équipement')],
  ['career', msg('site.accueil.projet_team', 'L’équipe')],
];

/** Aperçu du parcours à côté de la promesse : chaque étape ouvre sa rubrique. Au téléphone, une version courte : deux colonnes, sans flèche, sur moins d'un demi-écran. */
async function ProjectSteps({ ctx }: { ctx: Ctx }) {
  const { tm } = await dict();
  return (
    <div className="flex flex-col gap-4">
    <div className="relative aspect-[16/10] overflow-hidden rounded-[2rem] bg-surface-tertiary">
      <Ambiance scene="accueil" priority sizes="(min-width: 1024px) 540px, 100vw" />
    </div>
    <div className="rounded-[1.75rem] bg-page p-4 sm:rounded-[2rem] sm:p-6">
      <h2 className="font-display text-lg font-semibold text-brand-ink">{ctx.t('site.accueil.projet_titre', 'Les étapes d’un projet de cabinet')}</h2>
      <p className="mt-1 text-[0.9375rem] text-subtle">{ctx.t('site.accueil.projet_texte', 'Commencez par celle que vous voulez.')}</p>
      <ol className="mt-2 grid grid-cols-2 gap-x-3 sm:mt-3 sm:gap-x-6">
        {PROJECT_STEPS.map(([rubric, title]) => {
          const href = rubric === 'demarches' ? PROJECT_PATH : (ctx.rubrics.find((r) => r.key === rubric)?.href ?? `/${rubric}`);
          return (
            <li key={rubric}>
              <Link href={href} className="group flex min-h-12 items-center gap-2 py-1 sm:min-h-14 sm:gap-3 sm:py-1.5">
                {rubric === 'demarches' ? <IconeDemarches /> : <RubricIcon rubric={rubric} size="sm" />}
                <span className="min-w-0 flex-1 text-[0.9375rem] font-semibold leading-tight sm:text-base text-brand-ink group-hover:text-brand">{tm(title)}</span>
                <ArrowRight size={18} className="hidden shrink-0 text-subtle-2 transition-transform group-hover:translate-x-0.5 sm:block group-hover:text-brand" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
    </div>
  );
}

/** Rubriques dont la page de recherche accepte un filtre ville (`?city=`) : choix possibles de « Je cherche ». */
const CITY_SEARCH = new Set(['immo', 'transfer', 'career', 'academy', 'lab']);

/**
 * Visuel du bandeau : vidéo courte hébergée (muette, en boucle, bouton pause ; affiche à la place si le visiteur
 * a demandé de réduire les animations), image de la médiathèque avec point focal, ou illustration par défaut.
 * L'affiche / l'image est prioritaire (LCP).
 */
function HeroMedia({ b, ctx }: { b: HeroBlock; ctx: Ctx }) {
  const v = b.video ? ctx.media[b.video] : undefined;
  const frame = 'relative aspect-[4/3] w-full overflow-hidden rounded-[2.25rem] bg-surface-tertiary sm:aspect-[5/5.4]';
  if (v?.video && v.poster)
    return (
      <div className={frame}>
        <Image src={v.poster} alt={v.alt} fill priority sizes="(min-width: 1024px) 540px, 100vw" style={{ objectPosition: `${v.focalX}% ${v.focalY}%` }} className="object-cover" />
        <HeroVideo
          src={v.video}
          poster={v.poster}
          position={`${v.focalX}% ${v.focalY}%`}
          labels={{ pause: ctx.t('site.commun.video_mettre_en_pause', 'Mettre la vidéo en pause'), resume: ctx.t('site.commun.video_reprendre', 'Reprendre la vidéo') }}
        />
      </div>
    );
  if (b.image) {
    const p = pic(b.image, ctx);
    return (
      <div className={frame}>
        <VariantImage variants={p.variants} src={p.src} alt={p.alt} fill priority sizes="(min-width: 1024px) 540px, 100vw" style={{ objectPosition: p.position }} className="object-cover" />
      </div>
    );
  }
  return (
    <div className={frame}>
      <Ambiance scene={ctx.art} priority sizes="(min-width: 1024px) 540px, 100vw" />
    </div>
  );
}

/** Grille des rubriques (piste A) avec le nombre de contenus publiés par rubrique (emprunt de la piste B). */
// Libellés des compteurs (singulier, pluriel), modifiables dans l'admin ; jamais « 0 » (compteur masqué)
const COUNTERS: Record<string, [Msg, Msg]> = {
  immo: [msg('site.accueil.compteur_immo_1', '{n} annonce'), msg('site.accueil.compteur_immo_n', '{n} annonces')],
  transfer: [msg('site.accueil.compteur_cession_1', '{n} cabinet à reprendre'), msg('site.accueil.compteur_cession_n', '{n} cabinets à reprendre')],
  equip: [msg('site.accueil.compteur_equipement_1', '{n} équipement'), msg('site.accueil.compteur_equipement_n', '{n} équipements')],
  career: [msg('site.accueil.compteur_emploi_1', '{n} offre'), msg('site.accueil.compteur_emploi_n', '{n} offres')],
  academy: [msg('site.accueil.compteur_formation_1', '{n} formation'), msg('site.accueil.compteur_formation_n', '{n} formations')],
  design: [msg('site.accueil.compteur_amenagement_1', '{n} professionnel'), msg('site.accueil.compteur_amenagement_n', '{n} professionnels')],
  build: [msg('site.accueil.compteur_travaux_1', '{n} entreprise'), msg('site.accueil.compteur_travaux_n', '{n} entreprises')],
  supply: [msg('site.accueil.compteur_fournitures_1', '{n} produit'), msg('site.accueil.compteur_fournitures_n', '{n} produits')],
  campus: [msg('site.accueil.compteur_campus_1', '{n} événement'), msg('site.accueil.compteur_campus_n', '{n} événements')],
  lab: [msg('site.accueil.compteur_labo_1', '{n} laboratoire'), msg('site.accueil.compteur_labo_n', '{n} laboratoires')],
  media: [msg('site.accueil.compteur_actualites_1', '{n} article'), msg('site.accueil.compteur_actualites_n', '{n} articles')],
};

async function RubricGrid({ b, ctx }: { b: Extract<Block, { type: 'rubric_grid' }>; ctx: Ctx }) {
  const [counts, { tm }] = await Promise.all([getRubricCounts(), dict()]);
  const items = b.items.map((it) => ({ ...it, r: ctx.rubrics.find((r) => r.key === it.rubric) })).filter((it): it is typeof it & { r: Rubric } => Boolean(it.r));
  return (
    <>
      <SectionHead title={b.title} text={b.text} />
      <ul className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        {items.map(({ r, badge }) => {
          const n = counts[r.key] ?? 0;
          return (
            <li key={r.key}>
              <Link href={r.href} className="group flex h-full flex-col items-start gap-3 rounded-[1.375rem] bg-card p-4 shadow-card transition-shadow hover:shadow-raised sm:flex-row sm:gap-4 sm:p-5">
                <RubricIcon rubric={r.key} />
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-semibold leading-snug text-brand-ink sm:text-lg">{r.label}</span>
                    {badge && <span className="rounded-full bg-page px-2 py-0.5 text-xs font-medium text-subtle-2">{badge}</span>}
                  </span>
                  <span className="hidden text-sm leading-normal text-subtle sm:block">{r.description}</span>
                  {n > 0 && COUNTERS[r.key] && (
                    <span className="text-sm font-semibold" style={rubricInk(r.key)}>
                      {tm(COUNTERS[r.key]![n > 1 ? 1 : 0], { n: n.toLocaleString('fr-FR') })}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** Bandeau d'appel à l'action : marine avec photo (accueil, encart « Vous cédez votre cabinet ? ») ou sarcelle clair. */
function Cta({ b, ctx }: { b: Extract<Block, { type: 'cta' }>; ctx: Ctx }) {
  const navy = b.tone === 'navy' || Boolean(b.image);
  const src = b.image ? pic(b.image, ctx) : null;
  if (!navy)
    return (
      <div className="flex flex-col gap-4 rounded-[1.75rem] bg-brand-soft p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <p className="font-display text-xl font-semibold text-brand-ink sm:text-2xl">{b.title}</p>
          {b.text && <p className="mt-1.5 text-[0.9375rem] text-subtle">{b.text}</p>}
        </div>
        <SmartLink href={b.ctaHref} className="inline-flex h-12 shrink-0 items-center gap-2 self-start rounded-full bg-brand px-6 font-semibold text-white shadow-cta hover:bg-brand-hover sm:self-auto">
          {b.ctaLabel} <ArrowRight size={16} aria-hidden />
        </SmartLink>
      </div>
    );
  return (
    <div className="grid items-center gap-8 rounded-[2.25rem] bg-navy p-6 text-white sm:p-10 lg:grid-cols-[1.1fr_0.9fr] lg:p-12">
      <div>
        <h2 className="text-[1.75rem] font-semibold leading-tight text-white sm:text-[2.125rem]">{b.title}</h2>
        {b.text && <p className="mt-3 max-w-xl text-[1.0625rem] leading-relaxed text-navy-soft">{b.text}</p>}
        <SmartLink href={b.ctaHref} className="mt-6 inline-flex h-13 items-center gap-2 rounded-full bg-card px-6 font-semibold text-brand-ink hover:bg-brand-soft">
          {b.ctaLabel} <ArrowRight size={18} aria-hidden />
        </SmartLink>
      </div>
      <div className="relative aspect-[16/10] overflow-hidden rounded-[1.625rem] bg-navy-raised">
        {src ? (
          <VariantImage variants={src.variants} src={src.src} alt={src.alt} fill sizes="(min-width: 1024px) 480px, 100vw" style={{ objectPosition: src.position }} className="object-cover" />
        ) : (
          <Ambiance scene="cession" sizes="(min-width: 1024px) 480px, 100vw" />
        )}
      </div>
    </div>
  );
}

/** Annonces de l'accueil : bande à faire défiler jusqu'à 1 024 px, puis trois colonnes. Jamais une troisième carte seule (UX-021). */
const GRILLE = 'bande lg:bande-fin lg:grid lg:grid-cols-3 lg:gap-5';
const CASE = 'w-[82%] shrink-0 sm:w-[46%] lg:w-auto';

async function LatestListings({ rubric, city, limit, emptyText, featured, head }: { rubric: 'immo' | 'transfer'; city?: string | undefined; limit: number; emptyText?: string | undefined; featured: boolean; head: ReactNode }) {
  const filters = city ? { city } : {};
  if (rubric === 'transfer') {
    const [{ items, unavailable }, meta] = await Promise.all([searchTransfer(filters), getTransferMeta()]);
    if (unavailable) return <>{head}<Unavailable /></>;
    if (!items.length) return emptyText ? <>{head}<p className="text-subtle">{emptyText}</p></> : null;
    return (
      <>
        {head}
        <div className="grid gap-4 lg:grid-cols-2">
          {items.slice(0, limit).map((l) => (
            <TransferCard key={l.id} listing={l} practiceTypes={meta.practiceTypes} revenueRanges={meta.revenueRanges} />
          ))}
        </div>
      </>
    );
  }
  const { items, featured: spotlight = [], unavailable } = await searchImmo(filters);
  // « À la une » (emprunt piste B) : annonces mises en avant seulement ; aucune → bloc masqué (pas de doublon des dernières)
  if (featured) {
    if (!spotlight.length) return null;
    // La photo pleine n'a de sens qu'avec une photo : sinon, la carte ordinaire
    const avecPhoto = spotlight.slice(0, limit).some((l) => l.photo);
    return (
      <>
        {head}
        <ul className={GRILLE}>
          {spotlight.slice(0, limit).map((l) => (
            <li key={l.promotionId} className={CASE}>
              {aDesEtiquettes(spotlight.slice(0, limit)) && <div className="mb-2"><EtiquetteUne annonce={l} court /></div>}
              <ListingCard listing={{ ...l, featured: false }} variant={avecPhoto ? 'spotlight' : 'photo'} tall sizes="(min-width: 1024px) 400px, (min-width: 640px) 45vw, 82vw" />
            </li>
          ))}
        </ul>
      </>
    );
  }
  if (unavailable) return <>{head}<Unavailable /></>;
  if (!items.length) return emptyText ? <>{head}<p className="text-subtle">{emptyText}</p></> : null;
  return (
    <>
      {head}
      {/* Téléphone : cartes compactes l'une sous l'autre ; tablette : bande, sans carte seule sur sa ligne (UX-021) ; ordinateur : trois colonnes */}
      <ul className="grid gap-6 sm:bande lg:bande-fin lg:grid lg:grid-cols-3 lg:gap-x-6 lg:gap-y-9">
        {items.slice(0, limit).map((l) => (
          <li key={l.id} className="min-w-0 sm:w-[46%] sm:shrink-0 lg:w-auto">
            <ListingCard listing={l} sizes="(min-width: 1024px) 400px, (min-width: 640px) 45vw, 112px" />
          </li>
        ))}
      </ul>
    </>
  );
}
