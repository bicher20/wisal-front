import { StatutConfiance } from '@/components/ui/statut-confiance';
import { ct } from '@/lib/content/current';
import { dict } from '@/lib/content/dictionary';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { Suspense } from 'react';
import { TagChips } from '@/components/tags/tag-chips';
import { breadcrumbLd, JsonLd } from '@/lib/seo/jsonld';
import { getTagPage } from '@/lib/tags/data';
import { previewHref, TARGET_TITLES, type PublicTarget, type TagPageData } from '@/lib/tags/types';
import { Breadcrumb } from '@/components/breadcrumb';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ slug: string }> };

/** Liste filtrée de chaque rubrique pour ce tag (lien « Tout voir »). */
const LIST_HREF: Record<PublicTarget, (slug: string) => string> = {
  listing: (s) => `/career?tag=${s}`,
  course: (s) => `/academy?tag=${s}`,
  page: (s) => `/media?tag=${s}`,
  product: (s) => `/supply?tag=${s}`,
  inspiration: () => '/design',
};
const ORDER: PublicTarget[] = ['listing', 'course', 'page', 'product', 'inspiration'];

const isPage = (d: Awaited<ReturnType<typeof getTagPage>>): d is TagPageData => !!d && 'tag' in d;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { t: tMeta } = await dict();
  const { slug } = await params;
  const d = await getTagPage(slug);
  if (!isPage(d)) return { title: tMeta('site.commun.tag_introuvable', 'Tag introuvable'), robots: { index: false } };
  const description = d.tag.description ?? tMeta('site.commun.meta_description_tag', '{tag} : offres d’emploi, formations, articles et fournitures dentaires au Maroc, réunis sur Wisal.', { tag: d.tag.label });
  return {
    title: ct('site.commun.label_wisal', '{label} — Wisal', { label: d.tag.label }),
    description,
    alternates: { canonical: `/tags/${d.tag.slug}` },
    // Page indexable seulement avec au moins 3 contenus publiés (comme les pages villes)
    robots: d.indexable ? undefined : { index: false, follow: true },
  };
}

export default function TagPage(props: Props) {
  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="h-[60vh] animate-pulse rounded-[var(--radius)] bg-card" aria-busy />}>
        <Content {...props} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: Props) {
  const { t: tf } = await dict();
  const { slug } = await params;
  const d = await getTagPage(slug);
  if (d && 'redirectTo' in d) permanentRedirect(`/tags/${d.redirectTo}`);
  if (!isPage(d)) notFound();
  const groups = ORDER.filter((t) => d.groups[t]?.items.length);
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: 'Accueil', path: '/' }, { name: d.tag.label, path: `/tags/${d.tag.slug}` }])} />
      <Breadcrumb items={[{ label: d.tag.label }]} />
      <p className="mt-4 text-sm font-medium text-subtle">{d.tag.facetLabel}</p>
      <h1 className="mt-1 text-3xl font-bold text-brand-ink sm:text-4xl">{d.tag.label}</h1>
      {d.tag.description ? <p className="mt-2 max-w-2xl text-subtle">{d.tag.description}</p> : null}
      {groups.length ? (
        <div className="mt-8 flex flex-col gap-10">
          {groups.map((t) => {
            const g = d.groups[t]!;
            return (
              <section key={t} aria-labelledby={`tag-${t}`}>
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                  <h2 id={`tag-${t}`} className="text-xl font-bold text-brand-ink">
                    {TARGET_TITLES[t]}
                  </h2>
                  {g.total > g.items.length ? (
                    <Link href={LIST_HREF[t](d.tag.slug)} className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-ink underline-offset-2 hover:underline">
                      {tf('site.commun.voir_les', 'Voir les') + ' '}{g.total}
                    </Link>
                  ) : null}
                </div>
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {g.items.map((p) => (
                    <li key={p.id} className="relative flex flex-col gap-3 rounded-[var(--radius)] shadow-card bg-card p-4  transition-colors hover:shadow-raised">
                      {p.image ? <Image src={p.image} alt="" width={400} height={225} className="aspect-video w-full rounded object-cover" /> : null}
                      <h3 className="text-base font-semibold leading-snug text-brand-ink">
                        <Link href={previewHref(p)} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
                          {p.title}
                        </Link>
                      </h3>
                      {p.subtitle ? <p className="line-clamp-2 text-sm text-subtle">{p.subtitle}</p> : null}
                      <StatutConfiance statut={p.isExample && 'exemple'} className="self-start" />
                      <div className="relative z-10 mt-auto">
                        <TagChips tags={p.tags.filter((x) => x.slug !== d.tag.slug)} max={3} />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      ) : (
        <p className="mt-8 rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-10 text-center text-subtle">
          {tf('site.commun.aucun_contenu_publie_pour_l_instant', 'Aucun contenu publié pour l’instant.') + ' '}<Link href="/" className="font-semibold text-brand-ink underline underline-offset-2">{tf('site.commun.explorer_wisal', 'Explorer Wisal')}</Link>
        </p>
      )}
    </>
  );
}
