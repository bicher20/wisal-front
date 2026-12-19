import { msg, type Msg } from '@/lib/content/shared';
import { dict } from '@/lib/content/dictionary';
import { ListingCard } from '@/components/immo/listing-card';
import type { FeaturedListingCard } from '@/lib/immo/types';
import { FeaturedBeacons } from './featured-beacons';

export type FeaturedCard = FeaturedListingCard;

const KIND_LABEL: Record<FeaturedCard['featuredKind'], { label: Msg; hint: Msg }> = {
  sponsored: { label: msg('site.immo.sponsorise', 'Sponsorisé'), hint: msg('site.immo.annonce_payee_par_l_annonceur', 'Annonce payée par l’annonceur') },
  editorial: { label: msg('site.immo.selection_wisal', 'Sélection Wisal'), hint: msg('site.immo.choisie_par_l_equipe_wisal', 'Choisie par l’équipe Wisal') },
};

/**
 * Encart « À la une » au-dessus des résultats : séparé du tri, clairement étiqueté
 * (Sponsorisé / Sélection Wisal), mêmes cartes que les résultats.
 * Affichages et clics mesurés de façon agrégée, sans cookie ni donnée personnelle.
 * `priorityFirst` : la photo de la première carte est l'élément LCP sur mobile (encart en haut de la liste) → préchargée.
 */
export async function FeaturedBlock({ items, priorityFirst = false }: { items: FeaturedCard[]; priorityFirst?: boolean }) {
  const { t: tf, tm } = await dict();
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="a-la-une" className="rounded-[var(--radius)] border border-line bg-brand-soft/40 p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 px-1">
        <h2 id="a-la-une" className="text-base font-bold text-ink">{tf('site.immo.a_la_une', 'À la une')}</h2>
        <p className="text-xs text-subtle">{tf('site.immo.mises_en_avant_hors_classement_des', 'Mises en avant, hors classement des résultats')}</p>
      </div>
      <ul className="flex flex-col gap-3" data-featured-list>
        {items.map((l, i) => (
          <li key={l.promotionId} data-promotion-id={l.promotionId}>
            <p className="mb-1.5 flex items-center gap-2 px-1 text-xs">
              <span className={`rounded-full px-2 py-0.5 font-semibold ${l.featuredKind === 'sponsored' ? 'bg-card text-subtle ring-1 ring-line' : 'bg-ok-soft text-ok'}`}>{tm(KIND_LABEL[l.featuredKind].label)}</span>
              <span className="text-subtle-2">{tm(KIND_LABEL[l.featuredKind].hint)}</span>
            </p>
            {/* Le badge générique « À la une » de la carte est remplacé par l'étiquette ci-dessus */}
            <ListingCard listing={{ ...l, featured: false }} priority={priorityFirst && i === 0} />
          </li>
        ))}
      </ul>
      <FeaturedBeacons promotionIds={items.map((i) => i.promotionId)} />
    </section>
  );
}
