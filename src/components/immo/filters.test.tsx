// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { ImmoFilters } from './filters';

beforeEach(setupScreen);
const meta = { transactions: { rent: 'Location', sale: 'Vente' }, categories: { bare_premises: 'Local nu' }, priceUnits: {} };
const ouvrir = (searchParams: string) => renderScreen(<NuqsTestingAdapter searchParams={searchParams}><ImmoFilters meta={meta} /></NuqsTestingAdapter>);

describe('filtres de l’immobilier (UX-014)', () => {
  it('l’essentiel sur une ligne ; le nombre de filtres actifs du panneau est visible', async () => {
    const { container } = ouvrir('?city=Rabat&minSurface=80&parking=true');
    const ligne = container.querySelector<HTMLElement>('[data-filtres-essentiels]')!;
    expect(within(ligne).getAllByRole('button').map((b) => b.textContent)).toHaveLength(5);
    expect(ligne.textContent).not.toMatch(/Surface min|Ascenseur/);
    const plus = within(ligne).getByRole('button', { name: /Plus de filtres/ });
    expect(plus.textContent).toContain('(2)');
    // Téléphone : tous les filtres actifs, ville comprise
    expect(screen.getByRole('button', { name: /^Filtres/ }).textContent).toContain('(3)');
    fireEvent.click(plus);
    const panneau = await screen.findByRole('dialog');
    expect(within(panneau).getByRole('button', { name: 'Parking' }).getAttribute('aria-pressed')).toBe('true');
    expect(panneau.textContent).toMatch(/Surface min/);
  });

  it('sans filtre actif : aucun nombre', () => {
    const { container } = ouvrir('');
    expect(container.textContent).not.toMatch(/\(\d+\)/);
  });
});
