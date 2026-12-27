'use client';

import { ArrowRight, Check } from '@phosphor-icons/react/dist/ssr';
import { useId } from 'react';
import { IconeDemarches } from '@/components/ui/icone-demarches';
import { RubricIcon } from '@/components/ui/rubric-icon';
import { useEtapes } from '@/lib/cabinet/api';
import { etapesAChoisir } from '@/lib/cabinet/etapes';
import { ETAT, etapeDe, TYPE } from '@/lib/cabinet/textes';
import { KINDS, type Kind, type Mark, type Step } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { onRadioKeys, radioTab } from '@/lib/radio-keys';

/** Écran 1 : un choix suffit pour passer à la suite. Rien n'est coché d'avance. */
export function ChoixType({ value, onChoisir }: { value: Kind | null; onChoisir: (k: Kind) => void }) {
  const { tm } = useDictionary();
  return (
    <ul className="flex flex-col gap-2.5">
      {KINDS.map((k) => {
        const on = value === k;
        return (
          <li key={k}>
            <button type="button" aria-current={on || undefined} onClick={() => onChoisir(k)} className={`group flex min-h-[4.5rem] w-full items-center justify-between gap-3 rounded-2xl border-[1.5px] px-4 py-3 text-left transition-colors sm:px-5 ${on ? 'border-brand bg-brand-soft' : 'border-line-strong bg-card hover:border-brand'}`}>
              <span>
                <span className="block font-semibold text-brand-ink">{tm(TYPE[k].nom)}</span>
                <span className="block text-sm text-subtle">{tm(TYPE[k].aide)}</span>
              </span>
              {on ? <Check size={20} weight="bold" aria-hidden className="shrink-0 text-brand" /> : <ArrowRight size={20} aria-hidden className="shrink-0 text-subtle-2 group-hover:text-brand" />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Quatre réponses suffisent pour commencer ; « Bloqué » se dit ensuite, sur la page du projet, avec sa raison. */
const REPONSES = [['todo', ETAT.todo], ['in_progress', ETAT.active], ['done', ETAT.done], ['skipped', ETAT.skipped]] as const;

/** Écran 3 : où en est chaque étape. « À faire » est l'état normal d'une étape, pas une réponse enregistrée. */
export function ChoixEtapes({ kind, marques, onChange }: { kind: Kind; marques: Partial<Record<Step, Mark>>; onChange: (m: Partial<Record<Step, Mark>>) => void }) {
  const etapes = etapesAChoisir(useEtapes(kind));
  return (
    <ul className="@container divide-y divide-line border-y border-line">
      {etapes.map((s) => (
        <LigneEtape
          key={s}
          step={s}
          value={marques[s] ?? 'todo'}
          onChange={(v) => {
            const suite = { ...marques };
            if (v === 'todo') delete suite[s];
            else suite[s] = v;
            onChange(suite);
          }}
        />
      ))}
    </ul>
  );
}

function LigneEtape({ step, value, onChange }: { step: Step; value: Mark | 'todo'; onChange: (v: Mark | 'todo') => void }) {
  const { tm } = useDictionary();
  const id = useId();
  const e = etapeDe(step);
  return (
    <li className="flex flex-col gap-2.5 py-3.5 @2xl:flex-row @2xl:items-center @2xl:justify-between">
      <span className="flex items-center gap-3">
        {step === 'formalities' ? <IconeDemarches /> : e.rubrique && <RubricIcon rubric={e.rubrique} size="sm" />}
        <span id={id} className="font-semibold text-brand-ink">{tm(e.nom)}</span>
      </span>
      <div role="radiogroup" aria-labelledby={id} onKeyDown={onRadioKeys} className="grid grid-cols-[1fr_1fr_1fr_1.25fr] gap-0.5 rounded-full bg-page p-1 @2xl:w-[26rem] @2xl:shrink-0">
        {REPONSES.map(([v, etat], i) => (
          <button key={v} type="button" role="radio" aria-checked={value === v} tabIndex={radioTab(value === v, i, true)} onClick={() => onChange(v)} className={`min-h-11 rounded-full px-0.5 text-sm font-semibold leading-tight ${value === v ? 'bg-card text-brand-ink shadow-card' : 'text-subtle hover:text-ink'}`}>
            {tm(etat.nom)}
          </button>
        ))}
      </div>
    </li>
  );
}
