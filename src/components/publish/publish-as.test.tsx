// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { JobForm } from '@/components/career/espace/job-form';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import type { CareerMeta } from '@/lib/career/types';
import { PublishWizard } from './publish-wizard';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {}, replace: () => {} }), usePathname: () => '/immo/publier', useSearchParams: () => new URLSearchParams() }));
vi.mock('@/components/geo/location-picker', () => ({ LocationPicker: () => null }));
beforeEach(setupScreen);

const A = '11111111-aaaa-4111-8111-111111111111';
const B = '22222222-bbbb-4222-8222-222222222222';
const org = (id: string, name: string, role: string) => ({ id, name, type: 'cabinet', role });
const draft = { transaction: 'rent', category: 'office', city: 'Rabat', title: 'Local fictif au centre', description: 'Description fictive assez longue pour passer le contrôle de cinquante caractères.', surfaceM2: '80' };
const JOBS = 'POST /api/career/my-jobs';
const IMMO = 'POST /api/immo/my-listings';
const api = (organizations?: object[]) =>
  fakeApi({ 'GET /api/auth/me': { body: { ...ME, ...(organizations ? { organizations } : {}) } }, 'GET /api/immo/meta': { body: { transactions: { rent: 'Location' }, categories: { office: 'Local' }, priceUnits: {} } }, [JOBS]: { status: 400, body: { code: 'X', message: 'arrêt du test' } }, [IMMO]: { status: 400, body: { code: 'X', message: 'arrêt du test' } } });
const GROUP = { name: 'Au nom de qui publiez-vous ?' };
const checked = () => screen.getAllByRole('radio').filter((r) => r.getAttribute('aria-checked') === 'true').map((r) => r.textContent);

describe('Emploi : au nom de qui publier', () => {
  const L = { x: 'X' };
  const meta = { contractTypes: L, professions: L, experienceLevels: L, schedules: L, salaryPeriods: L, specialties: L, languages: L, benefits: L, applicationStatuses: {}, campusEventKinds: {}, cvUnlockCost: 1 } as CareerMeta;
  const send = async (call: ReturnType<typeof api>) => {
    fireEvent.submit(document.querySelector('form')!);
    await waitFor(() => expect(call.of('POST', '/api/career/my-jobs')).toHaveLength(1));
    return call.of('POST', '/api/career/my-jobs')[0]!.body as { organizationId?: string | null };
  };

  it.each([['sans structure', undefined], ['simple membre (l’API refuserait)', [org(A, 'Cabinet A', 'member')]]])('%s : rien de plus à l’écran, publié en son nom', async (_cas, orgs) => {
    const call = api(orgs);
    renderScreen(<JobForm meta={meta} />);
    await waitFor(() => expect(call.of('GET', '/api/auth/me')).toHaveLength(1));
    await act(() => new Promise((r) => setTimeout(r, 50)));
    const body = await send(call);
    expect(screen.queryByRole('radiogroup', GROUP)).toBeNull();
    expect(body).toMatchObject({ organizationId: null });
  });

  it('une structure : choisie d’avance comme le fait l’API, conséquence expliquée, choix envoyé', async () => {
    const call = api([org(A, 'Cabinet A', 'owner')]);
    renderScreen(<JobForm meta={meta} />);
    await screen.findByRole('radiogroup', GROUP);
    expect(checked()).toContain('Cabinet A');
    expect(screen.getByText(/si vous quittez Cabinet A, l’annonce y reste/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'En mon nom' }));
    expect(screen.getByText(/reste à vous si vous quittez/)).toBeTruthy();
    expect(await send(call)).toMatchObject({ organizationId: null });
  });

  it('deux structures à soi : rien de choisi d’avance, choix obligatoire', async () => {
    const call = api([org(A, 'Cabinet A', 'owner'), org(B, 'Cabinet B', 'owner')]);
    renderScreen(<JobForm meta={meta} />);
    await screen.findByRole('radiogroup', GROUP);
    expect(checked()).toEqual([]);
    fireEvent.submit(document.querySelector('form')!);
    expect(await screen.findByText('Choisissez au nom de qui publier.')).toBeTruthy();
    expect(call.of('POST', '/api/career/my-jobs')).toHaveLength(0);
    // La question est amenée à l'écran et annoncée, même si l'envoi part du bas du formulaire (S3), à chaque essai
    expect(screen.getByRole('alert').textContent).toBe('Choisissez au nom de qui publier.');
    for (let i = 0; i < 2; i++) {
      await waitFor(() => expect(screen.getByRole('radiogroup', GROUP).contains(document.activeElement)).toBe(true));
      (document.activeElement as HTMLElement).blur();
      fireEvent.submit(document.querySelector('form')!);
    }
    fireEvent.click(screen.getByRole('radio', { name: 'Cabinet B' }));
    expect(await send(call)).toMatchObject({ organizationId: B });
  });
});

