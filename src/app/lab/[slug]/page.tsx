import { ct } from '@/lib/content/current';
import { dict } from '@/lib/content/dictionary';
import { CheckCircle, Clock, Globe, MapPin, Phone } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import type { LocalBusiness, WithContext } from 'schema-dts';
import { env } from '@/lib/env';
import { formatPhone } from '@/lib/format';
import { getLab, getLabMeta } from '@/lib/lab/data';
import { breadcrumbLd, JsonLd } from '@/lib/seo/jsonld';
import { ExampleBadge } from '@/components/ui/example-badge';
import { Breadcrumb } from '@/components/breadcrumb';
import { withExampleRobots } from '@/lib/seo/example';
import { StatsFiche } from '@/components/stats/stats-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { t: tMeta } = await dict();
  const { slug } = await params;
  const lab = await getLab(slug);
  if (!lab) return { title: tMeta('site.labo.laboratoire_introuvable', 'Laboratoire introuvable'), robots: { index: false } };
  const description = tMeta('site.labo.meta_description', '{nom}, laboratoire de prothèse dentaire{lieu}. {presentation}', { nom: lab.name, lieu: lab.city ? ` à ${lab.city}` : '', presentation: lab.description.slice(0, 140) });
  return withExampleRobots(lab.isExample, { title: tMeta('site.labo.meta_titre', '{nom} — laboratoire de prothèse{lieu}', { nom: lab.name, lieu: lab.city ? ` à ${lab.city}` : '' }), description, alternates: { canonical: `/lab/${lab.slug}` } });
}

export default function LabProfilePage({ params }: Props) {
  return (
    <Suspense fallback={<div className="mx-auto h-[600px] max-w-[1100px] animate-pulse px-4 py-6" />}>
      <Profile params={params} />
    </Suspense>
  );
}

