// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { JobForm } from '@/components/career/espace/job-form';
import { ProjectForm } from '@/components/designbuild/project-form';
import { QuoteForm } from '@/components/equip/quote-form';
import { ContactPanel } from '@/components/immo/contact-panel';
import { SellForm } from '@/components/transfer/sell-form';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import type { CareerMeta } from '@/lib/career/types';
import type { DesignBuildMeta } from '@/lib/designbuild/types';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {}, replace: () => {} }), usePathname: () => '/', useSearchParams: () => new URLSearchParams() }));

const ID = '33333333-3333-4333-8333-333333333333';
const visitor = { 'GET /api/auth/me': { status: 401 }, 'POST /api/auth/refresh': { status: 401 } };
const refusal = (...fields: string[]) => ({ status: 400, body: { code: 'VALIDATION_ERROR', message: 'Certains champs sont incorrects.', details: fields.map((f) => ({ path: f.split('.'), message: `Refus ${f}` })) } });
const type = (name: string, value: string) => fireEvent.change(screen.getByLabelText(new RegExp(`^${name}`)), { target: { value } });
const focused = () => (document.activeElement as HTMLInputElement).name;
const scrolled = vi.fn();
const submit = () => fireEvent.submit(document.querySelector('form')!);

beforeEach(() => {
  setupScreen();
  scrolled.mockClear();
  Element.prototype.scrollIntoView = function (this: Element) { scrolled((this as HTMLInputElement).name); };
});

describe('Refus de l’API : la personne est amenée au premier champ en erreur', () => {
  it('contact Immobilier sans compte : premier champ dans l’ordre de l’écran, à chaque refus', async () => {
    const api = fakeApi({ ...visitor, [`POST /api/immo/listings/${ID}/contact`]: refusal('message', 'phone') });
    renderScreen(<ContactPanel listingId={ID} slug="local" title="Local" contactMode="wisal" />);
    await screen.findByLabelText(/^Nom complet/);
    for (let i = 1; i <= 2; i++) {
      submit();
      await waitFor(() => expect(api.of('POST', `/api/immo/listings/${ID}/contact`)).toHaveLength(i));
      await waitFor(() => expect(focused()).toBe('phone'));
      expect(scrolled).toHaveBeenLastCalledWith('phone');
      (document.activeElement as HTMLElement).blur();
    }
    // La saisie n'est jamais interrompue : le focus n'est pas repris sans nouveau refus
    screen.getByLabelText(/^Nom complet/).focus();
    type('Nom complet', 'Test Wisal');
    expect(focused()).toBe('name');
  });

  it('contact Immobilier avec compte : message montré sous le champ, focus dessus', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, [`POST /api/immo/listings/${ID}/contact`]: refusal('message') });
    renderScreen(<ContactPanel listingId={ID} slug="local" title="Local" contactMode="wisal" />);
    await screen.findByLabelText(/^Votre message/);
    submit();
    expect(await screen.findByText('Refus message')).toBeTruthy();
    expect(focused()).toBe('message');
  });

  it('matériel et cession, sans compte', async () => {
    fakeApi({ ...visitor, 'POST /api/equip/requests': refusal('email') });
    const { unmount } = renderScreen(<QuoteForm productIds={[ID]} productName="Fauteuil" />);
    await screen.findByLabelText(/^Nom complet/);
    submit();
    await waitFor(() => expect(focused()).toBe('email'));
    unmount();
    fakeApi({ ...visitor, 'POST /api/leads': refusal('guest.phone') });
    renderScreen(<SellForm meta={{ transactions: {}, revenueRanges: {} } as never} />);
    await screen.findByLabelText(/^Nom complet/);
    submit();
    await waitFor(() => expect(focused()).toBe('phone'));
  });

  it('offre d’emploi : liste refusée par l’API, message sous la liste et focus dessus', async () => {
    const L = { x: 'X' };
    const meta = { contractTypes: L, professions: L, experienceLevels: L, schedules: L, salaryPeriods: L, specialties: L, languages: L, benefits: L, applicationStatuses: {}, campusEventKinds: {}, cvUnlockCost: 1 } as CareerMeta;
    const api = fakeApi({ 'GET /api/auth/me': { body: ME }, 'POST /api/career/my-jobs': refusal('description', 'transaction') });
    renderScreen(<JobForm meta={meta} />);
    await waitFor(() => expect(api.of('GET', '/api/auth/me')).toHaveLength(1));
    await act(() => new Promise((r) => setTimeout(r, 50)));
    submit();
    expect(await screen.findByText('Refus transaction')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /Type de contrat/ }));
  });

  it('projet : liste sans message propre (ville), puis champ refusé par l’API', async () => {
    const meta = { designServices: {}, buildTrades: {}, timelines: { now: 'Tout de suite' }, premises: { found: 'Trouvé' } } as unknown as DesignBuildMeta;
    const api = fakeApi({ 'GET /api/auth/me': { body: ME }, 'POST /api/projects': refusal('details.surfaceM2') });
    renderScreen(<ProjectForm rubric="design" meta={meta} />);
    await screen.findByLabelText(/^Surface/);
    submit();
    expect(await screen.findByText('Choisissez la ville du cabinet.')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /Ville/ }));
    const choose = async (list: RegExp, option: RegExp) => {
      fireEvent.click(screen.getByRole('button', { name: list }));
      fireEvent.click((await screen.findAllByRole('option', { name: option }))[0]!);
      await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    };
    await choose(/^(Choisir… )?Ville|Ville$/, /./);
    await choose(/Votre local/, /Trouvé/);
    // Quatre étapes (27/12/2026) : rien ne part avant la dernière, et le refus ramène à l'étape du champ
    submit();
    await screen.findByText('Étape 2 sur 4');
    submit();
    await screen.findByText('Étape 3 sur 4');
    await choose(/Démarrage souhaité/, /Tout de suite/);
    submit();
    await screen.findByText('Étape 4 sur 4');
    expect(api.of('POST', '/api/projects')).toHaveLength(0);
    submit();
    await waitFor(() => expect(api.of('POST', '/api/projects')).toHaveLength(1));
    await waitFor(() => expect(focused()).toBe('surfaceM2'));
    expect(screen.getByText('Étape 1 sur 4')).toBeTruthy();
  });
});
