import { msg } from '@/lib/content/shared';
import { dict } from '@/lib/content/dictionary';
import { Clock } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import { imagesPartage } from '@/lib/seo/metadata';
import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { RelatedBlock } from '@/components/tags/related-block';
import { TagChips } from '@/components/tags/tag-chips';
import { notFound } from 'next/navigation';
import type { Article as SchemaArticle, BreadcrumbList, FAQPage, NewsArticle, WithContext } from 'schema-dts';
import { env } from '@/lib/env';
import { formatDate } from '@/lib/format';
import { getArticle } from '@/lib/media/data';
import type { Article, MediaType } from '@/lib/media/types';
import { ArticleBody } from './article-body';
import { ArticleLink } from './article-card';
import { NewsletterBox } from './newsletter-box';
import { ShareButtons } from './share-buttons';
import { ExampleBadge } from '@/components/ui/example-badge';
import { Breadcrumb } from '@/components/breadcrumb';
import { withExampleRobots } from '@/lib/seo/example';
import { StatsFiche } from '@/components/stats/stats-page';

const strip = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const jsonLd = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c');

export async function articleMetadata(type: MediaType, slug: string): Promise<Metadata> {
  const a = await getArticle(type, slug);
  if (!a) return { title: (await dict()).t('site.actualites.article_introuvable', 'Article introuvable'), robots: { index: false } };
  const description = a.seo.description ?? a.excerpt ?? undefined;
  return withExampleRobots(a.isExample, {
    title: a.seo.title ?? a.title,
    description,
    alternates: { canonical: a.seo.canonical ?? a.path },
    robots: a.seo.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: 'article',
      title: a.seo.title ?? a.title,
      description,
      publishedTime: a.publishedAt ?? undefined,
      modifiedTime: a.updatedAt,
      section: a.category?.name,
      tags: a.tags,
      images: imagesPartage(a.cover && { url: a.cover.large }),
    },
  });
}

function structuredData(a: Article) {
  const site = env.NEXT_PUBLIC_SITE_URL;
  const url = `${site}${a.path}`;
  const base = {
    headline: a.title.slice(0, 110),
    description: a.excerpt ?? undefined,
    image: a.cover ? [a.cover.large] : undefined,
    datePublished: a.publishedAt ?? undefined,
    dateModified: a.updatedAt,
    author: a.author.name === 'Rédaction Wisal' ? { '@type': 'Organization' as const, name: 'Rédaction Wisal', url: `${site}/media` } : { '@type': 'Person' as const, name: a.author.name },
    publisher: { '@type': 'Organization' as const, name: 'Wisal.ma', url: site, logo: { '@type': 'ImageObject' as const, url: `${site}/apple-icon.png` } },
    mainEntityOfPage: url,
    articleSection: a.category?.name,
    keywords: a.tags.length ? a.tags.join(', ') : undefined,
    inLanguage: 'fr-MA',
    citation: a.sources.length ? a.sources.map((s) => s.url) : undefined,
  };
  const article: WithContext<NewsArticle> | WithContext<SchemaArticle> = a.type === 'guide' ? { '@context': 'https://schema.org', '@type': 'Article', ...base } : { '@context': 'https://schema.org', '@type': 'NewsArticle', ...base };
  // rien-en-dur: fil d'Ariane des données structurées (JSON-LD), non affiché
  const trail: [string, string][] = [
    ['Accueil', site],
    ['Actualités', `${site}/media`],
    ...(a.type === 'guide' ? ([['Guides', `${site}/media/guides`]] as [string, string][]) : []),
    ...(a.category ? ([[a.category.name, `${site}/media/categorie/${a.category.slug}`]] as [string, string][]) : []),
    [a.title, url],
  ];
  const crumbs: WithContext<BreadcrumbList> = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
  };
  const faq: WithContext<FAQPage> | null = a.faq.length
    ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: a.faq.map((q) => ({ '@type': 'Question', name: q.question, acceptedAnswer: { '@type': 'Answer', text: strip(q.answer) } })) }
    : null;
  return [article, crumbs, ...(faq ? [faq] : [])];
}

