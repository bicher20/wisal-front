// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { STEPS, type ProjectDetail, type StepDetail } from '@/lib/cabinet/types';
import { AjouterAuProjet } from './ajouter-au-projet';
import { CreationProjet } from './creation-projet';
import { ListeProjets } from './liste-projets';
import { PageProjet } from './page-projet';

const ID = '22222222-2222-4222-8222-222222222222';
const AUTRE = '33333333-3333-4333-8333-333333333333';
const nav = vi.hoisted(() => ({ id: '', push: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => nav, usePathname: () => '/espace/projets', useParams: () => ({ id: nav.id }), useSearchParams: () => new URLSearchParams() }));

const etape = (key: StepDetail['key'], o: Partial<StepDetail> = {}): StepDetail => ({ key, state: 'todo', mark: null, dueDate: null, note: null, leads: [], items: [], ...o });
const projet = (o: Partial<ProjectDetail> = {}, etapes: Partial<Record<StepDetail['key'], Partial<StepDetail>>> = {}): ProjectDetail => ({
  id: ID, name: 'Mon cabinet à Fès', kind: 'creation', status: 'active', city: 'Fès', role: 'owner', progress: { done: 1, total: 8 }, nextAction: null, openingDate: null, updatedAt: '2026-12-27T10:00:00Z',
  chairs: 2, surfaceM2: 90, budgetMad: null, sharedWith: null, createdAt: '2026-12-27T10:00:00Z', nextActions: [], documents: [], partners: [], dates: [], timeline: [],
  steps: STEPS.map((k) => etape(k, etapes[k])),
  ...o,
});
const erreur = (status: number, code = 'NOT_FOUND') => ({ status, body: { code, message: 'Introuvable.' } });
const url = `/api/cabinet-projects/${ID}`;

beforeEach(() => {
  setupScreen();
  nav.id = ID;
  nav.push.mockClear();
  nav.replace.mockClear();
  window.history.replaceState(null, '', '/');
});

