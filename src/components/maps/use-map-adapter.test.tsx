// @vitest-environment jsdom
import { act, screen, waitFor } from '@testing-library/react';
import { useRef } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import type { MapAdapter } from '@/lib/maps/types';

const creer = vi.hoisted(() => vi.fn());
vi.mock('@/lib/maps/maplibre-adapter', () => ({ createMapLibreAdapter: creer }));
const { DELAI_CARTE_MS, useMapAdapter } = await import('./use-map-adapter');

function Carte() {
  const ref = useRef<HTMLDivElement>(null);
  const { status } = useMapAdapter(ref, { center: { lat: 32, lng: -6 }, zoom: 5, label: 'Carte' });
  return <div ref={ref} data-testid="carte">{status}</div>;
}
const etat = () => screen.getByTestId('carte').textContent;
const config = (tilesUrl: string | null) => fakeApi({ 'GET /api/geo/provider': { body: { map: 'selfhosted', geocoder: 'none', google: null, selfhosted: { tilesUrl, attribution: '' }, month: '' } } });
const adapter = () => ({ kind: 'selfhosted', destroy: vi.fn() }) as unknown as MapAdapter;

beforeEach(() => {
  setupScreen();
  vi.stubGlobal('IntersectionObserver', undefined);
  creer.mockReset();
});

describe('carte : jamais un cadre qui charge sans fin (UX-004)', () => {
  it('aucun fournisseur, ou serveur en erreur : indisponible', async () => {
    config(null);
    const { unmount } = renderScreen(<Carte />);
    await waitFor(() => expect(etat()).toBe('unavailable'));
    unmount();
    config('http://tuiles.test');
    creer.mockRejectedValue(new Error('style 503'));
    renderScreen(<Carte />);
    await waitFor(() => expect(etat()).toBe('unavailable'));
  });

  it('serveur muet : indisponible au bout du délai ; une carte arrivée ensuite est fermée', async () => {
    config('http://tuiles.test');
    let arriver: (a: MapAdapter) => void = () => undefined;
    creer.mockReturnValue(new Promise((r) => (arriver = r)));
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      renderScreen(<Carte />);
      await waitFor(() => expect(creer).toHaveBeenCalled());
      expect(etat()).toBe('loading');
      await act(() => vi.advanceTimersByTimeAsync(DELAI_CARTE_MS + 100));
      expect(etat()).toBe('unavailable');
      const tardive = adapter();
      await act(async () => arriver(tardive));
      expect(tardive.destroy).toHaveBeenCalledTimes(1);
      expect(etat()).toBe('unavailable');
    } finally {
      vi.useRealTimers();
    }
  });

  it('carte prête : affichée, et gardée après le délai', async () => {
    config('http://tuiles.test');
    const a = adapter();
    creer.mockResolvedValue(a);
    renderScreen(<Carte />);
    await waitFor(() => expect(etat()).toBe('ready'));
    expect(a.destroy).not.toHaveBeenCalled();
  });
});
