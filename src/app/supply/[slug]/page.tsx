import { dict } from '@/lib/content/dictionary';
import { Star } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import { imagesPartage } from '@/lib/seo/metadata';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import type { Product, WithContext } from 'schema-dts';
import { ProductGallery } from '@/components/equip/gallery';
import { BuyBox } from '@/components/supply/buy-box';
import { SupplyHeader } from '@/components/supply/catalog-view';
import { ReviewForm } from '@/components/supply/reviews';
import { env } from '@/lib/env';
import { formatDate } from '@/lib/format';
import { getSupplyMeta, getSupplyProduct } from '@/lib/supply/data';
import { formatMad } from '@/lib/supply/format';
import { breadcrumbLd, JsonLd } from '@/lib/seo/jsonld';
import { ExampleBadge } from '@/components/ui/example-badge';
import { withExampleRobots } from '@/lib/seo/example';
import { StatsFiche } from '@/components/stats/stats-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ slug: string }> };

/** HTML de description nettoyé par l'API (balises autorisées seulement). */
const PROSE = '[&_p]:my-3 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:ps-5 [&_ol]:list-decimal [&_ol]:ps-5 [&_li]:my-1 [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:font-bold [&_h3]:mt-4 [&_h3]:font-semibold [&_a]:text-[var(--link)] [&_a]:underline leading-relaxed text-ink/90';

const plain = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { t: tMeta } = await dict();
  const { slug } = await params;
  const p = await getSupplyProduct(slug);
  if (!p) return { title: tMeta('site.fournitures.produit_introuvable', 'Produit introuvable'), robots: { index: false } };
  const price = p.priceFromCents !== null ? `${p.multiplePrices ? tMeta('site.fournitures.meta_des', 'dès ') : ''}${formatMad(p.priceFromCents)}` : null;
  const description = [`${p.name}${p.brand ? ` (${p.brand})` : ''}`, price, tMeta('site.fournitures.meta_livraison', 'livraison partout au Maroc, paiement à la livraison')].filter(Boolean).join(' : ');
  return withExampleRobots(p.isExample, {
    title: p.name,
    description: description.slice(0, 160),
    alternates: { canonical: `/supply/${p.slug}` },
    openGraph: { title: p.name, description, images: imagesPartage(p.images[0] && { url: p.images[0].large }) },
  });
}

export default function SupplyProductPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="mx-auto h-[600px] max-w-[1280px] animate-pulse px-4 py-6" />}>
      <ProductView params={params} />
    </Suspense>
  );
}

async function ProductView({ params }: Props) {
  const { t: tf } = await dict();
  const { slug } = await params;
  const [p, meta] = await Promise.all([getSupplyProduct(slug), getSupplyMeta()]);
  if (!p) notFound();
  const url = `${env.NEXT_PUBLIC_SITE_URL}/supply/${p.slug}`;
  const jsonLd: WithContext<Product> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    url,
    description: plain(p.description).slice(0, 500) || undefined,
    image: p.images.map((x) => x.large),
    ...(p.brand ? { brand: { '@type': 'Brand', name: p.brand } } : {}),
    sku: p.variants[0]?.sku,
    ...(p.rating ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.rating.avg, reviewCount: p.rating.count } } : {}),
    ...(p.variants.length
      ? {
          offers: {
            '@type': 'AggregateOffer',
            priceCurrency: 'MAD',
            lowPrice: Math.min(...p.variants.map((v) => v.priceCents)) / 100,
            highPrice: Math.max(...p.variants.map((v) => v.priceCents)) / 100,
            offerCount: p.variants.length,
            availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            seller: { '@type': 'Organization', name: meta.seller.name },
          },
        }
      : {}),
  };
  const crumbs = [...(p.category ? [{ href: `/supply?categorie=${p.category.slug}`, label: p.category.name }] : []), { label: p.name }];

  return (
    <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <JsonLd data={breadcrumbLd([{ name: 'Accueil', path: '/' }, { name: 'Fournitures', path: '/supply' }, ...(p.category ? [{ name: p.category.name, path: `/supply?categorie=${p.category.slug}` }] : []), { name: p.name, path: `/supply/${p.slug}` }])} />
      <SupplyHeader title={p.name} crumbs={crumbs} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-10">
        <ProductGallery photos={p.images} name={p.name} />
        <section aria-label={tf('site.fournitures.commander', 'Commander')} className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <ExampleBadge show={p.isExample} className="self-start" />
          <StatsFiche rubrique="supply" categorie={p.category?.slug} exemple={p.isExample} />
          {p.brand && <p className="text-sm font-semibold uppercase tracking-wide text-subtle-2">{p.brand}</p>}
          {p.rating && (
            <a href="#avis" className="flex items-center gap-1 text-sm text-subtle hover:text-ink">
              <Star size={16} weight="fill" className="text-navy" aria-hidden /> {p.rating.avg.toFixed(1).replace('.', ',')}{' ' + tf('site.fournitures.sur_5', 'sur 5 ·') + ' '}{p.rating.count}{' ' + tf('site.fournitures.avis', 'avis')}</a>
          )}
          <div className="rounded-[var(--radius)] shadow-card bg-card p-4  sm:p-5">
            <BuyBox product={p} />
          </div>
          <p className="text-sm text-subtle">
            {tf('site.fournitures.vendu_et_expedie_par', 'Vendu et expédié par') + ' '}<strong className="text-ink">{meta.seller.name}</strong>
            {meta.shipping.freeThresholdCents ? <>{' ' + tf('site.fournitures.livraison_offerte_des', '· livraison offerte dès') + ' '}{formatMad(meta.shipping.freeThresholdCents)}</> : null}
          </p>
        </section>
      </div>

      {p.description && (
        <section aria-labelledby="desc" className="max-w-3xl">
          <h2 id="desc" className="text-xl font-bold text-brand-ink">{tf('site.fournitures.description', 'Description')}</h2>
          <div className={PROSE} dangerouslySetInnerHTML={{ __html: p.description }} />
        </section>
      )}

      <section aria-labelledby="avis-titre" id="avis" className="max-w-3xl scroll-mt-24">
        <h2 id="avis-titre" className="text-xl font-bold text-brand-ink">{tf('site.fournitures.avis_des_acheteurs', 'Avis des acheteurs')}</h2>
        <p className="mt-1 text-sm text-subtle">{tf('site.fournitures.seuls_les_clients_dont_la_commande_a_ete', 'Seuls les clients dont la commande a été livrée peuvent laisser un avis.')}</p>
        <ReviewForm slug={p.slug} />
        {p.reviews.length ? (
          <ul className="mt-4 divide-y divide-line">
            {p.reviews.map((r) => (
              <li key={r.id} className="py-4">
                <p className="flex items-center gap-0.5 text-navy" aria-label={tf('site.fournitures.rating_sur_5', '{rating} sur 5', { rating: r.rating })}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} size={16} weight={n <= r.rating ? 'fill' : 'regular'} aria-hidden />
                  ))}
                </p>
                {r.comment && <p className="mt-1 whitespace-pre-line text-ink">{r.comment}</p>}
                <p className="mt-1 text-xs text-subtle">{r.author} · {formatDate(r.createdAt)}{' ' + tf('site.fournitures.achat_verifie', '· Achat vérifié')}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-subtle">{tf('site.fournitures.pas_encore_d_avis_sur_ce_produit', 'Pas encore d’avis sur ce produit.')}</p>
        )}
      </section>
    </div>
  );
}