describe('Page du projet', () => {
  it('ancienne adresse d’une demande d’aménagement : elle mène à la demande', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET /api/projects/mine/${ID}`]: { body: { id: ID } } });
    renderScreen(<PageProjet />);
    await waitFor(() => expect(nav.replace).toHaveBeenCalledWith(`/espace/projets/demandes/${ID}`));
  });

  it('ni projet ni demande : introuvable, sans renvoi ; panne : « Réessayer », jamais « introuvable »', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME } });
    const vue = renderScreen(<PageProjet />);
    expect(await screen.findByText('Projet introuvable')).toBeTruthy();
    expect(nav.replace).not.toHaveBeenCalled();
    vue.unmount();
    fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET ${url}`]: erreur(503) });
    renderScreen(<PageProjet />);
    expect(await screen.findByRole('button', { name: 'Réessayer' })).toBeTruthy();
    expect(screen.queryByText('Projet introuvable')).toBeNull();
  });

  it('« Déjà réglé » se pose puis se retire', async () => {
    let mark: 'done' | null = null;
    const actuel = () => projet({}, { local: { mark, state: mark ?? 'todo' } });
    const api = fakeApi({
      'GET /api/auth/me': { body: ME },
      [`GET ${url}`]: () => ({ body: actuel() }),
      [`PUT ${url}/steps/local`]: (c) => { mark = (c.body as { mark: 'done' | null }).mark; return { body: actuel() }; },
    });
    renderScreen(<PageProjet />);
    fireEvent.click(await screen.findByRole('button', { name: /^Local/ }));
    const bouton = () => within(document.getElementById('etape-local')!).getByRole('button', { name: 'Déjà réglé' });
    fireEvent.click(bouton());
    await waitFor(() => expect(bouton().getAttribute('aria-pressed')).toBe('true'));
    await waitFor(() => expect((bouton() as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(bouton());
    await waitFor(() => expect(bouton().getAttribute('aria-pressed')).toBe('false'));
    expect(api.of('PUT', `${url}/steps/local`).map((c) => c.body)).toEqual([{ mark: 'done' }, { mark: null }]);
  });

  it('réponses hors ordre : la réponse d’un geste plus ancien ne remplace pas la plus récente', async () => {
    let finir = () => {};
    const lent = new Promise<void>((r) => { finir = r; });
    let lectures = 0;
    const deux = projet({}, { local: { mark: 'done', state: 'done' }, finance: { mark: 'done', state: 'done' } });
    fakeApi({
      'GET /api/auth/me': { body: ME },
      [`GET ${url}`]: () => (++lectures === 1 ? { body: projet() } : erreur(503)),
      [`PUT ${url}/steps/local`]: async () => { await lent; return { body: projet({}, { local: { mark: 'done', state: 'done' } }) }; },
      [`PUT ${url}/steps/finance`]: { body: deux },
    });
    renderScreen(<PageProjet />);
    fireEvent.click(await screen.findByRole('button', { name: /^Local/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Financement/ }));
    const regle = (k: string) => within(document.getElementById(`etape-${k}`)!).getByRole('button', { name: 'Déjà réglé' });
    fireEvent.click(regle('local'));
    fireEvent.click(regle('finance'));
    await waitFor(() => expect(regle('finance').getAttribute('aria-pressed')).toBe('true'));
    await act(async () => { finir(); await new Promise((r) => setTimeout(r, 50)); });
    expect(regle('finance').getAttribute('aria-pressed')).toBe('true');
  });

  it('repères : seul le champ changé part', async () => {
    const api = fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET ${url}`]: { body: projet() }, [`PATCH ${url}`]: { body: projet({ chairs: 3 }) } });
    renderScreen(<PageProjet />);
    fireEvent.click(await screen.findByRole('button', { name: 'Modifier les repères' }));
    fireEvent.change(screen.getByLabelText(/^Fauteuils/), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(api.of('PATCH', url)[0]?.body).toEqual({ chairs: 3 }));
  });

  it('membre : lecture seule, étape non partagée dite sans état', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET ${url}`]: { body: projet({ role: 'member', chairs: null, surfaceM2: null, nextAction: { key: 'simuler_financement', step: 'finance', href: '/finance', vars: {} } }, { finance: { hidden: true } }) } });
    renderScreen(<PageProjet />);
    expect(await screen.findByText('Non partagé')).toBeTruthy();
    for (const name of ['Modifier les repères', 'Options du projet', 'Rattacher une démarche existante', 'Déjà réglé']) expect(screen.queryByRole('button', { name, hidden: true }), name).toBeNull();
    expect(screen.queryByText('Prochaine action', { exact: false })).toBeNull();
    expect(screen.queryByText('Budget')).toBeNull();
  });
});

