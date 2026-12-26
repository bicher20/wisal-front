// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { ComponentType } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MyProjectDetail } from '@/components/designbuild/espace/my-projects';
import { ProRequestView } from '@/components/designbuild/espace/pro-requests';
import { ProSpace } from '@/components/designbuild/espace/pro-space';
import { OrderDetailView } from '@/components/lab/order-detail';
import { OrderForm } from '@/components/lab/order-form';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';

const sp = vi.hoisted(() => ({ value: '' }));
vi.mock('next/navigation', () => ({ useParams: () => ({ id: 'x1' }), useRouter: () => ({ refresh: () => {}, push: () => {} }), usePathname: () => '/espace', useSearchParams: () => new URLSearchParams(sp.value) }));
beforeEach(() => {
  setupScreen();
  sp.value = '';
});
const D = '2026-07-01T10:00:00.000Z';
const L = { x: 'X' };
const doc = { id: 'd1', filename: 'piece.pdf', mime: 'application/pdf', sizeBytes: 2048, createdAt: D };
const project = (documents: object[], status = 'received') => ({ id: 'x1', reference: 'P-1', rubric: 'design', city: 'Rabat', status, details: {}, message: null, partnerConsent: false, createdAt: D, documents, quotes: [], timeline: [] });
const forward = (documentId: string | null, projectStatus = 'quoted') => ({ forwardId: 'x1', reference: 'P-1', rubric: 'design', city: 'Rabat', details: {}, message: null, noteFromWisal: null, status: 'quoted', projectStatus, contact: null, documents: [], quote: { amountMad: 1, delayWeeks: null, message: 'Devis fictif', documentId }, forwardedAt: D });
const bon = (files: object[], status = 'sent') => ({ order: { id: 'x1', reference: 'B-1', status, workType: 'x', workTypeLabel: 'Couronne', teeth: [], patientRef: 'P-1', createdAt: D, updatedAt: D, dueDate: null, material: null, shade: null }, lab: null, dentist: null, events: [], role: { isDentist: true, isLab: false, isStaff: false }, allowedTransitions: [], canCancel: false, files });

type Case = [string, ComponentType, string, string, (has: boolean) => object, () => object, string];
const CASES: Case[] = [
  ['projet', MyProjectDetail, '/api/projects/mine/x1', '/api/projects/mine/x1/documents/d1', (has) => project(has ? [doc] : []), () => project([doc], 'completed'), 'piece.pdf'],
  ['PDF du devis', ProRequestView, '/api/pros/me/requests/x1', '/api/pros/me/requests/x1/documents/d1', (has) => forward(has ? 'd1' : null), () => forward('d1', 'cancelled'), 'Devis PDF'],
  ['bon de laboratoire', OrderDetailView, '/api/lab/orders/x1', '/api/lab/orders/x1/files/d1', (has) => bon(has ? [doc] : []), () => bon([doc], 'delivered'), 'piece.pdf'],
];
const OTHERS = { 'GET /api/auth/me': { body: ME }, 'GET /api/pros/meta': { body: { designServices: L, buildTrades: L, timelines: L, premises: L, priceUnits: L } }, 'GET /api/lab/orders/x1/messages': { body: { items: [] } } };

