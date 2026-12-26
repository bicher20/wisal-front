import { dict } from '@/lib/content/dictionary';
import { Handshake, LockKey, MapPin } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { formatPrice } from '@/lib/format';
import { SHORT_TX } from '@/lib/transfer/labels';
import type { TransferCard as Card } from '@/lib/transfer/types';
import { ExampleBadge } from '@/components/ui/example-badge';
import { CardImage } from '@/components/ui/card-image';
import { rubricTone } from '@/components/ui/rubric-icon';

/** Carte de cession anonyme : ni nom de cabinet ni adresse, seulement la ville et le quartier. */
export async function TransferCard({ listing, practiceTypes, revenueRanges = {}, priority = false }: { listing: Card; practiceTypes: Record<string, string>; revenueRanges?: Record<string, string>; priority?: boolean }) {
  const { t: tf } = await dict();
  const k = listing.keyFigures;
  const figures = [
    k?.revenueRange ? { label: tf('site.cession.ca', 'CA'), value: revenueRanges[k.revenueRange] ?? k.revenueRange } : null,
    k?.chairs ? { label: tf('site.cession.fauteuils', 'Fauteuils'), value: String(k.chairs) } : null,
    k?.yearsActive ? { label: tf('site.cession.anciennete', 'Ancienneté'), value: tf('site.cession.annees', '{n} ans', { n: k.yearsActive }) } : null,
  ].filter((x): x is { label: string; value: string } => x !== null);
  return (
    <article className="group relative flex flex-col gap-4 rounded-[var(--radius)] shadow-card bg-card p-3  transition-colors hover:shadow-raised sm:flex-row">
      {listing.photo ? (
        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-[calc(var(--radius)-4px)] bg-page sm:w-52">
          <CardImage src={listing.photo} variants={listing.photoVariants} alt="" fill sizes="(min-width: 640px) 208px, 100vw" className="object-cover" priority={priority} fallback={<div className="flex h-full items-center justify-center text-sm text-subtle-2">{tf('site.cession.photo_non_communiquee', 'Photo non communiquée')}</div>} />
        </div>
      ) : (
        // Cession anonyme, donc presque toujours sans photo : pas de grand cadre vide. Repère de couleur au bureau, rien au téléphone
        <div aria-hidden className="hidden w-36 shrink-0 items-center justify-center rounded-[calc(var(--radius)-4px)] sm:flex" style={rubricTone('transfer')}>
          <Handshake size={44} weight="duotone" />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-2 px-1 py-1 sm:px-0 sm:pr-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-brand-ink">{SHORT_TX[listing.transaction] ?? listing.transaction}</span>
          <span className="text-xs text-subtle-2">·</span>
          <span className="text-xs font-medium text-subtle">{practiceTypes[listing.category] ?? listing.category}</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-page px-2 py-0.5 text-xs font-semibold text-subtle">
            <LockKey size={13} weight="bold" aria-hidden />{' ' + tf('site.cession.confidentielle', 'Confidentielle')}</span>
          <ExampleBadge show={listing.isExample} />
        </div>
        <h3 className="text-lg font-semibold leading-snug text-brand-ink" style={{ fontFamily: 'var(--font-sans)', letterSpacing: 0 }}>
          <Link href={`/transfer/annonce/${listing.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {listing.title}
          </Link>
        </h3>
        <p className="flex items-center gap-1 text-sm text-subtle">
          <MapPin size={16} aria-hidden />
          {listing.district ? `${listing.district}, ` : ''}
          {listing.city}
        </p>
        {figures.length > 0 && (
          <dl className="flex flex-wrap gap-2 text-xs">
            {figures.map((f) => (
              <div key={f.label} className="rounded-lg bg-page px-2 py-1">
                <dt className="inline text-subtle-2">{f.label} </dt>
                <dd className="inline font-semibold text-ink">{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <p className="mt-auto pt-2 font-display text-xl font-bold text-ink">{listing.price === null ? tf('site.cession.prix_communique_sur_dossier', 'Prix communiqué sur dossier') : formatPrice(listing.price, listing.priceUnit)}</p>
      </div>
    </article>
  );
}
