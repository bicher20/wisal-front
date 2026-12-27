// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MapSyncProvider, useMapSync } from '@/components/maps/map-sync';
import type { ListingCard } from '@/lib/immo/types';

vi.mock('@/lib/content/use-dictionary', () => ({ useDictionary: () => ({ t: (_k: string, d: string) => d }) }));
let echouer: () => void = () => undefined;
let echouerZone: () => void = () => undefined;
vi.mock('./map-panel', () => ({
  MapPanel: () => {
    echouer = useMapSync().signalerEchec;
    return <div data-testid="carte" />;
  },
}));
vi.mock('@/components/maps', () => ({
  AreaMap: ({ onEchec }: { onEchec: () => void }) => {
    echouerZone = onEchec;
    return <div data-testid="zone" />;
  },
}));
const { Resultats } = await import('./resultats');
const { Situation } = await import('./situation');
afterEach(cleanup);

const local = (lat: number | null) => ({ id: 'a', lat, lng: lat }) as unknown as ListingCard;
const liste = (carte: boolean, l: ListingCard[]) =>
  render(
    <MapSyncProvider>
      <Resultats carte={carte} listings={l}><p>Local à Agdal, Rabat</p></Resultats>
    </MapSyncProvider>,
  );
const section = () => screen.getByRole('region', { name: 'Résultats' });

describe('carte des résultats (UX-004)', () => {
  it('avec un fournisseur : liste et carte côte à côte', () => {
    liste(true, [local(34)]);
    expect(screen.getByTestId('carte')).toBeTruthy();
    expect(section().className).not.toContain('lg:grid-cols-3');
  });

  it('sans fournisseur, ou sans aucune position : ni colonne ni message, la liste s’élargit', () => {
    for (const [carte, lat] of [[false, 34], [true, null]] as const) {
      const { container } = liste(carte, [local(lat)]);
      expect(container.querySelector('aside')).toBeNull();
      expect(container.textContent).toBe('Local à Agdal, Rabat');
      expect(section().className).toContain('lg:grid-cols-3');
      cleanup();
    }
  });

  it('la carte échoue après coup : sa colonne disparaît, la liste reste', () => {
    const { container } = liste(true, [local(34)]);
    act(() => echouer());
    expect(container.querySelector('aside')).toBeNull();
    expect(section().className).toContain('lg:grid-cols-3');
    expect(screen.getByText('Local à Agdal, Rabat')).toBeTruthy();
  });
});

describe('situation d’un bien', () => {
  const center = { lat: 34, lng: -6.8 };
  it('quartier et ville en texte dans tous les cas ; cadre de carte retiré en cas d’échec', () => {
    render(<Situation city="Rabat" district="Agdal" center={center} carte />);
    expect(screen.getByTestId('situation-texte').textContent).toBe('Agdal, Rabat');
    expect(screen.getByTestId('area-map')).toBeTruthy();
    act(() => echouerZone());
    expect(screen.queryByTestId('area-map')).toBeNull();
    expect(screen.getByTestId('situation-texte').textContent).toBe('Agdal, Rabat');
    expect(screen.queryByText(/Zone approximative/)).toBeNull();
  });

  it('sans fournisseur ou sans position : texte seul', () => {
    for (const [carte, c] of [[false, center], [true, null]] as const) {
      render(<Situation city="Fès" district={null} center={c} carte={carte} />);
      expect(screen.getByTestId('situation-texte').textContent).toBe('Fès');
      expect(screen.queryByTestId('area-map')).toBeNull();
      cleanup();
    }
  });
});