describe('Emploi : compte pas encore lu, structure quittée (S4, S5)', () => {
  const L = { x: 'X' };
  const meta = { contractTypes: L, professions: L, experienceLevels: L, schedules: L, salaryPeriods: L, specialties: L, languages: L, benefits: L, applicationStatuses: {}, campusEventKinds: {}, cvUnlockCost: 1 } as CareerMeta;
  const submit = async () => {
    fireEvent.submit(document.querySelector('form')!);
    await act(() => new Promise((r) => setTimeout(r, 80)));
  };

  it('compte illisible : rien n’est créé, le compte est relu', async () => {
    const call = fakeApi({ 'GET /api/auth/me': { status: 503 }, [JOBS]: { status: 201, body: { id: 'j' } } });
    renderScreen(<JobForm meta={meta} />);
    await act(() => new Promise((r) => setTimeout(r, 50)));
    await submit();
    expect(call.of('POST', '/api/career/my-jobs')).toHaveLength(0);
    expect(call.of('GET', '/api/auth/me').length).toBeGreaterThan(1);
  });

  it('structure refusée (403) : compte relu, question reposée sans choix fait à sa place', async () => {
    let organizations = [org(A, 'Cabinet A', 'owner'), org(B, 'Cabinet B', 'admin')];
    const call = fakeApi({ 'GET /api/auth/me': () => ({ body: { ...ME, organizations } }), [JOBS]: () => ((organizations = [org(B, 'Cabinet B', 'admin')]), { status: 403, body: { code: 'FORBIDDEN', message: 'x' } }) });
    renderScreen(<JobForm meta={meta} />);
    await screen.findByRole('radiogroup', GROUP);
    expect(checked()).toContain('Cabinet A');
    await submit();
    await waitFor(() => expect(screen.queryByRole('radio', { name: 'Cabinet A' })).toBeNull());
    expect(checked()).toEqual([]);
    await submit();
    expect(call.of('POST', '/api/career/my-jobs')).toHaveLength(1);
  });
});

