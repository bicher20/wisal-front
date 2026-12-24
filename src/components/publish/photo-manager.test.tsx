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
  it('deux minutes au plus : la photo est dite non envoyée, le formulaire est libéré ; arrivée après coup, elle est reprise', async () => {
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
      expect(onChanged).not.toHaveBeenCalled();
      await act(async () => { answer(); await vi.advanceTimersByTimeAsync(50); });
      expect(onChanged).toHaveBeenCalledTimes(1);
      expect(screen.queryByText(/L’envoi prend trop de temps/)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