describe('Projet archivé, démarches à rattacher', () => {
  it('archivé : rien à modifier, sauf le reprendre', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET ${url}`]: { body: projet({ status: 'archived' }) } });
    renderScreen(<PageProjet />);
    expect(await screen.findByText(/Ce projet est archivé/)).toBeTruthy();
    for (const name of ['Modifier les repères', 'Rattacher une démarche existante', 'Déjà réglé']) expect(screen.queryByRole('button', { name, hidden: true }), name).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Options du projet' }));
    expect(screen.getByRole('button', { name: 'Reprendre le projet' })).toBeTruthy();
  });

  it('demande et annonce favorite : chacune par sa route, la ligne reste cochée', async () => {
    const api = fakeApi({
      'GET /api/auth/me': { body: ME },
      [`GET ${url}`]: { body: projet() },
      [`GET ${url}/candidates`]: { body: { leads: [{ id: AUTRE, reference: 'WSL-7', rubric: 'build', title: 'Demande de devis', createdAt: '2026-12-26T10:00:00Z', sentAsGuest: true }], listings: [{ kind: 'listing', refId: ID, title: 'Local à Agdal', subtitle: 'Rabat' }], orders: [], offers: [] } },
      [`PUT ${url}/leads/${AUTRE}`]: { body: projet() },
      [`POST ${url}/items`]: { status: 201, body: projet() },
    });
    renderScreen(<PageProjet />);
    fireEvent.click(await screen.findByRole('button', { name: 'Rattacher une démarche existante' }));
    expect(await screen.findByText(/envoyée sans connexion, avec votre adresse/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Rattacher : Demande de devis' }));
    expect(await screen.findByRole('button', { name: 'Rattaché : Demande de devis' })).toBeTruthy();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Rattacher : Local à Agdal' }).getAttribute('aria-disabled')).toBe('false'));
    fireEvent.click(screen.getByRole('button', { name: 'Rattacher : Local à Agdal' }));
    await waitFor(() => expect(api.of('POST', `${url}/items`)[0]?.body).toEqual({ kind: 'listing', refId: ID }));
  });
});

describe('Offre d’emploi à soi, pas encore en ligne', () => {
  it('garde son titre, son état et son lien', async () => {
    const offre = { id: 'o', kind: 'job_offer' as const, refId: AUTRE, step: 'team' as const, title: 'Assistante dentaire', subtitle: 'Fès', href: `/espace/career/offres/${AUTRE}`, imageUrl: null, available: false, data: { status: 'pending_review' }, createdAt: '2026-12-26T10:00:00Z' };
    fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET ${url}`]: { body: projet({}, { team: { state: 'active', items: [offre] } }) } });
    renderScreen(<PageProjet />);
    expect((await screen.findByRole('link', { name: 'Assistante dentaire' })).getAttribute('href')).toContain(`/espace/career/offres/${AUTRE}`);
    expect(screen.getByText('Fès · En vérification')).toBeTruthy();
    expect(screen.queryByText(/n’est plus en ligne/)).toBeNull();
  });
});

describe('Liste des projets', () => {
  it('demandes d’aménagement : seulement celles qui ne sont dans aucun projet', async () => {
    const d = (id: string, reference: string, cabinetProjectId: string | null) => ({ id, reference, cabinetProjectId, rubric: 'design', city: 'Fès', status: 'received', createdAt: '2026-12-26T10:00:00Z', quotesCount: 0 });
    fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/cabinet-projects': { body: { items: [projet()] } }, 'GET /api/projects/mine': { body: { items: [d(ID, 'WSL-LIBRE', null), d(AUTRE, 'WSL-RATTACHEE', ID)] } } });
    renderScreen(<ListeProjets />);
    expect(await screen.findByText(/WSL-LIBRE/)).toBeTruthy();
    expect(screen.queryByText(/WSL-RATTACHEE/)).toBeNull();
    expect(document.querySelector(`a[href="/espace/projets/demandes/${ID}"]`)).toBeTruthy();
  });
});

