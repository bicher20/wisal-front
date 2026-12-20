import { dict } from '@/lib/content/dictionary';
import { SealCheck } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { CONDITION_LABEL } from '@/lib/equip/labels';
import type { ProductCard as Card } from '@/lib/equip/types';
import { CompareButton } from './compare-button';
import { PriceTag } from './price-tag';
import { ExampleBadge } from '@/components/ui/example-badge';
import { CardImage } from '@/components/ui/card-image';

/** Carte produit en grille (catalogue, occasion, produits similaires). */
export async function ProductCard({ product, priority = false }: { product: Card; priority?: boolean }) {
  const { t: tf } = await dict();
  const p = product;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[var(--radius)] border border-line bg-card shadow-card transition-colors hover:border-line-strong">
      <div className="relative aspect-[4/3] bg-page">
        {p.photo ? (
          <CardImage src={p.photo} alt="" fill sizes="(min-width: 1280px) 280px, (min-width: 640px) 33vw, 50vw" className="object-cover" priority={priority} fallback={<div className="flex h-full items-center justify-center text-sm text-subtle-2">{tf('site.equipement.photo_a_venir', 'Photo à venir')}</div>} />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-subtle-2">{tf('site.equipement.photo_a_venir', 'Photo à venir')}</div>
        )}
        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          {p.condition !== 'new' && <span className="rounded-full bg-card/95 px-2 py-0.5 text-xs font-semibold text-ink">{p.conditionLabel ?? CONDITION_LABEL[p.condition]}</span>}
          {p.verifiedByWisal && (
            <span className="inline-flex items-center gap-1 rounded-full bg-ok-soft px-2 py-0.5 text-xs font-semibold text-ok">
              <SealCheck size={14} weight="fill" aria-hidden />{' ' + tf('site.equipement.verifie_par_wisal', 'Vérifié par Wisal')}</span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
        {(p.brand || product.isExample) && (
          <div className="flex flex-wrap items-center gap-2">
            {p.brand && <p className="text-xs font-semibold uppercase tracking-wide text-subtle-2">{p.brand}</p>}
            <ExampleBadge show={product.isExample} />
          </div>
        )}
        <h3 className="text-sm font-semibold leading-snug text-ink sm:text-base" style={{ fontFamily: 'var(--font-sans)', letterSpacing: 0 }}>
          <Link href={`/equip/${p.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {p.name}
          </Link>
        </h3>
        <div className="mt-auto pt-2">
          <PriceTag priceMode={p.priceMode} price={p.price} />
        </div>
        {p.sellerType === 'practitioner' && <p className="text-xs text-subtle">{tf('site.equipement.vendu_par_un_praticien', 'Vendu par un praticien')}</p>}
        {p.category && (
          // Au-dessus du lien de la carte (qui couvre toute la surface)
          <div className="relative z-10 pt-2">
            <CompareButton size="sm" item={{ id: p.id, slug: p.slug, name: p.name, photo: p.photo, category: p.category }} />
          </div>
        )}
      </div>
    </article>
  );
}
