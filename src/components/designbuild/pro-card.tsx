import { dict } from '@/lib/content/dictionary';
import { CheckCircle, MapPin } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { priceRange } from '@/lib/designbuild/format';
import type { DesignBuildMeta, ProCard as Card, Rubric } from '@/lib/designbuild/types';
import { ExampleBadge } from '@/components/ui/example-badge';
import { CardImage } from '@/components/ui/card-image';

/** Carte d'un professionnel : photo de réalisation, badge vérifié, villes, prestations et fourchette indicative. */
export async function ProCard({ pro, rubric, meta, priority = false }: { pro: Card; rubric: Rubric; meta: DesignBuildMeta; priority?: boolean }) {
  const { t: tf } = await dict();
  const labels = rubric === 'design' ? meta.designServices : meta.buildTrades;
  const price = priceRange(pro, meta.priceUnits);
  const services = pro.services.filter((s) => labels[s]).slice(0, 3);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[var(--radius)] border border-line bg-card shadow-card transition-colors hover:border-line-strong">
      <div className="relative aspect-[4/3] w-full bg-page">
        {pro.cover ? (
          <CardImage src={pro.cover} alt="" fill sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" className="object-cover" priority={priority} fallback={<div className="flex h-full items-center justify-center text-sm text-subtle-2">{tf('site.projets.realisations_a_venir', 'Réalisations à venir')}</div>} />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-subtle-2">{tf('site.projets.realisations_a_venir', 'Réalisations à venir')}</div>
        )}
        {pro.photosCount > 1 && <span className="absolute bottom-2 right-2 rounded-full bg-white/90 px-2 py-0.5 text-xs font-semibold text-ink">{pro.photosCount}{' ' + tf('site.projets.photos', 'photos')}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <ExampleBadge show={pro.isExample} className="self-start" />
          <h3 className="text-base font-semibold leading-snug text-ink" style={{ fontFamily: 'var(--font-sans)', letterSpacing: 0 }}>
            <Link href={`/${rubric}/pro/${pro.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
              {pro.name}
            </Link>
          </h3>
          {pro.verified && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ok-soft px-2 py-0.5 text-xs font-semibold text-ok">
              <CheckCircle size={14} weight="bold" aria-hidden />{' ' + tf('site.projets.verifie', 'Vérifié')}</span>
          )}
        </div>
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
