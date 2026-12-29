import type { Metadata } from 'next';
import { imagesPartage } from '@/lib/seo/metadata';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import type { Product, WithContext } from 'schema-dts';
import { AjouterAuProjet } from '@/components/cabinet/ajouter-au-projet';
import { CompareButton } from '@/components/equip/compare-button';
import { ProductGallery } from '@/components/equip/gallery';
import { ProductCard } from '@/components/equip/product-card';
import { PriceTag } from '@/components/equip/price-tag';
import { QuoteStart } from '@/components/equip/quote-form';
import { env } from '@/lib/env';
import { getEquipProduct } from '@/lib/equip/data';
import { CONDITION_LABEL, equipPrice, SERVICE_LABEL } from '@/lib/equip/labels';
import { breadcrumbLd, JsonLd } from '@/lib/seo/jsonld';
import { ExampleBadge } from '@/components/ui/example-badge';
import { StatutConfiance } from '@/components/ui/statut-confiance';
import { dict } from '@/lib/content/dictionary';
import { getRubrics } from '@/lib/content/rubrics';
import { withExampleRobots } from '@/lib/seo/example';
import { StatsFiche } from '@/components/stats/stats-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { t: tMeta } = await dict();
  const { slug } = await params;
  const p = await getEquipProduct(slug);
  if (!p) return { title: tMeta('site.equipement.produit_introuvable', 'Produit introuvable'), robots: { index: false } };
  const description = tMeta('site.equipement.meta_description', '{produit} : {etat}, {prix}. Devis, installation et formation par Wisal.', { produit: `${p.name}${p.brand ? ` (${p.brand})` : ''}`, etat: CONDITION_LABEL[p.condition].toLowerCase(), prix: equipPrice(p.priceMode, p.price).toLowerCase() });
  return withExampleRobots(p.isExample, {
    title: p.name,
    description,
    alternates: { canonical: `/equip/${p.slug}` },
    openGraph: { title: p.name, description, images: imagesPartage(p.photos[0] && { url: p.photos[0].large }) },
  });
}

export default function ProductPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="mx-auto h-[600px] max-w-[1280px] animate-pulse px-4 py-6" />}>
      <ProductView params={params} />
    </Suspense>
  );
}

