// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { PhotoManager } from './photo-manager';

const warning = vi.hoisted(() => vi.fn());
vi.mock('@heroui/react', async (original) => ({ ...(await original<typeof import('@heroui/react')>()), toast: Object.assign(vi.fn(), { warning, danger: vi.fn(), success: vi.fn() }) }));

beforeEach(() => {
  setupScreen();
  warning.mockClear();
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
  vi.spyOn(URL, 'revokeObjectURL').mockReturnValue();
});

describe('Photo ajoutée à une annonce en ligne (lot B1)', () => {
  it.each([
    ['l’API la renvoie en vérification : prévenu', { status: 'pending_review' }, 1],
    ['l’annonce reste en ligne', { status: 'published' }, 0],
    ['API actuelle, sans statut', {}, 0],
  ])('%s', async (_cas, body, times) => {
    fakeApi({ 'POST /api/immo/my-listings/l1/photos': { status: 201, body: { items: [], ...body } } });
    const onChanged = vi.fn(async () => {});
    const { container } = renderScreen(<PhotoManager listingId="l1" photos={[]} status="published" onChanged={onChanged} />);
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [new File(['x'], 'a.jpg', { type: 'image/jpeg' })] } });
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 0));
    expect(warning).toHaveBeenCalledTimes(times);
  });
});

describe('Envoi sans réponse (K6)', () => {
  it('deux minutes au plus : la photo est dite non envoyée, l’envoi est interrompu et le formulaire libéré (L3)', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      let answer = () => {};
      fakeApi({ 'POST /api/immo/my-listings/l1/photos': () => new Promise((r) => { answer = () => r({ status: 201, body: {} }); }) });
      const onBusy = vi.fn();
      const onChanged = vi.fn(async () => {});
      const { container } = renderScreen(<PhotoManager listingId="l1" photos={[]} onBusy={onBusy} onChanged={onChanged} />);
      fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [new File(['x'], 'a.jpg', { type: 'image/jpeg' })] } });
      await act(() => vi.advanceTimersByTimeAsync(60_000));
      expect(onBusy).toHaveBeenLastCalledWith(true);
      await act(() => vi.advanceTimersByTimeAsync(61_000));
      expect(onBusy).toHaveBeenLastCalledWith(false);
      expect(screen.getByText(/L’envoi prend trop de temps/)).toBeTruthy();
      // Interrompu : sans cela, l'envoi pourrait aboutir après que la personne a remis la photo, qui serait là deux fois
      const sent = vi.mocked(fetch).mock.calls.find((c) => String(c[0]).endsWith('/photos'))!;
      expect(sent[1]?.signal?.aborted).toBe(true);
      // Arrivée malgré tout à l'API juste avant : la liste est relue, la personne la voit avant de recommencer
      expect(onChanged).toHaveBeenCalledTimes(1);
      await act(async () => { answer(); await vi.advanceTimersByTimeAsync(50); });
      expect(screen.getByText(/L’envoi prend trop de temps/)).toBeTruthy();
      // L'API a pu finir après l'interruption : la liste est relue une seconde fois un peu plus tard
      await act(() => vi.advanceTimersByTimeAsync(6_000));
      expect(onChanged).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('image que l’équipe n’a pas classée en photo (UX-002)', () => {
  it('dite « pas affichée sur le site », non comptée, et jamais photo principale', () => {
    const p = (id: string, origine: 'photo' | 'illustration') => ({ id, small: `http://localhost:4000/media/${id}-sm.webp`, large: `http://localhost:4000/media/${id}-lg.webp`, origine });
    renderScreen(<PhotoManager listingId="l1" photos={[p('a', 'illustration'), p('b', 'photo')]} onChanged={async () => {}} />);
    expect(screen.getByText('Illustration, pas affichée sur le site')).toBeTruthy();
    expect(screen.getByText(/^1 photo ·/)).toBeTruthy();
    const items = screen.getAllByRole('listitem');
    expect(items[0]!.textContent).not.toContain('Photo principale');
    expect(items[1]!.textContent).toContain('Photo principale');
  });
});
