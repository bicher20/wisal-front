// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { sizeState } from '@/lib/designbuild/mesures';
import { ProjectForm } from './project-form';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => {} }), useSearchParams: () => new URLSearchParams(), usePathname: () => '/design/projet' }));
const meta = { designServices: { plan: 'Plan d’aménagement' }, buildTrades: { sols: 'Sols' }, timelines: { now: 'Tout de suite' }, premises: { found: 'Local trouvé', searching: 'Je cherche encore un local' } } as never;
const type = (name: RegExp, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
const next = (label = 'Continuer') => fireEvent.click(screen.getByRole('button', { name: label }));
const choose = async (list: RegExp, option: string) => {
  fireEvent.click(screen.getByRole('button', { name: list }));
  fireEvent.click(await screen.findByRole('option', { name: option }));
  await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
};
beforeEach(() => {
  setupScreen();
  window.history.replaceState(null, '', '/');
});
const back = (etapeProjet: number) => act(() => void window.dispatchEvent(new PopStateEvent('popstate', { state: { etapeProjet } })));

describe('Formulaire d’aménagement en étapes (27/12/2026)', () => {
  it('visiteur : étapes, retour sans perte, récapitulatif, envoi, et ce qui se passe ensuite', async () => {
    const api = fakeApi({ 'GET /api/auth/me': { status: 401, body: {} }, 'POST /api/projects': { status: 201, body: { id: 'x', reference: 'WSL-1' } } });
    renderScreen(<ProjectForm rubric="design" meta={meta} prefill={{ ville: 'Rabat' }} />);
    await screen.findByText('Étape 1 sur 4');
    await choose(/Votre local/, 'Local trouvé');
    type(/^Surface/, '120');
    type(/^Nombre de fauteuils/, '3');
    next();
    await screen.findByText('Étape 2 sur 4');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Plan d’aménagement' }));
    type(/^Précisions/, 'Deux salles de soins');
    next();
    await screen.findByText('Étape 3 sur 4');
    // Délai manquant : l'étape ne passe pas
    next();
    expect(await screen.findByText('Ce champ est obligatoire.')).toBeTruthy();
    expect(screen.getByText('Étape 3 sur 4')).toBeTruthy();
    await choose(/Démarrage souhaité/, 'Tout de suite');
    next();
    const recap = await screen.findByTestId('projet-recap');
    for (const v of ['Rabat', 'Local trouvé', '120', '3', 'Plan d’aménagement', 'Deux salles de soins', 'Tout de suite', 'Non précisé']) expect(within(recap).getAllByText(v).length).toBeGreaterThan(0);

    // Retour du navigateur jusqu'à la première étape : tout est encore là
    for (const e of [1, 0]) act(() => void window.dispatchEvent(new PopStateEvent('popstate', { state: { etapeProjet: e } })));
    await screen.findByText('Étape 1 sur 4');
    expect((screen.getByLabelText(/^Surface/) as HTMLInputElement).value).toBe('120');
    type(/^Surface/, '140');
    for (const n of [2, 3, 4]) {
      next();
      await screen.findByText(`Étape ${n} sur 4`);
    }
    expect(within(screen.getByTestId('projet-recap')).getByText('140')).toBeTruthy();
    type(/^Nom complet/, 'Essai Wisal');
    type(/^Téléphone/, '0612345678');
    type(/^Email/, 'essai@exemple.test');
    expect(api.of('POST', '/api/projects')).toHaveLength(0);
    next('Envoyer mon projet');
    await screen.findByText('Et maintenant ?');
    expect(screen.getByText(/Sans votre accord, vos coordonnées, votre message et vos fichiers ne partent pas/)).toBeTruthy();
    expect(api.of('POST', '/api/projects').map((c) => c.body)).toMatchObject([{ rubric: 'design', city: 'Rabat', message: 'Deux salles de soins', name: 'Essai Wisal', details: { surfaceM2: 140, chairs: 3, timeline: 'now', premises: 'found', services: ['plan'] } }]);
  });
});

describe('Page rechargée en cours de route (relecture du 27/12/2026)', () => {
  it('repart de l’étape 1 ; « Retour » ne mène pas à une étape dont les précédentes sont vides', async () => {
    // Rechargée à l'étape 3 : le navigateur rend l'entrée d'historique, pas la saisie
    window.history.replaceState({ etapeProjet: 2 }, '');
    fakeApi({ 'GET /api/auth/me': { status: 401, body: {} } });
    renderScreen(<ProjectForm rubric="design" meta={meta} prefill={{ ville: 'Rabat' }} />);
    await screen.findByText('Étape 1 sur 4');
    expect(window.history.state).toMatchObject({ etapeProjet: 0 });
    back(1);
    expect(screen.getByText('Étape 1 sur 4')).toBeTruthy();
    // Rien n'est bloqué : on remplit et on avance
    await choose(/Votre local/, 'Local trouvé');
    type(/^Surface/, '120');
    type(/^Nombre de fauteuils/, '3');
    back(1);
    await screen.findByText('Étape 2 sur 4');
  });

  it('un champ vidé d’une étape cachée ramène à son étape', async () => {
    fakeApi({ 'GET /api/auth/me': { status: 401, body: {} } });
    renderScreen(<ProjectForm rubric="design" meta={meta} prefill={{ ville: 'Rabat' }} />);
    await screen.findByText('Étape 1 sur 4');
    await choose(/Votre local/, 'Local trouvé');
    type(/^Surface/, '120');
    type(/^Nombre de fauteuils/, '3');
    next();
    await screen.findByText('Étape 2 sur 4');
    type(/^Surface/, '');
    next();
    await screen.findByText('Étape 1 sur 4');
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText(/^Surface/)));
  });
});

