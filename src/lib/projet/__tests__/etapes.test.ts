import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EtapesSuivantesVue } from '@/components/projet/etapes-suivantes';
import { lirePrefillFinance } from '@/lib/projet/prefill';
import { etapesSuivantes, type ContexteCession, type ContexteImmo, type Traduire } from '@/lib/projet/etapes';

/** Traduction de test : texte par défaut du code, variables remplies (comme le dictionnaire vide). */
const t: Traduire = (_k, fallback, vars) => fallback.replace(/\{(\w+)\}/g, (_, v: string) => String(vars?.[v] ?? `{${v}}`));
const nbsp = (s: string) => s.replace(/[\u202f\u00a0]/g, ' ');

const immo = (o: Partial<ContexteImmo> = {}): ContexteImmo => ({
  source: 'immo',
  id: '0b7f6c1e-2d1a-4c3b-9a8e-111111111111',
  transaction: 'sale',
  category: 'bare_premises',
  city: 'Fès',
  price: 1_200_000,
  priceUnit: 'total',
  surfaceM2: 120,
  ...o,
});
const cession = (o: Partial<ContexteCession> = {}): ContexteCession => ({
  source: 'transfer',
  transaction: 'full_sale',
  city: 'Casablanca',
  price: 900_000,
  priceUnit: null,
  surfaceM2: null,
  ...o,
});
const par = (c: ContexteImmo | ContexteCession) => Object.fromEntries(etapesSuivantes(c, t).map((e) => [e.cle, e]));
const query = (href: string) => new URL(href, 'http://site.test').searchParams;

/** Mots du site ou du système : une phrase dit ce que la personne obtient (UX-020). */
const TECHNIQUE = /prérempli|simulateur|saisissez|Type de bien|déclaré|plage|donnée|reprises/i;

