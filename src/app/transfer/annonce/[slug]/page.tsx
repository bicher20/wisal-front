import { Calendar, Chair, ChartBar, Clock, LockKey, MapPin, Users } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { TransferMobileCta } from '@/components/transfer/mobile-cta';
import { RequestPanel } from '@/components/transfer/request-panel';
import { formatDate, formatPrice } from '@/lib/format';
import type { BreadcrumbList, WithContext } from 'schema-dts';
import { env } from '@/lib/env';
import { getNda, getTransferListing, getTransferMeta } from '@/lib/transfer/data';
import { PATIENTS, PREMISES, REASON, TIMELINE } from '@/lib/transfer/labels';
import { clip } from '@/lib/seo/metadata';
import { citySlug } from '@/lib/seo/site';
import { ExampleBadge } from '@/components/ui/example-badge';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const l = await getTransferListing(slug);
  if (!l) return { title: 'Annonce introuvable', robots: { index: false } };
  // 70 à 160 caractères : la phrase fixe est gardée entière, le titre de l'annonce est raccourci si besoin
  const tail = ` — ${l.city}. Annonce anonyme Wisal : dossier complet sur engagement de confidentialité.`;
  const description = `${clip(l.title, Math.max(40, 160 - tail.length))}${tail}`;
  return {
    title: `${l.title} — ${l.city}`,
    description,
    alternates: { canonical: `/transfer/annonce/${l.slug}` },
    openGraph: { title: l.title, description, type: 'website' },
  };
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<div className="mx-auto h-[600px] max-w-[1200px] animate-pulse px-4 py-6" />}>
      <Teaser params={params} />
    </Suspense>
  );
}

async function Teaser({ params }: Props) {
  const { slug } = await params;
  const [l, meta, nda] = await Promise.all([getTransferListing(slug), getTransferMeta(), getNda()]);
  if (!l) notFound();
  const d = l.details ?? {};
  const wanted = l.transaction === 'wanted';
  const price = wanted ? (d.budgetMax ? `Budget ${formatPrice(d.budgetMax)}` : 'Budget communiqué sur demande') : l.price === null ? 'Prix communiqué sur dossier' : formatPrice(l.price, l.priceUnit);
  const figures = [
    { icon: ChartBar, label: 'Chiffre d’affaires annuel', value: d.revenueRange ? meta.revenueRanges[d.revenueRange] : null },
    { icon: Chair, label: 'Fauteuils', value: d.chairs?.toString() },
    { icon: Users, label: 'Équipe', value: d.staffCount !== undefined ? `${d.staffCount} personne${d.staffCount > 1 ? 's' : ''}` : null },
    { icon: Calendar, label: 'Ancienneté', value: d.yearsActive !== undefined ? `${d.yearsActive} ans` : null },
    { icon: Users, label: 'Patients actifs', value: d.activePatientsRange ? PATIENTS[d.activePatientsRange] : null },
    { icon: Clock, label: 'Disponibilité', value: d.timeline ? TIMELINE[d.timeline] : null },
  ].filter((f) => f.value);
  const more = [
    ['Locaux', d.premises ? PREMISES[d.premises] : null],
    ['Motif de la cession', d.reason ? REASON[d.reason] : null],
    ['Accompagnement du cédant', d.accompanimentMonths ? `${d.accompanimentMonths} mois` : null],
    ['Résultat', d.profitRange ? meta.revenueRanges[d.profitRange] : null],
    ['Équipement', d.equipmentSummary ?? null],
  ].filter((x): x is [string, string] => !!x[1]);

  const site = env.NEXT_PUBLIC_SITE_URL;
  const crumbs: WithContext<BreadcrumbList> = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Accueil', item: `${site}/` },
      { '@type': 'ListItem', position: 2, name: 'Cession de cabinets', item: `${site}/transfer` },
      { '@type': 'ListItem', position: 3, name: l.title, item: `${site}/transfer/annonce/${l.slug}` },
    ],
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs).replace(/</g, '\\u003c') }} />
      <nav aria-label="Fil d’Ariane" className="mb-4 text-sm text-subtle-2">
        <Link href="/" className="hover:text-ink">Accueil</Link> <span aria-hidden>/</span>{' '}
        <Link href="/transfer" className="hover:text-ink">Cession de cabinets</Link> <span aria-hidden>/</span>{' '}
        <Link href={`/transfer/ville/${citySlug(l.city)}`} className="hover:text-ink">{l.city}</Link>
      </nav>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <article className="min-w-0">
          {l.photos[0] && (
            <div className="relative mb-6 aspect-[16/8] overflow-hidden rounded-[var(--radius)] bg-page">
              <Image src={l.photos[0].large} alt="Photo d’illustration du cabinet" fill sizes="(min-width: 1024px) 760px, 100vw" className="object-cover" priority />
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-brand-ink">{meta.transactions[l.transaction] ?? l.transaction}</span>
            <span className="text-xs text-subtle-2">·</span>
            <span className="text-xs font-medium text-subtle">{meta.practiceTypes[l.category] ?? l.category}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-page px-2 py-0.5 text-xs font-semibold text-subtle">
              <LockKey size={13} weight="bold" aria-hidden /> Annonce confidentielle
            </span>
          </div>
          <ExampleBadge show={l.isExample} className="self-start" />
          <h1 className="mt-2 text-2xl font-bold leading-tight text-ink sm:text-3xl">{l.title}</h1>
          <p className="mt-2 text-subtle">
            <MapPin size={18} className="mr-1 inline-block align-[-3px]" aria-hidden />
            {l.district ? `${l.district}, ` : ''}
            {l.city} <span className="text-subtle-2">— adresse communiquée dans le dossier</span>
          </p>
          <p className="mt-4 border-y border-line py-4 font-display text-3xl font-bold text-ink">{price}</p>

          {figures.length > 0 && (
            <section aria-labelledby="chiffres" className="mt-6">
              <h2 id="chiffres" className="text-xl font-bold text-ink">Chiffres clés</h2>
              <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {figures.map((f) => (
                  <div key={f.label} className="rounded-xl border border-line bg-card p-3">
                    <dt className="flex items-center gap-1.5 text-xs text-subtle"><f.icon size={16} aria-hidden /> {f.label}</dt>
                    <dd className="mt-1 font-semibold text-ink">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <section className="mt-8" aria-labelledby="desc">
            <h2 id="desc" className="text-xl font-bold text-ink">Présentation</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-ink/90">{l.description}</p>
          </section>

          {more.length > 0 && (
            <section className="mt-8" aria-labelledby="infos">
              <h2 id="infos" className="text-xl font-bold text-ink">Informations complémentaires</h2>
              <dl className="mt-3">
                {more.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-line py-3 text-sm">
                    <dt className="text-subtle">{k}</dt>
                    <dd className="text-right font-semibold text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          {l.publishedAt && <p className="mt-6 text-sm text-subtle-2">Annonce publiée le {formatDate(l.publishedAt)}</p>}
        </article>

        <aside id="dossier" className="scroll-mt-20 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[var(--radius)] border border-line bg-card p-5 shadow-card">
            <RequestPanel listingId={l.id} slug={l.slug} wanted={wanted} nda={nda} />
          </div>
          <p className="mt-3 px-1 text-xs text-subtle">Wisal ne transmet jamais l’identité du cédant sans son accord.</p>
        </aside>
      </div>
      <TransferMobileCta price={price} label={wanted ? 'Contacter' : 'Demander le dossier'} targetId="dossier" />
    </div>
  );
}
