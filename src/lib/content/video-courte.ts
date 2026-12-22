/**
 * Logique du lecteur des vidéos courtes de la médiathèque (composant `VideoCourte`), sans React ni DOM réel :
 * testable avec un `matchMedia` et un `IntersectionObserver` bouchonnés.
 */

/** Préférence du visiteur : réduire les animations (aucune lecture automatique, même muette). */
export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

/**
 * Cadre réservé avant tout chargement (aucun décalage de mise en page) : ratio de la vidéo d'après la largeur et la
 * hauteur enregistrées par la médiathèque, 16:9 si elles manquent ; un portrait (9:16) est limité en largeur.
 */
export function videoFrame(width: number | null | undefined, height: number | null | undefined): { ratio: string; portrait: boolean } {
  if (!width || !height || width <= 0 || height <= 0) return { ratio: '16 / 9', portrait: false };
  return { ratio: `${width} / ${height}`, portrait: height > width };
}

type VideoLike = { muted: boolean; loop: boolean; paused: boolean; play: () => Promise<void> | void; pause: () => void };
type MotionQuery = { matches: boolean; addEventListener?: (t: 'change', l: () => void) => void; removeEventListener?: (t: 'change', l: () => void) => void };
type Observer = { observe: (el: never) => void; disconnect: () => void };
export type LoopEnv = {
  matchMedia?: ((q: string) => MotionQuery) | undefined;
  IntersectionObserver?: (new (cb: (entries: { isIntersecting: boolean }[]) => void, opts?: { threshold?: number }) => Observer) | undefined;
};
export type MutedLoop = { hold: (paused: boolean) => void; stop: () => void };

const browserEnv = (): LoopEnv => ({
  matchMedia: typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? (q) => window.matchMedia(q) : undefined,
  IntersectionObserver: typeof window !== 'undefined' ? (window.IntersectionObserver as unknown as LoopEnv['IntersectionObserver']) : undefined,
});

/**
 * Lecture muette en boucle (option « lecture auto muette » du bloc) : la vidéo tourne, toujours muette, seulement
 * quand elle est au moins à moitié visible, que le visiteur n'a pas demandé de réduire les animations (suivi en direct)
 * et qu'il ne l'a pas mise en pause (`hold`). Sinon elle est arrêtée ; si elle n'a jamais tourné, l'affiche reste fixe.
 * Sans IntersectionObserver ou matchMedia (vieux navigateur), rien ne démarre : `null`.
 */
export function startMutedLoop(video: VideoLike, onPlaying: (playing: boolean) => void, env: LoopEnv = browserEnv()): MutedLoop | null {
  if (!env.matchMedia || !env.IntersectionObserver) return null;
  const motion = env.matchMedia(REDUCED_MOTION);
  let visible = false;
  let held = false;
  let stopped = false;
  const sync = () => {
    if (stopped) return;
    if (visible && !held && !motion.matches) {
      video.muted = true;
      video.loop = true;
      onPlaying(true);
      const p = video.play();
      if (p && typeof p.catch === 'function') p.catch(() => onPlaying(false));
    } else {
      if (!video.paused) video.pause();
      onPlaying(false);
    }
  };
  const io = new env.IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    sync();
  }, { threshold: 0.5 });
  io.observe(video as never);
  motion.addEventListener?.('change', sync);
  return {
    hold(paused) {
      held = paused;
      sync();
    },
    stop() {
      stopped = true;
      io.disconnect();
      motion.removeEventListener?.('change', sync);
    },
  };
}
