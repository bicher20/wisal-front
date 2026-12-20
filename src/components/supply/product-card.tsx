import { dict } from '@/lib/content/dictionary';
import { Star } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { formatMad } from '@/lib/supply/format';
import type { SupplyCard } from '@/lib/supply/types';
import { ExampleBadge } from '@/components/ui/example-badge';
import { CardImage } from '@/components/ui/card-image';

/** Carte produit du catalogue Supply. */
export async function SupplyProductCard({ product: p, priority = false }: { product: SupplyCard; priority?: boolean }) {
  const { t: tf } = await dict();
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[var(--radius)] border border-line bg-card shadow-card transition-colors hover:border-line-strong">
      <div className="relative aspect-square bg-page">
        {p.image ? (
          <CardImage src={p.image.large} alt="" fill sizes="(min-width: 1280px) 280px, (min-width: 640px) 33vw, 50vw" className="object-contain p-2" priority={priority} fallback={<div className="flex h-full items-center justify-center text-sm text-subtle-2">{tf('site.fournitures.photo_a_venir', 'Photo à venir')}</div>} />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-subtle-2">{tf('site.fournitures.photo_a_venir', 'Photo à venir')}</div>
        )}
        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          {p.flash && <span className="rounded-full bg-navy px-2 py-0.5 text-xs font-semibold text-white">−{p.flash.percent} %</span>}
          {!p.inStock && <span className="rounded-full bg-card/95 px-2 py-0.5 text-xs font-semibold text-subtle">{tf('site.fournitures.rupture', 'Rupture')}</span>}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
        {(p.brand || p.isExample) && (
          <div className="flex flex-wrap items-center gap-2">
            {p.brand && <p className="text-xs font-semibold uppercase tracking-wide text-subtle-2">{p.brand}</p>}
            <ExampleBadge show={p.isExample} />
          </div>
        )}
        <h3 className="text-sm font-semibold leading-snug text-ink sm:text-base" style={{ fontFamily: 'var(--font-sans)', letterSpacing: 0 }}>
          <Link href={`/supply/${p.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {p.name}
          </Link>
        </h3>
        {p.rating && (
          <p className="flex items-center gap-1 text-xs text-subtle">
            <Star size={14} weight="fill" className="text-navy" aria-hidden /> {p.rating.avg.toFixed(1).replace('.', ',')} <span>({p.rating.count}{' ' + tf('site.fournitures.avis_2', 'avis)')}</span>
          </p>
        )}
        <div className="mt-auto pt-2">
          {p.priceFromCents !== null ? (
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-base font-bold tabular-nums text-ink">
                {p.multiplePrices && <span className="text-xs font-medium text-subtle">{tf('site.fournitures.des', 'dès') + ' '}</span>}
                {formatMad(p.priceFromCents)}
              </span>
              {p.compareAtCents && p.compareAtCents > p.priceFromCents && <s className="text-xs tabular-nums text-subtle-2">{formatMad(p.compareAtCents)}</s>}
            </p>
          ) : (
            <p className="text-sm text-subtle">{tf('site.fournitures.prix_bientot_disponible', 'Prix bientôt disponible')}</p>
          )}
        </div>
      </div>
    </article>
  );
}
