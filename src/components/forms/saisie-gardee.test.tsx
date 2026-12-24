// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SellForm } from '@/components/transfer/sell-form';
import { ProfileEditor } from '@/components/career/espace/profile-editor';
import { JobForm } from '@/components/career/espace/job-form';
import ProfilePage from '@/app/espace/profil/page';
import { ProjectForm } from '@/components/designbuild/project-form';
import { ResaleForm } from '@/components/espace/resale-form';
import { FinanceRequestFlow } from '@/components/finance/request-flow';
import { OrderForm } from '@/components/lab/order-form';
import { Providers } from '@/components/providers';
import { CartProvider } from '@/components/supply/cart-context';
import { Checkout } from '@/components/supply/checkout';
import { RequestPanel } from '@/components/transfer/request-panel';
import { PublishWizard } from '@/components/publish/publish-wizard';
import { fakeApi, ME, setupScreen } from '@/lib/__tests__/ecran';
import { clientFetch } from '@/lib/api';
import { forgetInput } from '@/lib/kept-input';
import { logout } from '@/lib/session';

const address = vi.hoisted(() => ({ search: '' }));
vi.mock('nuqs/adapters/next/app', () => ({ NuqsAdapter: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {}, replace: () => {}, refresh: () => {} }), usePathname: () => '/', useSearchParams: () => new URLSearchParams(address.search), useParams: () => ({ id: 'x1' }) }));
vi.mock('@/components/geo/location-picker', () => ({ LocationPicker: () => null }));
vi.mock('next/image', () => ({ default: () => null }));
vi.mock('@/components/auth/google-button', () => ({ GoogleButton: () => null }));

const B = { ...ME, id: '99999999-9999-4999-8999-999999999999', firstName: 'Autre' };
const item = { variantId: 'v1', productId: 'p1', productSlug: 'gants', slug: 'gants', productName: 'Gants', name: 'Gants', variantLabel: 'M', sku: 'G-M', image: null, qty: 1, unitPriceCents: 1000, lineTotalCents: 1000, maxQty: 9, problem: null };
const SUPPLY = { categories: [], brands: [], seller: { name: 'Wisal', legalMentions: '' }, shipping: { freeThresholdCents: 0, defaultFeeCents: 3000, cities: [{ city: 'Rabat', feeCents: 0 }] }, paymentMethods: { cod: true, cmi: true }, quoteValidityDays: 30 };
const L = { x: 'Choix X', y: 'Choix Y' };
const checkout = <CartProvider><Checkout meta={SUPPLY as never} /></CartProvider>;

let client: QueryClient;
function Grab() {
  const qc = useQueryClient();
  useEffect(() => { client = qc; }, [qc]);
  return null;
}
const now: { me: typeof ME | null } = { me: ME };
const wait = (ms = 60) => act(() => new Promise((r) => setTimeout(r, ms)));
function show(ui: React.ReactNode, routes: Parameters<typeof fakeApi>[0] = {}) {
  now.me = ME;
  const api = fakeApi({
    'GET /api/auth/me': () => (now.me ? { body: now.me } : { status: 401, body: { code: 'UNAUTHORIZED' } }),
    'POST /api/auth/refresh': { status: 401, body: { code: 'UNAUTHORIZED' } },
    'POST /api/auth/logout': { status: 204 },
    'GET /api/expire': { status: 401, body: { code: 'UNAUTHORIZED' } },
    'GET /api/supply/cart': { body: { items: [item], count: 1, subtotalCents: 1000, freeShippingThresholdCents: 0, remainingForFreeShippingCents: 0 } },
    'POST /api/supply/checkout/totals': { body: { subtotalCents: 1000, discountCents: 0, shippingCents: 0, totalCents: 1000, promoCode: null, blockingItems: [] } },
    ...routes,
  });
  localStorage.setItem('wisal-supply-cart', 'jeton-fictif');
  const page = (screen: React.ReactNode) => <Providers><Grab />{screen}</Providers>;
  const { rerender } = render(page(ui));
  /** `other` : autre écran que celui d'origine (autre destinataire). */
  return { api, leave: () => rerender(page(null)), back: (other?: React.ReactNode) => rerender(page(other ?? ui)) };
}
const expire = async () => {
  now.me = null;
  await act(() => clientFetch('/api/expire').catch(() => undefined));
  await wait();
};
const signIn = async (who: typeof ME) => {
  now.me = who;
  await act(() => client.refetchQueries({ queryKey: ['me'] }));
  await wait(400);
};
const field = (name: RegExp) => screen.getByLabelText<HTMLInputElement>(name);
const type = (name: RegExp, value: string) => fireEvent.change(field(name), { target: { value } });
const choose = async (list: RegExp, option: RegExp) => {
  fireEvent.click(screen.getByRole('button', { name: list }));
  fireEvent.click(await screen.findByRole('option', { name: option }));
  await wait(20);
};
const NOTICE = /votre saisie est revenue/;
const PARTIAL = /n’a pas pu revenir/;

