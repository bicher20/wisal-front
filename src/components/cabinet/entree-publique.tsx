'use client';

import { useMemo } from 'react';
import { ExampleBadge } from '@/components/ui/example-badge';
import { Ambiance } from '@/components/ui/ambiance';
import type { ProjectSummary } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { useMe } from '@/lib/session';
import { AiguillageProjet } from './aiguillage-projet';
import { CarteProjet } from './carte-projet';
import { CreationAvecParcours } from './creation-avec-parcours';

/** /mon-projet : la création sans compte pour un visiteur ; une personne connectée va directement à son projet. */
export function EntreePublique() {
  const { data: me } = useMe();
  return me ? <AiguillageProjet /> : <CreationAvecParcours publique exemple={<Exemple />} />;
}

/** Aperçu d'exemple, tant qu'aucun type n'est choisi. */
function Exemple() {
  const { t: tf } = useDictionary();
  const exemple = useMemo<ProjectSummary>(
    () => ({
      id: 'exemple',
      name: tf('projet.exemple.nom', 'Mon cabinet à Marrakech'),
      kind: 'creation',
      status: 'active',
      city: tf('projet.exemple.ville', 'Marrakech'),
      role: 'owner',
      steps: [{ key: 'preparation', state: 'done' }, { key: 'local', state: 'done' }, { key: 'finance', state: 'waiting' }, { key: 'design', state: 'answered' }, { key: 'formalities', state: 'todo' }, { key: 'build', state: 'todo' }, { key: 'equip', state: 'active' }, { key: 'team', state: 'todo' }, { key: 'opening', state: 'todo' }],
      progress: { done: 2, total: 9 },
      nextAction: { key: 'comparer_devis', step: 'design', href: '/', vars: { total: 2 }, reason: 'comparer_devis' },
      openingDate: null,
      updatedAt: '',
    }),
    [tf],
  );
  return (
    <>
      <div className="relative mb-6 hidden aspect-[16/9] overflow-hidden rounded-[1.75rem] bg-surface-tertiary lg:block"><Ambiance scene="projet" priority sizes="(min-width: 1024px) 400px, 1px" /></div>
      <div className="mb-3 flex items-center gap-2.5">
        <h2 id="apercu-projet" className="text-lg font-bold text-brand-ink">{tf('projet.public.apercu', 'Ce que vous obtenez')}</h2>
        <ExampleBadge show />
      </div>
      <CarteProjet project={exemple} titre="h3" lecture />
      <p className="mt-3 text-sm text-subtle">{tf('projet.public.apercu_aide', 'Les états viennent de vos vraies demandes : rien n’avance sans vous.')}</p>
    </>
  );
}
