import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { classifyAttribute, classifyLink, onApiSuccess, rubricFromPath } from '../auto';
import { cleanProps, configureStats, OPT_OUT_KEY, resetStats, setOptOut, setPageContext, track, trackPageview, trackVitals, type StatsConfig } from '../tracker';

const CONFIG: StatsConfig = { enabled: true, pageviews: true, webVitals: true, webVitalsSamplePct: 100, respectDoNotTrack: true, excludeExamples: true, events: ['fiche_vue', 'contact', 'partage', 'favori', 'connexion', 'recherche', 'ajout_panier'] };

let sent: { url: string; body: Record<string, unknown> }[] = [];
const store = new Map<string, string>();
let nav: Record<string, unknown>;

beforeEach(() => {
  sent = [];
  store.clear();
  nav = { language: 'fr-FR', doNotTrack: null };
  vi.stubGlobal('navigator', nav);
  vi.stubGlobal('location', { origin: 'https://wisal.ma', pathname: '/immo/annonce/local-maarif', search: '?utm_source=google' });
  vi.stubGlobal('screen', { width: 390, height: 844 });
  vi.stubGlobal('document', { referrer: 'https://www.google.com/' });
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) });
  configureStats(CONFIG, 'https://api.wisal.ma/', (url, body) => sent.push({ url, body: JSON.parse(body) as Record<string, unknown> }));
});
afterEach(() => {
  resetStats();
  vi.unstubAllGlobals();
});

describe('mesure d’audience — envois', () => {
  it('page vue vers l’API Wisal (même site), provenance externe puis page précédente', () => {
    trackPageview();
    expect(sent[0]!.url).toBe('https://api.wisal.ma/api/stats/collect');
    expect(sent[0]!.body).toEqual({ t: 'pageview', u: 'https://wisal.ma/immo/annonce/local-maarif?utm_source=google', s: '390x844', l: 'fr-FR', r: 'https://www.google.com/' });
    vi.stubGlobal('location', { origin: 'https://wisal.ma', pathname: '/immo', search: '' });
    trackPageview();
    expect(sent[1]!.body.r).toBe('https://wisal.ma/immo/annonce/local-maarif?utm_source=google');
  });

  it('événement : propriétés plates, contexte de la fiche ajouté, aucune donnée personnelle', () => {
    setPageContext({ props: { rubrique: 'immo', ville: 'casablanca' }, example: false });
    track('contact', { canal: 'telephone', email: 'dr.amal@example.ma', tel: '06 12 34 56 78', nested: { a: 1 } as never, 'Clé Bizarre': 'x' });
    expect(sent[0]!.body).toMatchObject({ t: 'event', n: 'contact', d: { rubrique: 'immo', ville: 'casablanca', canal: 'telephone' } });
    expect(JSON.stringify(sent)).not.toMatch(/@|06 12/);
    expect(cleanProps({ a: 'ok', b: 3, c: true, d: null, e: '', f: Number.NaN })).toEqual({ a: 'ok', b: 3, c: true });
  });

  it('événement non activé dans l’admin : rien', () => {
    track('simulation', { rubrique: 'finance' });
    track('evenement_inconnu');
    expect(sent).toHaveLength(0);
  });

  it('mesure coupée, refus du visiteur, Do Not Track ou GPC : rien ; DNT ignoré si l’équipe le décide', () => {
    configureStats({ ...CONFIG, enabled: false }, 'https://api.wisal.ma', (u, b) => sent.push({ url: u, body: JSON.parse(b) }));
    trackPageview();
    expect(sent).toHaveLength(0);
    configureStats(CONFIG, 'https://api.wisal.ma', (u, b) => sent.push({ url: u, body: JSON.parse(b) }));
    setOptOut(true);
    expect(store.get(OPT_OUT_KEY)).toBe('1');
    trackPageview();
    track('contact', { canal: 'email' });
    expect(sent).toHaveLength(0);
    setOptOut(false);
    nav.doNotTrack = '1';
    trackPageview();
    expect(sent).toHaveLength(0);
    nav.doNotTrack = null;
    nav.globalPrivacyControl = true;
    trackPageview();
    expect(sent).toHaveLength(0);
    configureStats({ ...CONFIG, respectDoNotTrack: false }, 'https://api.wisal.ma', (u, b) => sent.push({ url: u, body: JSON.parse(b) }));
    trackPageview();
    expect(sent).toHaveLength(1);
  });

  it('fiche d’exemple : rien (réglage par défaut) ou marquée x si l’équipe veut la compter', () => {
    setPageContext({ props: { rubrique: 'immo' }, example: true });
    trackPageview();
    track('fiche_vue');
    expect(sent).toHaveLength(0);
    configureStats({ ...CONFIG, excludeExamples: false }, 'https://api.wisal.ma', (u, b) => sent.push({ url: u, body: JSON.parse(b) }));
    track('fiche_vue');
    expect(sent[0]!.body.x).toBe(true);
  });

  it('appels avant la configuration (fiche affichée avant le composant de mesure) : rejoués avec leur contexte', () => {
    resetStats();
    setPageContext({ props: { rubrique: 'career' }, example: false });
    track('fiche_vue', { fiche: '/career/offre' });
    trackPageview();
    setPageContext(null);
    expect(sent).toHaveLength(0);
    configureStats(CONFIG, 'https://api.wisal.ma', (u, b) => sent.push({ url: u, body: JSON.parse(b) }));
    expect(sent.map((h) => h.body.t)).toEqual(['event', 'pageview']);
    expect(sent[0]!.body.d).toEqual({ rubrique: 'career', fiche: '/career/offre' });
  });

  it('Core Web Vitals : valeurs valides seulement, adresse de la page mesurée', () => {
    trackVitals({ lcp: 1830.123456, cls: 0.0213, inp: Number.NaN, ttfb: -1 }, 'https://wisal.ma/');
    expect(sent[0]!.body).toMatchObject({ t: 'vitals', u: 'https://wisal.ma/', v: { lcp: 1830.123, cls: 0.021 } });
    configureStats({ ...CONFIG, webVitals: false }, 'https://api.wisal.ma', (u, b) => sent.push({ url: u, body: JSON.parse(b) }));
    trackVitals({ lcp: 1000 });
    expect(sent).toHaveLength(1);
  });
});

