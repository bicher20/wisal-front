'use client';

import { ArrowSquareOut } from '@phosphor-icons/react/dist/ssr';
import type { Demarche } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { formatDate } from '@/lib/format';

/**
 * Étape « Démarches et autorisations ». La liste vient de l'admin et n'apparaît qu'une fois validée et publiée ; d'ici là, l'écran dit
 * honnêtement qu'elle n'est pas prête, et l'étape se suit quand même (état, date, note).
 */
export function DemarchesEtape({ liste }: { liste: { published: boolean; items: Demarche[] } }) {
  const { t: tf } = useDictionary();
  if (!liste.published)
    return <p className="rounded-xl bg-page p-3 text-ink">{tf('projet.demarches.en_validation', 'La liste des démarches n’est pas encore publiée : un professionnel doit d’abord la relire. En attendant, renseignez-vous auprès des organismes compétents. Vous pouvez déjà suivre cette étape ici : état, date et note.')}</p>;
  if (!liste.items.length) return <p className="rounded-xl bg-page p-3 text-ink">{tf('projet.demarches.aucune', 'Notre liste ne contient rien pour votre type de projet. Vérifiez auprès des organismes compétents.')}</p>;
  return (
    <div>
      <p className="text-subtle">{tf('projet.demarches.intro', 'À vérifier selon votre situation, auprès de l’organisme indiqué.')}</p>
      <ul className="mt-2 divide-y divide-line border-y border-line">
        {liste.items.map((d) => (
          <li key={`${d.title}-${d.url}`} className="py-3">
            <p className="font-semibold text-ink">{d.title}</p>
            {d.description && <p className="mt-0.5 text-subtle">{d.description}</p>}
            <a href={d.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-brand underline-offset-4 hover:underline">
              {d.authority} <ArrowSquareOut size={16} aria-hidden /><span className="sr-only"> {tf('projet.demarches.nouvel_onglet', '(nouvel onglet)')}</span>
            </a>
            <p className="text-sm text-subtle">{tf('projet.demarches.verifie', 'Vérifié le {date}', { date: formatDate(d.verifiedAt) })}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
