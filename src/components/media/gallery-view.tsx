'use client';

import { Images } from '@phosphor-icons/react/dist/ssr';
import dynamic from 'next/dynamic';
import { CardImage } from '@/components/ui/card-image';
import { PHOTO_ABSENTE } from '@/components/ui/photo-absente';
import { useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { fill } from '@/lib/content/shared';
import { clampIndex, hiddenCount, MOSAIC_MAX, mosaicTile, showsMoreBadge, stepIndex, toSlides, type GalleryPhoto, type MosaicTile } from '@/lib/media/gallery';
import type { GalleryLabels } from './labels';

/** Plein écran chargé à la demande : absent du premier chargement de la fiche. */
const GalleryLightbox = dynamic(() => import('./lightbox'), { ssr: false });
/** Préchargement du module au survol ou au focus de la galerie : l'ouverture au clic est immédiate. */
const loadLightbox = () => void import('./lightbox');

export type GalleryLayout = 'mosaic' | 'product' | 'grid' | 'strip' | 'hero';

type Props = { photos: GalleryPhoto[]; label: string; layout: GalleryLayout; fit: 'cover' | 'contain'; labels: GalleryLabels; className?: string | undefined };

/** Bouton qui couvre une vignette : ouvre le plein écran sur cette photo (souris, clavier, toucher). */
const ZOOM_BUTTON = 'absolute inset-0 block size-full cursor-zoom-in focus-visible:outline-offset-[-3px]';

/** Mosaïque ordinateur : coins arrondis selon la place de la photo (mobile : chaque photo arrondie). */
const MOSAIC_CLASS: Record<MosaicTile, string> = {
  seule: 'sm:rounded-[var(--radius)]',
  grande: 'sm:row-span-2 sm:rounded-l-[var(--radius)]',
  cote: 'sm:row-span-2 sm:rounded-r-[var(--radius)]',
  haut: 'sm:rounded-tr-[var(--radius)]',
  bas: 'sm:rounded-br-[var(--radius)]',
  masquee: 'sm:hidden',
};
const MOSAIC_SIZES: Record<MosaicTile, string> = {
  seule: '(min-width: 1200px) 1150px, (min-width: 640px) 100vw, 88vw',
  grande: '(min-width: 1200px) 760px, (min-width: 640px) 66vw, 88vw',
  cote: '(min-width: 1200px) 380px, (min-width: 640px) 33vw, 88vw',
  haut: '(min-width: 1200px) 380px, (min-width: 640px) 33vw, 88vw',
  bas: '(min-width: 1200px) 380px, (min-width: 640px) 33vw, 88vw',
  masquee: '88vw',
};
const PILL = 'absolute bottom-3 right-3 items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-ink shadow-card hover:bg-white';

/**
 * Partie navigateur de MediaGallery : vignettes (next/image, rendues par le serveur ; srcset des variantes de largeur
 * quand l'API les fournit, voir VariantImage ; visuel neutre si le fichier manque, voir CardImage) et plein écran (plus grande variante).
 * Une seule image préchargée (`preload`) : la première, la même balise sur mobile et sur ordinateur.
 */
export function GalleryView({ photos, label, layout, fit, labels, className }: Props) {
  const slides = useMemo(() => toSlides(photos), [photos]);
  const [box, setBox] = useState({ open: false, index: 0, session: 0 });
  const [active, setActive] = useState(0);
  const trigger = useRef<HTMLElement | null>(null);
  const total = photos.length;

  // Photo à ouvrir lue sur le bouton (data-open) : un seul gestionnaire pour toutes les vignettes
  const onOpen = (e: MouseEvent<HTMLElement>) => {
    trigger.current = e.currentTarget;
    const index = clampIndex(Number(e.currentTarget.dataset.open), total);
    setBox((b) => ({ open: true, index, session: b.session + 1 }));
  };
  // Échap, bouton Fermer ou clic sur le fond : à la fin de l'animation, le focus revient sur la vignette d'origine
  const onClose = () => setBox((b) => ({ ...b, open: false }));
  const onExited = () => trigger.current?.focus();

  const objectFit = fit === 'contain' ? 'object-contain' : 'object-cover';
  const zoom = (p: GalleryPhoto, i: number, image: ReactNode) => (
    <button type="button" className={ZOOM_BUTTON} aria-label={fill(labels.enlarge, { alt: p.alt })} onClick={onOpen} data-open={i} data-e2e="galerie-vignette">
      {image}
    </button>
  );

  let content: ReactNode;
  if (layout === 'mosaic') {
    content = (
      <div role="region" aria-label={label} className={`-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 sm:mx-0 sm:grid sm:h-[440px] sm:overflow-visible sm:px-0 ${total === 1 ? 'sm:grid-cols-1' : 'sm:grid-cols-[2fr_1fr] sm:grid-rows-2'}`}>
        {photos.map((p, i) => {
          const tile = mosaicTile(i, total);
          return (
            <div key={p.key} className={`relative aspect-[4/3] ${total === 1 ? 'w-full' : 'w-[88%]'} shrink-0 snap-center overflow-hidden bg-page max-sm:rounded-[var(--radius)] sm:aspect-auto sm:w-auto ${MOSAIC_CLASS[tile]}`}>
              {zoom(p, i, <CardImage fallback={PHOTO_ABSENTE} variants={p.variants} src={p.large} alt={p.alt} fill sizes={MOSAIC_SIZES[tile]} className={objectFit} preload={i === 0} />)}
              {showsMoreBadge(i, total) && (
                <button type="button" onClick={onOpen} data-open={MOSAIC_MAX} aria-label={fill(labels.seeAll, { total })} className={`${PILL} hidden sm:inline-flex`} data-e2e="galerie-plus">
                  <Images size={16} aria-hidden />
                  {fill(labels.more, { n: hiddenCount(total) })}
                </button>
              )}
            </div>
          );
        })}
      </div>
    );
  } else if (layout === 'product') {
    const onThumbKey = (e: KeyboardEvent<HTMLDivElement>) => {
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      const next = stepIndex(active, step, total);
      setActive(next);
      e.currentTarget.querySelector<HTMLButtonElement>(`[data-index="${next}"]`)?.focus();
    };
    content = (
      <>
        <div role="region" aria-label={label} className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 sm:mx-0 sm:block sm:overflow-visible sm:px-0">
          {photos.map((p, i) => (
            <div key={p.key} className={`relative aspect-[4/3] ${total === 1 ? 'w-full' : 'w-[88%]'} shrink-0 snap-center overflow-hidden rounded-[var(--radius)] bg-page sm:w-full sm:bg-card sm:shadow-card ${i === active ? '' : 'sm:hidden'}`}>
              {zoom(p, i, <CardImage fallback={PHOTO_ABSENTE} variants={p.variants} src={p.large} alt={p.alt} fill sizes="(min-width: 1200px) 640px, (min-width: 640px) 55vw, 88vw" className={objectFit} preload={i === 0} />)}
            </div>
          ))}
        </div>
        {total > 1 && (
          <div role="group" aria-label={labels.choose} className="mt-2 hidden flex-wrap gap-2 sm:flex" onKeyDown={onThumbKey}>
            {photos.map((p, i) => (
              <button
                key={p.key}
                type="button"
                data-index={i}
                aria-pressed={i === active}
                aria-label={fill(labels.show, { numero: i + 1 })}
                onClick={() => setActive(i)}
                className={`relative size-16 overflow-hidden rounded-lg border-2 bg-page ${i === active ? 'border-brand' : 'border-transparent hover:border-line-strong'}`}
              >
                <CardImage fallback={PHOTO_ABSENTE} variants={p.variants} src={p.small} alt="" fill sizes="64px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </>
    );
  } else if (layout === 'grid') {
    content = (
      <ul className="grid gap-x-4 gap-y-5 sm:grid-cols-2" aria-label={label}>
        {photos.map((p, i) => {
          // Première photo en grand ; la dernière d'un nombre pair prend aussi toute la largeur plutôt que de laisser un vide
          const large = i === 0 || (total % 2 === 0 && i === total - 1);
          return (
            <li key={p.key} className={large ? 'sm:col-span-2' : ''}>
              <figure>
                <div className={`relative overflow-hidden rounded-[var(--radius)] bg-page ${large ? 'aspect-[4/3] sm:aspect-[16/9]' : 'aspect-[4/3]'}`}>
                  {zoom(p, i, <CardImage fallback={PHOTO_ABSENTE} variants={p.variants} src={p.large} alt={p.alt} fill sizes={large ? '(min-width: 1200px) 760px, 100vw' : '(min-width: 1200px) 372px, (min-width: 640px) 50vw, 100vw'} className={objectFit} preload={i === 0} />)}
                </div>
                {p.caption && <figcaption className="mt-2 text-sm text-subtle">{p.caption}</figcaption>}
              </figure>
            </li>
          );
        })}
      </ul>
    );
  } else if (layout === 'strip') {
    content = (
      <div role="region" aria-label={label} className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {photos.map((p, i) => (
          <div key={p.key} className="relative aspect-[4/3] w-[80%] shrink-0 snap-center overflow-hidden rounded-[var(--radius)] bg-page sm:w-72">
            {zoom(p, i, <CardImage fallback={PHOTO_ABSENTE} variants={p.variants} src={p.large} alt={p.alt} fill sizes="(min-width: 640px) 288px, 80vw" className={objectFit} preload={i === 0} />)}
          </div>
        ))}
      </div>
    );
  } else {
    const first = photos[0]!;
    content = (
      <div role="region" aria-label={label} className="relative aspect-[16/8] overflow-hidden rounded-[var(--radius)] bg-page">
        {zoom(first, 0, <CardImage fallback={PHOTO_ABSENTE} variants={first.variants} src={first.large} alt={first.alt} fill sizes="(min-width: 1024px) 760px, 100vw" className={objectFit} preload />)}
        {total > 1 && (
          <button type="button" onClick={onOpen} data-open={0} aria-label={fill(labels.seeAll, { total })} className={`${PILL} inline-flex`} data-e2e="galerie-plus">
            <Images size={16} aria-hidden />
            {fill(labels.count, { n: total })}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={className} onPointerEnter={loadLightbox} onFocusCapture={loadLightbox}>
      {content}
      {box.session > 0 && <GalleryLightbox key={box.session} open={box.open} index={box.index} slides={slides} labels={labels} onClose={onClose} onExited={onExited} />}
    </div>
  );
}
