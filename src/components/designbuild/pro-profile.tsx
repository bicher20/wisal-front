import { dict } from '@/lib/content/dictionary';
import { ArrowSquareOut, CheckCircle, MapPin } from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDesignBuildMeta, getPro } from '@/lib/designbuild/data';
import { priceRange, RUBRIC_COPY } from '@/lib/designbuild/format';
import type { Rubric } from '@/lib/designbuild/types';
import { ExampleBadge } from '@/components/ui/example-badge';
import { Breadcrumb } from '@/components/breadcrumb';

/** Fiche publique d'un professionnel : réalisations, prestations, villes, fourchette indicative, demande via Wisal. */
export async function ProProfile({ rubric, slug }: { rubric: Rubric; slug: string }) {
  const { t: tf } = await dict();
  const [pro, meta] = await Promise.all([getPro(slug), getDesignBuildMeta()]);
  if (!pro) notFound();
  const copy = RUBRIC_COPY[pro.rubrics.includes(rubric) ? rubric : pro.rubrics[0]!];
  const labels = { ...meta.designServices, ...meta.buildTrades };
  const price = priceRange(pro, meta.priceUnits);
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ rubric, href: `/${rubric}` }, { label: pro.name }]} />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-6">
          <header className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <ExampleBadge show={pro.isExample} className="self-start" />
              <h1 className="text-3xl font-bold text-brand-ink">{pro.name}</h1>
              {pro.verified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-ok-soft px-2 py-0.5 text-xs font-semibold text-ok">
                  <CheckCircle size={14} weight="bold" aria-hidden />{' ' + tf('site.projets.verifie_par_wisal', 'Vérifié par Wisal')}</span>
              )}
            </div>
            <p className="text-lg text-subtle">{pro.headline}</p>
            <p className="flex items-center gap-1 text-sm text-subtle"><MapPin size={16} aria-hidden /> {pro.cities.join(', ')}</p>
          </header>
          {pro.photos.length > 0 && (
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label={tf('site.projets.realisations', 'Réalisations')}>
              {pro.photos.map((ph, i) => (
                <li key={ph.id} className={i === 0 ? 'col-span-2 row-span-2' : ''}>
                  <figure className="relative aspect-[4/3] overflow-hidden rounded-[calc(var(--radius)-4px)] bg-page">
                    <Image src={i === 0 ? ph.large : ph.small} alt={ph.caption ?? tf('site.projets.realisation_de_name', 'Réalisation de {name}', { name: pro.name })} fill sizes={i === 0 ? '(min-width: 1024px) 560px, 100vw' : '(min-width: 1024px) 280px, 50vw'} className="object-cover" priority={i === 0} />
                  </figure>
                </li>
              ))}
            </ul>
          )}
          {pro.description && (
            <section className="flex flex-col gap-2">
              <h2 className="text-xl font-bold text-brand-ink">{tf('site.projets.presentation', 'Présentation')}</h2>
              <p className="whitespace-pre-line text-ink">{pro.description}</p>
            </section>
          )}
          {pro.services.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="text-xl font-bold text-brand-ink">{tf('site.projets.prestations', 'Prestations')}</h2>
              <ul className="flex flex-wrap gap-2">
                {pro.services.map((s) => <li key={s} className="rounded-full border border-line bg-card px-3 py-1 text-sm text-ink">{labels[s] ?? s}</li>)}
              </ul>
            </section>
          )}
        </div>
        <aside className="flex flex-col gap-4 self-start rounded-[var(--radius)] shadow-card bg-card p-5  lg:sticky lg:top-24">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="col-span-2"><dt className="text-subtle-2">{tf('site.projets.tarif_indicatif', 'Tarif indicatif')}</dt><dd className="font-semibold text-ink">{price ?? tf('site.projets.sur_devis', 'Sur devis')}</dd></div>
            {pro.yearsExperience !== null && <div><dt className="text-subtle-2">{tf('site.projets.experience', 'Expérience')}</dt><dd className="font-semibold text-ink">{pro.yearsExperience}{' ' + tf('site.projets.ans', 'ans')}</dd></div>}
            {pro.dentalProjectsCount !== null && <div><dt className="text-subtle-2">{tf('site.projets.cabinets_realises_2', 'Cabinets réalisés')}</dt><dd className="font-semibold text-ink">{pro.dentalProjectsCount}</dd></div>}
          </dl>
          <Link href={`${copy.requestPath}?pro=${pro.slug}`} className="flex h-12 items-center justify-center rounded-full bg-brand font-semibold text-white">{copy.request}</Link>
          <p className="text-xs text-subtle-2">{tf('site.projets.votre_demande_passe_par_l_equipe_wisal', 'Votre demande passe par l’équipe Wisal, qui la transmet à') + ' '}{pro.name}{' ' + tf('site.projets.en_priorite_vos_coordonnees_ne_sont', 'en priorité. Vos coordonnées ne sont partagées qu’avec votre accord.')}</p>
          {pro.website && (
            <a href={pro.website} target="_blank" rel="noopener nofollow" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-ink hover:underline">
              {tf('site.projets.site_web', 'Site web') + ' '}<ArrowSquareOut size={14} aria-hidden />
            </a>
          )}
          <p className="text-xs text-subtle-2">{tf('site.projets.fourchettes_donnees_par_le_professionnel', 'Fourchettes données par le professionnel, à titre indicatif. Seul un devis engage.')}</p>
        </aside>
      </div>
    </div>
  );
}
