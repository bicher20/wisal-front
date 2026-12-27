'use client';

import { useMemo, useState } from 'react';
import { Ambiance } from '@/components/ui/ambiance';
import { ExampleBadge } from '@/components/ui/example-badge';
import type { Brouillon } from '@/lib/cabinet/brouillon';
import { reperesApi } from '@/lib/cabinet/etapes';
import { TYPE } from '@/lib/cabinet/textes';
import type { ProjectSummary } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { CarteProjet } from './carte-projet';
import { CreationProjet } from './creation-projet';
import { ParcoursPropose } from './parcours-propose';

/** /mon-projet : la création sans compte ; à côté, un aperçu d'exemple, puis le vrai parcours dès qu'un type est choisi. */
export function EntreePublique() {
  const { t: tf, tm } = useDictionary();
  const [b, setB] = useState<Brouillon | null>(null);
  const kind = b?.kind;
  const exemple = useMemo<ProjectSummary>(
    () => ({
      id: 'exemple',
      name: tf('projet.exemple.nom', 'Mon cabinet à Marrakech'),
      kind: 'creation',
      status: 'active',
      city: tf('projet.exemple.ville', 'Marrakech'),
      role: 'owner',
      steps: [{ key: 'preparation', state: 'done' }, { key: 'local', state: 'done' }, { key: 'finance', state: 'waiting' }, { key: 'design', state: 'answered' }, { key: 'build', state: 'todo' }, { key: 'equip', state: 'active' }, { key: 'team', state: 'todo' }, { key: 'opening', state: 'todo' }],
      progress: { done: 2, total: 8 },
      nextAction: { key: 'comparer_devis', step: 'design', href: '/', vars: { total: 2 } },
      openingDate: null,
      updatedAt: '',
    }),
    [tf],
  );
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="rounded-[1.75rem] bg-card p-5 shadow-raised sm:p-8"><CreationProjet publique onBrouillon={setB} /></div>
      <aside aria-labelledby="apercu-projet" className="lg:sticky lg:top-24">
        {kind ? (
          <>
            <h2 id="apercu-projet" className="text-xl font-bold text-brand-ink">{tf('projet.public.parcours', 'Votre parcours')}</h2>
            <p className="mb-5 mt-1 text-sm text-subtle">{tm(TYPE[kind].nom)}. {tf('projet.public.parcours_aide', 'L’ordre est un conseil : commencez par l’étape que vous voulez.')}</p>
            <ParcoursPropose contexte={{ kind, ...reperesApi(b.reperes) }} marques={b.marques} />
          </>
        ) : (
          <>
            <div className="relative mb-6 hidden aspect-[16/9] overflow-hidden rounded-[1.75rem] bg-surface-tertiary lg:block"><Ambiance scene="projet" priority sizes="(min-width: 1024px) 400px, 1px" /></div>
            <div className="mb-3 flex items-center gap-2.5">
              <h2 id="apercu-projet" className="text-lg font-bold text-brand-ink">{tf('projet.public.apercu', 'Ce que vous obtenez')}</h2>
              <ExampleBadge show />
            </div>
            <CarteProjet project={exemple} titre="h3" lecture />
            <p className="mt-3 text-sm text-subtle">{tf('projet.public.apercu_aide', 'Les états viennent de vos vraies demandes : rien n’avance sans vous.')}</p>
          </>
        )}
      </aside>
    </div>
  );
}
