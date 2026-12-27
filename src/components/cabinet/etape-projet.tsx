'use client';

import { CaretDown, Check, Minus } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useId, useRef, useState } from 'react';
import { useGeste, type Geste } from '@/lib/cabinet/api';
import { liensEtape } from '@/lib/cabinet/etapes';
import { ETAPE } from '@/lib/cabinet/textes';
import { modifiable, type Mark, type ProjectDetail, type StepDetail } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { formatDate } from '@/lib/format';
import { DemandesEtape, ElementsEtape } from './contenu-etape';
import { EtatEtape, RepereEtape } from './etat-etape';
import { NoteEtape } from './note-etape';

/**
 * Une étape du parcours. Ouverte d'emblée si quelque chose y bouge ou si c'est la prochaine à faire ; réglée ou écartée,
 * elle reste sur une ligne.
 */
export function EtapeProjet({ project: p, step, suivante, derniere, onCompleter }: { project: ProjectDetail; step: StepDetail; suivante: boolean; derniere: boolean; onCompleter: () => void }) {
  const { t: tf, tm } = useDictionary();
  const [ouverte, setOuverte] = useState(suivante || ['answered', 'waiting', 'active'].includes(step.state));
  const panneau = useId();
  const entete = useRef<HTMLButtonElement>(null);
  const geste = useGeste(p.id);
  const membre = p.role === 'member';
  const ecrit = modifiable(p);
  const e = ETAPE[step.key];
  const nom = tm(e.nom);
  const devis = step.leads.reduce((n, l) => n + (l.quotes?.total ?? 0), 0);
  const resume = [
    step.leads.length && (step.leads.length > 1 ? tf('projet.resume.demandes_n', '{n} demandes', { n: step.leads.length }) : tf('projet.resume.demandes_1', '1 demande')),
    devis && (devis > 1 ? tf('projet.devis.recus_n', '{n} devis reçus', { n: devis }) : tf('projet.devis.recus_1', '1 devis reçu')),
    step.items.length && (step.items.length > 1 ? tf('projet.resume.elements_n', '{n} éléments gardés', { n: step.items.length }) : tf('projet.resume.elements_1', '1 élément gardé')),
    step.dueDate && tf('projet.resume.date', 'prévu le {date}', { date: formatDate(step.dueDate) }),
  ].filter(Boolean).join(' · ');
  // La ligne retirée emporte son bouton : le focus revient au titre de l'étape
  const retirer = ecrit ? (g: Geste) => geste.mutate(g, { onSuccess: () => entete.current?.focus() }) : null;
  const marquer = (mark: Mark) => geste.mutate({ path: `/steps/${step.key}`, method: 'PUT', body: { mark: step.mark === mark ? null : mark } });
  const discrete = step.state === 'done' || step.state === 'skipped' || step.hidden;
  // Une demande est déjà partie : proposer d'en refaire une brouillerait la suite. Un local ou du matériel se cherche encore
  const liens = step.leads.some((l) => !l.closed) && !['local', 'equip'].includes(step.key) ? [] : liensEtape(step.key, p);
  const marque = (mark: Mark, texte: string, Icone: typeof Check) => (
    <button type="button" aria-pressed={step.mark === mark} disabled={geste.isPending} onClick={() => marquer(mark)} className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border-[1.5px] px-4 text-sm font-semibold transition-colors disabled:opacity-60 ${step.mark === mark ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line-strong bg-card text-subtle hover:text-ink'}`}>
      {step.mark === mark && <Icone size={16} weight="bold" aria-hidden />}
      {texte}
    </button>
  );
  const ligne = (
    <>
      <span className="min-w-0 grow">
        <span className={`block font-display text-[1.0625rem] font-semibold leading-tight ${discrete ? 'text-subtle' : 'text-brand-ink'}`}>{nom}</span>
        <EtatEtape step={step} membre={membre} className="mt-0.5 block" />
        {resume && !ouverte && <span className="mt-0.5 block text-sm text-subtle">{resume}</span>}
      </span>
    </>
  );
  return (
    <li id={`etape-${step.key}`} className="relative flex scroll-mt-24 gap-3 sm:gap-4" data-etat={step.state}>
      {!derniere && <span aria-hidden className="absolute bottom-0 left-5 top-12 w-px bg-line-strong" />}
      <RepereEtape step={step} membre={membre} />
      <div className={`min-w-0 grow ${derniere ? '' : 'pb-6'}`}>
        <h3>
          {step.hidden ? (
            <span className="flex min-h-11">{ligne}</span>
          ) : (
            <button ref={entete} type="button" aria-expanded={ouverte} aria-controls={panneau} onClick={() => setOuverte((v) => !v)} className="flex min-h-11 w-full items-start justify-between gap-3 rounded-lg text-left font-sans tracking-normal">
              {ligne}
              <CaretDown size={18} aria-hidden className={`mt-1 shrink-0 text-subtle transition-transform ${ouverte ? 'rotate-180' : ''}`} />
            </button>
          )}
        </h3>
        {!step.hidden && (
          <div id={panneau} hidden={!ouverte} className="mt-3">
            <div className="flex flex-col gap-3">
              {!step.leads.length && !step.items.length && <p className="text-subtle">{tm(e.aide)}</p>}
              {step.leads.length > 0 && <DemandesEtape lecture={membre} leads={step.leads} onRetirer={retirer} occupe={geste.isPending} />}
              {step.items.length > 0 && <ElementsEtape items={step.items} projet={p.id} onRetirer={retirer} occupe={geste.isPending} />}
              {ecrit && step.key === 'preparation' && step.state !== 'done' && (
                <button type="button" onClick={onCompleter} className="min-h-11 self-start text-sm font-semibold text-brand hover:underline">{tf('projet.repere.completer', 'Compléter les repères')}</button>
              )}
              {ecrit && liens.length > 0 && (
                <ul className="flex flex-wrap gap-x-5">
                  {liens.map((l) => <li key={l.cle}><Link href={l.href} className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline-offset-4 hover:underline">{tm(l.texte)}</Link></li>)}
                </ul>
              )}
              {ecrit && (
              <NoteEtape projet={p.id} step={step}>
              {step.key !== 'preparation' && (
                <div role="group" aria-label={tf('projet.marque.groupe', 'Votre avis sur l’étape {etape}', { etape: nom })} className="flex flex-wrap gap-2">
                  {marque('done', tf('projet.marque.done', 'Déjà réglé'), Check)}
                  {marque('skipped', tf('projet.marque.skipped', 'Pas concerné'), Minus)}
                </div>
              )}
              </NoteEtape>
              )}
            </div>
          </div>
        )}
      </div>
    </li>
  );
}
