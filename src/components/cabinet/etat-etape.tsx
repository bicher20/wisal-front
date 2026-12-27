'use client';

import { ETAT } from '@/lib/cabinet/textes';
import type { StepSummary } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';

type Props = { step: Pick<StepSummary, 'state' | 'hidden' | 'inProgress' | 'reply'>; membre?: boolean };
export const etatDe = (s: Props['step'], membre = false) => ETAT[s.hidden ? 'hidden' : membre && s.state === 'answered' ? 'recue' : s.state === 'waiting' && s.inProgress ? 'realisation' : s.state] ?? ETAT.todo;

/** Mot de l'état, puis ce que les demandes en disent de plus ; à côté du repère rond qui porte son icône : jamais la couleur seule. */
export function EtatEtape({ step, membre, className = '' }: Props & { className?: string }) {
  const { tm } = useDictionary();
  const e = etatDe(step, membre);
  // Bloquée, avec une réponse déjà là : les deux se disent
  const precision = step.state === 'blocked' && step.reply ? ETAT.answered.precision : e.precision;
  return (
    <span className={`text-sm font-medium ${e.ton} ${className}`}>{tm(e.nom)}{precision && ` · ${tm(precision)}`}</span>
  );
}

/** Icône de l'état, posée sur la ligne du parcours (décorative pour un lecteur d'écran : le mot est lu). */
export function RepereEtape({ step, membre }: Props) {
  const e = etatDe(step, membre);
  const fond = step.hidden ? 'bg-page' : step.state === 'done' ? 'bg-ok-soft' : step.state === 'blocked' ? 'bg-danger-soft' : step.state === 'answered' && !membre ? 'bg-tone-orange-soft' : ['waiting', 'active', 'answered'].includes(step.state) ? 'bg-brand-soft' : 'bg-page';
  return (
    <span aria-hidden className={`flex size-10 shrink-0 items-center justify-center rounded-full ${fond} ${e.ton}`}>
      <e.icone size={22} weight={e.poids} />
    </span>
  );
}
