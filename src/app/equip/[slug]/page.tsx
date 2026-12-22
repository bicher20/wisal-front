import { ArrowsClockwise, Certificate, GraduationCap, SealCheck, ShieldCheck, Truck, Wrench, CurrencyCircleDollar } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import type { Product, WithContext } from 'schema-dts';
import { CompareButton } from '@/components/equip/compare-button';
import { ProductGallery } from '@/components/equip/gallery';
import { ProductCard } from '@/components/equip/product-card';
import { PriceTag } from '@/components/equip/price-tag';
import { QuoteForm } from '@/components/equip/quote-form';
import { env } from '@/lib/env';
import { getEquipProduct } from '@/lib/equip/data';
import { CONDITION_LABEL, equipPrice, SERVICE_LABEL } from '@/lib/equip/labels';
import { breadcrumbLd, JsonLd } from '@/lib/seo/jsonld';
import { ExampleBadge } from '@/components/ui/example-badge';
import { dict } from '@/lib/content/dictionary';
import { getRubrics } from '@/lib/content/rubrics';
import { withExampleRobots } from '@/lib/seo/example';
import { StatsFiche } from '@/components/stats/stats-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ slug: string }> };

const SERVICE_ICON: Record<string, typeof Truck> = { installation: Truck, training: GraduationCap, maintenance: Wrench, extended_warranty: Certificate, financing: CurrencyCircleDollar };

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
    openGraph: { title: p.name, description, images: p.photos[0] ? [{ url: p.photos[0].large }] : undefined },
  });
}

export default function ProductPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="mx-auto h-[600px] max-w-[1200px] animate-pulse px-4 py-6" />}>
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
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8">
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

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <ProductGallery photos={p.photos} name={p.name} />
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-page px-2.5 py-1 text-xs font-semibold text-ink">{CONDITION_LABEL[p.condition]}</span>
            {p.verifiedByWisal && (
              <span className="inline-flex items-center gap-1 rounded-full bg-ok-soft px-2.5 py-1 text-xs font-semibold text-ok">
                <SealCheck size={14} weight="fill" aria-hidden />{' ' + tf('site.equipement.verifie_par_wisal', 'Vérifié par Wisal')}</span>
            )}
            {p.sellerType === 'practitioner' && <span className="text-xs text-subtle">{tf('site.equipement.vendu_par_un_praticien', 'Vendu par un praticien')}</span>}
          </div>
          <div>
            {p.brand && <p className="text-sm font-semibold uppercase tracking-wide text-subtle-2">{p.brand}{p.model ? ` · ${p.model}` : ''}</p>}
            <ExampleBadge show={p.isExample} className="self-start" />
            <StatsFiche rubrique="equip" categorie={p.breadcrumb.at(-1)?.slug} exemple={p.isExample} />
            <h1 className="mt-1 text-2xl font-bold leading-tight text-brand-ink sm:text-3xl">{p.name}</h1>
          </div>
          <PriceTag priceMode={p.priceMode} price={p.price} size="lg" />
          {p.priceMode !== 'quote' && p.sellerType === 'wisal' && <p className="-mt-2 text-xs text-subtle">{tf('site.equipement.prix_indicatif_hors_installation_le', 'Prix indicatif hors installation ; le devis précise livraison et options.')}</p>}
          <div className="flex flex-wrap gap-2">
            {leaf && <CompareButton item={{ id: p.id, slug: p.slug, name: p.name, photo: p.photo, category: leaf }} />}
          </div>
          {(p.services.length > 0 || p.warrantyMonths) && (
            <ul className="grid gap-2 sm:grid-cols-2">
              {p.warrantyMonths ? (
                <li className="flex items-center gap-2 text-sm text-ink">
                  <ShieldCheck size={20} className="text-ok" aria-hidden />{' ' + tf('site.equipement.garantie', 'Garantie') + ' '}{p.warrantyMonths}{' ' + tf('site.equipement.mois', 'mois')}</li>
              ) : null}
              {p.services.map((s) => {
                const Icon = SERVICE_ICON[s] ?? ArrowsClockwise;
                return (
                  <li key={s} className="flex items-center gap-2 text-sm text-ink">
                    <Icon size={20} className="text-brand" aria-hidden /> {SERVICE_LABEL[s] ?? s}
                  </li>
                );
              })}
            </ul>
          )}
          <div id="devis" className="scroll-mt-20 rounded-[var(--radius)] shadow-card bg-card p-5 ">
            <QuoteForm productIds={[p.id]} productName={p.name} />
          </div>
        </div>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {specs.length > 0 && (
          <section aria-labelledby="carac">
            <h2 id="carac" className="text-xl font-bold text-brand-ink">{tf('site.equipement.caracteristiques', 'Caractéristiques')}</h2>
            <table className="mt-3 w-full overflow-hidden rounded-[var(--radius)] shadow-card bg-card text-sm">
              <tbody>
                {specs.map(([k, v]) => (
                  <tr key={k} className="border-b border-line last:border-0">
                    <th scope="row" className="w-2/5 px-4 py-3 text-left font-medium text-subtle">{k}</th>
                    <td className="px-4 py-3 font-semibold text-ink">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
        {p.description && (
          <section aria-labelledby="desc">
            <h2 id="desc" className="text-xl font-bold text-brand-ink">{tf('site.equipement.description', 'Description')}</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-ink/90">{p.description}</p>
          </section>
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
