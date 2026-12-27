// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { CapacityCalculator } from './capacity';
import { Simulator } from './simulator';

const adresse = vi.hoisted(() => ({ valeur: '' }));
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(adresse.valeur), usePathname: () => '/finance', useRouter: () => ({}) }));
const META = { indicativeRates: { credit: { min: 5, max: 7 }, leasing: { min: 6, max: 9 } }, disclaimer: 'Estimation indicative.' };

beforeEach(() => {
  adresse.valeur = '';
  setupScreen();
});

describe('Simulateur : durée maximale du leasing (A02-13)', () => {
  it('crédit sur 180 mois puis leasing : durée ramenée à 84 mois, aussi dans la demande', async () => {
    fakeApi({});
    renderScreen(<Simulator meta={META as unknown as Parameters<typeof Simulator>[0]['meta']} />);
    const link = () => screen.getByRole('link', { name: /Demander ce financement/ }).getAttribute('href');
    const slider = document.querySelectorAll<HTMLInputElement>('input[type="range"]')[2]!;
    fireEvent.change(slider, { target: { value: '15' } });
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

const meta = META as unknown as Parameters<typeof Simulator>[0]['meta'];
const curseur = (n: number) => document.querySelectorAll<HTMLInputElement>('input[type="range"]')[n]!;
const demande = () => new URL(screen.getByRole('link', { name: /Demander ce financement/ }).getAttribute('href')!, 'http://site.test');
const reglages = () => Object.fromEntries(demande().searchParams);

describe('Simulateur : seul ce que la personne a réglé part vers la demande (UX-019)', () => {
  it('rien de réglé : l’exemple de départ est annoncé et l’adresse n’en dit rien', () => {
    fakeApi({});
    renderScreen(<Simulator meta={meta} />);
    expect(screen.getByText(/^Exemple de départ/)).toBeTruthy();
    expect(demande().pathname + demande().search).toBe('/finance/demande');
    // Le curseur qui redonne la même valeur n'est pas un réglage
    fireEvent.change(curseur(0), { target: { value: '500000' } });
    expect(reglages()).toEqual({});
  });

  it('montant réglé : lui seul ; puis la durée', async () => {
    fakeApi({});
    renderScreen(<Simulator meta={meta} />);
    fireEvent.change(curseur(2), { target: { value: '10' } });
    await waitFor(() => expect(reglages()).toEqual({ duree: '120' }));
    fireEvent.change(curseur(0), { target: { value: '800000' } });
    await waitFor(() => expect(reglages()).toEqual({ montant: '800000', duree: '120' }));
    expect(screen.queryByText(/^Exemple de départ/)).toBeNull();
  });

  it('venu d’une annonce, ou revenu de la connexion : les valeurs de l’adresse sont gardées', () => {
    fakeApi({});
    adresse.valeur = 'montant=900000&objet=transfer&duree=60&depuis=simulateur&projet=p1';
    renderScreen(<Simulator meta={meta} />);
    expect(reglages()).toEqual({ montant: '900000', duree: '60', objet: 'transfer', projet: 'p1' });
  });
});

describe('Durée en années (UX-025)', () => {
  it('champ, repères et résultat en années, les mois en complément', async () => {
    fakeApi({});
    renderScreen(<Simulator meta={meta} />);
    const champ = () => screen.getByLabelText<HTMLInputElement>('Durée (années)', { selector: 'input[type="text"]' });
    expect(champ().value).toBe('7');
    expect(screen.getByText('soit 84 mois')).toBeTruthy();
    expect(screen.queryByText(/Durée \(mois\)/)).toBeNull();
    fireEvent.change(curseur(2), { target: { value: '7.5' } });
    await waitFor(() => expect(champ().value).toMatch(/^7[,.]5$/));
    expect(screen.getByText('soit 90 mois')).toBeTruthy();
    expect(screen.getByText(/pendant 7 ans 6 mois/)).toBeTruthy();
  });

  it('capacité d’emprunt : le résultat ne part vers la demande que si la personne a donné ses revenus', async () => {
    fakeApi({});
    renderScreen(<CapacityCalculator meta={{ ...meta, indicativeRates: { ...meta.indicativeRates, maxDebtRatio: 0.4 } }} />);
    const lien = () => screen.getByRole('link', { name: /Étudier mon projet/ }).getAttribute('href')!;
    expect(lien()).toBe('/finance/demande');
    expect(screen.getByText('soit 120 mois')).toBeTruthy();
    fireEvent.change(curseur(2), { target: { value: '5' } });
    await waitFor(() => expect(lien()).toBe('/finance/demande?type=credit&duree=60'));
    fireEvent.change(curseur(0), { target: { value: '50000' } });
    await waitFor(() => expect(lien()).toMatch(/^\/finance\/demande\?type=credit&montant=\d+&duree=60$/));
  });
});
