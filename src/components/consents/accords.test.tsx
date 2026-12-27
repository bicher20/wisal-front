// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import RequestDetail from '@/app/espace/demandes/[id]/page';
import { MyProjectDetail } from '@/components/designbuild/espace/my-projects';
import { ProjectForm } from '@/components/designbuild/project-form';
import { QuoteForm } from '@/components/equip/quote-form';
import { FinanceRequestFlow } from '@/components/finance/request-flow';
import { ContactPanel } from '@/components/immo/contact-panel';
import { RequestPanel } from '@/components/transfer/request-panel';
import { Providers } from '@/components/providers';
import { SellForm } from '@/components/transfer/sell-form';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { LienAccords } from './lien-accords';

vi.mock('nuqs/adapters/next/app', () => ({ NuqsAdapter: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {}, replace: () => {}, refresh: () => {} }), usePathname: () => '/', useParams: () => ({ id: 'd1' }), useSearchParams: () => new URLSearchParams() }));
beforeEach(() => {
  setupScreen();
  window.scrollTo = () => {};
  window.history.replaceState(null, '', '/');
});

const ID = '33333333-3333-4333-8333-333333333333';
const v = (c: string) => c.repeat(64);
const partner = (id: string, name: string, version: string, text = `J’accepte que Wisal transmette ma demande à ${name}.`) => ({ id, name, version, text });
const A = partner('a', 'Banque Fictive', v('a'));
const B = partner('b', 'Leasing Exemple', v('b'));
const PARTNERS = 'GET /api/consents/partners';
const me = { 'GET /api/auth/me': { body: ME } };
const L = { x: 'Choix X' };
const boxes = () => screen.queryAllByRole<HTMLInputElement>('checkbox');
const box = (name: string) => screen.getByRole<HTMLInputElement>('checkbox', { name: new RegExp(name) });
const wait = (ms = 60) => act(() => new Promise((r) => setTimeout(r, ms)));
/** Adresses complètes appelées, paramètres compris. */
const urls = () => vi.mocked(fetch).mock.calls.map((c) => String(c[0]));

const contact = <ContactPanel listingId={ID} slug="local" title="Local" contactMode="wisal" />;
const CONTACT = `/api/immo/listings/${ID}/contact`;
const FORMS: [string, string, React.ReactElement, string, (() => Promise<void>)?][] = [
  ['Immobilier', 'immo', contact, CONTACT],
  ['Matériel', 'equip', <QuoteForm key="q" productIds={[ID]} productName="Fauteuil" />, '/api/equip/requests'],
  ['Cession', 'transfer', <SellForm key="s" meta={{ transactions: {}, revenueRanges: {} } as never} />, '/api/leads'],
  ['Financement', 'finance', <FinanceRequestFlow key="f" meta={{ objects: L, situations: L } as never} />, '/api/finance/requests', async () => {
    for (const list of [/Que voulez-vous financer/, /Votre situation/]) {
      fireEvent.click(screen.getByRole('button', { name: list }));
      fireEvent.click(await screen.findByRole('option', { name: 'Choix X' }));
      await wait(20);
    }
    // Aucun montant par défaut : la personne donne le sien
    const montant = screen.getByLabelText(/^Montant à financer/);
    fireEvent.change(montant, { target: { value: '250000' } });
    fireEvent.blur(montant);
  }],
];
const submit = () => fireEvent.submit(document.querySelector('form')!);