async function ProductView({ params }: Props) {
  const { t: tf } = await dict();
  const { slug } = await params;
  const [p, { t }, rubrics] = await Promise.all([getEquipProduct(slug), dict(), getRubrics()]);
  if (!p) notFound();
  const leaf = p.breadcrumb.at(-1);
  const specs = Object.entries(p.specs);
  // Quatre caractéristiques en tête, dans l'ordre de la fiche ; le tableau complet seulement s'il en dit plus
  const keySpecs = specs.slice(0, 4);
  const allSpecs = specs.length > keySpecs.length;
  const practitioner = p.sellerType === 'practitioner';
  // Conditions connues seulement : une garantie ou un service absent n'est pas affiché
  const terms = [
    [tf('site.equipement.vendeur', 'Vendeur'), practitioner ? tf('site.equipement.vendeur_praticien', 'Un praticien, via Wisal') : tf('site.equipement.vendeur_wisal', 'Wisal')],
    [tf('site.equipement.garantie', 'Garantie'), p.warrantyMonths ? `${p.warrantyMonths} ${tf('site.equipement.mois', 'mois')}` : null],
    [tf('site.equipement.services_proposes', 'Services proposés'), p.services.map((x) => SERVICE_LABEL[x] ?? x).join(', ')],
    [tf('site.equipement.disponibilite_livraison', 'Disponibilité et livraison'), practitioner ? tf('site.equipement.a_confirmer_vendeur', 'À confirmer avec le vendeur') : tf('site.equipement.a_confirmer_devis', 'À confirmer dans le devis')],
  ].filter((x): x is [string, string] => !!x[1]);
  const jsonLd: WithContext<Product> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    url: `${env.NEXT_PUBLIC_SITE_URL}/equip/${p.slug}`,
    description: p.description.slice(0, 500),
    image: p.photos.map((x) => x.large),
    ...(p.brand ? { brand: { '@type': 'Brand', name: p.brand } } : {}),
    ...(p.model ? { model: p.model } : {}),
    itemCondition: p.condition === 'new' ? 'https://schema.org/NewCondition' : p.condition === 'refurbished' ? 'https://schema.org/RefurbishedCondition' : 'https://schema.org/UsedCondition',
    ...(p.price !== null && p.priceMode !== 'quote' ? { offers: { '@type': 'Offer', price: p.price, priceCurrency: 'MAD', availability: 'https://schema.org/InStock', url: `${env.NEXT_PUBLIC_SITE_URL}/equip/${p.slug}` } } : {}),
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Prix sur devis : pas de balisage Product (Google exige offers, review ou aggregateRating) ; le fil d'Ariane reste */}
      {jsonLd.offers && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />}
      <JsonLd data={breadcrumbLd([{ name: 'Accueil', path: '/' }, { name: 'Équipement', path: '/equip' }, ...p.breadcrumb.map((c) => ({ name: c.name, path: `/equip?category=${c.slug}` })), { name: p.name, path: `/equip/${p.slug}` }])} />
      <nav aria-label={tf('site.equipement.fil_d_ariane', 'Fil d’Ariane')} className="mb-4 flex flex-wrap gap-x-1 text-sm text-subtle-2">
        <Link href="/" className="hover:text-ink">{t('menu.breadcrumb_home', 'Accueil')}</Link> <span aria-hidden>/</span>
        <Link href={p.sellerType === 'practitioner' ? '/equip/occasion' : '/equip'} className="hover:text-ink">{p.sellerType === 'practitioner' ? t('ariane.occasion', 'Occasion vérifiée') : (rubrics.find((r) => r.key === 'equip')?.label ?? tf('site.equipement.equipement', 'Équipement'))}</Link>
        {p.breadcrumb.map((c) => (
          <span key={c.slug} className="contents">
            <span aria-hidden>/</span>
            <Link href={`/equip?category=${c.slug}`} className="hover:text-ink">{c.name}</Link>
          </span>
        ))}
      </nav>

      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:grid-rows-[auto_1fr]">
        <ProductGallery photos={p.photos} name={p.name} />

        <div className="lg:row-span-2">
          <div className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-24">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-page px-2.5 py-1 text-xs font-semibold text-ink">{CONDITION_LABEL[p.condition]}</span>
                <StatutConfiance statut={p.verifiedByWisal && 'occasion'} />
                <ExampleBadge show={p.isExample} />
              </div>
              <StatsFiche rubrique="equip" categorie={p.breadcrumb.at(-1)?.slug} exemple={p.isExample} />
              <h1 className="mt-3 text-2xl font-bold leading-tight text-brand-ink sm:text-[2rem]">{p.name}</h1>
              {p.brand && <p className="mt-1.5 text-[0.9375rem] text-subtle">{p.brand}{p.model ? ` · ${p.model}` : ''}</p>}
            </div>
            <div>
              <PriceTag priceMode={p.priceMode} price={p.price} size="lg" />
              {p.priceMode !== 'quote' && p.sellerType === 'wisal' && <p className="mt-1.5 text-sm text-subtle">{tf('site.equipement.prix_indicatif_hors_installation_le', 'Prix indicatif hors installation ; le devis précise livraison et options.')}</p>}
            </div>

            {keySpecs.length > 0 && (
              <dl className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-[1.25rem] bg-page p-5">
                {keySpecs.map(([k, v]) => (
                  <div key={k} className={keySpecs.length === 1 ? 'col-span-2' : 'min-w-0'}>
                    <dt className="text-sm text-subtle">{k}</dt>
                    <dd className="mt-0.5 font-semibold text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            )}

            <dl className="flex flex-col divide-y divide-line text-[0.9375rem]">
              {terms.map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-6 py-2.5 first:pt-0 last:pb-0">
                  <dt className="shrink-0 text-subtle">{k}</dt>
                  <dd className="text-right font-medium text-ink">{v}</dd>
                </div>
              ))}
            </dl>

            <div id="devis" className="scroll-mt-20 rounded-[var(--radius)] bg-card p-5 shadow-card">
              <QuoteStart productIds={[p.id]} productName={p.name} />
            </div>
            <div className="flex flex-wrap gap-2">
              {leaf && <CompareButton item={{ id: p.id, slug: p.slug, name: p.name, photo: p.photo, category: leaf }} />}
              <AjouterAuProjet kind="product" refId={p.id} />
            </div>
          </div>
        </div>

        {(p.description || allSpecs) && (
          <div className="flex min-w-0 flex-col gap-10">
            {p.description && (
              <section aria-labelledby="desc">
                <h2 id="desc" className="text-xl font-bold text-brand-ink">{tf('site.equipement.description', 'Description')}</h2>
                <p className="mt-3 max-w-[68ch] whitespace-pre-line text-[1.0625rem] leading-relaxed text-ink">{p.description}</p>
              </section>
            )}
            {allSpecs && (
              <section aria-labelledby="carac">
                <h2 id="carac" className="text-xl font-bold text-brand-ink">{tf('site.equipement.caracteristiques', 'Caractéristiques')}</h2>
                <table className="mt-3 w-full text-[0.9375rem]">
                  <tbody>
                    {specs.map(([k, v]) => (
                      <tr key={k} className="border-t border-line">
                        <th scope="row" className="w-2/5 py-3 pe-4 text-left align-top font-normal text-subtle">{k}</th>
                        <td className="py-3 font-medium text-ink">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
          </div>
        )}
      </div>

      {p.related.length > 0 && (
        <section className="mt-12" aria-labelledby="similaires">
          <h2 id="similaires" className="mb-4 text-xl font-bold text-brand-ink">{tf('site.equipement.produits_similaires', 'Produits similaires')}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {p.related.map((r) => (
              <li key={r.id}>
                <ProductCard product={r} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
