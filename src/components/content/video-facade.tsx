'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Play } from '@phosphor-icons/react/dist/ssr';
import { useEffect, useRef, useState } from 'react';
import { trackVideo } from '@/lib/stats/auto';

/**
 * Vidéo YouTube (youtube-nocookie.com) ou Vimeo (dnt=1) chargée seulement au clic : la page ne télécharge ni lecteur
 * ni traceur tant que le visiteur ne lance pas la vidéo (performance et vie privée). Avant le clic : vignette + bouton.
 */
export function VideoFacade({ source, id, title, poster }: { source: 'youtube' | 'vimeo'; id: string; title: string; poster?: string | undefined }) {
  const { t: tf } = useDictionary();
  const [play, setPlay] = useState(false);
  const player = useRef<HTMLIFrameElement>(null);
  // Le bouton disparaît au clic : le focus passe au lecteur (A05-11)
  useEffect(() => {
    if (play) player.current?.focus();
  }, [play]);
  const src = source === 'youtube' ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0` : `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1`;
  const thumb = poster ?? (source === 'youtube' ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : undefined);
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-[var(--radius)] border border-line bg-ink">
      {play ? (
        <iframe ref={player} src={src} title={title} className="absolute inset-0 size-full" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      ) : (
        <button type="button" onClick={() => { setPlay(true); trackVideo(source); }} className="group absolute inset-0 flex size-full items-center justify-center" aria-label={tf('site.commun.lire_la_video_title', 'Lire la vidéo : {title}', { title })}>
          {/* eslint-disable-next-line @next/next/no-img-element -- vignette externe légère, sans optimisation */}
          {thumb && <img src={thumb} alt="" loading="lazy" className="absolute inset-0 size-full object-cover opacity-90" />}
          <span className="relative flex size-16 items-center justify-center rounded-full bg-brand text-white transition-colors group-hover:bg-brand-hover">
            <Play size={28} weight="fill" aria-hidden />
          </span>
        </button>
      )}
    </div>
  );
}
