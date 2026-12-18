import { describe, expect, it } from 'vitest';
import { buildCsp } from '../csp';

const prod = buildCsp({ siteUrl: 'https://wisal.ma', apiUrl: 'https://api.wisal.ma', mediaUrl: 'https://media.wisal.ma', tilesUrl: 'https://tiles.wisal.ma/morocco.pmtiles' });
const dir = (csp: string, name: string) => csp.split('; ').find((d) => d.startsWith(`${name} `)) ?? '';

describe('politique de sécurité du contenu (CSP) du site', () => {
  it('interdit cadres, plugins, base et formulaires non https en production', () => {
    expect(dir(prod, 'frame-ancestors')).toBe("frame-ancestors 'none'");
    expect(dir(prod, 'object-src')).toBe("object-src 'none'");
    expect(dir(prod, 'base-uri')).toBe("base-uri 'self'");
    expect(dir(prod, 'form-action')).toBe("form-action 'self' https:");
    expect(prod).toContain('upgrade-insecure-requests');
    expect(dir(prod, 'script-src')).not.toContain('unsafe-eval');
    expect(dir(prod, 'script-src')).not.toMatch(/ https: | \*( |$)/);
  });
  it('autorise l’API, les médias, les tuiles et Google (Identity Services, Maps)', () => {
    const connect = dir(prod, 'connect-src');
    for (const o of ['https://api.wisal.ma', 'https://media.wisal.ma', 'https://tiles.wisal.ma', 'https://*.wisal.ma', 'https://*.googleapis.com', 'https://accounts.google.com/gsi/']) expect(connect).toContain(o);
    expect(dir(prod, 'script-src')).toContain('https://accounts.google.com/gsi/client');
    expect(dir(prod, 'script-src')).toContain('https://maps.googleapis.com');
    expect(dir(prod, 'worker-src')).toContain('blob:');
  });
  it('n’envoie rien vers un domaine tiers non listé', () => {
    expect(dir(prod, 'connect-src')).not.toMatch(/ https: | \*( |$)/);
    expect(dir(prod, 'default-src')).toBe("default-src 'self'");
  });
  it('environnement local : localhost autorisé, pas de passage forcé en https', () => {
    const dev = buildCsp({ siteUrl: 'http://localhost:3000', apiUrl: 'http://localhost:4000', dev: true });
    expect(dir(dev, 'connect-src')).toContain('http://localhost:4000');
    expect(dev).not.toContain('upgrade-insecure-requests');
    expect(dir(dev, 'connect-src')).not.toContain('*.localhost');
  });
});
