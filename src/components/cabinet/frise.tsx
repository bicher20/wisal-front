'use client';

import { etapeDe } from '@/lib/cabinet/textes';
import type { ProjectSummary, StepState } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { EtatEtape, etatDe } from './etat-etape';

const BARRE: Record<StepState, string> = { done: 'bg-brand', answered: 'bg-tone-orange', blocked: 'bg-danger', waiting: 'bg-teal/60', active: 'bg-teal/35', todo: 'bg-default', skipped: '' };

/** Barre par étape utile (décor), et le compte en mots. */
export function Avancement({ project }: { project: Pick<ProjectSummary, 'steps' | 'progress' | 'role'> }) {
  const { t: tf } = useDictionary();
  const utiles = project.steps.filter((s) => s.state !== 'skipped');
  const { done, total } = project.progress;
  return (
    <div>
      <div aria-hidden className="flex gap-1">
        {utiles.map((s) => <span key={s.key} className={`h-1.5 flex-1 rounded-full ${s.hidden ? BARRE.todo : s.state === 'answered' && project.role === 'member' ? BARRE.waiting : (BARRE[s.state] ?? BARRE.todo)}`} />)}
      </div>
      <p className="mt-2 text-sm text-subtle">
        {done > 1 ? tf('projet.avancement_n', '{done} étapes terminées sur {total}', { done, total }) : tf('projet.avancement_1', '{done} étape terminée sur {total}', { done, total })}
      </p>
    </div>
  );
}

/** Étapes d'un coup d'œil : l'avancement, puis les étapes qui bougent, nommées par état ; celles qui restent à faire sont seulement comptées. */
export function Frise({ project }: { project: Pick<ProjectSummary, 'steps' | 'progress' | 'role'> }) {
  const { tm } = useDictionary();
  const membre = project.role === 'member';
  // Un groupe par texte affiché : « réponse attendue » et « commande en route » ne se mélangent pas
  const groupes = (['answered', 'blocked', 'waiting', 'active'] as const).flatMap((state) => {
    const ici = project.steps.filter((s) => s.state === state && !s.hidden);
    return [ici.filter((s) => !s.inProgress && !s.reply), ici.filter((s) => s.inProgress || s.reply)].filter((g) => g.length);
  });
  return (
    <div>
      <Avancement project={project} />
      {groupes.length > 0 && (
        <ul className="mt-1.5 flex flex-col gap-1">
          {groupes.map((steps) => {
            const e = etatDe(steps[0]!, membre);
            return (
              <li key={steps[0]!.key} className="flex items-start gap-1.5 text-sm text-ink">
                <e.icone size={18} weight={e.poids} aria-hidden className={`mt-px shrink-0 ${e.ton}`} />
                <span><EtatEtape step={steps[0]!} membre={membre} className="font-semibold" /> : {steps.map((s) => tm(etapeDe(s.key).nom)).join(', ')}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