async function Profile({ params }: Props) {
  const { t: tf } = await dict();
  const { slug } = await params;
  const [lab, meta] = await Promise.all([getLab(slug), getLabMeta()]);
  if (!lab) notFound();
  const byCategory = meta
    ? Object.entries(meta.workCategories)
        .map(([cat, label]) => ({ label, items: lab.workTypes.filter((k) => meta.workTypes[k]?.category === cat).map((k) => meta.workTypes[k]!.label) }))
        .filter((g) => g.items.length > 0)
    : [{ label: tf('site.labo.travaux', 'Travaux'), items: lab.workTypes }];
  const jsonLd: WithContext<LocalBusiness> = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: lab.name,
    url: `${env.NEXT_PUBLIC_SITE_URL}/lab/${lab.slug}`,
    description: lab.description.slice(0, 500),
    ...(lab.city ? { address: { '@type': 'PostalAddress', addressLocality: lab.city, addressCountry: 'MA' } } : {}),
    ...(lab.photos[0] ? { image: lab.photos.map((p) => p.large) } : {}),
  };
  return (
    <div className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Sans ville, pas de LocalBusiness (adresse obligatoire pour Google) ; le fil d'Ariane reste */}
      {lab.city && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />}
      <JsonLd data={breadcrumbLd([{ name: 'Accueil', path: '/' }, { name: 'Laboratoires', path: '/lab' }, { name: lab.name, path: `/lab/${lab.slug}` }])} />
      <Breadcrumb className="mb-4 text-sm text-subtle-2" items={[{ rubric: 'lab', href: '/lab' }, { label: lab.name }]} />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <article className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {lab.verified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-ok-soft px-2 py-0.5 text-xs font-semibold text-ok">
                <CheckCircle size={14} weight="bold" aria-hidden />{' ' + tf('site.labo.laboratoire_verifie_par_wisal', 'Laboratoire vérifié par Wisal')}</span>
            ) : (
              <span className="rounded-full bg-page px-2 py-0.5 text-xs font-medium text-subtle">{tf('site.labo.en_cours_de_verification', 'En cours de vérification')}</span>
            )}
            {lab.acceptsDigital && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand-ink">{tf('site.labo.accepte_les_empreintes_numeriques_stl', 'Accepte les empreintes numériques (STL, PLY)')}</span>}
          </div>
          <ExampleBadge show={lab.isExample} className="self-start" />
          <StatsFiche rubrique="lab" ville={lab.city} exemple={lab.isExample} />
          <h1 className="mt-2 text-2xl font-bold text-brand-ink sm:text-3xl">{lab.name}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-subtle">
            {lab.city && (
              <span className="inline-flex items-center gap-1">
                <MapPin size={18} aria-hidden /> {lab.city}
              </span>
            )}
            {lab.turnaroundDays && (
              <span className="inline-flex items-center gap-1">
                <Clock size={18} aria-hidden />{' ' + tf('site.labo.delai_habituel_environ', 'Délai habituel : environ') + ' '}{lab.turnaroundDays}{' ' + tf('site.labo.jours', 'jours')}</span>
            )}
          </p>
          {lab.photos.length > 0 && (
            <div role="region" tabIndex={0} aria-label={tf('site.labo.photos_du_laboratoire', 'Photos du laboratoire')} className="-mx-4 mt-5 flex snap-x gap-2 overflow-x-auto px-4 focus-visible:outline-offset-[-2px] sm:mx-0 sm:px-0">
              {lab.photos.map((p, i) => (
                <div key={p.large} className="relative aspect-[4/3] w-[80%] shrink-0 snap-center overflow-hidden rounded-[var(--radius)] bg-page sm:w-72">
                  <Image src={p.large} alt={tf('site.labo.name_photo_v', '{name} — photo {numero}', { name: lab.name, numero: i + 1 })} fill sizes="(min-width: 640px) 288px, 80vw" className="object-cover" priority={i === 0} />
                </div>
              ))}
            </div>
          )}
          <section className="mt-6" aria-labelledby="presentation">
            <h2 id="presentation" className="text-xl font-bold text-brand-ink">{tf('site.labo.presentation', 'Présentation')}</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-ink/90">{lab.description}</p>
          </section>
          <section className="mt-8" aria-labelledby="travaux">
            <h2 id="travaux" className="text-xl font-bold text-brand-ink">{tf('site.labo.travaux_realises', 'Travaux réalisés')}</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              {byCategory.map((g) => (
                <div key={g.label}>
                  <h3 className="text-sm font-semibold text-subtle">{g.label}</h3>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {g.items.map((w) => (
                      <li key={w} className="rounded-lg bg-card px-2.5 py-1 text-sm text-ink ring-1 ring-line">{w}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
          {lab.materials.length > 0 && (
            <section className="mt-8" aria-labelledby="materiaux">
              <h2 id="materiaux" className="text-xl font-bold text-brand-ink">{tf('site.labo.materiaux', 'Matériaux')}</h2>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {lab.materials.map((m) => (
                  <li key={m} className="rounded-lg bg-card px-2.5 py-1 text-sm text-ink ring-1 ring-line">{meta?.materials[m] ?? m}</li>
                ))}
              </ul>
            </section>
          )}
          {lab.citiesServed.length > 0 && <p className="mt-6 text-sm text-subtle">{tf('site.labo.villes_desservies', 'Villes desservies :') + ' '}{lab.citiesServed.join(', ')}.</p>}
        </article>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[var(--radius)] shadow-card bg-card p-5 ">
            <h2 className="text-lg font-bold text-brand-ink">{tf('site.labo.envoyer_un_bon_de_travail', 'Envoyer un bon de travail')}</h2>
            {lab.verified ? (
              <>
                <p className="mt-1 text-sm text-subtle">{tf('site.labo.schema_dentaire_teinte_date_souhaitee_et', 'Schéma dentaire, teinte, date souhaitée et fichiers STL : le laboratoire reçoit tout et vous tenez informé à chaque étape.')}</p>
                <Link href={`/espace/lab/nouveau?lab=${lab.id}`} className="mt-4 flex h-12 items-center justify-center rounded-full bg-brand font-semibold text-white hover:bg-brand-hover">
                  {tf('site.labo.creer_un_bon_de_travail', 'Créer un bon de travail')}</Link>
                <p className="mt-2 text-xs text-subtle-2">{tf('site.labo.compte_praticien_requis_le_reglement_des', 'Compte praticien requis. Le règlement des travaux se fait directement avec le laboratoire.')}</p>
              </>
            ) : (
              <p className="mt-1 text-sm text-subtle">{tf('site.labo.ce_laboratoire_est_en_cours_de', 'Ce laboratoire est en cours de vérification par l’équipe Wisal. Les bons de travail seront possibles après validation.')}</p>
            )}
            {(lab.phone || lab.website) && (
              <ul className="mt-4 grid gap-2 border-t border-line pt-4 text-sm">
                {lab.phone && (
                  <li>
                    <a href={`tel:${lab.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-2 font-semibold text-ink hover:underline"><Phone size={18} aria-hidden /> {formatPhone(lab.phone)}</a>
                  </li>
                )}
                {lab.website && (
                  <li>
                    <a href={lab.website} rel="nofollow noopener" target="_blank" className="inline-flex items-center gap-2 font-semibold text-ink hover:underline"><Globe size={18} aria-hidden />{' ' + tf('site.labo.site_du_laboratoire', 'Site du laboratoire')}</a>
                  </li>
                )}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
