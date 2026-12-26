'use client';

import { Pause, Play, SpeakerHigh } from '@phosphor-icons/react/dist/ssr';
import { useEffect, useRef, useState } from 'react';
import { startMutedLoop, videoFrame, type MutedLoop } from '@/lib/content/video-courte';
import { trackVideo } from '@/lib/stats/auto';

/** Libellés du lecteur, lus dans le dictionnaire par le rendu serveur des blocs (modifiables dans l'admin). */
export type VideoCourteLabels = { play: string; playWithSound: string; pause: string; resume: string; subtitles: string; error: string };

export type VideoCourteProps = {
  src: string;
  poster?: string | undefined;
  /** Sous-titres WebVTT de la médiathèque (facultatifs) */
  captions?: string | undefined;
  title: string;
  width?: number | null | undefined;
  height?: number | null | undefined;
  /** Option « lecture auto muette » du bloc */
  autoplayMuted?: boolean | undefined;
  labels: VideoCourteLabels;
};

/**
 * Vidéo courte de la médiathèque (vidéos de marque de ~17 s, 16:9 ou 9:16, voix off), lue par le lecteur natif du
 * navigateur : pas de lecteur tiers (YouTube et Vimeo passent par `VideoFacade`).
 * - Rien n'est téléchargé avant la lecture (`preload="none"`) ; l'affiche WebP de la médiathèque tient la place.
 * - Jamais de son sans clic : la vidéo est muette tant que le visiteur n'a pas appuyé sur « Lire ».
 * - Option « lecture auto muette » : boucle muette seulement quand la vidéo est visible et sans « réduire les
 *   animations » (voir `startMutedLoop`), avec un bouton de pause ; « Lire avec le son » reprend au début.
 * - Fichier illisible : message à la place de la vidéo.
 * - Cadre au ratio de la vidéo, réservé dès le rendu serveur : aucun décalage de mise en page.
 */
export function VideoCourte({ src, poster, captions, title, width, height, autoplayMuted = false, labels }: VideoCourteProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const loop = useRef<MutedLoop | null>(null);
  const [sound, setSound] = useState(false);
  const [looping, setLooping] = useState(false);
  const [held, setHeld] = useState(false);
  const [failed, setFailed] = useState(false);
  const frame = videoFrame(width, height);

  // Le bouton « Lire » disparaît au clic : le focus passe au lecteur, sinon le clavier repartirait du haut de la page
  useEffect(() => {
    if (sound) ref.current?.focus();
  }, [sound]);

  useEffect(() => {
    const v = ref.current;
    if (!v || !autoplayMuted) return;
    v.muted = true;
    const c = startMutedLoop(v, setLooping);
    loop.current = c;
    return () => {
      c?.stop();
      loop.current = null;
    };
  }, [autoplayMuted]);

  const playWithSound = () => {
    const v = ref.current;
    if (!v) return;
    trackVideo('fichier');
    loop.current?.stop();
    loop.current = null;
    const fromLoop = looping || held;
    setLooping(false);
    setSound(true);
    v.loop = false;
    v.muted = false;
    if (fromLoop) v.currentTime = 0;
    const p = v.play();
    if (p && typeof p.catch === 'function') p.catch(() => undefined);
  };

  const togglePause = () => {
    const next = !held;
    setHeld(next);
    loop.current?.hold(next);
  };

  return (
    <div className={frame.portrait ? 'mx-auto w-full max-w-sm' : 'w-full'}>
      <div className="relative w-full overflow-hidden rounded-[1.75rem] bg-ink" style={{ aspectRatio: frame.ratio }} data-video-courte="">
        <video
          ref={ref}
          className="absolute inset-0 size-full object-cover"
          preload="none"
          poster={poster}
          playsInline
          muted={!sound}
          controls={sound}
          tabIndex={sound ? 0 : undefined}
          onError={() => setFailed(true)}
          width={width ?? undefined}
          height={height ?? undefined}
          aria-label={title}
          crossOrigin={captions ? 'anonymous' : undefined}
        >
          <source src={src} type="video/mp4" onError={() => setFailed(true)} />
          {captions && <track kind="subtitles" src={captions} srcLang="fr" label={labels.subtitles} default />}
        </video>
        {failed && (
          <p role="alert" className="absolute inset-0 z-10 flex items-center justify-center bg-ink p-6 text-center font-semibold text-white">
            {labels.error}
          </p>
        )}
        {!sound && !failed && (
          <button
            type="button"
            onClick={playWithSound}
            aria-label={looping || held ? labels.playWithSound : labels.play}
            className="group absolute inset-0 flex size-full items-center justify-center focus-visible:[outline-offset:-6px]"
          >
            <span className="relative flex size-16 items-center justify-center rounded-full bg-brand text-white shadow-float transition-colors group-hover:bg-brand-hover">
              {looping || held ? <SpeakerHigh size={28} weight="fill" aria-hidden /> : <Play size={28} weight="fill" aria-hidden />}
            </span>
          </button>
        )}
        {!sound && !failed && autoplayMuted && (looping || held) && (
          <button
            type="button"
            onClick={togglePause}
            aria-label={held ? labels.resume : labels.pause}
            className="absolute right-3 top-3 z-10 flex size-11 items-center justify-center rounded-full bg-white/90 text-ink shadow-card transition-colors hover:bg-white"
          >
            {held ? <Play size={20} weight="fill" aria-hidden /> : <Pause size={20} weight="fill" aria-hidden />}
          </button>
        )}
      </div>
    </div>
  );
}
