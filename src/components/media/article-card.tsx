import { dict } from '@/lib/content/dictionary';
import { Clock } from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';
import Link from 'next/link';
import { formatDate } from '@/lib/format';
import type { ArticleCard as Card } from '@/lib/media/types';
import { ExampleBadge } from '@/components/ui/example-badge';

async function Meta({ a }: { a: Card }) {
  const { t: tf } = await dict();
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-subtle">
      {a.publishedAt && <time dateTime={a.publishedAt}>{formatDate(a.publishedAt)}</time>}
      <span aria-hidden>·</span>
      <span className="inline-flex items-center gap-1">
        <Clock size={13} aria-hidden /> {a.readingMinutes}{' ' + tf('site.actualites.min_de_lecture', 'min de lecture')}</span>
    </p>
  );
}

async function Kicker({ a }: { a: Card }) {
  const { t: tf } = await dict();
  return (
    <span className="text-xs font-semibold uppercase tracking-wide text-brand-ink">
      {a.type === 'guide' ? tf('site.actualites.guide', 'Guide') : (a.category?.name ?? tf('site.actualites.article', 'Article'))}
    </span>
  );
}

/** Carte d'article : image, rubrique, titre, chapô, date et temps de lecture. Toute la carte est cliquable. */
export function ArticleCard({ article: a, priority = false }: { article: Card; priority?: boolean }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[var(--radius)] border border-line bg-card transition-colors hover:border-line-strong">
      <div className="relative aspect-[16/9] bg-page">
        {a.cover && <Image src={a.cover.large} alt="" fill sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" className="object-cover" priority={priority} />}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Kicker a={a} />
          <ExampleBadge show={a.isExample} />
        </div>
        <h3 className="text-lg font-semibold leading-snug text-ink" style={{ fontFamily: 'var(--font-sans)', letterSpacing: 0 }}>
          <Link href={a.path} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {a.title}
          </Link>
        </h3>
        {a.excerpt && <p className="line-clamp-3 text-sm text-subtle">{a.excerpt}</p>}
        <div className="mt-auto pt-2">
          <Meta a={a} />
        </div>
      </div>
    </article>
  );
}

/** Article à la une : grande image à gauche (ordinateur), titre en grand. */
export async function FeaturedArticle({ article: a }: { article: Card }) {
  const { t: tf } = await dict();
  return (
    <article className="group relative grid overflow-hidden rounded-[var(--radius)] border border-line bg-card md:grid-cols-[1.25fr_1fr]">
      <div className="relative aspect-[16/9] bg-page md:aspect-auto md:min-h-80">
        {a.cover && <Image src={a.cover.large} alt="" fill sizes="(min-width: 768px) 640px, 100vw" className="object-cover" priority />}
      </div>
      <div className="flex flex-col justify-center gap-3 p-6 lg:p-8">
        <span className="inline-flex w-fit rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand-ink">{tf('site.actualites.a_la_une', 'À la une')}</span>
        <div className="flex flex-wrap items-center gap-2">
          <Kicker a={a} />
          <ExampleBadge show={a.isExample} />
        </div>
        <h2 className="text-2xl font-bold leading-tight text-ink lg:text-3xl">
          <Link href={a.path} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {a.title}
          </Link>
        </h2>
        {a.excerpt && <p className="text-subtle">{a.excerpt}</p>}
        <Meta a={a} />
      </div>
    </article>
  );
}

/** Lien compact (articles liés, barre latérale). */
export async function ArticleLink({ article: a }: { article: Card }) {
  const { t: tf } = await dict();
  return (
    <article className="group relative flex gap-3">
      <div className="relative aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-xl bg-page">
        {a.cover && <Image src={a.cover.small} alt="" fill sizes="96px" className="object-cover" />}
      </div>
      <div className="min-w-0">
        <Kicker a={a} />
        <h3 className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-ink" style={{ fontFamily: 'var(--font-sans)', letterSpacing: 0 }}>
          <Link href={a.path} className="after:absolute after:inset-0 after:content-[''] group-hover:underline">
            {a.title}
          </Link>
        </h3>
        <p className="mt-0.5 text-xs text-subtle">{a.readingMinutes}{' ' + tf('site.actualites.min', 'min')}</p>
      </div>
    </article>
  );
}
