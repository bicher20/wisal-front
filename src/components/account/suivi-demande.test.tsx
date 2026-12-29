// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Journey, MyLead } from '@/lib/account';
import { fakeApi, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { LeadRow } from './lead-row';
import { journeyOf, SuiteType, SuiviDemande } from './suivi-demande';

vi.mock('next/navigation', () => ({ usePathname: () => '/espace/demandes', useRouter: () => ({}), useSearchParams: () => new URLSearchParams() }));
beforeEach(() => {
  setupScreen();
  fakeApi({});
});

const etape = (key: Journey['step'], state: 'done' | 'waiting' | 'next', o: Partial<Journey['steps'][number]> = {}) => ({ key, state, at: state === 'next' ? null : '2027-02-01T09:00:00.000Z', names: [], label: `L-${key}`, description: `D-${key}`, ...o });
const base: Journey = {
  step: 'consent_requested',
  steps: [etape('received', 'done'), etape('in_progress', 'done'), etape('consent_requested', 'waiting', { names: ['Atelier A'] }), etape('transferred', 'next'), etape('answered', 'next'), etape('closed', 'next')],
  presentedTo: ['Atelier A', 'Atelier B'],
  retained: null,
  cancelledBy: null,
  callbackBy: null,
};
const lignes = () => screen.getAllByRole('listitem');

describe('Suivi d’une demande (UX-018)', () => {
  it('fait, attendu et à venir : écrit en toutes lettres, avec les mots de l’API et les noms', () => {
    renderScreen(<SuiviDemande journey={base} />);
    expect(lignes()).toHaveLength(6);
    expect(within(lignes()[0]!).getByText('Le 1 février 2027')).toBeTruthy();
    expect(lignes()[1]!.textContent).toContain('Projet présenté sans vos coordonnées à : Atelier A, Atelier B');
    expect(lignes()[2]!.getAttribute('aria-current')).toBe('step');
    expect(lignes()[2]!.textContent).toBe('L-consent_requestedEn attente de votre réponsePour : Atelier AD-consent_requested');
    expect(lignes()[3]!.textContent).toContain('À venir, si un partenaire est utile');
    // Demande ouverte : la fin n'est pas présumée
    expect(lignes()[5]!.textContent).toContain('Clôturée ou annulée');
    expect(screen.getByText(/ne partent jamais sans votre accord/)).toBeTruthy();
  });

  it('annulée : par qui, et plus rien d’annoncé', () => {
    renderScreen(<SuiviDemande journey={{ ...base, step: 'cancelled', cancelledBy: 'client', steps: [etape('received', 'done'), etape('cancelled', 'done')] }} />);
    expect(lignes()[1]!.textContent).toContain('Vous avez annulé cette demande.');
    expect(screen.queryByText(/À venir/)).toBeNull();
  });

  it('rappel promis : l’heure limite ; dépassée, on le dit et on donne le moyen d’écrire', () => {
    const demain = new Date(Date.now() + 86_400_000).toISOString();
    const { unmount } = renderScreen(<SuiviDemande journey={{ ...base, step: 'received', callbackBy: demain }} />);
    expect(screen.getByText(/^Un conseiller vous rappelle avant le \S+ \d+ \S+ à \d{2}:\d{2}\.$/)).toBeTruthy();
    unmount();
    renderScreen(<SuiviDemande journey={{ ...base, step: 'received', callbackBy: '2026-01-05T10:00:00.000Z' }} />);
    expect(screen.getByText(/^Vous deviez être rappelé avant le/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Écrire à l’équipe Wisal' }).getAttribute('href')).toBe('/espace/messages');
  });

  it('API d’avant : seulement ce qu’elle sait', () => {
    const l = { status: 'transferred' as const, createdAt: '2027-02-01T09:00:00.000Z', firstContactAt: null, closedAt: null };
    expect(journeyOf(l).steps.map((s) => [s.key, s.state])).toEqual([['received', 'done'], ['transferred', 'done']]);
    renderScreen(<SuiviDemande journey={journeyOf(l)} />);
    expect(screen.getByText('Transmise avec accord')).toBeTruthy();
  });

  it('offre notée par l’équipe, sans devis ici : c’est dit, avec le moyen de demander ; un devis déposé ne l’affiche pas', () => {
    const { unmount } = renderScreen(<SuiviDemande journey={{ ...base, step: 'answered', steps: [etape('received', 'done'), etape('answered', 'done')] }} />);
    expect(lignes()[1]!.textContent).toContain('Son détail n’est pas affiché ici.');
    expect(within(lignes()[1]!).getByRole('link', { name: 'Écrire à l’équipe Wisal' }).getAttribute('href')).toBe('/espace/messages');
    unmount();
    renderScreen(<SuiviDemande journey={{ ...base, step: 'answered', steps: [etape('received', 'done'), etape('answered', 'done', { names: ['Atelier A'] })] }} />);
    expect(screen.queryByText(/Son détail n’est pas affiché ici/)).toBeNull();
  });

  it('liste vide : la suite est montrée avec les mêmes mots', () => {
    renderScreen(<SuiteType />);
    expect(lignes().map((x) => x.textContent!.slice(1).split('.')[0])).toEqual([
      'ReçueVotre demande est enregistrée',
      'Prise en charge par WisalUn conseiller lit votre demande et prend contact avec vous',
      'Accord demandéWisal vous dit à qui vos coordonnées seraient transmises',
      'Transmise avec accordSeuls ceux que vous avez acceptés reçoivent vos coordonnées',
      'Réponse reçueLes devis reçus s’affichent ici',
    ]);
  });

  it('ligne : un accord attendu se voit même si une réponse est déjà arrivée', () => {
    const l = { id: 'a', reference: 'W-1', rubric: 'design', type: 'brief_conception', createdAt: '2027-02-01T09:00:00.000Z', status: 'answered', step: 'answered', title: 'Projet', consentAsked: true } as MyLead;
    renderScreen(<ul><LeadRow lead={l} /></ul>);
    expect(screen.getByText('Réponse reçue')).toBeTruthy();
    expect(screen.getByText('Votre accord est attendu')).toBeTruthy();
  });
});
