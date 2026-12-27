'use client';

import { ETAPE } from '@/lib/cabinet/textes';
import type { ProjectSummary, StepState } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { etatDe } from './etat-etape';

const BARRE: Record<StepState, string> = { done: 'bg-brand', answered: 'bg-tone-orange', waiting: 'bg-teal/60', active: 'bg-teal/35', todo: 'bg-default', skipped: '' };

/**
 * Étapes d'un coup d'œil : une barre par étape utile (décor), puis la même chose en mots. Les étapes qui bougent sont
 * nommées ; celles qui restent à faire sont comptées.
 */
export function Frise({ project }: { project: Pick<ProjectSummary, 'steps' | 'progress' | 'role'> }) {
  const { t: tf, tm } = useDictionary();
  const utiles = project.steps.filter((s) => s.state !== 'skipped');
  const enMouvement = (['answered', 'waiting', 'active'] as const).map((state) => ({ state, steps: utiles.filter((s) => s.state === state) })).filter((g) => g.steps.length);
  const { done, total } = project.progress;
  return (
    <div>
      <div aria-hidden className="flex gap-1">
        {utiles.map((s) => <span key={s.key} className={`h-1.5 flex-1 rounded-full ${s.hidden ? BARRE.todo : s.state === 'answered' && project.role === 'member' ? BARRE.waiting : BARRE[s.state]}`} />)}
      </div>
      <p className="mt-2 text-sm text-subtle">
        {done > 1 ? tf('projet.avancement_n', '{done} étapes réglées sur {total}', { done, total }) : tf('projet.avancement_1', '{done} étape réglée sur {total}', { done, total })}
      </p>
      {enMouvement.length > 0 && (
        <ul className="mt-1.5 flex flex-col gap-1">
          {enMouvement.map(({ state, steps }) => {
            const e = etatDe({ state }, project.role === 'member');
            return (
              <li key={state} className="flex items-start gap-1.5 text-sm text-ink">
                <e.icone size={18} weight={e.poids} aria-hidden className={`mt-px shrink-0 ${e.ton}`} />
                <span><span className={`font-semibold ${e.ton}`}>{tm(e.nom)}</span> : {steps.map((s) => tm(ETAPE[s.key].nom)).join(', ')}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