describe('Formulaires de demande : un accord par partenaire nommé (A06-1)', () => {
  it.each(FORMS)('%s : cases décochées, seul le partenaire coché part, avec sa propre empreinte', async (_nom, rubric, form, path, fill) => {
    const api = fakeApi({ ...me, [PARTNERS]: { body: { partners: [A, B] } }, [`POST ${path}`]: { status: 201, body: { id: 'x', reference: 'R-1' } } });
    renderScreen(form);
    await screen.findByText(A.text);
    expect(urls().filter((u) => u.includes('/consents/'))).toEqual([`http://api.test/api/consents/partners?rubric=${rubric}`]);
    expect([box(A.name).checked, box(B.name).checked]).toEqual([false, false]);
    expect(screen.getByText(/vos choix d’aujourd’hui remplacent les accords donnés avant/)).toBeTruthy();
    await fill?.();
    fireEvent.click(box(B.name));
    submit();
    await waitFor(() => expect(api.of('POST', path)).toHaveLength(1));
    const body = api.of('POST', path)[0]!.body as object;
    expect(body).toMatchObject({ partnerConsents: [{ partnerId: 'b', consentVersion: B.version }] });
    expect(body).not.toHaveProperty('partnerConsent');
  });

  it('financement d’une reprise', async () => {
    const path = `/api/transfer/listings/${ID}/finance`;
    const api = fakeApi({ ...me, [PARTNERS]: { body: { partners: [A] } }, [`GET /api/transfer/listings/${ID}/documents`]: { status: 403 }, 'GET /api/transfer/my-requests': { body: { items: [] } }, [`POST ${path}`]: { status: 201, body: { reference: 'F-1' } } });
    renderScreen(<RequestPanel listingId={ID} slug="cabinet" wanted={false} nda={null} />);
    fireEvent.click(await screen.findByRole('button', { name: /Besoin d’un financement/ }));
    fireEvent.click(await screen.findByRole('checkbox', { name: /Banque Fictive/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Être rappelé pour le financement' }));
    await screen.findByText(/F-1/);
    expect(api.of('POST', path)[0]!.body).toEqual({ partnerConsents: [{ partnerId: 'a', consentVersion: A.version }] });
  });

  it('aucune case cochée : liste vide envoyée, aucun accord', async () => {
    const api = fakeApi({ ...me, [PARTNERS]: { body: { partners: [A] } }, [`POST ${CONTACT}`]: { status: 201, body: {} } });
    renderScreen(contact);
    await screen.findByText(A.text);
    submit();
    await screen.findByText('Demande envoyée');
    expect(api.of('POST', CONTACT)[0]!.body).toMatchObject({ partnerConsents: [] });
  });

  it.each([['aucun partenaire', { body: { partners: [] } }], ['ancienne API, sans la route', { status: 404 }], ['liste en panne', { status: 503 }]])('%s : aucune case, un texte juste, et la demande part sans parler d’accord', async (_cas, reply) => {
    const api = fakeApi({ ...me, [PARTNERS]: reply, [`POST ${CONTACT}`]: { status: 201, body: {} } });
    renderScreen(contact);
    expect(await screen.findByText('Vos coordonnées ne sont transmises à aucun partenaire sans votre accord.')).toBeTruthy();
    expect(boxes()).toHaveLength(0);
    submit();
    await screen.findByText('Demande envoyée');
    const body = api.of('POST', CONTACT)[0]!.body as object;
    for (const k of ['partnerConsents', 'partnerConsent', 'professionalConsents']) expect(body).not.toHaveProperty(k);
  });

  it('texte changé entre-temps : nouveau texte montré, sa case décochée, l’autre gardée ; rien n’est renvoyé tout seul', async () => {
    const next = partner('a', A.name, v('c'), 'Nouveau texte pour Banque Fictive.');
    let partners = [A, B];
    let first = true;
    const api = fakeApi({
      ...me,
      [PARTNERS]: () => ({ body: { partners } }),
      [`POST ${CONTACT}`]: () => {
        if (!first) return { status: 201, body: {} };
        first = false;
        partners = [next, B];
        return { status: 409, body: { code: 'CONSENT_TEXT_CHANGED', message: 'Le texte de l’accord a changé : relisez-le.' } };
      },
    });
    renderScreen(contact);
    await screen.findByText(A.text);
    fireEvent.click(box(A.name));
    fireEvent.click(box(B.name));
    submit();
    expect(await screen.findByText(next.text)).toBeTruthy();
    const alert = await screen.findByText(/Votre demande n’est pas encore envoyée/);
    expect(alert.textContent).toContain('Le texte de l’accord a changé : relisez-le.');
    expect(document.activeElement).toBe(alert);
    expect(screen.queryByText(A.text)).toBeNull();
    expect([box(A.name).checked, box(B.name).checked]).toEqual([false, true]);
    expect(api.of('POST', CONTACT)).toHaveLength(1);
    fireEvent.click(box(A.name));
    submit();
    await screen.findByText('Demande envoyée');
    expect(api.of('POST', CONTACT)[1]!.body).toMatchObject({ partnerConsents: [{ partnerId: 'a', consentVersion: next.version }, { partnerId: 'b', consentVersion: B.version }] });
  });

  it('texte changé, impossible à relire : aucune case ne reste cochée', async () => {
    let down = false;
    fakeApi({ ...me, [PARTNERS]: () => (down ? { status: 503 } : { body: { partners: [A] } }), [`POST ${CONTACT}`]: () => { down = true; return { status: 409, body: { code: 'CONSENT_TEXT_CHANGED', message: 'Relisez.' } }; } });
    renderScreen(contact);
    await screen.findByText(A.text);
    fireEvent.click(box(A.name));
    submit();
    await screen.findByText(/pas encore envoyée/);
    expect(boxes().some((b) => b.checked)).toBe(false);
  });

  it('le texte de l’API est affiché tel quel, jamais lu comme une page', async () => {
    const text = 'Transmettre à <b>Banque</b> <img src=x onerror=alert(1)>';
    fakeApi({ ...me, [PARTNERS]: { body: { partners: [partner('a', 'X', v('a'), text)] } } });
    renderScreen(contact);
    expect(await screen.findByText(text)).toBeTruthy();
    expect(document.querySelector('form img, form b')).toBeNull();
  });

  it('projet : le professionnel souhaité et le partenaire ont chacun leur case', async () => {
    const pro = { profileId: 'p1', name: 'Atelier Fictif', version: v('d'), text: 'J’accepte que Wisal transmette ma demande à Atelier Fictif.' };
    const api = fakeApi({ ...me, [PARTNERS]: { body: { partners: [A] } }, 'GET /api/consents/professionals': { body: { items: [pro] } }, 'POST /api/projects': { status: 201, body: { id: 'x', reference: 'P-1' } } });
    renderScreen(<ProjectForm rubric="design" meta={{ designServices: {}, buildTrades: {}, timelines: L, premises: L } as never} wishedPro={{ id: 'p1', name: pro.name }} prefill={{ ville: 'Rabat', surface: 100 }} />);
    await screen.findByText(pro.text);
    expect(urls()).toContain('http://api.test/api/consents/professionals?profileId=p1');
    for (const list of [/Démarrage souhaité/, /Votre local/]) {
      fireEvent.click(screen.getByRole('button', { name: list }));
      fireEvent.click(await screen.findByRole('option', { name: 'Choix X' }));
      await wait(20);
    }
    expect([box(pro.name).checked, box(A.name).checked]).toEqual([false, false]);
    fireEvent.click(box(pro.name));
    for (const n of [2, 3, 4]) {
      submit();
      await screen.findByText(`Étape ${n} sur 4`);
    }
    submit();
    await screen.findByText(/P-1/);
    expect(api.of('POST', '/api/projects')[0]!.body).toMatchObject({ wishedProfileIds: ['p1'], professionalConsents: [{ profileId: 'p1', consentVersion: pro.version }], partnerConsents: [] });
  });
});

const D = '2026-12-01T10:00:00Z';
const lead = (more: object = {}) => ({ id: 'd1', reference: 'WSL-1', rubric: 'finance', rubricLabel: 'Financement', type: 'x', title: 'Demande fictive', status: 'received', city: null, message: null, data: {}, createdAt: D, firstContactAt: null, closedAt: null, documents: [], canAddDocuments: false, ...more });
const given = (p: typeof A, more: object = {}) => ({ partnerId: p.id, partnerName: p.name, grantedAt: D, withdrawnAt: null, offer: null, ...more });
const confirm = async (button: string, action: string) => {
  fireEvent.click(await screen.findByRole('button', { name: button }));
  fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: action }));
};