describe('Local pas encore trouvé (UX-030)', () => {
  const ouvrir = async (rubric: 'design' | 'build') => {
    const api = fakeApi({ 'GET /api/auth/me': { status: 401, body: {} }, 'POST /api/projects': { status: 201, body: { id: 'x', reference: 'WSL-1', callbackBy: '2027-02-01T11:00:00.000Z' } } });
    renderScreen(<ProjectForm rubric={rubric} meta={meta} prefill={{ ville: 'Rabat' }} />);
    await screen.findByText('Étape 1 sur 4');
    return api;
  };
  const requis = (nom: RegExp) => screen.getByLabelText(nom).hasAttribute('required') || screen.getByLabelText(nom).getAttribute('aria-required') === 'true';

  it('demandés quand le local est choisi, avec la raison ; facultatifs pendant la recherche', async () => {
    await ouvrir('design');
    await choose(/Votre local/, 'Local trouvé');
    expect([requis(/^Surface/), requis(/^Nombre de fauteuils/)]).toEqual([true, true]);
    expect(screen.getByTestId('projet-mesures').textContent).toMatch(/^Votre local est choisi/);
    next();
    expect(screen.getByText('Étape 1 sur 4')).toBeTruthy();
    await choose(/Votre local/, 'Je cherche encore un local');
    expect([requis(/^Surface/), requis(/^Nombre de fauteuils/)]).toEqual([false, false]);
    expect(screen.getByTestId('projet-mesures').textContent).toMatch(/^Local pas encore trouvé/);
    next();
    await screen.findByText('Étape 2 sur 4');
  });

  it('travaux : surface demandée, fauteuils toujours facultatifs', async () => {
    await ouvrir('build');
    await choose(/Votre local/, 'Local trouvé');
    expect([requis(/^Surface/), requis(/^Nombre de fauteuils/)]).toEqual([true, false]);
  });

  it('envoyée sans mesures : le récapitulatif le dit, aucune valeur inventée ne part, la suite donne l’heure limite', async () => {
    const api = await ouvrir('design');
    await choose(/Votre local/, 'Je cherche encore un local');
    next();
    await screen.findByText('Étape 2 sur 4');
    next();
    await screen.findByText('Étape 3 sur 4');
    await choose(/Démarrage souhaité/, 'Tout de suite');
    next();
    const recap = await screen.findByTestId('projet-recap');
    expect(within(recap).getAllByText('Je ne sais pas encore')).toHaveLength(2);
    expect(screen.getByRole('heading', { name: 'Ce qui va se passer' })).toBeTruthy();
    // Sans réponse de l'API sur le délai, aucun délai n'est promis
    expect(screen.getByText('Un conseiller Wisal lit votre demande et vous rappelle dès que possible.')).toBeTruthy();
    type(/^Nom complet/, 'Essai Wisal');
    type(/^Téléphone/, '0612345678');
    type(/^Email/, 'essai@exemple.test');
    next('Envoyer mon projet');
    await screen.findByText('Et maintenant ?');
    const { details } = api.of('POST', '/api/projects')[0]!.body as { details: Record<string, unknown> };
    expect(details).toEqual({ timeline: 'now', premises: 'searching', services: [], needsRadiology: false });
    expect(screen.getByText('Un conseiller vous rappelle avant le lundi 1 février à 11:00.')).toBeTruthy();
  });

  it('la règle est celle de l’API', () => {
    const autre = { sizeRules: { unknownPremises: ['found'], required: { design: ['chairs' as const], build: [] } } };
    expect([sizeState(autre, 'design', 'found').required('chairs'), sizeState(autre, 'design', 'searching').required('chairs'), sizeState(autre, 'design', 'searching').required('surfaceM2')]).toEqual([false, true, false]);
    expect(sizeState({}, 'design', null).required('chairs')).toBe(false);
  });
});
