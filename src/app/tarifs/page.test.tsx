import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { prerender } from 'react-dom/static.edge';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Introuvable } from '@/components/introuvable';
import { Editeur } from '@/components/a-propos/editeur';
import type { Pricing } from '@/lib/site/pricing';
import TarifsPage from './page';

vi.mock('next/cache', () => ({ cacheLife: () => {}, cacheTag: () => {} }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => {} }), usePathname: () => '/' }));
afterEach(() => vi.unstubAllGlobals());

const PRIX: Pricing = { cardPayment: false, credits: { welcome: 7, perCv: 2, packs: [{ key: 'a', label: 'Essai', credits: 12, priceMad: 345 }, { key: 'b', label: 'Libre', credits: 999, priceMad: 0 }] }, featured: [{ key: 's', label: 'Une semaine', days: 7, priceMad: 151 }] };
/** Page rendue avec les réponses données ; tout autre appel échoue, comme une API arrêtée. Texte seul, sans balises. */
async function texte(ui: ReactElement, reponses: Record<string, unknown>) {
  vi.stubGlobal('fetch', vi.fn(async (u: string | URL) => {
    const chemin = new URL(String(u)).pathname;
    return chemin in reponses ? new Response(JSON.stringify(reponses[chemin])) : new Response('{}', { status: 503 });
  }));
  const { prelude } = await prerender(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
  return (await new Response(prelude).text()).replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ');
}
const tarifs = (p?: Pricing) => texte(<TarifsPage />, p ? { '/api/site/pricing': p } : {});

describe('Page « Tarifs »', () => {
  it('montants, crédits offerts et coût d’un CV viennent de l’API', async () => {
    const t = await tarifs(PRIX);
    for (const x of ['7 crédits sont offerts à l’inscription.', 'Ouvrir un CV coûte 2 crédits.', 'Pack Essai 345 MAD TTC 12 crédits', 'Pack Libre Prix sur demande', 'Une semaine 151 MAD TTC']) expect(t).toContain(x);
  });

  it('carte fermée : virement ; carte ouverte : les deux', async () => {
    expect(await tarifs(PRIX)).toContain('Le paiement par carte n’est pas ouvert');
    const t = await tarifs({ ...PRIX, cardPayment: true });
    expect(t).toContain('Par carte bancaire');
    expect(t).not.toContain('pas ouvert');
  });

  it('CV gratuits : ni pack à vendre, ni crédit réclamé', async () => {
    const t = await tarifs({ ...PRIX, credits: { ...PRIX.credits, perCv: 0, welcome: 0 } });
    expect(t).toContain('Ouvrir un CV ne coûte aucun crédit.');
    expect(t).not.toMatch(/Pack Essai|offerts? à l’inscription/);
  });

  it('API arrêtée : la page le dit et n’affiche aucun montant', async () => {
    const t = await tarifs();
    expect(t).toContain('Ce qui est gratuit');
    expect(t).toContain('momentanément indisponibles');
    expect(t).not.toMatch(/\d+\s*MAD/);
  });
});

describe('« Qui sommes-nous » : éditeur et parties à remplir', () => {
  const info = { company: { name: 'SOCIÉTÉ ESSAI', legalForm: { fr: 'SARL' }, capitalMad: 1, rcNumber: '123', rcCity: { fr: 'Rabat' }, address: { fr: 'Rue Essai, Rabat' }, publicationDirector: { fr: 'Direction Essai' }, legalLine: '' }, contact: { phone: '+212 600', phoneHref: 'tel:+212600', email: 'contact@exemple.test', privacyEmail: '', hours: { fr: 'Lun-ven' } }, whatsapp: null, termsVersion: 'v1' };
  it('éditeur tiré des réglages ; équipe, partenaires, chiffres et témoignages absents tant qu’ils sont vides', async () => {
    const t = await texte(<Editeur />, { '/api/site/info': info });
    expect(t).toContain('SOCIÉTÉ ESSAI, SARL');
    expect(t).toContain('Rabat, n° 123');
    expect(t).not.toMatch(/L’équipe|partenaires|en chiffres|utilisent Wisal/);
  });

  it('une partie remplie dans l’admin s’affiche, sans les autres', async () => {
    const t = await texte(<Editeur />, { '/api/site/info': info, '/api/content/dictionary': { texts: { 'apropos.lien_editeur': 'Phrase de l’équipe.' }, lists: { 'apropos.equipe': [{ value: 'a', label: 'Personne Essai', description: 'Conseil' }] } } });
    expect(t).toContain('Phrase de l’équipe.');
    expect(t).toContain('L’équipe Personne Essai Conseil');
    expect(t).not.toMatch(/partenaires|en chiffres/);
  });
});

describe('Page introuvable', () => {
  it('texte neutre par défaut ; l’annonce n’est citée que sur une adresse d’annonce, et « plus en ligne » que si l’API l’a dit', async () => {
    const [page, annonce, terminee] = [await texte(<Introuvable />, {}), await texte(<Introuvable cas="annonce" />, {}), await texte(<Introuvable cas="terminee" />, {})];
    expect(page).toContain('Cette page est introuvable');
    expect(page).not.toMatch(/louée|vendue|Cette annonce/);
    expect(annonce).toContain('Elle a peut-être été retirée');
    expect(annonce).not.toContain('plus en ligne');
    expect(terminee).toContain('Cette annonce n’est plus en ligne');
    for (const t of [page, annonce, terminee]) expect(t).toContain('Retour à l’accueil');
  });
});
