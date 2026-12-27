import { dict } from '@/lib/content/dictionary';
import { Calendar, Chair, ChartBar, Clock, LockKey, MapPin, Users } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { TransferMobileCta } from '@/components/transfer/mobile-cta';
import { RequestPanel } from '@/components/transfer/request-panel';
import { formatDate, formatPrice } from '@/lib/format';
import type { BreadcrumbList, WithContext } from 'schema-dts';
import { env } from '@/lib/env';
import { getNda, getTransferListing, getTransferMeta } from '@/lib/transfer/data';
import { PATIENTS, PREMISES, TIMELINE } from '@/lib/transfer/labels';
import { clip } from '@/lib/seo/metadata';
import { citySlug } from '@/lib/seo/site';
import { ExampleBadge } from '@/components/ui/example-badge';
import { AjouterAuProjet } from '@/components/cabinet/ajouter-au-projet';
import { Breadcrumb } from '@/components/breadcrumb';
import { MediaGallery } from '@/components/media/media-gallery';
import { EtapesSuivantes } from '@/components/projet/etapes-suivantes';
import { withExampleRobots } from '@/lib/seo/example';
import { StatsFiche } from '@/components/stats/stats-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { t: tMeta } = await dict();
  const { slug } = await params;
  const l = await getTransferListing(slug);
  if (!l) return { title: tMeta('site.cession.annonce_introuvable', 'Annonce introuvable'), robots: { index: false } };
  // 70 à 160 caractères : la phrase fixe est gardée entière, le titre de l'annonce est raccourci si besoin
  const tail = tMeta('site.cession.meta_description_fin', ' — {ville}. Annonce anonyme Wisal : dossier complet sur engagement de confidentialité.', { ville: l.city });
  const description = `${clip(l.title, Math.max(40, 160 - tail.length))}${tail}`;
  return withExampleRobots(l.isExample, {
    title: `${l.title} — ${l.city}`,
    description,
    alternates: { canonical: `/transfer/annonce/${l.slug}` },
    openGraph: { title: l.title, description, type: 'website' },
  });
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<div className="mx-auto h-[600px] max-w-[1280px] animate-pulse px-4 py-6" />}>
      <Teaser params={params} />
    </Suspense>
  );
}