describe('Accords dans l’espace', () => {
  it('demande : accord demandé par l’équipe, donné après lecture, puis retiré', async () => {
    let state: object = { consents: [], consentRequests: [{ partnerId: 'a', partnerName: A.name, version: A.version, text: A.text }], generalConsentAt: null };
    const api = fakeApi({
      ...me,
      'GET /api/leads/mine/d1': () => ({ body: lead(state) }),
      'POST /api/leads/mine/d1/consents': () => { state = { consents: [given(A)], consentRequests: [], generalConsentAt: null }; return { status: 204 }; },
      'DELETE /api/leads/mine/d1/consents/a': () => { state = { consents: [given(A, { withdrawnAt: D, offer: { version: v('e'), text: 'Texte actuel pour Banque Fictive.' } })], consentRequests: [], generalConsentAt: null }; return { status: 204 }; },
    });
    renderScreen(<RequestDetail />);
    const give = await screen.findByRole('button', { name: `Donner mon accord pour ${A.name}` });
    expect(box(A.name).checked).toBe(false);
    expect(give).toHaveProperty('disabled', true);
    fireEvent.click(box(A.name));
    fireEvent.click(give);
    await screen.findByText(/^Accord donné le/);
    expect(api.of('POST', '/api/leads/mine/d1/consents')[0]!.body).toEqual({ partnerId: 'a', consentVersion: A.version });
    await confirm(`Retirer mon accord pour ${A.name}`, 'Retirer mon accord');
    await screen.findByText(/^Accord retiré le/);
    // Accepter de nouveau : le texte d'aujourd'hui, à recocher
    expect(box('Texte actuel').checked).toBe(false);
  });

  it('partenaire retiré puis accepté de nouveau : une seule ligne ; demande clôturée : retirer reste possible, pas donner', async () => {
    const offer = { version: A.version, text: A.text };
    fakeApi({ ...me, 'GET /api/leads/mine/d1': { body: lead({ closedAt: D, consents: [given(A), given(A, { withdrawnAt: D }), given(B, { withdrawnAt: D, offer })], consentRequests: [{ partnerId: 'z', partnerName: 'Autre', ...offer }], generalConsentAt: D }) } });
    renderScreen(<RequestDetail />);
    expect(await screen.findAllByText(/^Accord donné le/)).toHaveLength(1);
    expect(screen.getAllByText(A.name)).toHaveLength(1);
    expect(boxes()).toHaveLength(0);
    expect(screen.getByRole('button', { name: `Retirer mon accord pour ${A.name}` })).toBeTruthy();
    expect(screen.getByText(/Il ne permet plus aucune transmission/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retirer tous mes accords' })).toBeTruthy();
  });

  it('retrait en panne : la fenêtre reste, avec le message ; l’accord n’est pas dit retiré', async () => {
    fakeApi({ ...me, 'GET /api/leads/mine/d1': { body: lead({ consents: [given(A)], consentRequests: [], generalConsentAt: null }) }, 'DELETE /api/leads/mine/d1/consents/a': { status: 503, body: { code: 'ERROR', message: 'Panne fictive.' } } });
    renderScreen(<RequestDetail />);
    await confirm(`Retirer mon accord pour ${A.name}`, 'Retirer mon accord');
    expect(await screen.findByText('Panne fictive.')).toBeTruthy();
    expect(screen.queryByText(/^Accord retiré/)).toBeNull();
  });

  it('API précédente : la fiche s’ouvre, sans parler d’accord', async () => {
    fakeApi({ ...me, 'GET /api/leads/mine/d1': { body: lead() } });
    renderScreen(<RequestDetail />);
    await screen.findByText('Demande fictive');
    expect(screen.queryByText('Partage de vos coordonnées')).toBeNull();
  });

  it('projet : professionnel accepté puis retiré ; partenaire désactivé (sans texte) : rien à accepter', async () => {
    const consent = { name: 'Atelier Fictif', version: v('d'), text: 'J’accepte Atelier Fictif.' };
    let consentAt: string | null = null;
    const project = () => ({ id: 'd1', reference: 'P-1', rubric: 'design', city: 'Rabat', status: 'forwarded', details: {}, message: null, listingId: null, partnerConsent: false, createdAt: D, timeline: [], quotes: [], documents: [], professionals: [{ forwardId: 'f1', name: 'Atelier Fictif', slug: 'atelier', consentAt, consent }, { forwardId: 'f2', name: 'Studio Fermé', slug: 'studio', consentAt: null, consent: null }] });
    const path = '/api/projects/mine/d1/professionals/f1/consent';
    const api = fakeApi({ ...me, 'GET /api/pros/meta': { body: { designServices: L, buildTrades: L, timelines: L, premises: L, priceUnits: L } }, 'GET /api/projects/mine/d1': () => ({ body: project() }), [`POST ${path}`]: () => { consentAt = D; return { status: 204 }; }, [`DELETE ${path}`]: () => { consentAt = null; return { status: 204 }; } });
    renderScreen(<MyProjectDetail />);
    await screen.findByText('Studio Fermé');
    expect(boxes()).toHaveLength(1);
    fireEvent.click(box('Atelier Fictif'));
    fireEvent.click(screen.getByRole('button', { name: 'Donner mon accord pour Atelier Fictif' }));
    await screen.findByText(/^Accord donné le/);
    expect(api.of('POST', path)[0]!.body).toEqual({ consentVersion: consent.version });
    await confirm('Retirer mon accord pour Atelier Fictif', 'Retirer mon accord');
    await waitFor(() => expect(box('Atelier Fictif').checked).toBe(false));
  });
});

describe('Après un geste, l’écran ne dit jamais le contraire de ce qui est enregistré (A19, N1, N5, N6)', () => {
  const ASK = { consents: [], consentRequests: [{ partnerId: 'a', partnerName: A.name, version: A.version, text: A.text }], generalConsentAt: null };
  const NOT_GIVEN = /Accord non donné/;
  const UNKNOWN = /Nous ne savons pas si votre choix a été enregistré/;
  const give = async () => {
    fireEvent.click(await screen.findByRole('checkbox', { name: /Banque Fictive/ }));
    fireEvent.click(screen.getByRole('button', { name: `Donner mon accord pour ${A.name}` }));
  };
  /** `write` : réponse au geste ; ensuite, la relecture répond `after`. */
  const space = (first: object, method: string, write: object, after: object) => {
    let done = false;
    const path = method === 'POST' ? '/api/leads/mine/d1/consents' : '/api/leads/mine/d1/consents/a';
    fakeApi({ ...me, 'GET /api/leads/mine/d1': () => (done ? after : { body: lead(first) }), [`${method} ${path}`]: () => { done = true; return write; } });
    return { recover: (reply: object) => { after = reply; } };
  };

  it('accord enregistré, relecture en panne : dit donné', async () => {
    space(ASK, 'POST', { status: 204 }, { status: 503 });
    renderScreen(<RequestDetail />);
    await give();
    expect(await screen.findByText(/^Accord donné le/)).toBeTruthy();
    await wait();
    expect(screen.queryByText(NOT_GIVEN)).toBeNull();
    expect(screen.getByRole('button', { name: `Retirer mon accord pour ${A.name}` })).toBeTruthy();
  });

  it('réponse perdue et relecture en panne : état inconnu, puis l’état réel une fois relu', async () => {
    const s = space(ASK, 'POST', { status: 503, body: { code: 'ERROR', message: 'Panne fictive.' } }, { status: 503 });
    renderScreen(<RequestDetail />);
    await give();
    expect(await screen.findByText(UNKNOWN)).toBeTruthy();
    expect(screen.queryByText(NOT_GIVEN)).toBeNull();
    s.recover({ body: lead({ ...ASK, consents: [given(A)], consentRequests: [] }) });
    fireEvent.click(screen.getByRole('button', { name: 'Recharger' }));
    expect(await screen.findByText(/^Accord donné le/)).toBeTruthy();
    expect(screen.queryByText(UNKNOWN)).toBeNull();
  });

  it('refus net de l’API : l’accord n’est pas donné, et c’est dit', async () => {
    space(ASK, 'POST', { status: 409, body: { code: 'LEAD_CLOSED', message: 'Cette demande est clôturée.' } }, { status: 503 });
    renderScreen(<RequestDetail />);
    await give();
    expect(await screen.findByText('Cette demande est clôturée.')).toBeTruthy();
    expect(screen.getByText(NOT_GIVEN)).toBeTruthy();
    expect(screen.queryByText(UNKNOWN)).toBeNull();
  });

  it('retrait enregistré, relecture en panne : dit retiré, un par un comme pour tous', async () => {
    space({ consents: [given(A)], consentRequests: [], generalConsentAt: null }, 'DELETE', { status: 204 }, { status: 503 });
    renderScreen(<RequestDetail />);
    await confirm(`Retirer mon accord pour ${A.name}`, 'Retirer mon accord');
    expect(await screen.findByText(/^Accord retiré le/)).toBeTruthy();
    expect(screen.queryByText(/^Accord donné/)).toBeNull();
  });

  it('/accords : tout retirer, puis relecture refusée (429) : plus aucun accord dit en vigueur', async () => {
    const token = `${'a'.repeat(30)}.${'b'.repeat(30)}`;
    window.history.replaceState(null, '', `/accords#${token}`);
    let done = false;
    fakeApi({ 'POST /api/consents/link/view': () => (done ? { status: 429, body: { code: 'RATE_LIMITED', message: 'Trop d’essais.' } } : { body: { reference: 'WSL-9', consents: [given(A), given(B)], consentRequests: [], generalConsentAt: D } }), 'POST /api/consents/link/withdraw': () => { done = true; return { status: 204 }; } });
    renderScreen(<LienAccords />);
    await confirm('Retirer tous mes accords', 'Retirer tous mes accords');
    expect(await screen.findAllByText(/^Accord retiré le/)).toHaveLength(2);
    expect(screen.queryByText(/^Accord donné/)).toBeNull();
    expect(screen.queryByText(/Vous aviez donné un accord général/)).toBeNull();
  });

  const pro = (more: object = {}) => ({ forwardId: 'f1', name: 'Atelier Fictif', slug: 'atelier', consentAt: null, consent: { name: 'Atelier Fictif', version: v('d'), text: 'J’accepte Atelier Fictif.' }, ...more });
  const project = (p: object) => ({ id: 'd1', reference: 'P-1', rubric: 'design', city: 'Rabat', status: 'forwarded', details: {}, message: null, listingId: null, partnerConsent: false, createdAt: D, timeline: [], quotes: [], documents: [], professionals: [p] });
  const META = { 'GET /api/pros/meta': { body: { designServices: L, buildTrades: L, timelines: L, premises: L, priceUnits: L } } };

  it('projet : accord enregistré, relecture en panne', async () => {
    let done = false;
    fakeApi({ ...me, ...META, 'GET /api/projects/mine/d1': () => (done ? { status: 503 } : { body: project(pro()) }), 'POST /api/projects/mine/d1/professionals/f1/consent': () => { done = true; return { status: 204 }; } });
    renderScreen(<MyProjectDetail />);
    fireEvent.click(await screen.findByRole('checkbox', { name: /Atelier Fictif/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Donner mon accord pour Atelier Fictif' }));
    expect(await screen.findByText(/^Accord donné le/)).toBeTruthy();
    await wait();
    expect(screen.queryByText(NOT_GIVEN)).toBeNull();
  });

  it('professionnel qui ne peut plus être accepté : aucun bouton qui serait refusé (N5)', async () => {
    fakeApi({ ...me, ...META, 'GET /api/projects/mine/d1': { body: project(pro({ canConsent: false })) } });
    renderScreen(<MyProjectDetail />);
    await screen.findByText(NOT_GIVEN);
    expect(boxes()).toHaveLength(0);
  });

  it('clavier et lecteur d’écran : le résultat reçoit le focus et est annoncé, après un accord comme après un retrait (N6)', async () => {
    let state: object = ASK;
    fakeApi({ ...me, 'GET /api/leads/mine/d1': () => ({ body: lead(state) }), 'POST /api/leads/mine/d1/consents': () => { state = { ...ASK, consents: [given(A)], consentRequests: [] }; return { status: 204 }; }, 'DELETE /api/leads/mine/d1/consents/a': () => { state = { ...ASK, consents: [given(A, { withdrawnAt: D })], consentRequests: [] }; return { status: 204 }; } });
    renderScreen(<RequestDetail />);
    await give();
    await wait(400);
    expect(document.activeElement?.textContent?.trim()).toMatch(/^Accord donné le/);
    expect(document.activeElement?.getAttribute('role')).toBe('status');
    await confirm(`Retirer mon accord pour ${A.name}`, 'Retirer mon accord');
    await wait(500);
    expect(document.activeElement?.textContent?.trim()).toMatch(/^Accord retiré le/);
  });
});

describe('Lectures et gestes dans le désordre (A19, Q1 à Q5)', () => {
  const NOT_GIVEN = /Accord non donné/;
  const request = (p: typeof A) => ({ partnerId: p.id, partnerName: p.name, version: p.version, text: p.text });
  /** Serveur fictif : accords enregistrés, et lectures dont chaque réponse est retenue jusqu'à `answer`. */
  function server() {
    const granted = new Set<string>();
    const reads: { state: object; answer: (r?: object) => Promise<void> }[] = [];
    let hold = false;
    const state = () => ({ reference: 'WSL-9', consents: [A, B].filter((p) => granted.has(p.id)).map((p) => given(p)), consentRequests: [A, B].filter((p) => !granted.has(p.id)).map(request), generalConsentAt: null });
    const read = (wrap: (s: object) => object) => () => {
      const now = { body: wrap(state()) };
      if (!hold) return now;
      return new Promise<object>((resolve) => reads.push({ state: now, answer: (r = now) => act(async () => { resolve(r); await new Promise((x) => setTimeout(x, 30)); }) }));
    };
    return { granted, reads, read, holdReads: (v = true) => { hold = v; } };
  }
  const link = () => window.history.replaceState(null, '', `/accords#${'a'.repeat(30)}.${'b'.repeat(30)}`);
  const give = (p: typeof A) => {
    fireEvent.click(box(p.name));
    fireEvent.click(screen.getByRole('button', { name: `Donner mon accord pour ${p.name}` }));
  };
  const line = (p: typeof A) => screen.getAllByText(p.name)[0]!.closest('li')!;
  const DOWN = { status: 503, body: { code: 'ERROR', message: 'Panne fictive.' } };

  it('/accords, sans panne : deux accords coup sur coup, première relecture arrivée en dernier', async () => {
    link();
    const s = server();
    fakeApi({ 'POST /api/consents/link/view': s.read((x) => x), 'POST /api/consents/link/grant': (c) => { s.granted.add((c.body as { partnerId: string }).partnerId); return { status: 204 }; } });
    renderScreen(<LienAccords />);
    await screen.findByText('Demande WSL-9');
    s.holdReads();
    give(A);
    await waitFor(() => expect(s.reads).toHaveLength(1));
    give(B);
    await waitFor(() => expect(s.reads).toHaveLength(2));
    await s.reads[1]!.answer();
    await s.reads[0]!.answer();
    for (const p of [A, B]) expect(line(p).textContent).toMatch(/Accord donné le/);
    expect(screen.queryByText(NOT_GIVEN)).toBeNull();
  });

  it('demande : relecture finie pendant l’envoi, puis la suivante en panne', async () => {
    const s = server();
    let finish = () => {};
    let down = false;
    const read = s.read((x) => lead(x));
    fakeApi({ ...me, 'GET /api/leads/mine/d1': () => (down ? DOWN : read()), 'POST /api/leads/mine/d1/consents': () => new Promise((r) => { finish = () => { s.granted.add('a'); down = true; r({ status: 204 }); }; }) });
    const { client } = renderScreen(<RequestDetail />);
    await screen.findByText(A.text);
    give(A);
    await act(() => client.refetchQueries({ queryKey: ['my-request'] }));
    await act(async () => finish());
    await waitFor(() => expect(line(A).textContent).toMatch(/Accord donné le/));
    await wait();
    expect(line(A).textContent).toMatch(/Accord donné le/);
  });

  it('demande : deux accords coup sur coup, seconde relecture en panne', async () => {
    const s = server();
    let down = false;
    const read = s.read((x) => lead(x));
    fakeApi({ ...me, 'GET /api/leads/mine/d1': () => (down ? DOWN : read()), 'POST /api/leads/mine/d1/consents': (c) => { const id = (c.body as { partnerId: string }).partnerId; return new Promise((r) => setTimeout(() => { s.granted.add(id); if (id === 'b') down = true; r({ status: 204 }); }, id === 'a' ? 10 : 150)); } });
    renderScreen(<RequestDetail />);
    await screen.findByText(A.text);
    give(A);
    give(B);
    await wait(400);
    for (const p of [A, B]) expect(line(p).textContent).toMatch(/Accord donné le/);
  });

  it('projet : relecture finie pendant l’envoi, puis la suivante en panne', async () => {
    let finish = () => {};
    let down = false;
    const project = { id: 'd1', reference: 'P-1', rubric: 'design', city: 'Rabat', status: 'forwarded', details: {}, message: null, listingId: null, partnerConsent: false, createdAt: D, timeline: [], quotes: [], documents: [], professionals: [{ forwardId: 'f1', name: 'Atelier Fictif', slug: 'atelier', consentAt: null, consent: { name: 'Atelier Fictif', version: v('d'), text: 'J’accepte Atelier Fictif.' } }] };
    fakeApi({ ...me, 'GET /api/pros/meta': { body: { designServices: L, buildTrades: L, timelines: L, premises: L, priceUnits: L } }, 'GET /api/projects/mine/d1': () => (down ? DOWN : { body: structuredClone(project) }), 'POST /api/projects/mine/d1/professionals/f1/consent': () => new Promise((r) => { finish = () => { down = true; r({ status: 204 }); }; }) });
    const { client } = renderScreen(<MyProjectDetail />);
    fireEvent.click(await screen.findByRole('checkbox', { name: /Atelier Fictif/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Donner mon accord pour Atelier Fictif' }));
    await act(() => client.refetchQueries({ queryKey: ['my-project'] }));
    await act(async () => finish());
    expect(await screen.findByText(/^Accord donné le/)).toBeTruthy();
    await wait();
    expect(screen.queryByText(NOT_GIVEN)).toBeNull();
  });

  it.each([['demande, panne', 'space'], ['/accords, trop d’essais (429)', 'link']])('« Recharger » qui échoue : attente, puis raison (%s) (Q2)', async (_cas, where) => {
    link();
    const s = server();
    let reply: object | null = null;
    let waiting: (() => void) | null = null;
    const read = s.read(where === 'space' ? (x) => lead(x) : (x) => x);
    const slow = () => (reply ? new Promise<object>((r) => { waiting = () => r(reply!); }) : read());
    const lost = () => { reply = where === 'space' ? DOWN : { status: 429, body: { code: 'RATE_LIMITED', message: 'Trop d’essais : patientez.' } }; return DOWN; };
    fakeApi({ ...me, 'GET /api/leads/mine/d1': slow, 'POST /api/leads/mine/d1/consents': lost, 'POST /api/consents/link/view': slow, 'POST /api/consents/link/grant': lost });
    renderScreen(where === 'space' ? <RequestDetail /> : <LienAccords />);
    await screen.findByText(A.text);
    give(A);
    const again = await screen.findByRole('button', { name: 'Recharger' });
    fireEvent.click(again);
    await waitFor(() => expect(waiting).not.toBeNull());
    expect(again.getAttribute('data-pending')).toBe('true');
    await act(async () => { waiting!(); await new Promise((r) => setTimeout(r, 50)); });
    expect(within(line(A)).getAllByRole('alert').map((x) => x.textContent).join()).toContain(where === 'space' ? 'Panne fictive.' : 'Trop d’essais : patientez.');
    expect(again.getAttribute('data-pending')).toBeNull();
    expect(screen.getByText(/Nous ne savons pas si votre choix/)).toBeTruthy();
  });

  it('« Recharger » sans aucune réponse : abandonné après 15 secondes, et c’est dit (R1)', async () => {
    const s = server();
    let silent = false;
    const read = s.read((x) => lead(x));
    fakeApi({ ...me, 'GET /api/leads/mine/d1': () => (silent ? new Promise<object>(() => {}) : read()), 'POST /api/leads/mine/d1/consents': () => { silent = true; return DOWN; } });
    renderScreen(<RequestDetail />);
    await screen.findByText(A.text);
    give(A);
    const again = await screen.findByRole('button', { name: 'Recharger' });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      fireEvent.click(again);
      await act(() => vi.advanceTimersByTimeAsync(14_000));
      expect(again.getAttribute('data-pending')).toBe('true');
      await act(() => vi.advanceTimersByTimeAsync(1_500));
      expect(again.getAttribute('data-pending')).toBeNull();
      expect(screen.getByText(/L’état n’a pas pu être relu/)).toBeTruthy();
      expect(screen.getByText(/Nous ne savons pas si votre choix/)).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('la personne est passée à la case suivante pendant l’envoi : le focus y reste (Q3)', async () => {
    const s = server();
    let finish = () => {};
    const api = fakeApi({ ...me, 'GET /api/leads/mine/d1': s.read((x) => lead(x)), 'POST /api/leads/mine/d1/consents': () => new Promise((r) => { finish = () => { s.granted.add('a'); r({ status: 204 }); }; }) });
    renderScreen(<RequestDetail />);
    await screen.findByText(A.text);
    screen.getByRole('button', { name: `Donner mon accord pour ${A.name}` }).focus();
    give(A);
    box(B.name).focus();
    await waitFor(() => expect(api.of('POST', '/api/leads/mine/d1/consents')).toHaveLength(1));
    await act(async () => finish());
    await screen.findByText(/^Accord donné le/);
    await wait(400);
    expect(document.activeElement).toBe(box(B.name));
  });

  it.each([['demande', 'space'], ['/accords', 'link']])('retour sur l’onglet : accord retiré ailleurs, relu (%s) (Q4)', async (_cas, where) => {
    link();
    const s = server();
    s.granted.add('a');
    fakeApi({ ...me, 'GET /api/leads/mine/d1': s.read((x) => lead(x)), 'POST /api/consents/link/view': s.read((x) => x) });
    // Réglages réels du site : aucune relecture au retour sur l'onglet, sauf là où elle est demandée
    render(<Providers>{where === 'space' ? <RequestDetail /> : <LienAccords />}</Providers>);
    await screen.findByText(/^Accord donné le/);
    s.granted.delete('a');
    act(() => void document.dispatchEvent(new Event('visibilitychange', { bubbles: true })));
    await waitFor(() => expect(screen.queryByText(/^Accord donné le/)).toBeNull());
  });

  it('réponse perdue, enregistrée après une relecture trop rapide : jamais « non donné » entre les deux (Q5)', async () => {
    const s = server();
    fakeApi({ ...me, 'GET /api/leads/mine/d1': s.read((x) => lead(x)), 'POST /api/leads/mine/d1/consents': () => { setTimeout(() => s.granted.add('a'), 700); return DOWN; } });
    renderScreen(<RequestDetail />);
    await screen.findByText(A.text);
    give(A);
    await screen.findByText(/Nous ne savons pas si votre choix/);
    await wait(500);
    expect(line(A).textContent).not.toMatch(NOT_GIVEN);
    await waitFor(() => expect(line(A).textContent).toMatch(/Accord donné le/));
  });
});

describe('Page /accords : lien reçu par e-mail', () => {
  const TOKEN = 'charge-fictive_0123456789.signature-fictive_0123456789';
  const VIEW = 'POST /api/consents/link/view';
  const data = { reference: 'WSL-9', consents: [given(B)], consentRequests: [{ partnerId: 'a', partnerName: A.name, version: A.version, text: A.text }], generalConsentAt: null };

  it('jeton retiré de l’adresse, envoyé seulement dans le corps, gardé nulle part', async () => {
    window.history.replaceState({ __NA: true }, '', `/accords#${TOKEN}`);
    const replaced = vi.spyOn(window.history, 'replaceState');
    const api = fakeApi({ [VIEW]: { body: data }, 'POST /api/consents/link/grant': { status: 204 }, 'POST /api/consents/link/withdraw': { status: 204 } });
    const { client } = renderScreen(<LienAccords />);
    await screen.findByText('Demande WSL-9');
    expect(window.location.href).not.toContain(TOKEN);
    // État nul : sinon Next garde l'ancienne adresse, jeton compris, et la réécrit à sa prochaine mise à jour (N3)
    expect(replaced.mock.calls.map((c) => c[0])).toEqual([null]);
    fireEvent.click(box(A.name));
    fireEvent.click(screen.getByRole('button', { name: `Donner mon accord pour ${A.name}` }));
    await waitFor(() => expect(api.of('POST', '/api/consents/link/grant').map((c) => c.body)).toEqual([{ token: TOKEN, partnerId: 'a', consentVersion: A.version }]));
    await waitFor(() => expect(api.of('POST', '/api/consents/link/view')).toHaveLength(2));
    await confirm(`Retirer mon accord pour ${B.name}`, 'Retirer mon accord');
    await waitFor(() => expect(api.of('POST', '/api/consents/link/withdraw').map((c) => c.body)).toEqual([{ token: TOKEN, partnerId: 'b' }]));
    expect(urls().join()).not.toContain(TOKEN);
    expect(JSON.stringify(vi.mocked(fetch).mock.calls.map((c) => c[1]?.headers))).not.toContain(TOKEN);
    expect(JSON.stringify([{ ...localStorage }, { ...sessionStorage }, client.getQueryCache().getAll().map((q) => q.queryKey)])).not.toContain(TOKEN);
  });

  it.each([['sans jeton', ''], ['jeton tronqué', '#abc']])('%s : la personne est renvoyée à son e-mail, rien n’est demandé à l’API', async (_cas, hash) => {
    window.history.replaceState(null, '', `/accords${hash}`);
    const api = fakeApi({});
    renderScreen(<LienAccords />);
    expect(await screen.findByText(/Ouvrez cette page depuis le lien reçu par e-mail/)).toBeTruthy();
    expect(api.calls.filter((c) => c.method === 'POST')).toEqual([]);
  });

  it('lien fini : message de l’API ; accord refusé après 30 jours : dit sur place, retrait toujours possible', async () => {
    window.history.replaceState(null, '', `/accords#${TOKEN}`);
    fakeApi({ [VIEW]: { status: 400, body: { code: 'LINK_INVALID', message: 'Ce lien n’est plus valable.' } } });
    const { unmount } = renderScreen(<LienAccords />);
    expect(await screen.findByText('Ce lien n’est plus valable.')).toBeTruthy();
    unmount();
    window.history.replaceState(null, '', `/accords#${TOKEN}`);
    fakeApi({ [VIEW]: { body: data }, 'POST /api/consents/link/grant': { status: 400, body: { code: 'LINK_EXPIRED', message: 'Ce lien ne permet plus que de retirer un accord.' } } });
    renderScreen(<LienAccords />);
    await screen.findByText('Demande WSL-9');
    fireEvent.click(box(A.name));
    fireEvent.click(screen.getByRole('button', { name: `Donner mon accord pour ${A.name}` }));
    expect(await screen.findByText('Ce lien ne permet plus que de retirer un accord.')).toBeTruthy();
    expect(screen.getByRole('button', { name: `Retirer mon accord pour ${B.name}` })).toBeTruthy();
  });
});