describe('Création', () => {
  it('visiteur, puis connexion : la saisie est retrouvée, et seul ce qui a été dit part', async () => {
    fakeApi({ 'GET /api/auth/me': { status: 401 }, 'POST /api/auth/refresh': { status: 401 } });
    const vue = renderScreen(<CreationProjet publique />);
    fireEvent.click(await screen.findByRole('button', { name: /^Je crée mon cabinet/ }));
    fireEvent.change(screen.getByLabelText(/^Fauteuils/), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    fireEvent.click(within(screen.getByRole('radiogroup', { name: 'Local' })).getByRole('radio', { name: 'Déjà réglé' }));
    expect(screen.getByRole('link', { name: 'Enregistrer mon projet' }).getAttribute('href')).toBe('/inscription?suite=%2Fespace%2Fprojets%2Fnouveau');
    vue.unmount();

    const api = fakeApi({ 'GET /api/auth/me': { body: ME }, 'POST /api/cabinet-projects': { status: 201, body: projet() } });
    renderScreen(<CreationProjet />);
    // Poste partagé : rien ne dit que c'est la même personne, elle répond d'abord
    fireEvent.click(await screen.findByRole('button', { name: 'Reprendre' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Créer mon projet' }));
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith(`/espace/projets/${ID}`));
    expect(api.of('POST', '/api/cabinet-projects')[0]!.body).toEqual({ kind: 'creation', chairs: 2, steps: [{ step: 'local', mark: 'done' }], items: [] });
    expect(sessionStorage.length).toBe(0);
  });

  it('brouillon commencé sans compte : effacé, il ne reste rien', async () => {
    sessionStorage.setItem('wisal-projet-brouillon', JSON.stringify({ compte: null, ecran: 2, kind: 'takeover', reperes: { chairs: '4' }, marques: {}, items: [] }));
    fakeApi({ 'GET /api/auth/me': { body: ME } });
    renderScreen(<CreationProjet />);
    fireEvent.click(await screen.findByRole('button', { name: 'Effacer' }));
    expect(await screen.findByText('Quel est votre projet ?')).toBeTruthy();
    expect(sessionStorage.length).toBe(0);
  });

  it('repère hors bornes : dit sous le champ avant l’envoi ; refus de l’API : sous son champ, sur son écran', async () => {
    window.history.replaceState(null, '', '/?type=equipment');
    const message = 'La date est passée.';
    fakeApi({ 'GET /api/auth/me': { body: ME }, 'POST /api/cabinet-projects': { status: 400, body: { code: 'VALIDATION_ERROR', message: 'Données invalides.', details: [{ path: ['openingDate'], message }] } } });
    renderScreen(<CreationProjet />);
    const surface = await screen.findByLabelText(/^Surface/);
    fireEvent.change(surface, { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    expect(await screen.findByText(/Indiquez un nombre entre 10 et 5/)).toBeTruthy();
    fireEvent.change(surface, { target: { value: '40' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Créer mon projet' }));
    expect(await screen.findByText(message)).toBeTruthy();
    const date = screen.getByLabelText(/^Ouverture souhaitée/);
    expect(document.getElementById(date.getAttribute('aria-describedby')!.split(' ').at(-1)!)?.textContent).toBe(message);
  });

  it('brouillon d’un autre compte : jamais rouvert', async () => {
    sessionStorage.setItem('wisal-projet-brouillon', JSON.stringify({ compte: AUTRE, ecran: 3, kind: 'takeover', reperes: { city: 'Rabat' }, marques: {}, items: [] }));
    fakeApi({ 'GET /api/auth/me': { body: ME } });
    renderScreen(<CreationProjet />);
    expect(await screen.findByText('Quel est votre projet ?')).toBeTruthy();
  });
});

describe('Ajouter à mon projet', () => {
  it('un seul projet : un geste, puis le lien vers le projet', async () => {
    const api = fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/cabinet-projects': { body: { items: [projet()] } }, [`GET ${url}`]: { body: projet() }, [`POST ${url}/items`]: { status: 201, body: projet() } });
    renderScreen(<AjouterAuProjet kind="listing" refId={AUTRE} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Ajouter à mon projet' }));
    expect((await screen.findByRole('link', { name: 'Dans mon projet' })).getAttribute('href')).toBe(`/espace/projets/${ID}`);
    expect(api.of('POST', `${url}/items`)[0]!.body).toEqual({ kind: 'listing', refId: AUTRE });
  });

  it('aucun projet : la création, avec la fiche', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/cabinet-projects': { body: { items: [] } } });
    renderScreen(<AjouterAuProjet kind="product" refId={AUTRE} />);
    expect((await screen.findByRole('link', { name: 'Ajouter à mon projet' })).getAttribute('href')).toBe(`/espace/projets/nouveau?ajouter=product:${AUTRE}`);
  });
});