describe('Immobilier : au nom de qui publier', () => {
  const start = async (orgs: object[] | undefined, over = {}, step = 0) => {
    localStorage.setItem(`wisal:publier:brouillon:${ME.id}`, JSON.stringify({ draft: { ...draft, ...over }, step }));
    const call = api(orgs);
    renderScreen(<PublishWizard editSlug={null} />);
    await screen.findByRole('button', { name: /continuer/i });
    return call;
  };
  const next = () => fireEvent.click(screen.getByRole('button', { name: /continuer/i }));

  it('le choix part à la création, pas une simple préférence d’écran', async () => {
    const call = await start([org(A, 'Cabinet A', 'owner')]);
    fireEvent.click(await screen.findByRole('radio', { name: 'En mon nom' }));
    next();
    await screen.findByText(/Quartier/);
    next();
    await screen.findByText(/^Titre/);
    next();
    await waitFor(() => expect(call.of('POST', '/api/immo/my-listings')).toHaveLength(1));
    expect(call.of('POST', '/api/immo/my-listings')[0]!.body).toMatchObject({ organizationId: null, city: 'Rabat' });
  });

  it('choix ambigu jamais fait (brouillon repris à la dernière étape) : retour à la question, rien n’est créé', async () => {
    const call = await start([org(A, 'Cabinet A', 'admin'), org(B, 'Cabinet B', 'admin')], {}, 2);
    next();
    expect(await screen.findByText('Choisissez au nom de qui publier.')).toBeTruthy();
    expect(call.of('POST', '/api/immo/my-listings')).toHaveLength(0);
  });

  it('sans structure : aucune question, publié en son nom', async () => {
    const call = await start(undefined, {}, 2);
    next();
    await waitFor(() => expect(call.of('POST', '/api/immo/my-listings')).toHaveLength(1));
    expect(call.of('POST', '/api/immo/my-listings')[0]!.body).toMatchObject({ organizationId: null });
    expect(screen.queryByRole('radiogroup', GROUP)).toBeNull();
  });

  it.each([['structure quittée', { publishAs: A }, []], ['question jamais vue (ancien brouillon)', {}, ['Cabinet B']]])('brouillon repris, %s : la question est reposée, rien n’est créé (S2)', async (_cas, over, proposed) => {
    const call = await start([org(B, 'Cabinet B', 'owner')], over, 2);
    next();
    expect(await screen.findByRole('radiogroup', GROUP)).toBeTruthy();
    expect(checked().filter((x) => x?.startsWith('Cabinet'))).toEqual(proposed);
    expect(call.of('POST', '/api/immo/my-listings')).toHaveLength(0);
  });

  it('structure refusée (403) : compte relu, structure quittée plus proposée (S4)', async () => {
    let organizations = [org(A, 'Cabinet A', 'owner'), org(B, 'Cabinet B', 'admin')];
    localStorage.setItem(`wisal:publier:brouillon:${ME.id}`, JSON.stringify({ draft: { ...draft, publishAs: A }, step: 2 }));
    const call = fakeApi({ 'GET /api/auth/me': () => ({ body: { ...ME, organizations } }), 'GET /api/immo/meta': { body: { transactions: {}, categories: {}, priceUnits: {} } }, [IMMO]: () => ((organizations = [org(B, 'Cabinet B', 'admin')]), { status: 403, body: { code: 'FORBIDDEN', message: 'x' } }) });
    renderScreen(<PublishWizard editSlug={null} />);
    await screen.findByRole('button', { name: /continuer/i });
    next();
    await waitFor(() => expect(call.of('GET', '/api/auth/me').length).toBeGreaterThan(1));
    await act(() => new Promise((r) => setTimeout(r, 80)));
    next();
    await screen.findByRole('radiogroup', GROUP);
    expect(screen.queryByRole('radio', { name: 'Cabinet A' })).toBeNull();
    expect(checked().filter((x) => x?.startsWith('Cabinet'))).toEqual([]);
    expect(call.of('POST', '/api/immo/my-listings')).toHaveLength(1);
  });

  it('brouillon d’un autre compte, ou sans propriétaire connu : jamais repris (S1)', async () => {
    localStorage.setItem('wisal:publier:brouillon:autre-compte', JSON.stringify({ draft: { ...draft, city: 'Ville de A' }, step: 2 }));
    localStorage.setItem('wisal:publier:brouillon', JSON.stringify({ draft: { ...draft, addressPrivate: 'Adresse de A' }, step: 2 }));
    api();
    renderScreen(<PublishWizard editSlug={null} />);
    expect(await screen.findByRole('button', { name: 'Continuer' })).toBeTruthy();
    expect(document.getElementById('etape')?.textContent).toBe('Bien');
    expect(localStorage.getItem('wisal:publier:brouillon')).toBeNull();
    expect(localStorage.getItem(`wisal:publier:brouillon:${ME.id}`)).not.toContain('de A');
  });
});
