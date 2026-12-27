// @vitest-environment jsdom
import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { STEPS, type ProjectDetail, type StepDetail } from '@/lib/cabinet/types';
import { destination } from '@/lib/cabinet/entree';
import { AjouterAuProjet } from './ajouter-au-projet';
import { CreationProjet } from './creation-projet';
import { EntreePublique } from './entree-publique';
import { LienMonProjet } from './lien-mon-projet';
import { ListeProjets } from './liste-projets';
import { PageProjet } from './page-projet';

const ID = '22222222-2222-4222-8222-222222222222';
const AUTRE = '33333333-3333-4333-8333-333333333333';
const nav = vi.hoisted(() => ({ id: '', push: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => nav, usePathname: () => '/espace/projets', useParams: () => ({ id: nav.id }), useSearchParams: () => new URLSearchParams() }));

const etape = (key: StepDetail['key'], o: Partial<StepDetail> = {}): StepDetail => ({ key, state: 'todo', mark: null, dueDate: null, note: null, leads: [], items: [], ...o });
const projet = (o: Partial<ProjectDetail> = {}, etapes: Partial<Record<StepDetail['key'], Partial<StepDetail>>> = {}): ProjectDetail => ({
  id: ID, name: 'Mon cabinet à Fès', kind: 'creation', status: 'active', city: 'Fès', role: 'owner', progress: { done: 1, total: 9 }, nextAction: null, openingDate: null, updatedAt: '2026-12-27T10:00:00Z',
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

  const choix = (k: string, name: string) => within(document.getElementById(`etape-${k}`)!).getByRole('button', { name });
  it('état : « Terminé » se pose, « À faire » le retire', async () => {
    let mark: 'done' | null = null;
    const actuel = () => projet({}, { local: { mark, state: mark ?? 'todo' } });
    const api = fakeApi({
      'GET /api/auth/me': { body: ME },
      [`GET ${url}`]: () => ({ body: actuel() }),
      [`PUT ${url}/steps/local`]: (c) => { mark = (c.body as { mark: 'done' | null }).mark; return { body: actuel() }; },
    });
    renderScreen(<PageProjet />);
    fireEvent.click(await screen.findByRole('button', { name: /^Local/ }));
    const bouton = () => choix('local', 'Terminé') as HTMLButtonElement;
    expect(choix('local', 'À faire').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(bouton());
    await waitFor(() => expect(bouton().getAttribute('aria-pressed')).toBe('true'));
    await waitFor(() => expect(bouton().disabled).toBe(false));
    fireEvent.click(choix('local', 'À faire'));
    await waitFor(() => expect(bouton().getAttribute('aria-pressed')).toBe('false'));
    expect(api.of('PUT', `${url}/steps/local`).map((c) => c.body)).toEqual([{ mark: 'done' }, { mark: null }]);
  });

  it('bloqué : la raison d’abord, dite visible ou non par l’équipe ; une demande liée change la phrase', async () => {
    let vu = projet({ teamSees: false });
    const api = fakeApi({
      'GET /api/auth/me': { body: ME },
      [`GET ${url}`]: () => ({ body: vu }),
      [`PUT ${url}/steps/build`]: (c) => { vu = projet({ teamSees: true, sharedWith: { id: AUTRE, name: 'Atlas' } }, { build: { state: 'blocked', ...(c.body as object) } }); return { body: vu }; },
    });
    renderScreen(<PageProjet />);
    fireEvent.click(await screen.findByRole('button', { name: /^Travaux/ }));
    fireEvent.click(choix('build', 'Bloqué'));
    expect(screen.getByText(/L’équipe Wisal ne voit pas cette raison/)).toBeTruthy();
    expect(api.of('PUT', `${url}/steps/build`)).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Mon budget ne suffit pas' }));
    fireEvent.change(screen.getByLabelText(/^Précision/), { target: { value: ' Devis trop élevés ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Marquer comme bloqué' }));
    expect(await screen.findByText(/L’équipe Wisal voit cette raison, car une demande est liée à ce projet. Votre structure ne la voit pas./)).toBeTruthy();
    expect(api.of('PUT', `${url}/steps/build`)[0]!.body).toEqual({ mark: 'blocked', blockMotive: 'budget', blockReason: 'Devis trop élevés' });
    expect(screen.getByText('Devis trop élevés')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Demander de l’aide à l’équipe Wisal' }).getAttribute('href')).toBe('/espace/messages');
  });

  it('étape déjà commencée par une demande : pas de « À faire » ; « En cours » laisse parler les demandes ; une marque dépassée se redit', async () => {
    const demande = { id: AUTRE, reference: 'WSL-1', rubric: 'design', type: 'demande_projet', title: 'Aménagement', step: 'design' as const, status: 'received', statusLabel: 'Reçue', closed: false, createdAt: '2026-12-26T10:00:00Z', href: `/espace/demandes/${AUTRE}` };
    const api = fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET ${url}`]: { body: projet({}, { design: { state: 'answered', mark: 'done', outdated: true, leads: [demande] } }) }, [`PUT ${url}/steps/design`]: { body: projet() } });
    renderScreen(<PageProjet />);
    expect(await screen.findByText('En cours · réponse reçue, à vous de répondre')).toBeTruthy();
    expect(within(document.getElementById('etape-design')!).queryByRole('button', { name: 'À faire' })).toBeNull();
    expect(choix('design', 'Terminé').getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(choix('design', 'Terminé'));
    await waitFor(() => expect(api.of('PUT', `${url}/steps/design`)[0]?.body).toEqual({ mark: 'done' }));
  });

  it('prochaine étape : raison de l’API, date du fait, pièces à préparer ; une action sur place ouvre l’étape', async () => {
    const pieces = { key: 'deposer_pieces', step: 'finance' as const, href: `/espace/demandes/${AUTRE}`, vars: { total: 1 }, reason: 'deposer_pieces', prepare: ['Pièce d’identité'] };
    const demarches = { key: 'suivre_demarches', step: 'formalities' as const, href: `/espace/projets/${ID}`, vars: {}, reason: 'demarches_en_validation' };
    fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET ${url}`]: { body: projet({ nextAction: pieces, nextActions: [pieces, demarches], formalities: { published: false, items: [] } }) } });
    renderScreen(<PageProjet />);
    const bloc = await screen.findByRole('region', { name: 'Déposez les pièces de votre dossier' });
    expect(within(bloc).getByText('Pièce d’identité')).toBeTruthy();
    expect(within(bloc).getByRole('link', { name: 'Déposer mes pièces' }).getAttribute('href')).toBe(`/espace/demandes/${AUTRE}?projet=${ID}`);
    const etapeDemarches = document.getElementById('etape-formalities')!;
    expect(within(etapeDemarches).queryByText(/en cours de validation/)?.closest('[hidden]')).toBeTruthy();
    fireEvent.click(within(bloc).getByRole('button', { name: 'Faites le point sur vos démarches' }));
    await waitFor(() => expect(within(etapeDemarches).getByText(/La liste des démarches est en cours de validation par un professionnel/).closest('[hidden]')).toBeNull());
    // Suivable sans liste
    expect(within(etapeDemarches).getByRole('button', { name: 'En cours' })).toBeTruthy();
  });

  it('démarches publiées : organisme, lien officiel, date ; attente : depuis quand, sans délai ; nouveautés et visite', async () => {
    const api = fakeApi({
      'GET /api/auth/me': { body: ME },
      [`GET ${url}`]: { body: projet({
        waiting: { key: 'reponse', step: 'finance', since: '2026-12-01T10:00:00Z', href: `/espace/demandes/${AUTRE}`, total: 1 },
        formalities: { published: true, items: [{ title: 'Point fictif', description: '', authority: 'Organisme fictif', url: 'https://organisme.example/', verifiedAt: '2026-12-20' }] },
        sinceLastVisit: { at: '2026-12-20T10:00:00Z', total: 1, items: [{ at: '2026-12-21T10:00:00Z', key: 'devis_recu', step: 'design', vars: { reference: 'WSL-9' }, href: `/espace/demandes/${AUTRE}` }] },
      }) },
      [`POST ${url}/visits`]: { status: 204 },
    });
    renderScreen(<PageProjet />);
    const attente = await screen.findByRole('region', { name: 'Rien à faire de votre côté pour le moment' });
    expect(attente.textContent).toMatch(/Votre demande attend une réponse. Elle date du 1\S* décembre 2026/);
    expect(attente.textContent).not.toMatch(/sous|heures|jours/);
    expect(within(screen.getByRole('region', { name: /^Depuis votre dernière visite/ })).getByRole('link', { name: 'Devis reçu pour la demande WSL-9' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Démarches et autorisations/ }));
    expect(screen.getByRole('link', { name: /Organisme fictif/ }).getAttribute('href')).toBe('https://organisme.example/');
    await waitFor(() => expect(api.of('POST', `${url}/visits`)).toHaveLength(1));
  });

  it('budget : quatre natures nommées, jamais additionnées ; prix non affiché : seulement un compte', async () => {
    const vide = { plannedMad: null, estimates: [], unpriced: 0, quotes: [], confirmed: [] };
    fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET ${url}`]: { body: projet({ budget: { declaredMad: 1_000_000, plannedMad: 80_000, confirmedMad: 90_000, partial: false, steps: [
      { ...vide, step: 'local', unpriced: 1, estimates: [{ kind: 'listing', title: 'Local à Agdal', href: '/immo/annonce/x', amountMad: 9_000, unit: 'month' }] },
      { ...vide, step: 'design', plannedMad: 80_000, confirmed: [{ source: 'quote', reference: 'WSL-1', href: '/espace/demandes/x', amountMad: 90_000 }] },
      { ...vide, step: 'build', quotes: [{ reference: 'WSL-2', href: '/espace/demandes/y', total: 2, minMad: 300_000, maxMad: 400_000 }] },
    ] } }) } });
    renderScreen(<PageProjet />);
    const budget = await screen.findByRole('region', { name: 'Budget' });
    for (const nature of ['Déclaré par vous', 'Estimation indicative', 'Devis reçus', 'Montant confirmé']) expect(within(budget).getAllByText(nature).length, nature).toBeGreaterThan(0);
    const texte = budget.textContent!.replace(/\s/g, ' ');
    expect(texte).toContain('De 300 000 MAD à 400 000 MAD');
    expect(texte).toContain('Éléments gardés sans prix affiché : 1');
    for (const somme of ['170 000', '99 000', '1 170 000', '179 000']) expect(texte).not.toContain(somme);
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
    const regle = (k: string) => within(document.getElementById(`etape-${k}`)!).getByRole('button', { name: 'Terminé' });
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
    for (const name of ['Modifier les repères', 'Options du projet', 'Rattacher une démarche existante', 'Terminé', 'Bloqué']) expect(screen.queryByRole('button', { name, hidden: true }), name).toBeNull();
    expect(screen.queryByText('Votre prochaine étape', { exact: false })).toBeNull();
    expect(screen.queryByText('Budget')).toBeNull();
  });
});

describe('Projet archivé, démarches à rattacher', () => {
  it('archivé : rien à modifier, sauf le reprendre', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, [`GET ${url}`]: { body: projet({ status: 'archived' }) } });
    renderScreen(<PageProjet />);
    expect(await screen.findByText(/Ce projet est archivé/)).toBeTruthy();
    for (const name of ['Modifier les repères', 'Rattacher une démarche existante', 'Terminé', 'Bloqué']) expect(screen.queryByRole('button', { name, hidden: true }), name).toBeNull();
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
    fireEvent.click(within(screen.getByRole('radiogroup', { name: 'Local' })).getByRole('radio', { name: 'Terminé' }));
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

  it('un brouillon par type : aucune valeur ne passe d’un type à l’autre, et chacun se retrouve', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME } });
    renderScreen(<CreationProjet />);
    fireEvent.click(await screen.findByRole('button', { name: /^Je crée mon cabinet/ }));
    fireEvent.change(screen.getByLabelText(/^Surface/), { target: { value: '120' } });
    fireEvent.click(screen.getByRole('button', { name: 'Retour' }));
    fireEvent.click(await screen.findByRole('button', { name: /^Je reprends un cabinet/ }));
    expect((screen.getByLabelText(/^Surface/) as HTMLInputElement).value).toBe('');
    fireEvent.change(screen.getByLabelText(/^Fauteuils/), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Retour' }));
    fireEvent.click(await screen.findByRole('button', { name: /^Je crée mon cabinet/ }));
    const garde = await screen.findByRole('group', { name: 'Je crée mon cabinet' });
    expect(garde.textContent).toContain('120 m²');
    expect(garde.textContent).not.toContain('fauteuils');
    fireEvent.click(within(garde).getByRole('button', { name: 'Continuer' }));
    expect((await screen.findByLabelText(/^Surface/) as HTMLInputElement).value).toBe('120');
    expect((screen.getByLabelText(/^Fauteuils/) as HTMLInputElement).value).toBe('');
  });

  it('?type= : l’autre brouillon ne remplit rien ; plusieurs brouillons proposés ; « Recommencer » demande avant d’effacer', async () => {
    const b = (kind: string, city: string, modifie: number) => ({ compte: ME.id, ecran: 2, kind, reperes: { city }, marques: {}, items: [], modifie });
    sessionStorage.setItem('wisal-projet-brouillons', JSON.stringify([b('creation', 'Casablanca', 1), b('extension', 'Fès', 2)]));
    fakeApi({ 'GET /api/auth/me': { body: ME } });
    window.history.replaceState(null, '', '/?type=takeover');
    const vue = renderScreen(<CreationProjet />);
    expect(await screen.findByText('Vos premiers repères')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Ville/ }).textContent).toContain('Pas encore choisie');
    vue.unmount();
    window.history.replaceState(null, '', '/');
    renderScreen(<CreationProjet />);
    expect((await screen.findAllByRole('group')).map((g) => g.getAttribute('aria-label'))).toEqual(['J’agrandis ou je rénove', 'Je crée mon cabinet']);
    const creation = screen.getByRole('group', { name: 'Je crée mon cabinet' });
    fireEvent.click(within(creation).getByRole('button', { name: 'Recommencer' }));
    fireEvent.click(await within(creation).findByRole('button', { name: 'Garder mes réponses' }));
    expect(sessionStorage.getItem('wisal-projet-brouillons')).toContain('Casablanca');
    fireEvent.click(await within(creation).findByRole('button', { name: 'Recommencer' }));
    fireEvent.click(await within(creation).findByRole('button', { name: 'Effacer et recommencer' }));
    expect(await screen.findByText('Vos premiers repères')).toBeTruthy();
    const restent = sessionStorage.getItem('wisal-projet-brouillons')!;
    expect(restent).not.toContain('Casablanca');
    expect(restent).toContain('Fès');
  });

  it('déjà un projet en cours : dit avant d’en créer un second', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/cabinet-projects': { body: { items: [projet()] } } });
    renderScreen(<CreationProjet />);
    expect((await screen.findByRole('link', { name: 'Ouvrir ce projet' })).getAttribute('href')).toBe(`/espace/projets/${ID}`);
  });
});

describe('Une seule entrée', () => {
  const ouvrir = (items: object[], recherche = '') => {
    window.history.replaceState(null, '', `/mon-projet${recherche}`);
    fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/cabinet-projects': { body: { items } } });
    renderScreen(<EntreePublique />);
  };
  const arrive = (href: string) => waitFor(() => expect(nav.replace).toHaveBeenCalledWith(href));
  it('connecté : la création, son projet, ou la liste', async () => {
    expect(destination([])).toBe('/espace/projets/nouveau');
    expect(destination([projet(), projet({ id: AUTRE, status: 'archived' })])).toBe(`/espace/projets/${ID}`);
    expect(destination([projet(), projet({ id: AUTRE })])).toBe('/espace/projets');
    for (const seul of [projet({ status: 'paused' }), projet({ role: 'member' })]) expect(destination([seul])).toBe('/espace/projets');
    ouvrir([projet()]);
    await arrive(`/espace/projets/${ID}`);
  });
  it('sans projet : la création, avec le type et la fiche demandés', async () => {
    ouvrir([], '?type=takeover');
    await arrive('/espace/projets/nouveau?type=takeover');
  });
  it('brouillon commencé sans compte et projet existant : la personne choisit, rien n’est perdu ni créé', async () => {
    sessionStorage.setItem('wisal-projet-brouillons', JSON.stringify([{ compte: null, ecran: 2, kind: 'takeover', reperes: { city: 'Rabat' }, marques: {}, items: [] }]));
    ouvrir([projet()]);
    expect((await screen.findByRole('link', { name: 'Ouvrir mon projet' })).getAttribute('href')).toBe(`/espace/projets/${ID}`);
    expect(screen.getByRole('link', { name: 'Reprendre le projet commencé' }).getAttribute('href')).toBe('/espace/projets/nouveau');
    expect(nav.replace).not.toHaveBeenCalled();
    expect(sessionStorage.getItem('wisal-projet-brouillons')).toContain('Rabat');
  });
  it('panne de lecture : ni création ni liste au hasard, « Réessayer »', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/cabinet-projects': erreur(503) });
    renderScreen(<EntreePublique />);
    expect(await screen.findByRole('button', { name: 'Réessayer' })).toBeTruthy();
    expect(nav.replace).not.toHaveBeenCalled();
  });
  it('lien de l’en-tête : page publique tant que rien n’est lu, sans lecture ajoutée ; le projet dès qu’il est connu', async () => {
    const api = fakeApi({ 'GET /api/auth/me': { body: ME } });
    const { client } = renderScreen(<LienMonProjet href="/mon-projet">Mon projet</LienMonProjet>);
    const lien = () => screen.getByRole('link', { name: 'Mon projet' }).getAttribute('href');
    expect(lien()).toBe('/mon-projet');
    expect(api.of('GET', '/api/cabinet-projects')).toHaveLength(0);
    act(() => { client.setQueryData(['cabinet-projects'], { items: [projet()] }); });
    await waitFor(() => expect(lien()).toBe(`/espace/projets/${ID}`));
    // Projet créé ou supprimé depuis : l'ancienne liste ne mène plus nulle part
    act(() => { void client.invalidateQueries({ queryKey: ['cabinet-projects'] }); });
    await waitFor(() => expect(lien()).toBe('/mon-projet'));
  });
  it('liste gardée d’avant la création : relue avant de choisir la page', async () => {
    fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/cabinet-projects': { body: { items: [projet()] } } });
    const { client } = renderScreen(<div />);
    client.setQueryData(['cabinet-projects'], { items: [] });
    await client.invalidateQueries({ queryKey: ['cabinet-projects'] });
    render(<QueryClientProvider client={client}><EntreePublique /></QueryClientProvider>);
    await arrive(`/espace/projets/${ID}`);
    expect(nav.replace).toHaveBeenCalledTimes(1);
  });
});

describe('Résumé du parcours sur téléphone', () => {
  it('suit les réponses ; annonce l’effet d’une réponse, jamais la frappe ni l’arrivée', async () => {
    fakeApi({ 'GET /api/auth/me': { status: 401 }, 'POST /api/auth/refresh': { status: 401 } });
    renderScreen(<EntreePublique />);
    fireEvent.click(await screen.findByRole('button', { name: /^Je crée mon cabinet/ }));
    const lien = await screen.findByRole('link', { name: 'Parcours' });
    expect(document.getElementById(lien.getAttribute('href')!.slice(1))?.textContent).toBe('Votre parcours');
    const bandeau = lien.parentElement!;
    const annonce = within(bandeau).getByRole('status');
    fireEvent.change(screen.getByLabelText(/^Surface/), { target: { value: '120' } });
    expect(bandeau.textContent).toContain('120 m²');
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    await new Promise((r) => setTimeout(r, 1500));
    expect(annonce.textContent).toBe('');
    const repondre = (nom: string) => fireEvent.click(within(screen.getByRole('radiogroup', { name: nom })).getByRole('radio', { name: 'Terminé' }));
    repondre('Local');
    repondre('Financement');
    expect(annonce.textContent).toBe('');
    await waitFor(() => expect(annonce.textContent).toBe('2 étapes terminées. Ensuite : Aménagement'));
    expect(bandeau.textContent).toContain('Ensuite : Aménagement');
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
