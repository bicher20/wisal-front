import { dict } from '@/lib/content/dictionary';
import { Baby, Handshake, Leaf, LockKey, MagnifyingGlass, MapPin, Screwdriver, Smiley, Tooth, UsersThree } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { formatPrice } from '@/lib/format';
import { SHORT_TX } from '@/lib/transfer/labels';
import type { TransferCard as Card } from '@/lib/transfer/types';
import { ExampleBadge } from '@/components/ui/example-badge';
import { CardImage } from '@/components/ui/card-image';
import { rubricTone } from '@/components/ui/rubric-icon';

/** Repère de l'activité (codes de l'API) : deux cessions différentes n'ont plus la même image. Activité ajoutée dans l'admin : poignée de main. */
const ACTIVITES: Record<string, typeof Tooth> = { general: Tooth, orthodontics: Smiley, implantology: Screwdriver, pediatric: Baby, periodontics: Leaf, multi: UsersThree };

/**
 * Carte de cession anonyme : ni nom de cabinet ni adresse. En avant : ce qui se compare (ville, chiffre d'affaires s'il est donné,
 * fauteuils, ancienneté) ; un prix non communiqué est dit en texte secondaire, il n'attire plus l'œil (UX-026).
 */
export async function TransferCard({ listing, practiceTypes, revenueRanges = {}, priority = false }: { listing: Card; practiceTypes: Record<string, string>; revenueRanges?: Record<string, string>; priority?: boolean }) {
  const { t: tf } = await dict();
  const k = listing.keyFigures;
  const Icone = listing.transaction === 'wanted' ? MagnifyingGlass : (ACTIVITES[listing.category] ?? Handshake);
  const figures = [
    k?.revenueRange ? { label: tf('site.cession.chiffre_affaires', 'Chiffre d’affaires'), value: revenueRanges[k.revenueRange] ?? null } : null,
    k?.chairs ? { label: tf('site.cession.fauteuils', 'Fauteuils'), value: String(k.chairs) } : null,
    k?.yearsActive ? { label: tf('site.cession.anciennete', 'Ancienneté'), value: tf('site.cession.annees', '{n} ans', { n: k.yearsActive }) } : null,
  ].filter((x): x is { label: string; value: string } => !!x?.value);
  const repere = (
    <span aria-hidden className="flex size-full items-center justify-center" style={rubricTone('transfer')}>
      <Icone weight="duotone" className="size-6 sm:size-11" />
    </span>
  );
  return (
    <article className="group relative flex gap-3.5 rounded-[var(--radius)] bg-card p-3 shadow-card transition-shadow focus-within:ring-2 focus-within:ring-brand hover:shadow-raised sm:gap-4">
      {/* Cession anonyme, donc presque toujours sans photo : repère de l'activité, petit au téléphone, sans cadre vide */}
      <div className={`relative shrink-0 overflow-hidden ${listing.photo ? 'size-24 rounded-[1.125rem] sm:h-auto sm:w-52' : 'size-12 rounded-[0.875rem] sm:h-auto sm:w-28 sm:rounded-[calc(var(--radius)-4px)]'}`} data-activite={listing.photo ? undefined : listing.category}>
        {listing.photo ? <CardImage src={listing.photo} variants={listing.photoVariants} alt="" fill sizes="(min-width: 640px) 208px, 96px" className="object-cover" priority={priority} fallback={repere} /> : repere}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:py-1 sm:pe-2">
        <p className="text-sm text-subtle">
          <span className="font-semibold text-brand">{practiceTypes[listing.category] ?? listing.category}</span> · {SHORT_TX[listing.transaction] ?? listing.transaction}
        </p>
        <h3 className="text-lg font-semibold leading-snug text-brand-ink" style={{ fontFamily: 'var(--font-sans)', letterSpacing: 0 }}>
          <Link href={`/transfer/annonce/${listing.slug}`} className="after:absolute after:inset-0 after:rounded-[inherit] after:content-[''] focus-visible:outline-none">
            {listing.title}
          </Link>
        </h3>
        <p className="flex items-center gap-1 font-semibold text-ink">
          <MapPin size={18} className="shrink-0 text-brand" aria-hidden />
          {listing.city}
          {listing.district && <span className="font-normal text-subtle"> · {listing.district}</span>}
        </p>
        {figures.length > 0 && (
          <dl className="mt-1 flex flex-wrap gap-x-7 gap-y-2">
            {figures.map((f) => (
              <div key={f.label} className="flex flex-col">
                <dt className="text-sm text-subtle">{f.label}</dt>
                <dd className="font-semibold text-ink sm:text-lg">{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-1.5">
          {listing.price === null ? (
            <p className="text-sm text-subtle">{tf('site.cession.prix_communique_sur_dossier', 'Prix communiqué sur dossier')}</p>
          ) : (
            <p className="font-display text-xl font-bold text-ink">{formatPrice(listing.price, listing.priceUnit)}</p>
          )}
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-page px-2.5 py-0.5 text-sm font-semibold text-subtle">
              <LockKey size={14} weight="bold" aria-hidden /> {tf('site.cession.confidentielle', 'Confidentielle')}
            </span>
            <ExampleBadge show={listing.isExample} />
          </span>
        </div>
      </div>
    </article>
  );
}
