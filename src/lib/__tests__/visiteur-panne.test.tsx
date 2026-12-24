// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionsPanel } from '@/components/academy/sessions-panel';
import { InvitationFlow } from '@/components/account/invitation';
import { TermsAcceptance } from '@/components/auth/terms-acceptance';
import { ApplyPanel } from '@/components/career/apply-panel';
import { ProjectForm } from '@/components/designbuild/project-form';
import { QuoteForm } from '@/components/equip/quote-form';
import { FinanceRequestFlow } from '@/components/finance/request-flow';
import { ContactPanel } from '@/components/immo/contact-panel';
import { PublishWizard } from '@/components/publish/publish-wizard';
import { CartProvider } from '@/components/supply/cart-context';
import { Checkout } from '@/components/supply/checkout';
import { OrderView } from '@/components/supply/order-view';
import { PaymentResult } from '@/components/supply/payment-result';
import { DataRoomView } from '@/components/transfer/data-room';
import { RequestPanel } from '@/components/transfer/request-panel';
import { SellForm } from '@/components/transfer/sell-form';
import { fakeApi, renderScreen, setupScreen } from './ecran';

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router, usePathname: () => '/immo', useParams: () => ({ id: 'x' }), useSearchParams: () => new URLSearchParams('ref=PABCDEFGHJK') }));
vi.mock('@/components/geo/location-picker', () => ({ LocationPicker: () => null }));
beforeEach(() => {
  setupScreen();
  router.replace.mockClear();
  sessionStorage.setItem('wisal.invitation', 'a'.repeat(30));
});

const contact = <ContactPanel listingId="l1" slug="local" title="Local" contactMode="wisal" />;
const course = { id: 'c1', slug: 'c', title: 'C', format: 'elearning', organization: { id: 'o', name: 'O' }, canManage: false, myRegistration: null, sessions: [], elearningPrice: 0 };
const SCREENS: [string, ReactElement][] = [
  ['contact Immobilier', contact],
  ['cession à céder', <SellForm key="1" meta={{ transactions: {}, revenueRanges: {} } as never} />],
  ['devis de matériel', <QuoteForm key="2" productIds={['p']} productName="Fauteuil" />],
  ['projet', <ProjectForm key="3" rubric="design" meta={{ designServices: {}, buildTrades: {}, timelines: {}, premises: {} } as never} />],
  ['financement', <FinanceRequestFlow key="4" meta={{ objects: {}, situations: {} } as never} />],
  ['candidature', <ApplyPanel key="5" jobId="j" slug="s" statuses={{}} />],
  ['dossier de cession', <RequestPanel key="6" listingId="l" slug="s" wanted={false} nda={null} />],
  ['formation', <SessionsPanel key="7" initial={course as never} />],
  ['invitation', <InvitationFlow key="8" />],
  ['publication', <PublishWizard key="9" editSlug={null} />],
  ['documents de cession', <DataRoomView key="10" />],
  ['conditions', <TermsAcceptance key="11" />],
  ['suivi de commande', <OrderView key="12" code="S-ABCDEFGHJK" />],
  ['commande', <CartProvider key="13"><Checkout meta={{ shipping: { cities: [], defaultFeeCents: null }, paymentMethods: { cod: true } } as never} /></CartProvider>],
  ['retour de paiement', <PaymentResult key="14" />],
];

describe('Compte impossible à lire (V7)', () => {
  it.each(SCREENS)('%s : ni écran de visiteur, ni écran connecté, un message et « Réessayer »', async (_nom, screenOf) => {
    let status = 503;
    fakeApi({ 'GET /api/auth/me': () => ({ status, body: { code: 'X', message: 'x' } }), 'POST /api/auth/refresh': { status: 401 }, 'POST /api/invitations/view': { body: { organization: 'Cabinet Fictif', role: 'member', expiresAt: '2099-01-01T00:00:00Z' } } });
    renderScreen(screenOf);
    const retry = await screen.findByRole('button', { name: 'Réessayer' });
    expect(document.querySelector('form')).toBeNull();
    expect(screen.queryAllByRole('link').filter((l) => /connexion|inscription/.test(l.getAttribute('href') ?? ''))).toEqual([]);
    expect(router.replace).not.toHaveBeenCalled();
    // Vrai visiteur, une fois le compte lu : l'écran habituel
    status = 401;
    fireEvent.click(retry);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Réessayer' })).toBeNull());
  });

  it('visiteur déjà reconnu, puis panne à la relecture : le formulaire et la saisie restent', async () => {
    let status = 401;
    fakeApi({ 'GET /api/auth/me': () => ({ status, body: { code: 'X', message: 'x' } }), 'POST /api/auth/refresh': { status: 401 } });
    const { client } = renderScreen(contact);
    const name = await screen.findByLabelText<HTMLInputElement>(/^Nom complet/);
    fireEvent.change(name, { target: { value: 'Visiteur fictif' } });
    for (status of [503, 401]) await act(() => client.refetchQueries({ queryKey: ['me'] }));
    expect(name.isConnected).toBe(true);
    expect(name.value).toBe('Visiteur fictif');
  });
});
