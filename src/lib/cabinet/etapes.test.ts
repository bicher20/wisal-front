import { describe, expect, it } from 'vitest';
import { etapesAChoisir, etapesUtiles, hrefAction, liensEtape } from './etapes';
import { ACTION, actionDe, ETAT, etapeDe } from './textes';
import { KINDS, STEPS } from './types';

const PERMIS = ['city', 'ville', 'surface', 'fauteuils', 'budget', 'montant', 'objet', 'projet', 'depuis', 'recherche'];

describe('Étapes du projet de cabinet', () => {
  it('une seule définition : mêmes valeurs dans l’essai de l’API (tests/projet-cabinet-etapes.test.ts)', () => {
    expect(Object.fromEntries(KINDS.map((k) => [k, etapesUtiles(k).join(' ')]))).toEqual({
      creation: 'preparation local finance design formalities build equip team opening',
      takeover: 'preparation local finance formalities design build equip team opening',
      extension: 'preparation finance design formalities build equip opening',
      equipment: 'preparation finance equip formalities',
    });
    expect(etapesAChoisir(etapesUtiles('extension'))).toEqual(['finance', 'design', 'formalities', 'build', 'equip']);
  });

  it('l’API décide ; une étape sans texte ici est laissée de côté, une réponse vide n’efface pas le parcours', () => {
    const modele = { kinds: [{ kind: 'equipment', steps: ['equip', 'etape_future', 'finance'] }, { kind: 'extension', steps: [] }] };
    expect(etapesUtiles('equipment', modele)).toEqual(['equip', 'finance']);
    expect(etapesUtiles('extension', modele)).toEqual(etapesUtiles('extension'));
    expect(etapesUtiles('creation', modele)).toEqual(STEPS);
    expect(etapeDe('etape_future').nom.key).toBe('projet.etape.autre');
  });

  it('liens : repères repris, valeur hors bornes laissée de côté, jamais de nom ni de donnée personnelle', () => {
    const c = { id: 'P', kind: 'takeover' as const, city: 'Fès', surfaceM2: 4, chairs: 2, budgetMad: 900_000 };
    const design = new URL(liensEtape('design', c)[0]!.href, 'http://site.test').searchParams;
    expect(Object.fromEntries(design)).toEqual({ ville: 'Fès', fauteuils: '2', budget: '900000', projet: 'P', depuis: 'projet' });
    expect(liensEtape('local', c)[0]!.href).toBe('/transfer?city=F%C3%A8s&projet=P');
    expect(liensEtape('finance', c)[0]!.href).toBe('/finance?montant=900000&objet=transfer&projet=P&depuis=projet#simulateur');
    for (const s of STEPS) for (const l of liensEtape(s, c)) for (const k of new URL(l.href, 'http://site.test').searchParams.keys()) expect(PERMIS).toContain(k);
  });

  it('prochaine action : phrase selon le nombre et la ville ; clé inconnue : l’étape, rien d’inventé', () => {
    const action = (key: string, vars: Record<string, string | number>, href = '/immo') => actionDe({ key, vars, href });
    expect(action('chercher_local', { ville: 'Fès' }, '/transfer?city=F')).toEqual(ACTION.chercher_local_reprise);
    expect(action('comparer_devis', { total: 1 })).toEqual(ACTION.comparer_devis_un);
    expect(action('comparer_devis', { total: 3 })).toEqual(ACTION.comparer_devis);
    expect(action('chercher_local', {})).toEqual(ACTION.chercher_local_sans_ville);
    expect(action('cle_future', {}).titre.key).toBe('projet.action.autre');
  });

  it('raison : celle que l’API a choisie sur des faits ; inconnue ou absente, la phrase de l’action', () => {
    const a = { key: 'demander_devis_travaux', vars: {}, href: '/build/devis' };
    expect(actionDe(a).raison.fallback).toContain('Aucune entreprise sollicitée');
    expect(actionDe({ ...a, reason: 'commencee' }).raison.fallback).toBe('Cette étape est commencée, sans demande en cours.');
    expect(actionDe({ ...a, reason: 'raison_future' }).raison).toBe(ACTION.demander_devis_travaux!.raison);
    expect(actionDe({ key: 'suivre_demarches', vars: {}, href: '/x', reason: 'demarches_en_validation' }).raison.fallback).toContain('en cours de validation par un professionnel');
    for (const key of ['marquer_etape_reglee', 'suivre_demarches', 'mettre_a_jour_etape', 'debloquer_etape']) expect(hrefAction('P', { key, step: 'build', href: '/espace/projets/P' })).toBe('/espace/projets/P#etape-build');
  });

  it('cinq mots pour un état, et une précision quand les demandes en disent plus', () => {
    expect([...new Set(Object.entries(ETAT).filter(([k]) => k !== 'hidden').map(([, e]) => e.nom.fallback))]).toEqual(['À faire', 'En cours', 'Bloqué', 'Terminé', 'Pas concerné']);
    expect([ETAT.waiting, ETAT.answered, ETAT.realisation].map((e) => e.precision!.fallback)).toEqual(['réponse attendue', 'réponse reçue, à vous de répondre', 'proposition retenue ou commande en route']);
  });

  it('prochaine action : le projet suit dans l’adresse, une seule fois ; un autre site n’est pas touché', () => {
    expect(hrefAction('P', { key: 'choisir_equipement', step: 'equip', href: '/equip?projet=P' })).toBe('/equip?projet=P');
    expect(hrefAction('P', { key: 'simuler_financement', step: 'finance', href: '/finance?montant=900000&projet=P' })).toBe('/finance?montant=900000&projet=P#simulateur');
    expect(hrefAction('P', { key: 'completer_projet', step: 'preparation', href: '/x' })).toBe('/espace/projets/P?modifier=1');
    expect(hrefAction('P', { key: 'autre', step: 'equip', href: '//hote.test/x' })).toBe('//hote.test/x');
  });
});
