// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { formLeft, installClickTracking, onApiSuccess, trackVideo } from '../auto';
import { configureStats, resetStats } from '../tracker';

let sent: { n: string; d: Record<string, unknown> }[] = [];
let stop: () => void;
beforeEach(() => {
  sent = [];
  window.history.replaceState(null, '', '/design/projet');
  configureStats(
    { enabled: true, pageviews: true, webVitals: false, webVitalsSamplePct: 0, respectDoNotTrack: true, excludeExamples: true, events: ['contact', 'etape_suivante', 'formulaire_commence', 'formulaire_abandonne', 'video_lue'] },
    'https://api.test',
    (_url, body) => sent.push(JSON.parse(body) as (typeof sent)[number]),
  );
  stop = installClickTracking();
  document.body.innerHTML = '<a href="#s" data-etape="finance"><b id="lien">Financer</b></a><a href="tel:+212600000000" id="tel">Appeler</a><form data-stats-form="amenagement" data-stats-etape="1"><input id="nom"></form><form><input id="autre"></form>';
});
afterEach(() => {
  formLeft();
  stop();
  resetStats();
});
const el = (id: string) => document.getElementById(id)!;
const type = (id: string, value: string) => {
  (el(id) as HTMLInputElement).value = value;
  el(id).dispatchEvent(new Event('input', { bubbles: true }));
};
const events = () => sent.map((s) => [s.n, s.d]);

describe('mesure des parcours (27/12/2026)', () => {
  it('formulaire commencé une fois, abandonné en quittant la page, avec l’étape et jamais la saisie', () => {
    type('autre', 'non suivi');
    type('nom', 'Salma Essai');
    type('nom', 'Salma Essai 2');
    document.querySelector<HTMLElement>('[data-stats-form]')!.dataset.statsEtape = '3';
    type('nom', 'Salma');
    formLeft();
    formLeft();
    expect(events()).toEqual([
      ['formulaire_commence', { rubrique: 'design', formulaire: 'amenagement' }],
      ['formulaire_abandonne', { rubrique: 'design', formulaire: 'amenagement', etape: 3 }],
    ]);
    expect(JSON.stringify(sent)).not.toContain('Salma');
  });

  it('formulaire envoyé : un contact, pas d’abandon', () => {
    type('nom', 'x');
    onApiSuccess('POST', '/api/projects', {}, {});
    formLeft();
    expect(sent.map((s) => s.n)).toEqual(['formulaire_commence', 'contact']);
  });

  it('étape suivante et vidéo', () => {
    el('lien').click();
    trackVideo('youtube');
    expect(events()).toEqual([
      ['etape_suivante', { rubrique: 'design', vers: 'finance' }],
      ['video_lue', { rubrique: 'design', source: 'youtube' }],
    ]);
  });

  it('numéro affiché puis appelé : un seul contact ; page suivante : un nouveau', () => {
    window.history.replaceState(null, '', '/immo/annonce/local');
    onApiSuccess('GET', '/api/immo/listings/abc/phone', undefined, {});
    el('tel').click();
    el('tel').click();
    expect(sent.map((s) => s.d.canal)).toEqual(['telephone']);
    formLeft();
    el('tel').click();
    expect(sent).toHaveLength(2);
  });

  it('demande d’équipement comptée comme contact', () => {
    window.history.replaceState(null, '', '/equip/fauteuil');
    onApiSuccess('POST', '/api/equip/requests', {}, {});
    expect(events()).toEqual([['contact', { rubrique: 'equip', canal: 'formulaire', fiche: '/equip/fauteuil' }]]);
  });
});
