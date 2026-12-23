// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { ImmoFilters } from './immo/filters';
import { MoreMenu } from './more-menu';
import { Segmented } from './publish/fields';

vi.mock('next/navigation', () => ({ usePathname: () => '/', useRouter: () => ({}), useSearchParams: () => new URLSearchParams() }));
beforeEach(() => {
  setupScreen();
  fakeApi({});
});

describe('Clavier (A05-12)', () => {
  it('filtre Immo : boutons à bascule, plus de faux boutons radio', () => {
    renderScreen(<NuqsTestingAdapter searchParams="?transaction=rent"><ImmoFilters meta={{ transactions: { rent: 'Location', sale: 'Vente' }, categories: {}, priceUnits: {} }} /></NuqsTestingAdapter>);
    const group = screen.getByRole('group', { name: 'Type de transaction' });
    expect(within(group).getByRole('button', { name: 'Location' }).getAttribute('aria-pressed')).toBe('true');
    expect(within(group).getByRole('button', { name: 'Vente' }).getAttribute('aria-pressed')).toBe('false');
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
  });

  it('choix exclusif d’un formulaire : un seul arrêt de tabulation, flèches, Début et Fin', () => {
    function Form() {
      const [v, setV] = useState('');
      return <Segmented label="État" value={v} onChange={setV} options={[['a', 'Neuf'], ['b', 'Bon'], ['c', 'Usé']]} />;
    }
    render(<Form />);
    const radios = screen.getAllByRole('radio');
    const stops = () => radios.map((r) => r.tabIndex);
    expect(stops()).toEqual([0, -1, -1]);
    radios[0]!.focus();
    fireEvent.keyDown(radios[0]!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(radios[1]);
    expect(radios[1]!.getAttribute('aria-checked')).toBe('true');
    expect(stops()).toEqual([-1, 0, -1]);
    fireEvent.keyDown(radios[1]!, { key: 'End' });
    expect(document.activeElement).toBe(radios[2]);
    fireEvent.keyDown(radios[2]!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(radios[0]);
    fireEvent.keyDown(radios[0]!, { key: 'ArrowLeft' });
    expect(radios[2]!.getAttribute('aria-checked')).toBe('true');
  });

  it('menu « Plus » : fermé par Échap (focus rendu au bouton), un clic dehors, un lien choisi ou un retour arrière', () => {
    render(
      <MoreMenu summaryClassName="" summary="Plus">
        <a href="#x">Laboratoires</a>
      </MoreMenu>,
    );
    const details = document.querySelector('details')!;
    const show = () => {
      details.open = true;
      expect(details.open).toBe(true);
    };
    show();
    screen.getByText('Laboratoires').focus();
    fireEvent.keyDown(screen.getByText('Laboratoires'), { key: 'Escape' });
    expect(details.open).toBe(false);
    expect(document.activeElement).toBe(document.querySelector('summary'));
    show();
    fireEvent.pointerDown(screen.getByText('Laboratoires'));
    expect(details.open).toBe(true);
    fireEvent.pointerDown(document.body);
    expect(details.open).toBe(false);
    show();
    fireEvent.click(screen.getByText('Laboratoires'));
    expect(details.open).toBe(false);
    show();
    fireEvent.popState(window);
    expect(details.open).toBe(false);
  });
});
