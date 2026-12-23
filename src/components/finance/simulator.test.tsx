// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { Simulator } from './simulator';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => '/finance', useRouter: () => ({}) }));
const META = { indicativeRates: { credit: { min: 5, max: 7 }, leasing: { min: 6, max: 9 } }, disclaimer: 'Estimation indicative.' };

beforeEach(setupScreen);

describe('Simulateur : durée maximale du leasing (A02-13)', () => {
  it('crédit sur 180 mois puis leasing : durée ramenée à 84 mois, aussi dans la demande', async () => {
    fakeApi({});
    renderScreen(<Simulator meta={META as unknown as Parameters<typeof Simulator>[0]['meta']} />);
    const link = () => screen.getByRole('link', { name: /Demander ce financement/ }).getAttribute('href');
    const slider = document.querySelectorAll<HTMLInputElement>('input[type="range"]')[2]!;
    fireEvent.change(slider, { target: { value: '180' } });
    await waitFor(() => expect(link()).toContain('duree=180'));
    fireEvent.click(screen.getByRole('tab', { name: 'Leasing' }));
    await waitFor(() => expect(link()).toContain('type=leasing'));
    expect(link()).toContain('duree=84');
    // Retour au crédit : la durée choisie en leasing reste
    fireEvent.click(screen.getByRole('tab', { name: 'Crédit bancaire' }));
    await waitFor(() => expect(link()).toContain('type=credit'));
    expect(link()).toContain('duree=84');
  });
});