beforeEach(() => {
  setupScreen();
  // Mémoire de l'onglet : un cas ne laisse rien au suivant
  forgetInput();
  address.search = '';
});

describe('Session expirée pendant la saisie', () => {
  const fillOrder = async () => {
    await screen.findByLabelText(/^Adresse/);
    await waitFor(() => expect(field(/^Prénom/).value).toBe('Test'));
    type(/^Adresse/, '1 rue des Orangers');
    type(/^Instructions/, 'Sonner deux fois');
    await choose(/Ville/, /Autre ville/);
    type(/^Nom de la ville/, 'Salé');
    fireEvent.click(screen.getByRole('radio', { name: /Carte bancaire/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /conditions générales/ }));
  };
  const empty = async () => {
    expect((await screen.findByLabelText<HTMLInputElement>(/^Adresse/)).value).toBe('');
    expect(screen.queryByText(NOTICE)).toBeNull();
  };

  it('commande : écran vidé, puis la même personne retrouve toute sa saisie', async () => {
    const page = show(checkout);
    await fillOrder();
    await expire();
    // Le panier est celui du compte : le visiteur n'en a plus, ni de formulaire
    expect(await screen.findByText('Votre panier est vide.')).toBeTruthy();
    expect(document.body.innerHTML).not.toContain('Orangers');
    page.leave();
    await signIn(ME);
    page.back();
    await waitFor(() => expect(screen.getByText(NOTICE)).toBeTruthy());
    expect([field(/^Adresse/).value, field(/^Instructions/).value, field(/^Nom de la ville/).value, field(/^Prénom/).value]).toEqual(['1 rue des Orangers', 'Sonner deux fois', 'Salé', 'Test']);
    expect((screen.getByRole('radio', { name: /Carte bancaire/ }) as HTMLInputElement).checked).toBe(true);
    // Un accord se donne : le site ne le redonne pas à la place de la personne, et le dit
    expect((screen.getByRole('checkbox', { name: /conditions générales/ }) as HTMLInputElement).checked).toBe(false);
    expect(screen.getByText(NOTICE).textContent).toContain('Vos accords sont à donner de nouveau');
    // Rendue une seule fois
    page.leave();
    page.back();
    await wait(300);
    await empty();
  });

  it('commande : un autre compte ne retrouve rien, et la saisie est oubliée pour de bon', async () => {
    show(checkout);
    await fillOrder();
    await expire();
    await signIn(B);
    await empty();
    await signIn(ME);
    await empty();
  });

  it('commande : déconnexion voulue, ici ou dans un autre onglet, rien n’est gardé', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const page = show(checkout);
    await fillOrder();
    now.me = null;
    await act(() => logout());
    page.leave();
    await signIn(ME);
    page.back();
    await wait(300);
    await empty();
    await fillOrder();
    now.me = null;
    localStorage.setItem('wisal.session.quittee', '1');
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: 'wisal.session', newValue: null })));
    await wait();
    await signIn(ME);
    await empty();
  });

  it('formulaire ouvert sans rien écrire : aucun message au retour', async () => {
    show(checkout);
    await screen.findByLabelText(/^Adresse/);
    await waitFor(() => expect(field(/^Prénom/).value).toBe('Test'));
    await expire();
    await signIn(ME);
    await empty();
  });

  it('financement : montants, listes et choix en boutons', async () => {
    show(<FinanceRequestFlow meta={{ objects: { equipment: 'Équipement' }, situations: { installed: 'Installé' } } as never} />);
    await screen.findByLabelText(/^Ville du projet/);
    await choose(/Votre situation/, /Installé/);
    fireEvent.click(screen.getByRole('button', { name: 'Leasing' }));
    const amount = field(/^Montant à financer/);
    fireEvent.change(amount, { target: { value: '750000' } });
    fireEvent.blur(amount);
    type(/^Précisions/, 'Reprise de deux fauteuils');
    await expire();
    expect(screen.queryByLabelText(/^Précisions/)).toBeNull();
    await signIn(ME);
    await waitFor(() => expect(screen.getByText(NOTICE)).toBeTruthy());
    expect(field(/^Précisions/).value).toBe('Reprise de deux fauteuils');
    expect(field(/^Montant à financer/).value.replace(/\D/g, '')).toBe('750000');
    expect(screen.getByRole('button', { name: 'Leasing' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: /Votre situation/ }).textContent).toContain('Installé');
  });

  it('projet : nombre, liste et cases', async () => {
    const page = show(<ProjectForm rubric="build" meta={{ designServices: {}, buildTrades: L, timelines: L, premises: L } as never} />);
    await screen.findByLabelText(/^Surface/);
    type(/^Surface/, '120');
    await choose(/Démarrage souhaité/, /Choix Y/);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Choix X' }));
    await expire();
    await signIn(ME);
    await waitFor(() => expect(screen.getByText(NOTICE)).toBeTruthy());
    expect(field(/^Surface/).value).toBe('120');
    expect(screen.getByRole('button', { name: /Démarrage souhaité/ }).textContent).toContain('Choix Y');
    expect((screen.getByRole('checkbox', { name: 'Choix X' }) as HTMLInputElement).checked).toBe(true);
    page.leave();
  });

  it('offre d’emploi : champs tenus par l’écran', async () => {
    show(<JobForm meta={{ contractTypes: L, professions: L, experienceLevels: L, schedules: L, salaryPeriods: L, specialties: L, languages: L, benefits: L, applicationStatuses: {}, campusEventKinds: {}, cvUnlockCost: 1 } as never} />);
    await screen.findByLabelText(/^Intitulé/);
    type(/^Intitulé/, 'Assistante dentaire confirmée');
    type(/^Description/, 'Texte long de l’offre');
    await choose(/Type de contrat/, /Choix Y/);
    await expire();
    expect(field(/^Intitulé/).value).toBe('');
    await signIn(ME);
    await waitFor(() => expect(screen.getByText(NOTICE)).toBeTruthy());
    expect([field(/^Intitulé/).value, field(/^Description/).value]).toEqual(['Assistante dentaire confirmée', 'Texte long de l’offre']);
    expect(screen.getByRole('button', { name: /Type de contrat/ }).textContent).toContain('Choix Y');
  });
});

