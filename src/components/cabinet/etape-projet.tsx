'use client';

import { CaretDown } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useId, useRef } from 'react';
import { useGeste, type Geste } from '@/lib/cabinet/api';
import { liensEtape } from '@/lib/cabinet/etapes';
import { etapeDe } from '@/lib/cabinet/textes';
import { modifiable, type ProjectDetail, type StepDetail } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { formatDate } from '@/lib/format';
import { ChoixEtat } from './choix-etat';
import { DemandesEtape, ElementsEtape } from './contenu-etape';
import { DemarchesEtape } from './demarches-etape';
import { DocumentsEtape } from './documents-etape';
import { EtatEtape, RepereEtape } from './etat-etape';
import { NoteEtape } from './note-etape';

/** Une étape du parcours : une ligne (nom, état, résumé), et son détail à l'ouverture. La page dit laquelle est ouverte. */
export function EtapeProjet({ project: p, step, ouverte, onBasculer, derniere, onCompleter }: { project: ProjectDetail; step: StepDetail; ouverte: boolean; onBasculer: () => void; derniere: boolean; onCompleter: () => void }) {
  const { t: tf, tm } = useDictionary();
  const panneau = useId();
  const entete = useRef<HTMLButtonElement>(null);
  const geste = useGeste(p.id);
  const membre = p.role === 'member';
  const ecrit = modifiable(p);
  const e = etapeDe(step.key);
  const nom = tm(e.nom);
  const devis = step.leads.reduce((n, l) => n + (l.quotes?.total ?? 0), 0);
  const resume = [
    step.leads.length && (step.leads.length > 1 ? tf('projet.resume.demandes_n', '{n} demandes', { n: step.leads.length }) : tf('projet.resume.demandes_1', '1 demande')),
    devis && (devis > 1 ? tf('projet.devis.recus_n', '{n} devis reçus', { n: devis }) : tf('projet.devis.recus_1', '1 devis reçu')),
    step.items.length && (step.items.length > 1 ? tf('projet.resume.elements_n', '{n} éléments gardés', { n: step.items.length }) : tf('projet.resume.elements_1', '1 élément gardé')),
    step.key === 'finance' && step.requiredDocuments?.some((d) => d.toComplete) && tf('projet.resume.pieces', 'pièces à envoyer'),
    step.dueDate && tf('projet.resume.date', 'prévu le {date}', { date: formatDate(step.dueDate) }),
  ].filter(Boolean).join(' · ');
  // La ligne retirée emporte son bouton : le focus revient au titre de l'étape
  const retirer = ecrit ? (g: Geste) => geste.mutate(g, { onSuccess: () => entete.current?.focus() }) : null;
  const discrete = step.state === 'done' || step.state === 'skipped' || step.hidden;
  // Une demande est déjà partie : proposer d'en refaire une brouillerait la suite. Un local ou du matériel se cherche encore
  const liens = step.leads.some((l) => !l.closed) && !['local', 'equip'].includes(step.key) ? [] : liensEtape(step.key, p);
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
            <button ref={entete} type="button" aria-expanded={ouverte} aria-controls={panneau} onClick={onBasculer} className="flex min-h-11 w-full items-start justify-between gap-3 rounded-lg text-left font-sans tracking-normal">
              {ligne}
              <CaretDown size={18} aria-hidden className={`mt-1 shrink-0 text-subtle transition-transform ${ouverte ? 'rotate-180' : ''}`} />
            </button>
          )}
        </h3>
        {!step.hidden && (
          <div id={panneau} hidden={!ouverte} className="mt-3">
            <div className="flex flex-col gap-3">
              {!step.leads.length && !step.items.length && <p className="text-subtle">{tm(e.aide)}</p>}
              {step.key === 'formalities' && p.formalities && <DemarchesEtape liste={p.formalities} />}
              {step.leads.length > 0 && <DemandesEtape lecture={membre} leads={step.leads} onRetirer={retirer} occupe={geste.isPending} />}
              {step.items.length > 0 && <ElementsEtape items={step.items} projet={p.id} onRetirer={retirer} occupe={geste.isPending} />}
              {!membre && <DocumentsEtape step={step} documents={p.documents} />}
              {ecrit && step.key === 'preparation' && step.state !== 'done' && (
                <button type="button" onClick={onCompleter} className="min-h-11 self-start text-sm font-semibold text-brand hover:underline">{tf('projet.repere.completer', 'Compléter les repères')}</button>
              )}
              {ecrit && liens.length > 0 && (
                <ul className="flex flex-wrap gap-x-5">
                  {liens.map((l) => <li key={l.cle}><Link href={l.href} className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline-offset-4 hover:underline">{tm(l.texte)}</Link></li>)}
                </ul>
              )}
              {ecrit && step.key !== 'preparation' && <ChoixEtat project={p} step={step} />}
              {ecrit && <NoteEtape projet={p.id} step={step} />}
              {!membre && step.updatedAt && <p className="text-sm text-subtle">{tf('projet.etape_modifiee', 'Dernière modification le {date}', { date: formatDate(step.updatedAt) })}</p>}
            </div>
          </div>
        )}
      </div>
    </li>
  );
}
