import { hasRemoteMatch } from 'next/dist/shared/lib/match-remote-pattern';
import { describe, expect, it } from 'vitest';
import { motifImages } from '../images-distantes';

/** Avec les règles de Next.js lui-même : une adresse refusée répond 400 et l'image est cassée. */
const admise = (media: string, image: string) => hasRemoteMatch([], [motifImages(new URL(media))], new URL(image));

describe('images redimensionnées par le site', () => {
  it.each([
    ['https://media.wisal.ma', 'https://media.wisal.ma/cms/a-lg.webp'],
    ['https://media.wisal.ma/', 'https://media.wisal.ma/inspirations/b/c-lg.webp'],
    ['http://localhost:8080', 'http://localhost:8080/cms/a-lg.webp'],
    ['http://localhost:4000/media', 'http://localhost:4000/media/cms/a-lg.webp'],
    ['http://localhost:4000/media/', 'http://localhost:4000/media/cms/a-lg.webp'],
  ])('%s : %s admise', (media, image) => expect(admise(media, image)).toBe(true));

  it('rien d’autre : autre domaine, autre port, hors du sous-dossier', () => {
    expect(admise('https://media.wisal.ma', 'https://ailleurs.example/cms/a-lg.webp')).toBe(false);
    expect(admise('http://localhost:8080', 'http://localhost:9090/cms/a-lg.webp')).toBe(false);
    expect(admise('http://localhost:4000/media', 'http://localhost:4000/private/a-lg.webp')).toBe(false);
  });
});
