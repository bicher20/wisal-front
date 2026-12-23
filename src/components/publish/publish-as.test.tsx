// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/react';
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

  it.each([['sans structure', undefined], ['simple membre (l’API refuserait)', [org(A, 'Cabinet A', 'member')]]])('%s : rien de plus à l’écran, champ absent', async (_cas, orgs) => {
    const call = api(orgs);
    renderScreen(<JobForm meta={meta} />);
    await waitFor(() => expect(call.of('GET', '/api/auth/me')).toHaveLength(1));
    const body = await send(call);
    expect(screen.queryByRole('radiogroup', GROUP)).toBeNull();
    expect(body).not.toHaveProperty('organizationId');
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
    fireEvent.click(screen.getByRole('radio', { name: 'Cabinet B' }));
    expect(await send(call)).toMatchObject({ organizationId: B });
  });
});

describe('Immobilier : au nom de qui publier', () => {
  const start = async (orgs: object[] | undefined, over = {}, step = 0) => {
    localStorage.setItem('wisal:publier:brouillon', JSON.stringify({ draft: { ...draft, ...over }, step }));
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

  it('sans structure : aucune question, champ absent', async () => {
    const call = await start(undefined, {}, 2);
    next();
    await waitFor(() => expect(call.of('POST', '/api/immo/my-listings')).toHaveLength(1));
    expect(call.of('POST', '/api/immo/my-listings')[0]!.body).not.toHaveProperty('organizationId');
    expect(screen.queryByRole('radiogroup', GROUP)).toBeNull();
  });
});