const LAB = {
  'GET /api/lab/meta': { body: { workCategories: { x: 'Fixe' }, workTypes: { crown: { label: 'Couronne', category: 'x', teeth: 'required' } }, materials: L, shadeSystems: {}, statuses: {}, teeth: { permanent: [], deciduous: [] }, cities: [], files: { maxBytes: 1, maxPerOrder: 5, accepted: [] } } },
  'GET /api/lab/labs': { body: { items: [{ id: 'lab-1', name: 'Labo Un', city: null }, { id: 'lab-2', name: 'Labo Deux', city: null }], total: 2, page: 1, pages: 1 } },
  'GET /api/lab/orders': { body: { items: [] } },
};
const project = (props: object = {}, meta: object = {}) => <ProjectForm rubric="design" meta={{ designServices: {}, buildTrades: {}, timelines: L, premises: L, ...meta } as never} {...props} />;

describe('La saisie ne change jamais de destinataire (K1, K2)', () => {
  it('bon de travail : ouvert pour un autre laboratoire, rien n’est repris ; pour le même, tout revient', async () => {
    address.search = 'lab=lab-1';
    const page = show(<OrderForm />, LAB);
    fireEvent.change(await screen.findByLabelText(/^Référence patient/), { target: { value: 'AB-0142' } });
    await expire();
    page.leave();
    await signIn(ME);
    address.search = 'lab=lab-2';
    page.back();
    await screen.findByLabelText(/^Référence patient/);
    await wait(300);
    expect(field(/^Référence patient/).value).toBe('');
    expect(screen.getByRole('button', { name: /Laboratoire destinataire/ }).textContent).toContain('Labo Deux');
    page.leave();
    address.search = 'lab=lab-1';
    page.back();
    await waitFor(() => expect(field(/^Référence patient/).value).toBe('AB-0142'));
    expect(screen.getByRole('button', { name: /Laboratoire destinataire/ }).textContent).toContain('Labo Un');
  });

  it('projet : message écrit pour un professionnel, demande rouverte pour un autre', async () => {
    const page = show(project({ wishedPro: { id: 'p1', name: 'Atelier Un' } }));
    await screen.findByLabelText(/^Précisions/);
    type(/^Précisions/, 'Pour Atelier Un');
    await expire();
    page.leave();
    await signIn(ME);
    page.back(project({ wishedPro: { id: 'p2', name: 'Atelier Deux' } }));
    await screen.findByLabelText(/^Précisions/);
    await wait(300);
    expect(field(/^Précisions/).value).toBe('');
    page.leave();
    page.back();
    await waitFor(() => expect(field(/^Précisions/).value).toBe('Pour Atelier Un'));
  });
});

