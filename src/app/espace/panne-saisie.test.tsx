// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { ComponentType } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReceivedApplicationView } from '@/components/career/espace/recruiter';
import { ProfileEditor } from '@/components/career/espace/profile-editor';
import { ProSpace } from '@/components/designbuild/espace/pro-space';
import { ProfileEditorPage } from '@/components/lab/profile-editor';
import { OrderDetailView } from '@/components/lab/order-detail';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import EditTransfer from './cessions/[id]/page';
import CreditsPage from './credits/page';
import { Thread } from './messages/[id]/thread';
import EditResale from './reventes/[id]/page';

vi.mock('next/navigation', () => ({ useParams: () => ({ id: 'x1' }), useRouter: () => ({ refresh: () => {}, push: () => {}, replace: () => {} }), usePathname: () => '/espace', useSearchParams: () => new URLSearchParams() }));
beforeEach(setupScreen);

const L = { x: 'X' };
const D = '2026-07-01T10:00:00.000Z';
const labOrder = { id: 'x1', reference: 'B-1', status: 'sent', workType: 'x', workTypeLabel: 'Couronne', teeth: [], patientRef: 'P-1', createdAt: D, updatedAt: D, dueDate: null, material: null, shade: null, instructions: null };
/** [écran, composant, lecture principale, réponse, autres lectures] */
const SCREENS: [string, ComponentType, string, unknown, Record<string, unknown>?][] = [
  ['conversation', Thread, '/api/chat/x1', { conversation: { id: 'x1', subject: 'Question', status: 'open' }, messages: [] }],
  ['bon de laboratoire', OrderDetailView, '/api/lab/orders/x1', { order: labOrder, lab: null, dentist: null, events: [], role: { isDentist: true, isLab: false, isStaff: false }, allowedTransitions: [], canCancel: false, files: [] }, { '/api/lab/orders/x1/messages': { items: [] } }],
  ['candidature reçue', ReceivedApplicationView, '/api/career/received/x1', { id: 'x1', status: 'submitted', createdAt: D, coverLetter: null, recruiterNote: null, job: { id: 'j', title: 'Offre', slug: 'o' }, candidate: { id: 'c', firstName: 'A', lastName: 'B', email: null, phone: null }, profile: null, cv: null, timeline: [] }, { '/api/career/meta': { applicationStatuses: {} } }],
  ['profil candidat', ProfileEditor, '/api/career/profile', { profile: null, cv: null, tags: [] }, { '/api/career/meta': { contractTypes: L, professions: L, experienceLevels: L, schedules: L, salaryPeriods: {}, specialties: L, languages: L, benefits: {}, applicationStatuses: {}, campusEventKinds: {}, cvUnlockCost: 1 } }],
  ['crédits', CreditsPage, '/api/credits', { balance: 1, history: [], packs: [], costs: { cvUnlock: 1 } }],
  ['profil professionnel', ProSpace, '/api/pros/me/profiles', { items: [] }, { '/api/pros/meta': { designServices: L, buildTrades: L, timelines: L, premises: L, priceUnits: L } }],
  ['fiche laboratoire', ProfileEditorPage, '/api/lab/my-labs/x1/profile', { organization: { id: 'x1', name: 'Labo fictif', city: null, verificationStatus: 'approved', rejectionReason: null }, profile: null, photos: [] }, { '/api/lab/my-labs': { items: [{ id: 'x1', name: 'Labo fictif', city: null, verificationStatus: 'approved', role: 'owner' }] }, '/api/lab/meta': { workCategories: L, workTypes: {}, materials: L, shadeSystems: {}, statuses: {}, teeth: { permanent: [], deciduous: [] }, cities: ['Rabat'], files: { maxBytes: 1, maxPerOrder: 1, accepted: [] } } }],
  ['revente', EditResale, '/api/equip/my-resales/x1', { id: 'x1', slug: 's', status: 'draft', rejectionReason: null, categoryId: 'k', name: 'Fauteuil', brand: null, model: null, description: 'Texte', condition: 'used', basePrice: 1, yearOfPurchase: null, photos: [] }, { '/api/equip/meta': { categories: [] } }],
  ['cession', EditTransfer, '/api/transfer/listings/s', { id: 'x1', slug: 's', title: 'Cabinet', description: 'Texte', city: 'Rabat', district: null, price: null, transaction: 'full_sale', category: 'x', status: 'published', rejectionReason: null, details: {}, photos: [] }, { '/api/transfer/my-listings': { items: [{ id: 'x1', slug: 's' }] }, '/api/transfer/meta': { transactions: L, practiceTypes: L, revenueRanges: L } }],
];

describe('Panne ou refus pendant la saisie, dans l’espace', () => {
  const open = (Screen: ComponentType, path: string, body: unknown, others: Record<string, unknown> = {}) => {
    const now = { status: 200 };
    const pause = () => new Promise((r) => setTimeout(r, 20));
    const reply = (b: unknown) => async () => (await pause(), now.status === 200 ? { body: b } : { status: now.status, body: { code: 'X', message: 'Message de l’API' } });
    // Le refus ne touche que la lecture principale ; la panne touche tout
    const other = (b: unknown) => async () => (await pause(), now.status === 503 ? { status: 503, body: { code: 'X', message: 'x' } } : { body: b });
    const api = { 'GET /api/auth/me': { body: ME }, ...Object.fromEntries(Object.entries(others).map(([p, b]) => [`GET ${p}`, other(b)])), [`GET ${path}`]: reply(body) };
    return { now, start: () => (fakeApi(api), renderScreen(<NuqsTestingAdapter><Screen /></NuqsTestingAdapter>)) };
  };
  const field = () => document.querySelector<HTMLTextAreaElement>('textarea');

  it.each(SCREENS)('%s : une panne à la relecture garde l’écran et la saisie', async (_nom, Screen, path, body, others) => {
    const { now, start } = open(Screen, path, body, others);
    const { client } = start();
    const area = await waitFor(() => {
      if (!field()) throw new Error('formulaire pas encore affiché');
      return field()!;
    });
    fireEvent.change(area, { target: { value: 'Saisie en cours' } });
    now.status = 503;
    await act(async () => {
      await client.refetchQueries();
      await new Promise((r) => setTimeout(r, 50));
    });
    expect(area.isConnected).toBe(true);
    expect(area.value).toBe('Saisie en cours');
    expect(document.body.textContent).not.toMatch(/introuvable|impossible de charger/i);
  });

  it.each(SCREENS)('%s : panne à l’ouverture, « momentanément indisponible » ; refus, le message de l’écran', async (_nom, Screen, path, body, others) => {
    const { now, start } = open(Screen, path, body, others);
    now.status = 503;
    const first = start();
    expect(await screen.findAllByTestId('unavailable')).toHaveLength(1);
    expect(document.body.textContent).not.toMatch(/introuvable|impossible de charger|aucun laboratoire/i);
    first.unmount();
    now.status = 404;
    start();
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.queryByTestId('unavailable')).toBeNull();
    expect(field()).toBeNull();
  });
});
