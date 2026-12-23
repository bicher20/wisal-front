// @vitest-environment jsdom
import { act, fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ContactPanel } from '@/components/immo/contact-panel';
import { fakeApi, renderScreen, setupScreen } from './ecran';

vi.mock('next/navigation', () => ({ useRouter: () => ({}), usePathname: () => '/immo', useSearchParams: () => new URLSearchParams() }));
beforeEach(setupScreen);

describe('Formulaire sans compte ouvert pendant une panne', () => {
  it('la session relue au retour du réseau n’efface pas la saisie', async () => {
    let status = 503;
    fakeApi({ 'GET /api/auth/me': async () => (await new Promise((r) => setTimeout(r, 20)), { status, body: { code: 'X', message: 'x' } }) });
    const { client } = renderScreen(<ContactPanel listingId="l1" slug="local" title="Local" contactMode="wisal" />);
    const name = (await screen.findAllByRole('textbox'))[0] as HTMLInputElement;
    fireEvent.change(name, { target: { value: 'Visiteur fictif' } });
    status = 401;
    await act(async () => {
      await client.refetchQueries({ queryKey: ['me'] });
      await new Promise((r) => setTimeout(r, 50));
    });
    expect(name.isConnected).toBe(true);
    expect(name.value).toBe('Visiteur fictif');
  });
});
