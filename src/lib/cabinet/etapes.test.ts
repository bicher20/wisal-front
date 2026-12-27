import { describe, expect, it } from 'vitest';
import { etapesAChoisir, etapesUtiles, hrefAction, liensEtape } from './etapes';
import { ACTION, actionDe, ETAT } from './textes';
import { STEPS } from './types';

const PERMIS = ['city', 'ville', 'surface', 'fauteuils', 'budget', 'montant', 'objet', 'projet', 'depuis', 'recherche'];

describe('Étapes du projet de cabinet', () => {
  it('chaque type a ses étapes ; la préparation et l’ouverture ne sont jamais demandées', () => {
    expect(etapesUtiles('creation')).toEqual(STEPS);
    expect(etapesUtiles('equipment')).toEqual(['preparation', 'finance', 'equip']);
    expect(etapesAChoisir('extension')).toEqual(['finance', 'design', 'build', 'equip']);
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
    expect(action('chercher_local', { ville: 'Fès' }, '/transfer?city=F')).toBe(ACTION.chercher_local_reprise);
    expect(action('comparer_devis', { total: 1 })).toBe(ACTION.comparer_devis_un);
    expect(action('comparer_devis', { total: 3 })).toBe(ACTION.comparer_devis);
    expect(action('chercher_local', {})).toBe(ACTION.chercher_local_sans_ville);
    expect(action('cle_future', {}).titre.key).toBe('projet.action.autre');
  });

  it('étape commencée puis close : jamais « aucune demande envoyée » ; en attente ou en chantier : « En cours »', () => {
    const a = { key: 'demander_devis_travaux', vars: {}, href: '/build/devis' };
    expect(actionDe(a, 'todo').raison.fallback).toContain('Aucune entreprise sollicitée');
    expect(actionDe(a, 'active').raison.fallback).toBe('Cette étape est commencée, sans demande en cours.');
    // Demandes closes : l'API le dit elle-même par ces deux clés
    expect(actionDe({ ...a, key: 'relancer_demande' }, 'active').raison.fallback).toBe('La démarche précédente est close.');
    expect(hrefAction('P', { key: 'marquer_etape_reglee', step: 'build', href: '/espace/projets/P' })).toBe('/espace/projets/P#etape-build');
    for (const x of Object.values(ACTION)) expect(x.raison.fallback).not.toContain('sans demande envoyée');
    expect(ETAT.waiting.nom.fallback).toBe('En cours');
  });

  it('prochaine action : le projet suit dans l’adresse, une seule fois ; un autre site n’est pas touché', () => {
    expect(hrefAction('P', { key: 'choisir_equipement', step: 'equip', href: '/equip?projet=P' })).toBe('/equip?projet=P');
    expect(hrefAction('P', { key: 'simuler_financement', step: 'finance', href: '/finance?montant=900000&projet=P' })).toBe('/finance?montant=900000&projet=P#simulateur');
    expect(hrefAction('P', { key: 'completer_projet', step: 'preparation', href: '/x' })).toBe('/espace/projets/P?modifier=1');
    expect(hrefAction('P', { key: 'autre', step: 'equip', href: '//hote.test/x' })).toBe('//hote.test/x');
  });
});
