import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Fournisseur Google simulé : on vérifie les options transmises (clé fournie par l'API, langue, région Maroc),
 * l'absence de masquage des mentions Google et le contrat commun (vue, clic, marqueurs, cercle).
 */
const setOptions = vi.fn();
const listeners: Record<string, ((e?: unknown) => void)[]> = {};
const mapCalls: { opts?: Record<string, unknown>; setOptions: unknown[]; zoom: number } = { setOptions: [], zoom: 5 };
const circles: { opts: Record<string, unknown>; map: unknown }[] = [];

class FakeLatLng {
  constructor(private a: number, private b: number) {}
  lat() { return this.a; }
  lng() { return this.b; }
}
class FakeMap {
  constructor(_el: HTMLElement, opts: Record<string, unknown>) {
    mapCalls.opts = opts;
  }
  addListener(ev: string, cb: (e?: unknown) => void) {
    (listeners[ev] ??= []).push(cb);
    return { remove: () => (listeners[ev] = listeners[ev]!.filter((x) => x !== cb)) };
  }
  getBounds() { return { getNorthEast: () => new FakeLatLng(34, -6), getSouthWest: () => new FakeLatLng(33, -8) }; }
  getCenter() { return new FakeLatLng(33.5, -7); }
  getZoom() { return mapCalls.zoom; }
  setZoom(z: number) { mapCalls.zoom = z; }
  panTo() {}
  setCenter() {}
  fitBounds() {}
  setOptions(o: unknown) { mapCalls.setOptions.push(o); }
}
class FakeOverlay {
  map: unknown = null;
  setMap(m: unknown) { this.map = m; if (m) (this as unknown as { onAdd(): void }).onAdd(); else (this as unknown as { onRemove(): void }).onRemove(); }
  getPanes() { return { overlayMouseTarget: { appendChild: (e: FakeEl) => body.add(e) } }; }
  getProjection() { return { fromLatLngToDivPixel: () => ({ x: 100, y: 50 }), fromContainerPixelToLatLng: () => new FakeLatLng(33.6, -7.6) }; }
}
class FakeCircle {
  constructor(o: Record<string, unknown>) { circles.push({ opts: o, map: o.map }); }
  setOptions() {}
  setMap() {}
}

/** Éléments HTML minimaux (pas de DOM dans les tests unitaires). */
const body = new Set<FakeEl>();
class FakeEl {
  style: Record<string, string> = {};
  attrs: Record<string, string> = {};
  offsetWidth = 40;
  offsetHeight = 20;
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  getAttribute(k: string) { return this.attrs[k] ?? null; }
  addEventListener() {}
  remove() { body.delete(this); }
  replaceChildren() {}
}
const el = () => new FakeEl() as unknown as HTMLElement;

vi.mock('@googlemaps/js-api-loader', () => ({
  setOptions: (o: unknown) => setOptions(o),
  importLibrary: async () => ({ Map: FakeMap, OverlayView: FakeOverlay, Circle: FakeCircle }),
}));

beforeEach(() => {
  (globalThis as unknown as { google: unknown }).google = {
    maps: {
      LatLng: FakeLatLng,
      Point: class { constructor(public x: number, public y: number) {} },
      event: {
        addListenerOnce: (_m: unknown, _ev: string, cb: () => void) => cb(),
        clearInstanceListeners: () => {},
      },
    },
  };
});

describe('adaptateur Google Maps (simulé)', () => {
  it('charge l’API avec la clé navigateur fournie, en français et pour le Maroc', async () => {
    const { createGoogleAdapter } = await import('../google-adapter');
    const container = el();
    const a = await createGoogleAdapter(container, { apiKey: 'cle-navigateur-fictive', mapId: null, center: { lat: 33.57, lng: -7.59 }, zoom: 12, label: 'Carte' });
    expect(setOptions).toHaveBeenCalledWith(expect.objectContaining({ key: 'cle-navigateur-fictive', language: 'fr', region: 'MA' }));
    expect(a.kind).toBe('google');
    // Mentions et logo Google jamais masqués ; pas de Street View ni de POI cliquables
    expect(mapCalls.opts).not.toHaveProperty('disableDefaultUI');
    expect(mapCalls.opts).toMatchObject({ clickableIcons: false, streetViewControl: false });
    expect(container.getAttribute('aria-label')).toBe('Carte');
  });

  it('contrat commun : vue, clic, marqueur HTML déplaçable, cercle', async () => {
    const { createGoogleAdapter } = await import('../google-adapter');
    const a = await createGoogleAdapter(el(), { apiKey: 'k', mapId: null, center: { lat: 33.57, lng: -7.59 }, zoom: 12, label: 'Carte' });
    expect(a.getView().bounds).toEqual({ west: -8, south: 33, east: -6, north: 34 });

    const clicks: unknown[] = [];
    a.onClick((p) => clicks.push(p));
    listeners.click!.at(-1)!({ latLng: new FakeLatLng(33.59, -7.62) });
    expect(clicks).toEqual([{ lat: 33.59, lng: -7.62 }]);

    const pill = el();
    const m = a.addMarker({ lat: 33.58, lng: -7.63 }, pill, { zIndex: 3 });
    expect(body.has(pill as unknown as FakeEl)).toBe(true);
    expect(pill.style.zIndex).toBe('3');
    m.remove();
    expect(body.has(pill as unknown as FakeEl)).toBe(false);

    a.setCircle({ lat: 33.58, lng: -7.63 }, 600);
    expect(circles.at(-1)!.opts).toMatchObject({ radius: 600, clickable: false });
  });
});
