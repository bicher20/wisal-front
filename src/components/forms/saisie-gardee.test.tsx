// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { JobForm } from '@/components/career/espace/job-form';
import { ProjectForm } from '@/components/designbuild/project-form';
import { FinanceRequestFlow } from '@/components/finance/request-flow';
import { Providers } from '@/components/providers';
import { CartProvider } from '@/components/supply/cart-context';
import { Checkout } from '@/components/supply/checkout';
import { fakeApi, ME, setupScreen } from '@/lib/__tests__/ecran';
import { clientFetch } from '@/lib/api';
import { logout } from '@/lib/session';

vi.mock('nuqs/adapters/next/app', () => ({ NuqsAdapter: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {}, replace: () => {}, refresh: () => {} }), usePathname: () => '/', useSearchParams: () => new URLSearchParams() }));
vi.mock('@/components/auth/google-button', () => ({ GoogleButton: () => null }));

const B = { ...ME, id: '99999999-9999-4999-8999-999999999999', firstName: 'Autre' };
const item = { variantId: 'v1', productId: 'p1', productSlug: 'gants', slug: 'gants', productName: 'Gants', name: 'Gants', variantLabel: 'M', sku: 'G-M', image: null, qty: 1, unitPriceCents: 1000, lineTotalCents: 1000, maxQty: 9, problem: null };
const SUPPLY = { categories: [], brands: [], seller: { name: 'Wisal', legalMentions: '' }, shipping: { freeThresholdCents: 0, defaultFeeCents: 3000, cities: [{ city: 'Rabat', feeCents: 0 }] }, paymentMethods: { cod: true, cmi: true }, quoteValidityDays: 30 };
const L = { x: 'Choix X', y: 'Choix Y' };
const checkout = <CartProvider><Checkout meta={SUPPLY as never} /></CartProvider>;

let client: QueryClient;
function Grab() {
  const qc = useQueryClient();
  useEffect(() => { client = qc; }, [qc]);
  return null;
}
const now: { me: typeof ME | null } = { me: ME };
const wait = (ms = 60) => act(() => new Promise((r) => setTimeout(r, ms)));
function show(ui: React.ReactNode) {
  now.me = ME;
  fakeApi({
    'GET /api/auth/me': () => (now.me ? { body: now.me } : { status: 401, body: { code: 'UNAUTHORIZED' } }),
    'POST /api/auth/refresh': { status: 401, body: { code: 'UNAUTHORIZED' } },
    'POST /api/auth/logout': { status: 204 },
    'GET /api/expire': { status: 401, body: { code: 'UNAUTHORIZED' } },
    'GET /api/supply/cart': { body: { items: [item], count: 1, subtotalCents: 1000, freeShippingThresholdCents: 0, remainingForFreeShippingCents: 0 } },
    'POST /api/supply/checkout/totals': { body: { subtotalCents: 1000, discountCents: 0, shippingCents: 0, totalCents: 1000, promoCode: null, blockingItems: [] } },
  });
  localStorage.setItem('wisal-supply-cart', 'jeton-fictif');
  const page = (visible: boolean) => <Providers><Grab />{visible && ui}</Providers>;
  const { rerender } = render(page(true));
  return { leave: () => rerender(page(false)), back: () => rerender(page(true)) };
}
const expire = async () => {
  now.me = null;
  await act(() => clientFetch('/api/expire').catch(() => undefined));
  await wait();
};
const signIn = async (who: typeof ME) => {
  now.me = who;
  await act(() => client.refetchQueries({ queryKey: ['me'] }));
  await wait(400);
};
const field = (name: RegExp) => screen.getByLabelText<HTMLInputElement>(name);
const type = (name: RegExp, value: string) => fireEvent.change(field(name), { target: { value } });
const choose = async (list: RegExp, option: RegExp) => {
  fireEvent.click(screen.getByRole('button', { name: list }));
  fireEvent.click(await screen.findByRole('option', { name: option }));
  await wait(20);
};
const NOTICE = /votre saisie est revenue/;

beforeEach(setupScreen);

