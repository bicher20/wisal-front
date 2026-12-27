'use client';

import { Button, Input, TextField } from '@heroui/react';
import { PencilSimple } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { FieldError } from '@/components/forms/field-error';
import { Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { useGeste } from '@/lib/cabinet/api';
import { ETAT, etapeDe, MOTIF } from '@/lib/cabinet/textes';
import { BLOCK_MOTIVES, type BlockMotive, type Mark, type ProjectDetail, type StepDetail } from '@/lib/cabinet/types';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { useDictionary } from '@/lib/content/use-dictionary';

type Choix = 'todo' | 'active' | 'blocked' | 'done' | 'skipped';
const choixDe = (s: StepDetail): Choix => (s.state === 'waiting' || s.state === 'answered' ? 'active' : s.state);

/**
 * Où en est l'étape, dit par la personne en un geste. Une démarche existe déjà (demande, élément gardé) : « À faire » serait faux, il
 * disparaît, et « En cours » laisse parler les demandes. « Bloqué » demande d'abord la raison, facultative.
 */
export function ChoixEtat({ project: p, step }: { project: ProjectDetail; step: StepDetail }) {
  const { t: tf, tm } = useDictionary();
  const geste = useGeste(p.id);
  const [raison, setRaison] = useState(false);
  const groupe = useRef<HTMLDivElement>(null);
  const commencee = step.leads.length > 0 || step.items.length > 0;
  const actuel = choixDe(step);
  const nom = tm(etapeDe(step.key).nom);
  const fermer = () => {
    setRaison(false);
    requestAnimationFrame(() => groupe.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus());
  };
  const choisir = (c: Choix) => {
    if (c === 'blocked') return setRaison(true);
    setRaison(false);
    if (c === actuel && !step.outdated) return;
    const mark: Mark | null = c === 'todo' || (c === 'active' && commencee) ? null : c === 'active' ? 'in_progress' : c;
    geste.mutate({ path: `/steps/${step.key}`, method: 'PUT', body: { mark } });
  };
  return (
    <div className="flex flex-col gap-3">
      <div ref={groupe} role="group" aria-label={tf('projet.choix.groupe', 'Où en est l’étape {etape} ?', { etape: nom })} className="flex flex-wrap gap-2">
        {(['todo', 'active', 'blocked', 'done', 'skipped'] as const).filter((c) => c !== 'todo' || !commencee).map((c) => {
          const e = ETAT[c];
          const pris = actuel === c;
          return (
            <button key={c} type="button" aria-pressed={pris} aria-expanded={c === 'blocked' ? raison : undefined} disabled={geste.isPending} onClick={() => choisir(c)} className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border-[1.5px] px-3.5 text-sm font-semibold transition-colors disabled:opacity-60 ${pris ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line-strong bg-card text-subtle hover:text-ink'}`}>
              {pris && <e.icone size={16} weight={e.poids} aria-hidden className={e.ton} />}
              {tm(e.nom)}
            </button>
          );
        })}
      </div>
      {raison ? (
        <Raison project={p} step={step} onFini={fermer} />
      ) : step.state === 'blocked' && (
        <div className="rounded-2xl bg-danger-soft p-4 text-ink">
          <p className="font-semibold">{step.blockMotive ? tm(MOTIF[step.blockMotive] ?? MOTIF.other) : tf('projet.blocage.sans_raison', 'Aucune raison indiquée')}</p>
          {step.blockReason && <p className="mt-1 [overflow-wrap:anywhere]">{step.blockReason}</p>}
          <Visibilite project={p} />
          <div className="mt-1 flex flex-wrap gap-x-5">
            <button type="button" onClick={() => setRaison(true)} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-ink hover:underline"><PencilSimple size={18} aria-hidden /> {step.blockMotive || step.blockReason ? tf('projet.blocage.modifier', 'Modifier la raison') : tf('projet.blocage.ajouter', 'Ajouter une raison')}</button>
            <Link href="/espace/messages" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-ink hover:underline">{tf('projet.blocage.aide', 'Demander de l’aide à l’équipe Wisal')}</Link>
          </div>
        </div>
      )}
    </div>
  );
}

/** Qui lit la raison : dit avant de l'écrire, et vrai (l'API applique la même règle au CRM). */
function Visibilite({ project: p }: { project: ProjectDetail }) {
  const { t: tf } = useDictionary();
  return (
    <p className="mt-1.5 text-sm text-subtle">
      {p.teamSees ? tf('projet.blocage.vue', 'L’équipe Wisal voit cette raison, car une demande est liée à ce projet.') : tf('projet.blocage.non_vue', 'L’équipe Wisal ne voit pas cette raison. Elle la verra si une demande est liée à ce projet.')}
      {p.sharedWith && ` ${tf('projet.blocage.structure', 'Votre structure ne la voit pas.')}`}
    </p>
  );
}

function Raison({ project: p, step, onFini }: { project: ProjectDetail; step: StepDetail; onFini: () => void }) {
  const { t: tf, tm } = useDictionary();
  const [motif, setMotif] = useState<BlockMotive | null>(step.blockMotive ?? null);
  const [texte, setTexte] = useState(step.blockReason ?? '');
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const geste = useGeste(p.id, { silencieux: true });
  const zone = useRef<HTMLDivElement>(null);
  useEffect(() => {
    zone.current?.querySelector('button')?.focus();
  }, []);
  return (
    <div ref={zone}>
      <Form
        saisie={{ nom: 'projet-blocage', pour: `${p.id}/${step.key}` }}
        validationErrors={erreurs}
        className="flex flex-col gap-4 rounded-2xl bg-page p-4"
        onSubmit={(e) => {
          e.preventDefault();
          geste.mutate({ path: `/steps/${step.key}`, method: 'PUT', body: { mark: 'blocked', blockMotive: motif, blockReason: texte.trim() || null } }, { onSuccess: onFini, onError: (err) => setErreurs(fieldErrors(err)) });
        }}
      >
        <div role="group" aria-labelledby={`motif-${step.key}`}>
          <p id={`motif-${step.key}`} className="font-semibold text-brand-ink">{tf('projet.blocage.question', 'Qu’est-ce qui vous bloque ?')} <span className="font-normal text-subtle">{tf('projet.blocage.facultatif', '(facultatif)')}</span></p>
          <div className="mt-2 flex flex-wrap gap-2">
            {BLOCK_MOTIVES.map((m) => (
              <button key={m} type="button" aria-pressed={motif === m} onClick={() => setMotif(motif === m ? null : m)} className={`min-h-11 rounded-full border-[1.5px] px-3.5 text-sm font-semibold ${motif === m ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line-strong bg-card text-subtle hover:text-ink'}`}>{tm(MOTIF[m])}</button>
            ))}
          </div>
        </div>
        <TextField name="blockReason" value={texte} onChange={setTexte} maxLength={200}>
          <Label optional>{tf('projet.blocage.texte', 'Précision')}</Label>
          <Input autoComplete="off" />
          <FieldError />
        </TextField>
        <Visibilite project={p} />
        {geste.error && !Object.keys(erreurs).length && <p role="alert" className="text-sm text-danger">{errorMessage(geste.error)}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" isPending={geste.isPending} className="h-11 bg-brand px-5 font-semibold text-white">{tf('projet.blocage.enregistrer', 'Marquer comme bloqué')}</Button>
          <Button variant="ghost" className="h-11" isDisabled={geste.isPending} onPress={onFini}>{tf('projet.annuler', 'Annuler')}</Button>
        </div>
      </Form>
    </div>
  );
}
