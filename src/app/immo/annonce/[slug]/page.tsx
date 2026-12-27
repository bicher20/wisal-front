import { ct } from '@/lib/content/current';
import { dict } from '@/lib/content/dictionary';
import { CheckCircle, MapPin, Ruler, ShieldCheck, X } from '@phosphor-icons/react/dist/ssr';
import { AreaMap } from '@/components/maps';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import type { RealEstateListing, WithContext } from 'schema-dts';
import { ContactPanel, FavoriteButton } from '@/components/immo/contact-panel';
import { Gallery } from '@/components/immo/gallery';
import { MobileContactBar } from '@/components/immo/mobile-contact-bar';
import { ReportButton } from '@/components/immo/report-button';
import { env } from '@/lib/env';
import { formatDate, formatPrice } from '@/lib/format';
import { DETAIL_LABELS, getImmoListing, getImmoMeta } from '@/lib/immo/data';
import { breadcrumbLd, JsonLd } from '@/lib/seo/jsonld';
import { citySlug } from '@/lib/seo/site';
import { ExampleBadge } from '@/components/ui/example-badge';
import { StatutConfiance } from '@/components/ui/statut-confiance';
import { AjouterAuProjet } from '@/components/cabinet/ajouter-au-projet';
import { Breadcrumb } from '@/components/breadcrumb';
import { EtapesSuivantes } from '@/components/projet/etapes-suivantes';
import { withExampleRobots } from '@/lib/seo/example';
import { StatsFiche } from '@/components/stats/stats-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { t: tMeta } = await dict();
  const { slug } = await params;
  const l = await getImmoListing(slug);
  if (!l) return { title: tMeta('site.immo.annonce_introuvable', 'Annonce introuvable'), robots: { index: false } };
  const description = tMeta('site.immo.meta_description', '{titre} à {lieu}. {prix}{surface}. Annonce immobilière Wisal pour dentistes.', { titre: l.title, lieu: `${l.district ? `${l.district}, ` : ''}${l.city}`, prix: formatPrice(l.price, l.priceUnit), surface: l.surfaceM2 ? `, ${l.surfaceM2} m²` : '' });
  return withExampleRobots(l.isExample, {
    title: `${l.title} — ${l.city}`,
    description,
    alternates: { canonical: `/immo/annonce/${l.slug}` },
    openGraph: { title: l.title, description, type: 'website', images: l.photos[0] ? [{ url: l.photos[0].large, width: l.photos[0].width, height: l.photos[0].height }] : undefined },
  });
}

export default function ListingPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="mx-auto h-[600px] max-w-[1200px] animate-pulse px-4 py-6" />}>
      <Listing params={params} />
    </Suspense>
  );
}

function fmt(v: unknown): string | null {
  if (v === true) return ct('site.immo.oui', 'Oui');
  if (v === false) return ct('site.immo.non', 'Non');
  if (typeof v === 'number') return new Intl.NumberFormat('fr-FR').format(v);
  if (typeof v === 'string' && v) return /^\d{4}-\d{2}-\d{2}/.test(v) ? formatDate(v) : v;
  if (Array.isArray(v) && v.length) return v.join(', ');
  return null;
}

