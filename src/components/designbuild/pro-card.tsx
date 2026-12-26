import { dict } from '@/lib/content/dictionary';
import { MapPin } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { priceRange } from '@/lib/designbuild/format';
import type { DesignBuildMeta, ProCard as Card, Rubric } from '@/lib/designbuild/types';
import { ExampleBadge } from '@/components/ui/example-badge';
import { StatutConfiance } from '@/components/ui/statut-confiance';
import { CardImage } from '@/components/ui/card-image';

/** Carte d'un professionnel : photo de réalisation, badge vérifié, villes, prestations et fourchette indicative. */
export async function ProCard({ pro, rubric, meta, priority = false }: { pro: Card; rubric: Rubric; meta: DesignBuildMeta; priority?: boolean }) {
  const { t: tf } = await dict();
  const labels = rubric === 'design' ? meta.designServices : meta.buildTrades;
  const price = priceRange(pro, meta.priceUnits);
  const services = pro.services.filter((s) => labels[s]).slice(0, 3);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[var(--radius)] shadow-card bg-card  transition-colors hover:shadow-raised">
      <div className="relative aspect-[4/3] w-full bg-page">
        {pro.cover ? (
          <CardImage src={pro.cover} alt="" fill sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" className="object-cover" priority={priority} fallback={<div className="flex h-full items-center justify-center text-sm text-subtle-2">{tf('site.projets.realisations_a_venir', 'Réalisations à venir')}</div>} />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-subtle-2">{tf('site.projets.realisations_a_venir', 'Réalisations à venir')}</div>
        )}
        {/* Badges sur la photo, comme les annonces : à côté du nom, ils débordaient de la carte */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <StatutConfiance statut={pro.verified && 'professionnel'} surface="photo" />
          <ExampleBadge show={pro.isExample} />
        </div>
        {pro.photosCount > 1 && <span className="absolute bottom-2 right-2 rounded-full bg-white/90 px-2 py-0.5 text-xs font-semibold text-ink">{pro.photosCount}{' ' + tf('site.projets.photos', 'photos')}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="text-lg font-semibold leading-snug text-brand-ink">
          <Link href={`/${rubric}/pro/${pro.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {pro.name}
          </Link>
        </h3>
        <p className="line-clamp-2 text-sm text-subtle">{pro.headline}</p>
        <p className="flex items-center gap-1 text-sm text-subtle">
          <MapPin size={16} aria-hidden className="shrink-0" />
          <span className="truncate">{pro.cities.slice(0, 3).join(', ')}{pro.cities.length > 3 ? ` +${pro.cities.length - 3}` : ''}</span>
        </p>
        {services.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label={tf('site.projets.prestations', 'Prestations')}>
            {services.map((s) => (
              <li key={s} className="rounded-full bg-page px-2 py-0.5 text-xs text-subtle">{labels[s]}</li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-2 text-sm">
          {price ? <p className="font-semibold text-ink">{price}</p> : <p className="text-subtle-2">{tf('site.projets.tarif_sur_devis', 'Tarif sur devis')}</p>}
          {pro.dentalProjectsCount ? <p className="text-subtle">{pro.dentalProjectsCount}{' ' + tf('site.projets.cabinets_realises', 'cabinets réalisés')}</p> : null}
        </div>
      </div>
    </article>
  );
}