async function Teaser({ params }: Props) {
  const { t: tf } = await dict();
  const { slug } = await params;
  const [l, meta, nda] = await Promise.all([getTransferListing(slug), getTransferMeta(), getNda()]);
  if (!l) notFound();
  const d = l.details ?? {};
  const wanted = l.transaction === 'wanted';
  const price = wanted ? (d.budgetMax ? tf('site.cession.budget', 'Budget {montant}', { montant: formatPrice(d.budgetMax) }) : tf('site.cession.budget_sur_demande', 'Budget communiqué sur demande')) : l.price === null ? tf('site.cession.prix_sur_dossier', 'Prix communiqué sur dossier') : formatPrice(l.price, l.priceUnit);
  /** Montant connu : en grand. Sinon c'est une phrase, qui ne doit pas dominer le titre. */
  const amount = wanted ? !!d.budgetMax : l.price !== null;
  const figures = [
    { icon: ChartBar, label: tf('site.cession.chiffre_d_affaires_annuel', 'Chiffre d’affaires annuel'), value: d.revenueRange ? meta.revenueRanges[d.revenueRange] : null },
    { icon: Chair, label: tf('site.cession.fauteuils', 'Fauteuils'), value: d.chairs?.toString() },
    { icon: Users, label: tf('site.cession.equipe', 'Équipe'), value: d.staffCount !== undefined ? (d.staffCount > 1 ? tf('site.cession.personnes_n', '{n} personnes', { n: d.staffCount }) : tf('site.cession.personnes_1', '{n} personne', { n: d.staffCount })) : null },
    { icon: Calendar, label: tf('site.cession.anciennete', 'Ancienneté'), value: d.yearsActive !== undefined ? tf('site.cession.annees', '{n} ans', { n: d.yearsActive }) : null },
    { icon: Users, label: tf('site.cession.patients_actifs', 'Patients actifs'), value: d.activePatientsRange ? PATIENTS[d.activePatientsRange] : null },
    { icon: Clock, label: tf('site.cession.disponibilite', 'Disponibilité'), value: d.timeline ? TIMELINE[d.timeline] : null },
  ].filter((f) => f.value);
  const more = [
    [tf('site.cession.fait_locaux', 'Locaux'), d.premises ? PREMISES[d.premises] : null],
    [tf('site.cession.fait_accompagnement', 'Accompagnement du cédant'), d.accompanimentMonths ? tf('site.cession.mois', '{n} mois', { n: d.accompanimentMonths }) : null],
    [tf('site.cession.fait_resultat', 'Résultat'), d.profitRange ? meta.revenueRanges[d.profitRange] : null],
    [tf('site.cession.fait_equipement', 'Équipement'), d.equipmentSummary ?? null],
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
    <div className="mx-auto max-w-[1280px] px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs).replace(/</g, '\\u003c') }} />
      <Breadcrumb className="mb-4 text-sm text-subtle-2" items={[{ rubric: 'transfer', href: '/transfer' }, { label: l.city, href: `/transfer/ville/${citySlug(l.city)}` }]} />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <article className="min-w-0">
          <MediaGallery
            layout="hero"
            className="mb-6"
            label={tf('site.cession.photos_du_cabinet', 'Photos du cabinet ({n})', { n: l.photos.length })}
            photos={l.photos.map((p, i) => ({
              key: p.id,
              large: p.large,
              small: p.small,
              width: p.width,
              height: p.height,
              variants: p.variants,
              alt: i === 0 ? tf('site.cession.photo_d_illustration_du_cabinet', 'Photo d’illustration du cabinet') : tf('site.cession.photo_d_illustration_du_cabinet_v', 'Photo d’illustration du cabinet {numero}', { numero: i + 1 }),
            }))}
          />
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-brand-ink">{meta.transactions[l.transaction] ?? l.transaction}</span>
            <span className="text-xs text-subtle-2">·</span>
            <span className="text-xs font-medium text-subtle">{meta.practiceTypes[l.category] ?? l.category}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-page px-2 py-0.5 text-xs font-semibold text-subtle">
              <LockKey size={13} weight="bold" aria-hidden />{' ' + tf('site.cession.annonce_confidentielle', 'Annonce confidentielle')}</span>
            <ExampleBadge show={l.isExample} />
          </div>
          <StatsFiche rubrique="transfer" categorie={l.category} ville={l.city} exemple={l.isExample} />
          <h1 className="mt-2 text-2xl font-bold leading-tight text-brand-ink sm:text-3xl">{l.title}</h1>
          <p className="mt-2 text-subtle">
            <MapPin size={18} className="mr-1 inline-block align-[-3px]" aria-hidden />
            {l.district ? `${l.district}, ` : ''}
            {l.city} <span className="text-subtle-2">{tf('site.cession.adresse_communiquee_dans_le_dossier', '— adresse communiquée dans le dossier')}</span>
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-y border-line py-4">
            <p className={`font-display font-bold text-ink ${amount ? 'text-3xl' : 'text-xl text-brand-ink'}`}>{price}</p>
            {!wanted && <AjouterAuProjet kind="listing" refId={l.id} />}
          </div>

          {figures.length > 0 && (
            <section aria-labelledby="chiffres" className="mt-6">
              <h2 id="chiffres" className="text-xl font-bold text-brand-ink">{tf('site.cession.chiffres_cles', 'Chiffres clés')}</h2>
              <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-5 rounded-[1.25rem] bg-page p-5 sm:grid-cols-3 sm:p-6">
                {figures.map((f) => (
                  <div key={f.label}>
                    <dt className="flex items-start gap-1.5 text-sm text-subtle"><f.icon size={18} className="mt-px shrink-0 text-brand" aria-hidden /> {f.label}</dt>
                    <dd className="mt-1 font-semibold text-ink">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <section className="mt-8" aria-labelledby="desc">
            <h2 id="desc" className="text-xl font-bold text-brand-ink">{tf('site.cession.presentation', 'Présentation')}</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-ink/90">{l.description}</p>
          </section>

          {more.length > 0 && (
            <section className="mt-8" aria-labelledby="infos">
              <h2 id="infos" className="text-xl font-bold text-brand-ink">{tf('site.cession.informations_complementaires', 'Informations complémentaires')}</h2>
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
          <EtapesSuivantes
            contexte={{ source: 'transfer', transaction: l.transaction, city: l.city, price: l.price, priceUnit: l.priceUnit, surfaceM2: l.surfaceM2, chairs: d.chairs, staffCount: d.staffCount, equipmentSummary: d.equipmentSummary }}
          />
          {l.publishedAt && <p className="mt-6 text-sm text-subtle-2">{tf('site.cession.annonce_publiee_le', 'Annonce publiée le') + ' '}{formatDate(l.publishedAt)}</p>}
        </article>

        <aside id="dossier" className="scroll-mt-20 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[var(--radius)] shadow-card bg-card p-5 ">
            <RequestPanel listingId={l.id} slug={l.slug} wanted={wanted} nda={nda} />
          </div>
          <p className="mt-3 px-1 text-xs text-subtle">{tf('site.cession.wisal_ne_transmet_jamais_l_identite_du', 'Wisal ne transmet jamais l’identité du cédant sans son accord.')}</p>
        </aside>
      </div>
      <TransferMobileCta price={price} label={wanted ? tf('site.cession.contacter', 'Contacter') : tf('site.cession.demander_le_dossier', 'Demander le dossier')} targetId="dossier" />
    </div>
  );
}
