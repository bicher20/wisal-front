import { describe, expect, it } from 'vitest';
import { etapesSuivantes, type Traduire } from '@/lib/projet/etapes';
import { lirePrefillFinance, lirePrefillOffre, lirePrefillProjet, villeConnue } from '@/lib/projet/prefill';

const sp = (q: string) => new URLSearchParams(q);
const t: Traduire = (_k, fallback) => fallback;

describe('préremplissage du simulateur /finance', () => {
  it('montant et type de projet lus depuis l’URL', () => {
    expect(lirePrefillFinance(sp('montant=1200000&objet=premises'))).toEqual({ montant: 1_200_000, objet: 'premises' });
  });
  it('valeurs invalides ou hors bornes ignorées (le simulateur garde ses valeurs par défaut)', () => {
    expect(lirePrefillFinance(sp(''))).toEqual({});
    expect(lirePrefillFinance(sp('montant=abc&objet=voiture'))).toEqual({});
    expect(lirePrefillFinance(sp('montant=-5'))).toEqual({});
    expect(lirePrefillFinance(sp('montant=10000'))).toEqual({});
    expect(lirePrefillFinance(sp('montant=9000000'))).toEqual({});
    expect(lirePrefillFinance(sp('montant=1e6'))).toEqual({});
  });
  it('accepte aussi les searchParams d’une page serveur', () => {
    expect(lirePrefillFinance({ montant: '500000', objet: ['transfer', 'x'] })).toEqual({ montant: 500_000 });
  });
});

describe('préremplissage du formulaire de projet /design/projet', () => {
  it('ville et surface lues depuis l’URL', () => {
    expect(lirePrefillProjet(sp('ville=F%C3%A8s&surface=120'))).toEqual({ ville: 'Fès', surface: 120 });
    expect(lirePrefillProjet({ ville: 'Rabat' })).toEqual({ ville: 'Rabat' });
  });
  it('surface hors des bornes du champ ou ville douteuse ignorées', () => {
    expect(lirePrefillProjet(sp('surface=5&ville=%3Cscript%3E'))).toEqual({});
    expect(lirePrefillProjet(sp('surface=99999'))).toEqual({});
    expect(lirePrefillProjet(sp(`ville=${'a'.repeat(61)}`))).toEqual({});
  });
  it('la ville n’est retenue que si elle figure dans la liste proposée', () => {
    const villes = ['Casablanca', 'Fès'];
    expect(villeConnue('Fès', villes)).toBe('Fès');
    expect(villeConnue('Atlantis', villes)).toBeNull();
    expect(villeConnue(undefined, villes)).toBeNull();
  });
});

describe('préremplissage de l’offre d’emploi', () => {
  it('ville seule', () => {
    expect(lirePrefillOffre(sp('ville=Casablanca&surface=3'))).toEqual({ ville: 'Casablanca' });
  });
});

describe('aller-retour : les liens du bloc sont lus par les pages cibles', () => {
  it('fiche Immo → simulateur et formulaire de projet', () => {
    const e = etapesSuivantes(
      { source: 'immo', id: '0b7f6c1e-2d1a-4c3b-9a8e-111111111111', transaction: 'sale', category: 'equipped_cabinet', categoryLabel: 'Cabinet déjà équipé', city: 'Fès', price: 1_500_000, priceUnit: 'total', surfaceM2: 95 },
      t,
    );
    const url = (cle: string) => new URL(e.find((x) => x.cle === cle)!.href, 'http://site.test');
    expect(lirePrefillFinance(url('finance').searchParams)).toEqual({ montant: 1_500_000, objet: 'premises' });
    expect(lirePrefillProjet(url('design').searchParams)).toEqual({ ville: 'Fès', surface: 95 });
    expect(lirePrefillOffre(url('career').searchParams)).toEqual({ ville: 'Fès' });
    expect(url('finance').hash).toBe('#simulateur');
  });
});
