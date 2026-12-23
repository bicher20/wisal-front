import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { VideoCourte, type VideoCourteProps } from '@/components/content/video-courte';
import { REDUCED_MOTION, startMutedLoop, videoFrame, type LoopEnv } from '../video-courte';

const labels = { play: 'Lire la vidéo : Wisal', playWithSound: 'Lire avec le son : Wisal', pause: 'Mettre la vidéo en pause', resume: 'Reprendre la vidéo', subtitles: 'Français', error: 'Vidéo illisible' };
const base: VideoCourteProps = { src: 'https://media.test/cms/a.mp4?v=1', poster: 'https://media.test/cms/a-poster.webp?v=1', title: 'Wisal en 17 secondes', width: 1280, height: 720, labels };
const html = (p: Partial<VideoCourteProps> = {}) => renderToStaticMarkup(createElement(VideoCourte, { ...base, ...p }));

describe('VideoCourte : rendu serveur', () => {
  it('affiche WebP, rien de chargé avant le clic, lecture en ligne, muette, sans contrôles ni lecture automatique', () => {
    const h = html();
    expect(h).toContain('poster="https://media.test/cms/a-poster.webp?v=1"');
    expect(h).toContain('preload="none"');
    expect(h).toMatch(/playsInline=""|playsinline=""/);
    expect(h).toContain('muted=""');
    expect(h).not.toMatch(/autoplay/i);
    expect(h).not.toContain('controls=""');
    expect(h).toContain('<source src="https://media.test/cms/a.mp4?v=1" type="video/mp4"/>');
  });

  it('bouton accessible de lecture (libellé du dictionnaire), sans bouton de pause hors lecture muette', () => {
    const h = html();
    expect(h).toMatch(/<button type="button" aria-label="Lire la vidéo : Wisal"/);
    expect(h).not.toContain('Mettre la vidéo en pause');
    // L'option « lecture auto muette » ne lance rien au rendu serveur : l'affiche reste fixe jusqu'à ce que le navigateur décide
    const auto = html({ autoplayMuted: true });
    expect(auto).not.toMatch(/autoplay/i);
    expect(auto).toContain('muted=""');
  });

  it('sous-titres : <track> WebVTT en français si un fichier est fourni (lecteur en crossorigin anonyme)', () => {
    const h = html({ captions: 'https://media.test/cms/a.vtt?v=2' });
    expect(h).toContain('<track kind="subtitles" src="https://media.test/cms/a.vtt?v=2" srcLang="fr" label="Français" default=""/>');
    expect(h).toContain('crossorigin="anonymous"');
    const sans = html();
    expect(sans).not.toContain('<track');
    expect(sans).not.toContain('crossorigin');
  });

  it('cadre au ratio de la vidéo (aucun décalage) : 16:9, 9:16 limité en largeur, 16:9 par défaut', () => {
    expect(html()).toContain('aspect-ratio:1280 / 720');
    const portrait = html({ width: 720, height: 1280 });
    expect(portrait).toContain('aspect-ratio:720 / 1280');
    expect(portrait).toContain('max-w-sm');
    expect(html({ width: null, height: null })).toContain('aspect-ratio:16 / 9');
    expect(videoFrame(1080, 1920)).toEqual({ ratio: '1080 / 1920', portrait: true });
    expect(videoFrame(0, 720)).toEqual({ ratio: '16 / 9', portrait: false });
  });
});

/** Faux navigateur : vidéo, IntersectionObserver et matchMedia bouchonnés. */
function fakes(reduce: boolean) {
  const video = { muted: false, loop: false, paused: true, play: vi.fn(() => { video.paused = false; return Promise.resolve(); }), pause: vi.fn(() => { video.paused = true; }) };
  let onIntersect: (e: { isIntersecting: boolean }[]) => void = () => undefined;
  const listeners: (() => void)[] = [];
  const motion = { matches: reduce, addEventListener: (_: 'change', l: () => void) => listeners.push(l), removeEventListener: vi.fn() };
  const matchMedia = vi.fn(() => motion);
  const disconnect = vi.fn();
  class IO {
    constructor(cb: (e: { isIntersecting: boolean }[]) => void) {
      onIntersect = cb;
    }
    observe() {}
    disconnect = disconnect;
  }
  const env: LoopEnv = { matchMedia, IntersectionObserver: IO };
  return { video, env, matchMedia, motion, disconnect, see: (v: boolean) => onIntersect([{ isIntersecting: v }]), changeMotion: (r: boolean) => ((motion.matches = r), listeners.forEach((l) => l())) };
}

describe('VideoCourte : lecture muette en boucle', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('visible et sans « réduire les animations » : lecture muette en boucle ; hors écran : pause', () => {
    const f = fakes(false);
    const playing = vi.fn();
    startMutedLoop(f.video, playing, f.env);
    expect(f.matchMedia).toHaveBeenCalledWith(REDUCED_MOTION);
    expect(f.video.play).not.toHaveBeenCalled();
    f.see(true);
    expect(f.video.play).toHaveBeenCalledTimes(1);
    expect(f.video).toMatchObject({ muted: true, loop: true });
    expect(playing).toHaveBeenLastCalledWith(true);
    f.see(false);
    expect(f.video.pause).toHaveBeenCalled();
    expect(playing).toHaveBeenLastCalledWith(false);
  });

  it('« réduire les animations » : jamais de lecture, l’affiche reste fixe ; suivi si la préférence change', () => {
    const f = fakes(true);
    startMutedLoop(f.video, vi.fn(), f.env);
    f.see(true);
    expect(f.video.play).not.toHaveBeenCalled();
    f.changeMotion(false);
    expect(f.video.play).toHaveBeenCalledTimes(1);
    f.changeMotion(true);
    expect(f.video.pause).toHaveBeenCalled();
    expect(f.video.paused).toBe(true);
  });

  it('pause du visiteur, arrêt du suivi, jamais de son', () => {
    const f = fakes(false);
    const c = startMutedLoop(f.video, vi.fn(), f.env)!;
    f.see(true);
    c.hold(true);
    expect(f.video.paused).toBe(true);
    f.see(true);
    expect(f.video.play).toHaveBeenCalledTimes(1);
    c.hold(false);
    expect(f.video.play).toHaveBeenCalledTimes(2);
    expect(f.video.muted).toBe(true);
    c.stop();
    expect(f.disconnect).toHaveBeenCalled();
    f.see(true);
    expect(f.video.play).toHaveBeenCalledTimes(2);
  });

  it('navigateur réel (window.matchMedia bouchonné) ; sans IntersectionObserver, rien ne démarre', () => {
    const f = fakes(true);
    vi.stubGlobal('window', { matchMedia: f.matchMedia, IntersectionObserver: f.env.IntersectionObserver });
    expect(startMutedLoop(f.video, vi.fn())).not.toBeNull();
    f.see(true);
    expect(f.matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
    expect(f.video.play).not.toHaveBeenCalled();
    vi.stubGlobal('window', { matchMedia: f.matchMedia });
    expect(startMutedLoop(f.video, vi.fn())).toBeNull();
  });
});