describe('marquage automatique', () => {
  it('liens de contact et de partage reconnus', () => {
    expect(classifyLink('tel:+212612345678')).toEqual({ name: 'contact', props: { canal: 'telephone' } });
    expect(classifyLink('https://wa.me/212612345678?text=Bonjour')).toEqual({ name: 'contact', props: { canal: 'whatsapp' } });
    expect(classifyLink('https://wa.me/?text=Annonce%20https%3A%2F%2Fwisal.ma')).toEqual({ name: 'partage', props: { reseau: 'whatsapp' } });
    expect(classifyLink('mailto:contact@wisal.ma')).toEqual({ name: 'contact', props: { canal: 'email' } });
    expect(classifyLink('mailto:?subject=Annonce')).toEqual({ name: 'partage', props: { reseau: 'email' } });
    expect(classifyLink('https://www.linkedin.com/sharing/share-offsite/?url=x')).toEqual({ name: 'partage', props: { reseau: 'linkedin' } });
    expect(classifyLink('https://www.facebook.com/sharer/sharer.php?u=x')).toEqual({ name: 'partage', props: { reseau: 'facebook' } });
    expect(classifyLink('/immo')).toBeNull();
    expect(classifyAttribute('partage:copie')).toEqual({ name: 'partage', props: { reseau: 'copie' } });
    expect(classifyAttribute('autre')).toBeNull();
    expect(rubricFromPath('/candidats/inscription')).toBe('career');
    expect(rubricFromPath('/espace')).toBeUndefined();
  });

  it('réponses réussies de l’API : favori, panier, contact, connexion (après l’étape finale seulement)', () => {
    onApiSuccess('POST', '/api/immo/listings/abc/favorite', undefined, null);
    onApiSuccess('DELETE', '/api/supply/wishlist/abc', undefined, null);
    onApiSuccess('POST', '/api/supply/cart/items', { variantId: 'v', qty: 3 }, {});
    onApiSuccess('POST', '/api/immo/listings/abc/contact', { message: 'Appelez le 0612345678' }, {});
    onApiSuccess('POST', '/api/auth/login/code', { email: 'dr.amal@example.ma' }, {});
    onApiSuccess('POST', '/api/auth/login/code/verify', {}, { step: 'totp' });
    onApiSuccess('POST', '/api/auth/login/verify', {}, { user: {} });
    const names = sent.map((s) => [s.body.n, s.body.d]);
    expect(names).toEqual([
      ['favori', { rubrique: 'immo', action: 'ajout' }],
      ['favori', { rubrique: 'supply', action: 'retrait' }],
      ['ajout_panier', { rubrique: 'supply', quantite: 3 }],
      ['contact', { rubrique: 'immo', canal: 'formulaire', fiche: '/immo/annonce/local-maarif' }],
      ['connexion', { methode: 'code' }],
    ]);
    expect(JSON.stringify(sent)).not.toMatch(/@|0612/);
  });
});
