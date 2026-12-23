// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { HeroVideo } from './hero-video';
import { VideoCourte } from './video-courte';
import { VideoFacade } from './video-facade';

const SRC = 'http://media.test/media/v.mp4';
const labels = { play: 'Lire', playWithSound: 'Lire avec le son', pause: 'Mettre la vidéo en pause', resume: 'Reprendre la vidéo', subtitles: 'Français', error: 'Cette vidéo ne peut pas être lue pour le moment.' };
let paused = false;
const video = () => document.querySelector('video')!;

beforeEach(() => {
  setupScreen();
  // jsdom ne lit pas de vidéo : état de lecture simulé, avec les événements du navigateur
  paused = false;
  Object.defineProperty(HTMLMediaElement.prototype, 'paused', { configurable: true, get: () => paused });
  HTMLMediaElement.prototype.play = vi.fn(async function (this: HTMLMediaElement) {
    paused = false;
    fireEvent.play(this);
  });
  HTMLMediaElement.prototype.pause = vi.fn(function (this: HTMLMediaElement) {
    paused = true;
    fireEvent.pause(this);
  });
});

describe('Vidéos : pause, focus et échec (A05-11)', () => {
  it('bandeau : pause puis reprise au clavier ou à la souris', () => {
    render(<HeroVideo src={SRC} poster="/p.webp" position="50% 50%" labels={labels} />);
    fireEvent.click(screen.getByRole('button', { name: labels.pause }));
    expect(video().paused).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: labels.resume }));
    expect(video().paused).toBe(false);
    expect(screen.getByRole('button', { name: labels.pause })).toBeTruthy();
  });

  it('bandeau, lecture automatique refusée (économie d’énergie) : le bouton propose de lire', () => {
    paused = true;
    render(<HeroVideo src={SRC} poster="/p.webp" position="50% 50%" labels={labels} />);
    fireEvent.click(screen.getByRole('button', { name: labels.resume }));
    expect(video().paused).toBe(false);
    expect(screen.getByRole('button', { name: labels.pause })).toBeTruthy();
  });

  it('bandeau, vidéo illisible : l’affiche reste, ni vidéo ni bouton', () => {
    render(<HeroVideo src={SRC} poster="/p.webp" position="50% 50%" labels={labels} />);
    fireEvent.error(document.querySelector('source')!);
    expect(document.querySelector('video')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('vidéo courte : après « Lire », le focus passe au lecteur', () => {
    render(<VideoCourte src={SRC} title="Présentation" labels={labels} />);
    fireEvent.click(screen.getByRole('button', { name: 'Lire' }));
    expect(document.activeElement).toBe(video());
  });

  it('vidéo courte illisible : message au lieu d’un cadre muet', () => {
    render(<VideoCourte src={SRC} title="Présentation" labels={labels} />);
    fireEvent.click(screen.getByRole('button', { name: 'Lire' }));
    fireEvent.error(document.querySelector('source')!);
    expect(screen.getByRole('alert').textContent).toBe(labels.error);
  });

  it('YouTube ou Vimeo : après le clic, le focus passe au lecteur', () => {
    renderScreen(<VideoFacade source="youtube" id="abcdefghijk" title="Présentation" />);
    fireEvent.click(screen.getByRole('button', { name: /Lire la vidéo/ }));
    expect(document.activeElement?.tagName).toBe('IFRAME');
  });
});