/** Page de lecture d'un article ou d'un guide des actualités Wisal. */
export async function ArticlePage({ type, slug }: { type: MediaType; slug: string }) {
  const { t: tf } = await dict();
  const a = await getArticle(type, slug);
  if (!a) notFound();
  const url = `${env.NEXT_PUBLIC_SITE_URL}${a.path}`;
  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      {structuredData(a).map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(d) }} />
      ))}
      <Breadcrumb className="mb-6 text-sm text-subtle-2" items={[{ rubric: 'media', href: '/media' }, ...(a.type === 'guide' ? [{ t: ['ariane.guides', 'Guides'] as [string, string], href: '/media/guides' }] : []), ...(a.category ? [{ label: a.category.name, href: `/media/categorie/${a.category.slug}` }] : [])]} />

      <article>
        <header className="max-w-[68ch]">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-ink">{a.type === 'guide' ? tf('site.actualites.guide_pratique', 'Guide pratique') : (a.category?.name ?? tf('site.actualites.article', 'Article'))}</p>
          <ExampleBadge show={a.isExample} className="self-start" />
          <StatsFiche rubrique="media" categorie={a.category?.slug} type={a.type} exemple={a.isExample} />
          <h1 className="mt-2 text-3xl font-bold leading-tight text-brand-ink sm:text-4xl">{a.title}</h1>
          {a.excerpt && <p className="mt-4 text-lg text-subtle">{a.excerpt}</p>}
          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-subtle">
            <span className="font-medium text-ink">{a.author.name}</span>
            {a.publishedAt && (
              <>
                <span aria-hidden>·</span>
                <time dateTime={a.publishedAt}>{formatDate(a.publishedAt)}</time>
              </>
            )}
            <span aria-hidden>·</span>
            <span className="inline-flex items-center gap-1">
              <Clock size={15} aria-hidden /> {a.readingMinutes}{' ' + tf('site.actualites.min_de_lecture', 'min de lecture')}</span>
          </div>
        </header>

        {a.cover && (
          <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-[var(--radius)] bg-page lg:aspect-[21/9]">
            <Image src={a.cover.large} alt="" fill sizes="(min-width: 1200px) 1150px, 100vw" className="object-cover" priority />
          </div>
        )}

        <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            <ArticleBody blocks={a.blocks} />

            {a.sources.length > 0 && (
              <section aria-labelledby="sources" className="mt-10 max-w-[68ch] border-t border-line pt-6">
                <h2 id="sources" className="text-base font-bold text-brand-ink">{tf('site.actualites.sources', 'Sources')}</h2>
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-subtle">
                  {a.sources.map((s) => (
                    <li key={s.url}>
                      <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-brand-ink underline underline-offset-2">{s.label}</a>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {a.tagItems?.length ? (
              <div className="mt-8 max-w-[68ch]">
                <TagChips tags={a.tagItems} hrefFor={(t) => `/tags/${t}`} label={tf('site.actualites.sujets', 'Sujets')} />
              </div>
            ) : a.tags.length > 0 ? (
              <ul aria-label={tf('site.actualites.mots_cles', 'Mots-clés')} className="mt-8 flex max-w-[68ch] flex-wrap gap-2">
                {a.tags.map((t) => (
                  <li key={t}>
                    <Link href={`/media?tag=${encodeURIComponent(t)}`} className="inline-flex rounded-full bg-page px-3 py-1 text-sm text-subtle hover:text-ink">#{t}</Link>
                  </li>
                ))}
              </ul>
            ) : null}

            <div className="mt-8 max-w-[68ch] border-t border-line pt-6">
              <ShareButtons url={url} title={a.title} />
            </div>
          </div>

          <aside className="flex flex-col gap-6 lg:sticky lg:top-24 lg:self-start">
            {a.related.length > 0 && (
              <section aria-labelledby="related">
                <h2 id="related" className="mb-4 text-lg font-bold text-brand-ink">{tf('site.actualites.a_lire_aussi', 'À lire aussi')}</h2>
                <div className="flex flex-col gap-4">
                  {a.related.map((r) => (
                    <ArticleLink key={r.path} article={r} />
                  ))}
                </div>
              </section>
            )}
            {a.id && a.tagItems?.length ? (
              <Suspense fallback={null}>
                <RelatedBlock target="page" id={a.id} want={['product', 'course', 'listing']} />
              </Suspense>
            ) : null}
            <NewsletterBox source={`media:${a.slug}`.slice(0, 100)} />
          </aside>
        </div>
      </article>
    </div>
  );
}