describe('Retrait d’une pièce déposée (lot B5)', () => {
  const confirm = async (name: string) => {
    fireEvent.click(await screen.findByRole('button', { name: `Retirer ${name}` }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Retirer' }));
  };

  it.each(CASES)('%s : confirmation, retrait, puis la pièce disparaît', async (_nom, Screen, path, route, view, _closed, name) => {
    let has = true;
    const api = fakeApi({ ...OTHERS, [`GET ${path}`]: () => ({ body: view(has) }), [`DELETE ${route}`]: () => ((has = false), { status: 204 }) });
    renderScreen(<Screen />);
    await confirm(name);
    await waitFor(() => expect(screen.queryByRole('button', { name: `Retirer ${name}` })).toBeNull());
    expect(api.of('DELETE', route)).toHaveLength(1);
  });

  it.each(CASES)('%s : retrait fait, relecture en panne, la pièce ne reste pas listée (S6)', async (_nom, Screen, path, route, view, _closed, name) => {
    let down = false;
    fakeApi({ ...OTHERS, [`GET ${path}`]: () => (down ? { status: 503 } : { body: view(true) }), [`DELETE ${route}`]: () => ((down = true), { status: 204 }) });
    renderScreen(<Screen />);
    await confirm(name);
    await waitFor(() => expect(screen.queryAllByText(new RegExp(name))).toHaveLength(0));
    expect(screen.queryByTestId('unavailable')).toBeNull();
  });

  it.each(CASES)('%s : API sans cette route, le bouton laisse place à une explication', async (_nom, Screen, path, _route, view, _closed, name) => {
    fakeApi({ ...OTHERS, [`GET ${path}`]: { body: view(true) } });
    renderScreen(<Screen />);
    await confirm(name);
    expect(await screen.findByText('Le retrait n’est pas encore possible ici. Écrivez à l’équipe Wisal pour retirer cette pièce.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: `Retirer ${name}` })).toBeNull();
  });

  it.each(CASES)('%s : dossier clôturé, aucun bouton', async (_nom, Screen, path, _route, _view, closed, name) => {
    fakeApi({ ...OTHERS, [`GET ${path}`]: { body: closed() } });
    renderScreen(<Screen />);
    await screen.findAllByText(new RegExp(name));
    expect(screen.queryByRole('button', { name: `Retirer ${name}` })).toBeNull();
  });

  it('pièce déposée par l’autre côté du bon : la raison de l’API remplace le bouton', async () => {
    const message = 'Seul le cabinet ou le laboratoire qui a déposé cette pièce peut la retirer.';
    fakeApi({ ...OTHERS, 'GET /api/lab/orders/x1': { body: bon([doc]) }, 'DELETE /api/lab/orders/x1/files/d1': { status: 403, body: { code: 'FORBIDDEN', message } } });
    renderScreen(<OrderDetailView />);
    await confirm('piece.pdf');
    expect(await screen.findByText(message)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Retirer piece.pdf' })).toBeNull();
  });
});

describe('Photo ajoutée à une fiche professionnelle en ligne (A04-5)', () => {
  const profile = { id: 'f1', slug: 's', status: 'published', rubrics: ['design'], organizationName: 'Atelier fictif', headline: 'x', description: 'x', services: [], cities: [], priceMinMad: null, priceMaxMad: null, priceUnit: null, yearsExperience: null, website: null, rejectionReason: null, role: 'owner', photos: [] };
  it.each([[{ items: [], status: 'pending' }, true], [[], false], [{ items: [], status: 'draft' }, false]])('réponse %j', async (body, announced) => {
    const api = fakeApi({ ...OTHERS, 'GET /api/pros/me/profiles': { body: { items: [profile] } }, 'POST /api/pros/me/profiles/f1/photos': { status: 201, body } });
    renderScreen(<NuqsTestingAdapter><ProSpace /></NuqsTestingAdapter>);
    fireEvent.change(await screen.findByLabelText('Ajouter des photos de réalisations'), { target: { files: [new File(['x'], 'a.jpg', { type: 'image/jpeg' })] } });
    await waitFor(() => expect(api.of('GET', '/api/pros/me/profiles').length).toBeGreaterThan(1));
    expect(!!screen.queryByText(/votre fiche repart en vérification/)).toBe(announced);
  });
});

describe('Laboratoire sans compte actif (LAB_UNAVAILABLE)', () => {
  it('message affiché, laboratoire désélectionné, saisie gardée', async () => {
    sp.value = 'lab=lab-1';
    const message = 'Ce laboratoire ne peut pas recevoir de bon de travail pour le moment. Choisissez-en un autre.';
    const api = fakeApi({ ...OTHERS, 'GET /api/lab/meta': { body: { workCategories: L, workTypes: { crown: { label: 'Couronne', category: 'x', teeth: 'none' } }, materials: L, shadeSystems: {}, statuses: {}, teeth: { permanent: [], deciduous: [] }, cities: [], files: { maxBytes: 1, maxPerOrder: 1, accepted: [] } } }, 'GET /api/lab/labs': { body: { items: [], total: 0, page: 1, pages: 1 } }, 'POST /api/lab/orders': { status: 409, body: { code: 'LAB_UNAVAILABLE', message } } });
    renderScreen(<OrderForm />);
    const patient = (await screen.findByLabelText(/^Référence patient/)) as HTMLInputElement;
    fireEvent.change(patient, { target: { value: 'AB-0142' } });
    fireEvent.click(screen.getByRole('button', { name: /Type de travail/ }));
    fireEvent.click(await screen.findByRole('option', { name: /Couronne/ }));
    fireEvent.submit(document.querySelector('form')!);
    expect(await screen.findByText(message)).toBeTruthy();
    expect(patient.value).toBe('AB-0142');
    fireEvent.submit(document.querySelector('form')!);
    expect(await screen.findByText('Choisissez un laboratoire.')).toBeTruthy();
    expect(api.of('POST', '/api/lab/orders')).toHaveLength(1);
  });
});

describe('Pièce d’un bon : le bouton suit l’API (removable)', () => {
  it.each([[true, true], [false, false], [undefined, true]])('removable %s : bouton affiché, %s (absent : API antérieure)', async (removable, shown) => {
    fakeApi({ ...OTHERS, 'GET /api/lab/orders/x1': { body: bon([{ ...doc, ...(removable === undefined ? {} : { removable }) }]) } });
    renderScreen(<OrderDetailView />);
    await screen.findAllByText(/piece\.pdf/);
    expect(!!screen.queryByRole('button', { name: 'Retirer piece.pdf' })).toBe(shown);
  });
});
