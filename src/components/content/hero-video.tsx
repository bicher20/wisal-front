'use client';

import { Pause, Play } from '@phosphor-icons/react/dist/ssr';
import { useEffect, useRef, useState } from 'react';

/**
 * Vidéo décorative du bandeau : muette, en boucle, avec un bouton pause (WCAG 2.2.2, A05-11). L'affiche est rendue dessous
 * par la page : elle reste seule si le visiteur a demandé moins d'animations ou si la vidéo est illisible.
 */
export function HeroVideo({ src, poster, position, labels }: { src: string; poster: string; position: string; labels: { pause: string; resume: string } }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  const [failed, setFailed] = useState(false);
  // Lecture automatique refusée (économie d'énergie) ou pas encore partie : le bouton dit ce qui se passe vraiment
  useEffect(() => {
    if (ref.current) setPlaying(!ref.current.paused);
  }, []);
  if (failed) return null;
  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (!v.paused) return v.pause();
    void Promise.resolve(v.play()).catch(() => setPlaying(false));
  };
  const fail = () => setFailed(true);
  return (
    <>
      <video ref={ref} autoPlay muted loop playsInline preload="metadata" poster={poster} aria-hidden onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={fail} className="absolute inset-0 size-full object-cover motion-reduce:hidden" style={{ objectPosition: position }}>
        <source src={src} type="video/mp4" onError={fail} />
      </video>
      <button type="button" onClick={toggle} aria-label={playing ? labels.pause : labels.resume} className="absolute bottom-3 end-3 z-10 flex size-11 items-center justify-center rounded-full bg-white/90 text-ink shadow-card transition-colors hover:bg-white motion-reduce:hidden">
        {playing ? <Pause size={20} weight="fill" aria-hidden /> : <Play size={20} weight="fill" aria-hidden />}
      </button>
    </>
  );
}