describe('Session expirée pendant la saisie', () => {
  const fillOrder = async () => {
    await screen.findByLabelText(/^Adresse/);
    await waitFor(() => expect(field(/^Prénom/).value).toBe('Test'));
    type(/^Adresse/, '1 rue des Orangers');
    type(/^Instructions/, 'Sonner deux fois');
    await choose(/Ville/, /Autre ville/);
    type(/^Nom de la ville/, 'Salé');
    fireEvent.click(screen.getByRole('radio', { name: /Carte bancaire/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /conditions générales/ }));
  };
  const empty = async () => {
    expect((await screen.findByLabelText<HTMLInputElement>(/^Adresse/)).value).toBe('');
    expect(screen.queryByText(NOTICE)).toBeNull();
  };

  it('commande : écran vidé, puis la même personne retrouve toute sa saisie', async () => {
    const page = show(checkout);
    await fillOrder();
    await expire();
    // Le panier est celui du compte : le visiteur n'en a plus, ni de formulaire
    expect(await screen.findByText('Votre panier est vide.')).toBeTruthy();
    expect(document.body.innerHTML).not.toContain('Orangers');
    page.leave();
    await signIn(ME);
    page.back();
    await waitFor(() => expect(screen.getByText(NOTICE)).toBeTruthy());
    expect([field(/^Adresse/).value, field(/^Instructions/).value, field(/^Nom de la ville/).value, field(/^Prénom/).value]).toEqual(['1 rue des Orangers', 'Sonner deux fois', 'Salé', 'Test']);
    expect((screen.getByRole('radio', { name: /Carte bancaire/ }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole('checkbox', { name: /conditions générales/ }) as HTMLInputElement).checked).toBe(true);
    // Rendue une seule fois
    page.leave();
    page.back();
    await wait(300);
    await empty();
  });

  it('commande : un autre compte ne retrouve rien, et la saisie est oubliée pour de bon', async () => {
    show(checkout);
    await fillOrder();
    await expire();
    await signIn(B);
    await empty();
    await signIn(ME);
    await empty();
  });

  it('commande : déconnexion voulue, ici ou dans un autre onglet, rien n’est gardé', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const page = show(checkout);
    await fillOrder();
    now.me = null;
    await act(() => logout());
    page.leave();
    await signIn(ME);
    page.back();
    await wait(300);
    await empty();
    await fillOrder();
    now.me = null;
    localStorage.setItem('wisal.session.quittee', '1');
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: 'wisal.session', newValue: null })));
    await wait();
    await signIn(ME);
    await empty();
  });

  it('formulaire ouvert sans rien écrire : aucun message au retour', async () => {
    show(checkout);
    await screen.findByLabelText(/^Adresse/);
    await waitFor(() => expect(field(/^Prénom/).value).toBe('Test'));
    await expire();
    await signIn(ME);
    await empty();
  });

  it('financement : montants, listes et choix en boutons', async () => {
    show(<FinanceRequestFlow meta={{ objects: { equipment: 'Équipement' }, situations: { installed: 'Installé' } } as never} />);
    await screen.findByLabelText(/^Ville du projet/);
    await choose(/Votre situation/, /Installé/);
    fireEvent.click(screen.getByRole('button', { name: 'Leasing' }));
    const amount = field(/^Montant à financer/);
    fireEvent.change(amount, { target: { value: '750000' } });
    fireEvent.blur(amount);
    type(/^Précisions/, 'Reprise de deux fauteuils');
    await expire();
    expect(screen.queryByLabelText(/^Précisions/)).toBeNull();
    await signIn(ME);
    await waitFor(() => expect(screen.getByText(NOTICE)).toBeTruthy());
    expect(field(/^Précisions/).value).toBe('Reprise de deux fauteuils');
    expect(field(/^Montant à financer/).value.replace(/\D/g, '')).toBe('750000');
    expect(screen.getByRole('button', { name: 'Leasing' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: /Votre situation/ }).textContent).toContain('Installé');
  });

  it('projet : nombre, liste et cases', async () => {
    const page = show(<ProjectForm rubric="build" meta={{ designServices: {}, buildTrades: L, timelines: L, premises: L } as never} />);
    await screen.findByLabelText(/^Surface/);
    type(/^Surface/, '120');
    await choose(/Démarrage souhaité/, /Choix Y/);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Choix X' }));
    await expire();
    await signIn(ME);
    await waitFor(() => expect(screen.getByText(NOTICE)).toBeTruthy());
    expect(field(/^Surface/).value).toBe('120');
    expect(screen.getByRole('button', { name: /Démarrage souhaité/ }).textContent).toContain('Choix Y');
    expect((screen.getByRole('checkbox', { name: 'Choix X' }) as HTMLInputElement).checked).toBe(true);
    page.leave();
  });

  it('offre d’emploi : champs tenus par l’écran', async () => {
    show(<JobForm meta={{ contractTypes: L, professions: L, experienceLevels: L, schedules: L, salaryPeriods: L, specialties: L, languages: L, benefits: L, applicationStatuses: {}, campusEventKinds: {}, cvUnlockCost: 1 } as never} />);
    await screen.findByLabelText(/^Intitulé/);
    type(/^Intitulé/, 'Assistante dentaire confirmée');
    type(/^Description/, 'Texte long de l’offre');
    await choose(/Type de contrat/, /Choix Y/);
    await expire();
    expect(field(/^Intitulé/).value).toBe('');
    await signIn(ME);
    await waitFor(() => expect(screen.getByText(NOTICE)).toBeTruthy());
    expect([field(/^Intitulé/).value, field(/^Description/).value]).toEqual(['Assistante dentaire confirmée', 'Texte long de l’offre']);
    expect(screen.getByRole('button', { name: /Type de contrat/ }).textContent).toContain('Choix Y');
  });
});