async function Listing({ params }: Props) {
  const { t: tf } = await dict();
  const { slug } = await params;
  const [l, meta] = await Promise.all([getImmoListing(slug), getImmoMeta()]);
  if (!l) notFound();
  const facts = Object.entries(DETAIL_LABELS)
    .map(([k, label]) => [label, k === 'floor' && l.details[k] === 0 ? tf('site.immo.rez_de_chaussee', 'Rez-de-chaussée') : fmt(l.details[k])] as const)
    .filter((x): x is readonly [string, string] => x[1] !== null);
  const url = `${env.NEXT_PUBLIC_SITE_URL}/immo/annonce/${l.slug}`;
  const jsonLd: WithContext<RealEstateListing> = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: l.title,
    url,
    description: l.description.slice(0, 500),
    image: l.photos.map((p) => p.large),
    ...(l.publishedAt ? { datePosted: l.publishedAt } : {}),
    contentLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: l.city, ...(l.district ? { addressRegion: l.district } : {}), addressCountry: 'MA' } },
    ...(l.price !== null ? { offers: { '@type': 'Offer', price: l.price, priceCurrency: 'MAD', availability: 'https://schema.org/InStock' } } : {}),
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <JsonLd data={breadcrumbLd([{ name: 'Accueil', path: '/' }, { name: 'Immobilier', path: '/immo' }, { name: l.city, path: `/immo/ville/${citySlug(l.city)}` }, { name: l.title, path: `/immo/annonce/${l.slug}` }])} />
      <Breadcrumb className="mb-4 text-sm text-subtle-2" items={[{ rubric: 'immo', href: '/immo' }, { label: l.city, href: `/immo/ville/${citySlug(l.city)}` }]} />

      <Gallery photos={l.photos} title={l.title} />

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <article className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-brand-ink">{meta.transactions[l.transaction] ?? l.transaction}</span>
            <span className="text-xs text-subtle-2">·</span>
            <span className="text-xs font-medium text-subtle">{meta.categories[l.category] ?? l.category}</span>
            <StatutConfiance statut={l.verified && 'annonceur'} />
            <ExampleBadge show={l.isExample} />
          </div>
          <StatsFiche rubrique="immo" categorie={l.category} ville={l.city} type={l.transaction} aLaUne={l.featured} exemple={l.isExample} />
          <h1 className="mt-2 text-2xl font-bold leading-tight text-brand-ink sm:text-3xl">{l.title}</h1>
          <p className="mt-2 flex items-center gap-1 text-subtle">
            <MapPin size={18} aria-hidden /> {l.district ? `${l.district}, ` : ''}{l.city} <span className="text-subtle-2">{tf('site.immo.position_approximative', '— position approximative')}</span>
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-y border-line py-4">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <p className="whitespace-nowrap font-display text-[1.625rem] font-bold text-ink sm:text-3xl">{formatPrice(l.price, l.priceUnit)}</p>
              {l.surfaceM2 && <p className="flex items-center gap-1 whitespace-nowrap text-subtle"><Ruler size={18} aria-hidden /> {l.surfaceM2} m²</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <FavoriteButton listingId={l.id} slug={l.slug} />
              <AjouterAuProjet kind="listing" refId={l.id} />
            </div>
          </div>

          <section className="mt-6" aria-labelledby="desc">
            <h2 id="desc" className="text-xl font-bold text-brand-ink">{tf('site.immo.description', 'Description')}</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-ink/90">{l.description}</p>
          </section>

          {facts.length > 0 && (
            <section className="mt-8" aria-labelledby="carac">
              <h2 id="carac" className="text-xl font-bold text-brand-ink">{tf('site.immo.caracteristiques', 'Caractéristiques')}</h2>
              <dl className="mt-3 grid gap-x-8 sm:grid-cols-2">
                {facts.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-line py-3 text-sm">
                    <dt className="text-subtle">{k}</dt>
                    <dd className="flex items-center gap-1 text-right font-semibold text-ink">
                      {v === 'Non' ? <X size={14} aria-hidden /> : v === 'Oui' ? <CheckCircle size={14} className="text-ok" aria-hidden /> : null}
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {l.lat !== null && l.lng !== null && (
            <section className="mt-8" aria-labelledby="situation">
              <h2 id="situation" className="text-xl font-bold text-brand-ink">{tf('site.immo.situation', 'Situation')}</h2>
              <p className="mt-1 text-sm text-subtle">{tf('site.immo.zone_approximative_environ_600_m_l', 'Zone approximative (environ 600 m) : l’adresse exacte est communiquée après contact.')}</p>
              <div className="mt-3 h-64 overflow-hidden rounded-[var(--radius)] border border-line sm:h-72" data-testid="area-map">
                <AreaMap center={{ lat: l.lat, lng: l.lng }} label={tf('site.immo.zone_approximative_du_bien_a_city', 'Zone approximative du bien à {city}', { city: l.city })} />
              </div>
            </section>
          )}

          <EtapesSuivantes
            contexte={{ source: 'immo', id: l.id, transaction: l.transaction, category: l.category, categoryLabel: meta.categories[l.category] ?? '', city: l.city, price: l.price, priceUnit: l.priceUnit, surfaceM2: l.surfaceM2 }}
          />

          <div className="mt-8 flex flex-wrap items-center justify-between gap-2 text-sm text-subtle-2">
            <span>
              {l.publisher ? tf('site.immo.publie_par_publisher', 'Publié par {publisher}', { publisher: l.publisher }) : tf('site.immo.publie_par_un_particulier', 'Publié par un particulier')}
              {l.publishedAt ? ` · ${formatDate(l.publishedAt)}` : ''}
            </span>
            <ReportButton listingId={l.id} />
          </div>
        </article>

        <aside id="contact" className="scroll-mt-20 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[var(--radius)] shadow-card bg-card p-5 ">
            <ContactPanel listingId={l.id} slug={l.slug} title={l.title} contactMode={l.contactMode} />
          </div>
          <p className="mt-3 flex items-start gap-2 px-1 text-xs text-subtle">
            <ShieldCheck size={16} className="mt-px shrink-0 text-ok" aria-hidden />
            {tf('site.immo.ne_versez_jamais_d_argent_avant_d_avoir', 'Ne versez jamais d’argent avant d’avoir visité le local et vérifié les documents.')}</p>
        </aside>
      </div>
      <MobileContactBar price={formatPrice(l.price, l.priceUnit)} targetId="contact" />
    </div>
  );
}