describe('Étapes suivantes : actions selon les données connues', () => {
  it('local nu à vendre : financer (prérempli), aménager, équiper ; pas de recrutement', () => {
    const e = etapesSuivantes(immo(), t);
    expect(e.map((x) => x.cle)).toEqual(['finance', 'design', 'equip']);
    const f = e[0]!;
    expect(f.cta).toBe('Simuler le financement de ce local');
    expect(f.prerempli).toBe(true);
    expect(f.href).toBe('/finance?montant=1200000&objet=premises#simulateur');
    expect(nbsp(f.raison)).toBe('Estimez votre mensualité pour 1 200 000 MAD, puis ajustez l’apport et la durée.');
  });

  it('prix inconnu ou hors des bornes : aucun montant dans le lien ni dans la phrase', () => {
    for (const price of [null, 9_000_000, 20_000]) {
      const f = par(immo({ price })).finance!;
      expect(f.href).toBe('/finance?objet=premises#simulateur');
      expect(f.raison).toBe('Estimez votre mensualité avec le montant de votre choix.');
    }
  });

  it('location : financer les travaux et l’équipement, jamais l’achat du bien ; le type de projet suit dans le simulateur', () => {
    for (const transaction of ['rent', 'part_time']) {
      const f = par(immo({ transaction, price: 8_000, priceUnit: 'month' })).finance!;
      expect(f.cta).toBe('Financer vos travaux et votre équipement');
      expect(f.href).toBe('/finance?objet=works#simulateur');
      expect(lirePrefillFinance(new URLSearchParams(query(f.href)))).toEqual({ objet: 'works' });
      expect(`${f.cta} ${f.raison} ${f.href}`).not.toMatch(/premises|achat|acheter|ce local$|8.?000|montant=/i);
    }
    // Un loyer dans les bornes du simulateur n'est pas repris non plus
    expect(par(immo({ transaction: 'rent', price: 60_000, priceUnit: 'month' })).finance!.href).not.toContain('montant');
    expect(par(immo({ transaction: 'rent', category: 'equipped_cabinet' })).finance!.href).toBe('/finance?objet=equipment#simulateur');
  });

  it('droit au bail : son prix est repris, sans dire que le local s’achète', () => {
    const f = par(immo({ transaction: 'lease_transfer', price: 400_000 })).finance!;
    expect(f.cta).toBe('Simuler le financement du droit au bail');
    expect(f.href).toBe('/finance?montant=400000#simulateur');
  });

  it('aucune phrase technique, quel que soit le contexte', () => {
    const contextes = [
      ...['rent', 'sale', 'lease_transfer', 'part_time'].flatMap((transaction) => ['bare_premises', 'equipped_cabinet'].flatMap((category) => [null, 8_000, 1_200_000].map((price) => immo({ transaction, category, price })))),
      ...[null, 900_000].map((price) => cession({ price })),
    ];
    for (const c of contextes)
      for (const e of etapesSuivantes(c, t)) {
        expect(e.raison, JSON.stringify(c)).not.toMatch(TECHNIQUE);
        expect(e.raison).toMatch(/^[A-ZÀ-Ý].*\.$/);
      }
  });

  it('aménagement : ville, surface et annonce Immo reprises dans le formulaire de projet', () => {
    const d = par(immo()).design!;
    expect(d.cta).toBe('Concevoir l’aménagement');
    const q = query(d.href);
    expect(d.href.startsWith('/design/projet?')).toBe(true);
    expect(q.get('ville')).toBe('Fès');
    expect(q.get('surface')).toBe('120');
    expect(q.get('annonce')).toBe('0b7f6c1e-2d1a-4c3b-9a8e-111111111111');
    expect(d.raison).toBe('Demandez des propositions d’aménagement pour 120 m² à Fès.');
  });

  it('surface inconnue : seule la ville est reprise', () => {
    const d = par(immo({ surfaceM2: null })).design!;
    expect(query(d.href).has('surface')).toBe(false);
    expect(d.raison).toBe('Demandez des propositions d’aménagement pour votre cabinet à Fès.');
  });

  it('cabinet déjà équipé : pas d’action « Équiper », action « Recruter » avec la ville', () => {
    const e = par(immo({ category: 'equipped_cabinet' }));
    expect(e.equip).toBeUndefined();
    expect(e.career!.cta).toBe('Recruter l’équipe');
    expect(e.career!.href).toBe('/espace/career/offres/nouvelle?ville=F%C3%A8s');
  });

  it('cession : 4 actions, sans identifiant d’annonce', () => {
    const e = etapesSuivantes(cession(), t);
    expect(e.map((x) => x.cle)).toEqual(['finance', 'design', 'equip', 'career']);
    expect(e[0]!.href).toBe('/finance?montant=900000&objet=transfer#simulateur');
    expect(e[0]!.cta).toBe('Simuler le financement de ce cabinet');
    expect(query(e[1]!.href).has('annonce')).toBe(false);
    expect(e[2]!.href).toBe('/equip');
  });

  it('cession au prix communiqué sur dossier : ni montant dans le lien, ni allusion au prix dans la phrase', () => {
    const f = par(cession({ price: null })).finance!;
    expect(f.href).toBe('/finance?objet=transfer#simulateur');
    expect(f.raison).not.toMatch(/prix|\d/i);
  });

  it('recherche de cabinet (repreneur) : aucune action', () => {
    expect(etapesSuivantes(cession({ transaction: 'wanted' }), t)).toEqual([]);
  });

  it('aucune donnée personnelle ni identifiant de personne dans les liens', () => {
    for (const e of [...etapesSuivantes(immo(), t), ...etapesSuivantes(cession(), t)]) {
      const keys = [...query(e.href).keys()];
      expect(keys.every((k) => ['montant', 'objet', 'ville', 'surface', 'annonce'].includes(k))).toBe(true);
    }
  });
});

describe('Étapes suivantes : rendu du bloc', () => {
  const html = (c: ContexteImmo | ContexteCession) => renderToStaticMarkup(createElement(EtapesSuivantesVue, { etapes: etapesSuivantes(c, t), t }));

  it('titre, un lien par action, CTA propres à l’intention', () => {
    const h = html(cession());
    expect(h).toContain('Étapes suivantes de votre projet');
    expect(h.match(/<a /g)).toHaveLength(4);
    for (const cta of ['Simuler le financement de ce cabinet', 'Concevoir l’aménagement', 'Équiper le cabinet', 'Recruter l’équipe']) expect(h).toContain(cta);
    expect(h).toContain('href="/finance?montant=900000&amp;objet=transfer#simulateur"');
  });

  it('prix inconnu : le lien de financement rendu ne porte aucun montant', () => {
    const h = html(immo({ price: null }));
    expect(h).toContain('href="/finance?objet=premises#simulateur"');
    expect(h).not.toContain('montant=');
  });

  it('rien n’est rendu sans action', () => {
    expect(html(cession({ transaction: 'wanted' }))).toBe('');
  });
});
