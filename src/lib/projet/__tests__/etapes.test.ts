import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EtapesSuivantesVue } from '@/components/projet/etapes-suivantes';
import { etapesSuivantes, type ContexteCession, type ContexteImmo, type Traduire } from '@/lib/projet/etapes';

/** Traduction de test : texte par défaut du code, variables remplies (comme le dictionnaire vide). */
const t: Traduire = (_k, fallback, vars) => fallback.replace(/\{(\w+)\}/g, (_, v: string) => String(vars?.[v] ?? `{${v}}`));
const nbsp = (s: string) => s.replace(/[\u202f\u00a0]/g, ' ');

const immo = (o: Partial<ContexteImmo> = {}): ContexteImmo => ({
  source: 'immo',
  id: '0b7f6c1e-2d1a-4c3b-9a8e-111111111111',
  transaction: 'sale',
  category: 'bare_premises',
  categoryLabel: 'Local nu',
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

describe('Étapes suivantes : actions selon les données connues', () => {
  it('local nu à vendre : financer (prérempli), aménager, équiper ; pas de recrutement', () => {
    const e = etapesSuivantes(immo(), t);
    expect(e.map((x) => x.cle)).toEqual(['finance', 'design', 'equip']);
    const f = e[0]!;
    expect(f.cta).toBe('Simuler le financement de ce local');
    expect(f.prerempli).toBe(true);
    expect(f.href).toBe('/finance?montant=1200000&objet=premises#simulateur');
    expect(nbsp(f.raison)).toBe('Prix de l’annonce : 1 200 000 MAD');
  });

  it('prix inconnu : lien de financement simple, sans montant ni type de projet', () => {
    const f = par(immo({ price: null })).finance!;
    expect(f.href).toBe('/finance#simulateur');
    expect(f.prerempli).toBe(false);
    expect(f.href).not.toContain('montant');
    expect(f.raison).toContain('Prix non communiqué');
  });

  it('location : le loyer n’est jamais repris comme montant à financer', () => {
    const f = par(immo({ transaction: 'rent', price: 8_000, priceUnit: 'month' })).finance!;
    expect(f.href).toBe('/finance#simulateur');
    expect(f.prerempli).toBe(false);
    expect(nbsp(f.raison)).toContain('Loyer de 8 000 MAD / mois');
  });

  it('prix hors de la plage du simulateur : pas de montant prérempli', () => {
    expect(par(immo({ price: 9_000_000 })).finance!.href).toBe('/finance#simulateur');
    expect(par(immo({ price: 20_000 })).finance!.href).toBe('/finance#simulateur');
  });

  it('aménagement : ville, surface et annonce Immo reprises dans le formulaire de projet', () => {
    const d = par(immo()).design!;
    expect(d.cta).toBe('Concevoir l’aménagement');
    const q = query(d.href);
    expect(d.href.startsWith('/design/projet?')).toBe(true);
    expect(q.get('ville')).toBe('Fès');
    expect(q.get('surface')).toBe('120');
    expect(q.get('annonce')).toBe('0b7f6c1e-2d1a-4c3b-9a8e-111111111111');
    expect(d.raison).toBe('Fès, 120 m²');
  });

  it('surface inconnue : seule la ville est reprise', () => {
    const d = par(immo({ surfaceM2: null })).design!;
    expect(query(d.href).has('surface')).toBe(false);
    expect(d.raison).toBe('Local à Fès');
  });

  it('cabinet déjà équipé : pas d’action « Équiper », action « Recruter » avec la ville', () => {
    const e = par(immo({ category: 'equipped_cabinet', categoryLabel: 'Cabinet déjà équipé' }));
    expect(e.equip).toBeUndefined();
    expect(e.career!.cta).toBe('Recruter l’équipe');
    expect(e.career!.href).toBe('/espace/career/offres/nouvelle?ville=F%C3%A8s');
    expect(e.career!.raison).toBe('Type de bien : Cabinet déjà équipé');
  });

  it('cession : 4 actions justifiées (prix, ville, équipement déclaré, équipe), sans identifiant d’annonce', () => {
    const e = etapesSuivantes(cession({ equipmentSummary: '2 fauteuils, panoramique', staffCount: 3 }), t);
    expect(e.map((x) => x.cle)).toEqual(['finance', 'design', 'equip', 'career']);
    expect(e[0]!.href).toBe('/finance?montant=900000&objet=transfer#simulateur');
    expect(e[0]!.cta).toBe('Simuler le financement de ce cabinet');
    expect(query(e[1]!.href).has('annonce')).toBe(false);
    expect(e[2]!.raison).toBe('Équipement déclaré : 2 fauteuils, panoramique');
    expect(e[2]!.href).toBe('/equip');
    expect(e[3]!.raison).toBe('Équipe actuelle : 3 personnes');
  });

  it('cession sans détail d’équipement ni fauteuils : pas d’action « Équiper »', () => {
    expect(par(cession()).equip).toBeUndefined();
    expect(par(cession({ chairs: 2 })).equip!.raison).toBe('2 fauteuils déclarés');
    expect(par(cession({ chairs: 1 })).equip!.raison).toBe('1 fauteuil déclaré');
  });

  it('cession au prix communiqué sur dossier : financement non prérempli', () => {
    expect(par(cession({ price: null })).finance!.href).toBe('/finance#simulateur');
  });

  it('recherche de cabinet (repreneur) : aucune action', () => {
    expect(etapesSuivantes(cession({ transaction: 'wanted' }), t)).toEqual([]);
  });

  it('aucune donnée personnelle ni identifiant de personne dans les liens', () => {
    for (const e of [...etapesSuivantes(immo(), t), ...etapesSuivantes(cession({ staffCount: 1, chairs: 1 }), t)]) {
      const keys = [...query(e.href).keys()];
      expect(keys.every((k) => ['montant', 'objet', 'ville', 'surface', 'annonce'].includes(k))).toBe(true);
    }
  });
});

describe('Étapes suivantes : rendu du bloc', () => {
  const html = (c: ContexteImmo | ContexteCession) => renderToStaticMarkup(createElement(EtapesSuivantesVue, { etapes: etapesSuivantes(c, t), t }));

  it('titre, un lien par action, CTA propres à l’intention', () => {
    const h = html(cession({ equipmentSummary: 'Fauteuil', staffCount: 2 }));
    expect(h).toContain('Étapes suivantes de votre projet');
    expect(h.match(/<a /g)).toHaveLength(4);
    for (const cta of ['Simuler le financement de ce cabinet', 'Concevoir l’aménagement', 'Équiper le cabinet', 'Recruter l’équipe']) expect(h).toContain(cta);
    expect(h).toContain('href="/finance?montant=900000&amp;objet=transfer#simulateur"');
  });

  it('prix inconnu : le lien de financement rendu ne porte aucun montant', () => {
    const h = html(immo({ price: null }));
    expect(h).toContain('href="/finance#simulateur"');
    expect(h).not.toContain('montant=');
  });

  it('rien n’est rendu sans action', () => {
    expect(html(cession({ transaction: 'wanted' }))).toBe('');
  });
});