describe('Rien ne manque sans le dire (K3, point 7)', () => {
  it('bon de travail : dents des deux dentitions, laboratoire dont la liste répond lentement', async () => {
    const page = show(<OrderForm />, LAB);
    await screen.findByLabelText(/^Référence patient/);
    await choose(/Laboratoire destinataire/, /Labo Deux/);
    await choose(/Type de travail/, /Couronne/);
    const tooth = (n: number) => fireEvent.click(screen.getAllByRole('checkbox').find((g) => g.textContent === String(n))!);
    tooth(11);
    fireEvent.click(screen.getByRole('radio', { name: 'Temporaire' }));
    tooth(51);
    await expire();
    page.leave();
    await signIn(ME);
    const slow = fetch;
    vi.stubGlobal('fetch', async (...a: Parameters<typeof fetch>) => { if (String(a[0]).includes('/api/lab/labs')) await new Promise((r) => setTimeout(r, 700)); return slow(...a); });
    page.back();
    await screen.findByLabelText(/^Référence patient/);
    await waitFor(() => expect(screen.getByText(NOTICE)).toBeTruthy());
    expect(screen.getByText(/^Sélection/).textContent).toMatch(/11.*51/);
    expect(screen.getByRole('button', { name: /Laboratoire destinataire/ }).textContent).toContain('Labo Deux');
  });

  it('un choix qui n’existe plus est nommé, et la saisie n’est pas dite revenue', async () => {
    const page = show(project());
    await screen.findByLabelText(/^Surface/);
    type(/^Surface/, '120');
    await choose(/Démarrage souhaité/, /Choix Y/);
    await expire();
    page.leave();
    await signIn(ME);
    page.back(project({}, { timelines: { x: 'Choix X' } }));
    const notice = await screen.findByText(PARTIAL);
    expect(notice.textContent).toContain('Démarrage souhaité');
    expect(notice.textContent).not.toContain('Surface');
    expect(screen.queryByText(NOTICE)).toBeNull();
    expect(field(/^Surface/).value).toBe('120');
  });

  it('profil candidat : lignes ajoutées et compétences', async () => {
    const page = show(<ProfileEditor />, {
      'GET /api/career/meta': { body: { contractTypes: L, professions: L, experienceLevels: L, schedules: L, salaryPeriods: {}, specialties: L, languages: L, benefits: {}, applicationStatuses: {}, campusEventKinds: {}, cvUnlockCost: 1 } },
      'GET /api/career/profile': { body: { profile: null, cv: null, tags: [] } },
      'GET /api/tags': { body: { items: [{ slug: 'cfao', label: 'CFAO', facet: 'skill' }] } },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Ajouter une expérience' }));
    type(/^Cabinet ou employeur/, 'Cabinet fictif');
    fireEvent.click(await screen.findByRole('button', { name: /CFAO/ }));
    await expire();
    page.leave();
    await signIn(ME);
    page.back();
    await waitFor(() => expect(screen.getByText(NOTICE)).toBeTruthy());
    expect(field(/^Cabinet ou employeur/).value).toBe('Cabinet fictif');
    expect(screen.getByRole('button', { name: /^Retirer CFAO/ })).toBeTruthy();
  });

  it('nom et téléphone du profil', async () => {
    const page = show(<ProfilePage />, { 'GET /api/account/sessions': { body: { items: [] } } });
    await screen.findByLabelText(/^Prénom/);
    type(/^Prénom/, 'Salma');
    await expire();
    page.leave();
    await signIn(ME);
    page.back();
    await waitFor(() => expect(field(/^Prénom/).value).toBe('Salma'));
  });

  it('dossier de cession : session finie à l’étape de l’engagement (K4)', async () => {
    const ID = '44444444-4444-4444-8444-444444444444';
    const page = show(<RequestPanel listingId={ID} slug="cabinet" wanted={false} nda={{ version: '1', text: 'Texte fictif' } as never} />, { [`GET /api/transfer/listings/${ID}/documents`]: { status: 403, body: { code: 'FORBIDDEN', message: 'x' } }, 'GET /api/transfer/my-requests': { body: { items: [] } } });
    fireEvent.change(await screen.findByLabelText(/^Votre projet/), { target: { value: 'Reprise en association, apport disponible.' } });
    fireEvent.submit(document.querySelector('form')!);
    await screen.findByText('Texte fictif');
    fireEvent.click(screen.getByRole('checkbox', { name: /J’ai lu et j’accepte/ }));
    await expire();
    page.leave();
    await signIn(ME);
    page.back();
    await waitFor(() => expect(field(/^Votre projet/).value).toBe('Reprise en association, apport disponible.'));
    expect(screen.queryByText('Texte fictif')).toBeNull();
  });
});

describe('Ce que la personne a fait depuis passe avant (K5, K7)', () => {
  it('texte récrit en visiteur : gardé ; les autres champs reviennent', async () => {
    show(project());
    await screen.findByLabelText(/^Surface/);
    type(/^Surface/, '120');
    type(/^Précisions/, 'Ancien texte');
    await expire();
    type(/^Précisions/, 'Texte récrit');
    await signIn(ME);
    await waitFor(() => expect(field(/^Surface/).value).toBe('120'));
    expect(field(/^Précisions/).value).toBe('Texte récrit');
  });

  it('saisie déjà enregistrée : ni remise ni annoncée', async () => {
    const resale = { id: 'r1', status: 'published', name: 'Fauteuil fictif', brand: null, model: null, description: 'Description fictive de plus de trente caractères.', condition: 'used', basePrice: 1000, yearOfPurchase: null, categoryId: 'c', photos: [] };
    const page = show(<ResaleForm resale={resale as never} />, { 'GET /api/equip/meta': { body: { categories: [{ id: 'c', name: 'Fauteuils', children: [] }] } }, 'PATCH /api/equip/my-resales/r1': { body: {} } });
    const description = () => document.querySelector<HTMLTextAreaElement>('textarea[name="description"]')!;
    fireEvent.change(description(), { target: { value: 'Autre description fictive de plus de trente caractères.' } });
    fireEvent.submit(document.querySelector('form')!);
    await waitFor(() => expect(page.api.of('PATCH', '/api/equip/my-resales/r1')).toHaveLength(1));
    await wait();
    await expire();
    page.leave();
    await signIn(ME);
    page.back(<ResaleForm resale={{ ...resale, description: 'Version enregistrée, corrigée depuis par l’équipe.' } as never} />);
    await wait(300);
    expect(description().value).toBe('Version enregistrée, corrigée depuis par l’équipe.');
    expect(screen.queryByText(NOTICE)).toBeNull();
  });
});

describe('Suites du second contrôle A19 (L2, CVthèque) et annonce en ligne', () => {
  const CAREER = (profile: object | null) => ({
    'GET /api/career/meta': { body: { contractTypes: L, professions: L, experienceLevels: L, schedules: L, salaryPeriods: {}, specialties: L, languages: L, benefits: {}, applicationStatuses: {}, campusEventKinds: {}, cvUnlockCost: 1 } },
    'GET /api/career/profile': { body: { profile, cv: null, tags: [] } },
  });
  const choice = (name: RegExp) => screen.getByRole<HTMLInputElement>('radio', { name });

  it('remise lente : une teinte vidée par un autre choix de la personne ne revient pas (L2)', async () => {
    const shades = (label: string) => ({ label, values: ['A1', 'A2'] });
    const meta = { ...LAB['GET /api/lab/meta'].body, shadeSystems: { un: shades('Teintier Un'), deux: shades('Teintier Deux') } };
    const page = show(<OrderForm />, { ...LAB, 'GET /api/lab/meta': { body: meta } });
    await screen.findByLabelText(/^Référence patient/);
    await choose(/Laboratoire destinataire/, /Labo Deux/);
    await choose(/^(?!.*Teinte$).*Teintier/, /Teintier Un/);
    await choose(/Teinte(?!r)(?!i)/, /A1/);
    await expire();
    page.leave();
    await signIn(ME);
    client.removeQueries({ queryKey: ['lab-picker'] });
    const slow = fetch;
    vi.stubGlobal('fetch', async (...a: Parameters<typeof fetch>) => { if (String(a[0]).includes('/api/lab/labs')) await new Promise((r) => setTimeout(r, 2500)); return slow(...a); });
    page.back();
    expect((await screen.findByText(PARTIAL)).textContent).toContain('Laboratoire destinataire');
    expect(screen.getByRole('button', { name: /A1/ })).toBeTruthy();
    await choose(/Teintier/, /Teintier Deux/);
    expect(screen.queryByRole('button', { name: /A1/ })).toBeNull();
    await waitFor(() => expect(screen.getByRole('button', { name: /Laboratoire destinataire/ }).textContent).toContain('Labo Deux'));
    await wait(400);
    expect(screen.queryByRole('button', { name: /A1/ })).toBeNull();
  });

  it('« Visible dans la CVthèque » est un accord : jamais remis, et dit ; « Masqué », plus discret, revient', async () => {
    const page = show(<ProfileEditor />, CAREER(null));
    await screen.findByLabelText(/^Titre du profil/);
    type(/^Titre du profil/, 'Assistante dentaire');
    fireEvent.click(choice(/Visible dans la CVthèque/));
    await expire();
    page.leave();
    await signIn(ME);
    page.back();
    await waitFor(() => expect(field(/^Titre du profil/).value).toBe('Assistante dentaire'));
    expect(choice(/Visible dans la CVthèque/).checked).toBe(false);
    expect(choice(/Candidatures seulement/).checked).toBe(true);
    expect((await screen.findByText(NOTICE)).textContent).toMatch(/accord/);
    fireEvent.click(choice(/Masqué/));
    await expire();
    page.leave();
    await signIn(ME);
    page.back();
    await waitFor(() => expect(choice(/Masqué/).checked).toBe(true));
  });

  it('profil déjà visible, autre champ modifié : pas de faux rappel d’accord', async () => {
    const profile = { headline: 'Ancien titre', profession: 'x', specialties: [], experienceLevel: 'x', yearsExperience: 1, city: 'Rabat', mobilityCities: [], contractTypes: [], availableFrom: null, summary: '', skills: [], languages: [], experiences: [], education: [], isStudent: false, school: '', graduationYear: null, visibility: 'searchable' };
    const page = show(<ProfileEditor />, CAREER(profile));
    await waitFor(() => expect(field(/^Titre du profil/).value).toBe('Ancien titre'));
    type(/^Titre du profil/, 'Nouveau titre');
    await expire();
    page.leave();
    await signIn(ME);
    page.back();
    expect((await screen.findByText(NOTICE)).textContent).not.toMatch(/accord/);
    expect(choice(/Visible dans la CVthèque/).checked).toBe(true);
  });

  it('annonce Immobilier en ligne : modifications non envoyées retrouvées, sans écraser ce qui a changé depuis', async () => {
    const DESC = 'Description fictive assez longue pour passer le contrôle de cinquante caractères.';
    let title = 'Local fictif au centre';
    const listing = () => ({ id: 'l1', slug: 'local', status: 'published', transaction: 'rent', category: 'office', city: 'Rabat', district: null, addressPrivate: null, lat: null, lng: null, price: 5000, priceUnit: 'month', title, description: DESC, surfaceM2: 80, details: {}, photos: [{ id: 'p', small: '/p.jpg', large: '/p.jpg' }] });
    const page = show(<PublishWizard editSlug="local" />, { 'GET /api/immo/meta': { body: { transactions: { rent: 'Location' }, categories: { office: 'Local' }, priceUnits: {} } }, 'GET /api/immo/listings/local': () => ({ body: listing() }) });
    const details = async () => { fireEvent.click(await screen.findByRole('button', { name: /Détails/ })); return screen.findByLabelText<HTMLInputElement>(/^Description/); };
    fireEvent.change(await details(), { target: { value: `${DESC} Ajout non envoyé.` } });
    await expire();
    page.leave();
    expect(page.api.calls.filter((c) => c.method === 'PATCH')).toEqual([]);
    title = 'Titre corrigé par l’équipe';
    await signIn(ME);
    page.back();
    expect(await screen.findByText(NOTICE)).toBeTruthy();
    expect((await details()).value).toBe(`${DESC} Ajout non envoyé.`);
    expect(field(/^Titre de l’annonce/).value).toBe(title);
    page.leave();
    page.back();
    expect((await details()).value).toBe(DESC);
    expect(screen.queryByText(NOTICE)).toBeNull();
  });
});

describe('Contrôle de la PR #50 (V1 à V3)', () => {
  const O1 = '11111111-aaaa-4111-8111-111111111111';
  const O2 = '22222222-bbbb-4222-8222-222222222222';
  const org = (id: string, type: string, city: string | null = 'Rabat') => ({ id, name: 'Atlas', type, city, role: 'owner' });
  const withOrgs = (...organizations: object[]) => ({ ...ME, organizations }) as unknown as typeof ME;
  const sell = <SellForm meta={{ transactions: {}, revenueRanges: {} } as never} />;
  const chosen = () => screen.getAllByRole('radio').filter((r) => r.getAttribute('aria-checked') === 'true').map((r) => r.textContent);

  it('deux structures du même nom : distinguées à l’écran par leur type et leur ville', async () => {
    show(sell);
    await screen.findByLabelText(/^Votre projet/);
    await signIn(withOrgs(org(O1, 'cabinet'), org(O2, 'lab', 'Fès')));
    expect((await screen.findAllByRole('radio')).map((r) => r.textContent)).toEqual(['En mon nom', 'Atlas (Cabinet, Rabat)', 'Atlas (Laboratoire, Fès)']);
  });

  it.each([
    ['liste rendue dans un autre ordre : la même structure', [org(O2, 'lab'), org(O1, 'cabinet')], ['Atlas (Cabinet, Rabat)'], O1],
    ['structure quittée : question reposée, jamais l’autre du même nom', [org(O2, 'lab')], [], null],
  ])('cession, session expirée, %s (V1)', async (_cas, after, expected, sent) => {
    const page = show(sell, { 'POST /api/leads': { status: 201, body: { id: 'l', reference: 'C-1' } } });
    await screen.findByLabelText(/^Votre projet/);
    await signIn(withOrgs(org(O1, 'cabinet'), org(O2, 'lab')));
    fireEvent.click(await screen.findByRole('radio', { name: 'Atlas (Cabinet, Rabat)' }));
    type(/^Votre projet/, 'Cession fictive de deux fauteuils.');
    await expire();
    page.leave();
    await signIn(withOrgs(...after));
    page.back();
    await waitFor(() => expect(field(/^Votre projet/).value).toBe('Cession fictive de deux fauteuils.'));
    await wait(200);
    expect(chosen()).toEqual(expected);
    fireEvent.submit(document.querySelector('form')!);
    await wait(100);
    expect(page.api.of('POST', '/api/leads').map((c) => (c.body as { organizationId: string }).organizationId)).toEqual(sent ? [sent] : []);
    if (!sent) {
      expect(screen.getByText(PARTIAL).textContent).toContain('Au nom de qui');
      // Le rappel reste affiché tant que la personne n'a pas répondu
      await wait(600);
      expect(screen.getByText('Choisissez au nom de qui vous cédez.')).toBeTruthy();
    }
  });

  it('offre d’emploi, structure quittée : question reposée, sans proposer l’autre structure (V1)', async () => {
    const page = show(<JobForm meta={{ contractTypes: L, professions: L, experienceLevels: L, schedules: L, salaryPeriods: L, specialties: L, languages: L, benefits: L, applicationStatuses: {}, campusEventKinds: {}, cvUnlockCost: 1 } as never} />);
    await screen.findByLabelText(/^Intitulé/);
    await signIn(withOrgs(org(O1, 'cabinet'), org(O2, 'lab')));
    fireEvent.click(await screen.findByRole('radio', { name: 'Atlas (Cabinet, Rabat)' }));
    await expire();
    page.leave();
    await signIn(withOrgs(org(O2, 'lab')));
    page.back();
    await screen.findByText(PARTIAL);
    expect(chosen()).toEqual([]);
  });

  const DESC = 'Description fictive assez longue pour passer le contrôle de cinquante caractères.';
  const base = { id: 'l1', slug: 'local', transaction: 'rent', category: 'office', city: 'Rabat', district: null, addressPrivate: null, lat: null, lng: null, price: 5000, priceUnit: 'month', title: 'Local fictif au centre', description: DESC, surfaceM2: 80, photos: [{ id: 'p', small: '/p.jpg', large: '/p.jpg' }] };
  const wizard = (status: string) => {
    let server: object = { ...base, status, details: { parking: true } };
    const page = show(<PublishWizard editSlug="local" />, { 'GET /api/immo/meta': { body: { transactions: { rent: 'Location' }, categories: { office: 'Local' }, priceUnits: {} } }, 'GET /api/immo/listings/local': () => ({ body: server }), 'PATCH /api/immo/my-listings/l1': { body: {} } });
    const details = async () => { fireEvent.click(await screen.findByRole('button', { name: /Détails/ })); await screen.findByLabelText(/^Description/); };
    const comeBack = async (change: object) => {
      await expire();
      page.leave();
      server = { ...server, ...change };
      await signIn(ME);
      page.back();
      await screen.findByText('Modifier l’annonce');
      await details();
    };
    return { page, details, comeBack, patches: () => page.api.of('PATCH', '/api/immo/my-listings/l1').map((c) => c.body as Record<string, unknown>) };
  };
  const pressed = (name: string) => screen.getByRole('button', { name }).getAttribute('aria-pressed');

  it('annonce : une caractéristique retirée par l’équipe n’est pas remise avec celle de la personne (V2)', async () => {
    const w = wizard('published');
    await w.details();
    fireEvent.click(screen.getByRole('button', { name: 'Climatisation' }));
    await w.comeBack({ details: { parking: false } });
    expect([pressed('Climatisation'), pressed('Parking')].map((x) => x === 'true')).toEqual([true, false]);
  });

  it('annonce refusée, titre changé des deux côtés : version enregistrée gardée, l’autre montrée, rien d’enregistré sans un geste (V3)', async () => {
    const w = wizard('rejected');
    await w.details();
    type(/^Titre de l’annonce/, 'Titre de la personne ici');
    await w.comeBack({ title: 'Titre corrigé par l’équipe' });
    expect(field(/^Titre de l’annonce/).value).toBe('Titre corrigé par l’équipe');
    const mine = screen.getByText(/Titre de la personne ici/);
    expect(mine).toBeTruthy();
    const before = w.patches().length;
    await wait(1800);
    expect(w.patches()).toHaveLength(before);
    fireEvent.click(screen.getByRole('button', { name: 'Reprendre ma version : Titre de l’annonce' }));
    expect(field(/^Titre de l’annonce/).value).toBe('Titre de la personne ici');
    await wait(1800);
    expect(w.patches().at(-1)).toMatchObject({ title: 'Titre de la personne ici' });
  });

  it('annonce refusée, saisie retrouvée sans conflit : enregistrée seulement après un geste (V3)', async () => {
    const w = wizard('rejected');
    await w.details();
    type(/^Titre de l’annonce/, 'Titre de la personne ici');
    await w.comeBack({});
    expect(field(/^Titre de l’annonce/).value).toBe('Titre de la personne ici');
    const before = w.patches().length;
    await wait(1800);
    expect(w.patches()).toHaveLength(before);
  });

  it('fiche déjà enregistrée, même champ changé ailleurs : la version enregistrée reste, l’autre est proposée (V3)', async () => {
    const resale = { id: 'r1', status: 'published', name: 'Fauteuil fictif', brand: null, model: null, description: 'Description fictive de plus de trente caractères.', condition: 'used', basePrice: 1000, yearOfPurchase: null, categoryId: 'c', photos: [] };
    const page = show(<ResaleForm resale={resale as never} />, { 'GET /api/equip/meta': { body: { categories: [{ id: 'c', name: 'Fauteuils', children: [] }] } } });
    const area = () => document.querySelector<HTMLTextAreaElement>('textarea[name="description"]')!;
    fireEvent.change(area(), { target: { value: 'Texte de la personne, de plus de trente caractères.' } });
    await expire();
    page.leave();
    await signIn(ME);
    page.back(<ResaleForm resale={{ ...resale, description: 'Texte corrigé par l’équipe, plus de trente caractères.' } as never} />);
    await screen.findByText(/Texte de la personne/);
    expect(area().value).toBe('Texte corrigé par l’équipe, plus de trente caractères.');
    fireEvent.click(screen.getByRole('button', { name: /^Reprendre ma version/ }));
    await waitFor(() => expect(area().value).toBe('Texte de la personne, de plus de trente caractères.'));
  });
});
