'use client';

import { useState, type ReactNode } from 'react';
import type { Brouillon } from '@/lib/cabinet/brouillon';
import { reperesApi } from '@/lib/cabinet/etapes';
import { TYPE } from '@/lib/cabinet/textes';
import { useDictionary } from '@/lib/content/use-dictionary';
import { CreationProjet } from './creation-projet';
import { ParcoursPropose } from './parcours-propose';
import { ResumeMobile } from './resume-mobile';

/**
 * Les questions, et le parcours qui change avec les réponses : à côté sur grand écran, dessous sur téléphone, où un résumé compact reste en
 * haut. La même chose avec ou sans compte. `exemple` : à montrer tant qu'aucun type n'est choisi.
 */
export function CreationAvecParcours({ publique = false, exemple }: { publique?: boolean; exemple?: ReactNode }) {
  const { t: tf, tm } = useDictionary();
  const [b, setB] = useState<Brouillon | null>(null);
  const kind = b?.kind;
  const parcours = b && kind ? { ...b, kind } : null;
  return (
    <div className={`grid items-start gap-10 ${publique ? 'lg:grid-cols-[minmax(0,1fr)_400px]' : 'xl:grid-cols-[minmax(0,1fr)_300px]'}`}>
      {/* `min-w-0` et pas de débordement masqué : le résumé doit pouvoir rester collé en haut */}
      <div className="min-w-0">
        {parcours && <ResumeMobile brouillon={parcours} cible="apercu-projet" className={publique ? 'lg:hidden' : 'xl:hidden'} />}
        <div className={`bg-card p-5 sm:p-8 ${publique ? 'rounded-[1.75rem] shadow-raised' : 'rounded-[var(--radius)] shadow-card'}`}><CreationProjet publique={publique} onBrouillon={setB} /></div>
      </div>
      {(parcours || exemple) && (
        <aside aria-labelledby="apercu-projet" className={publique ? 'lg:sticky lg:top-24' : ''}>
          {parcours ? (
            <>
              <h2 id="apercu-projet" tabIndex={-1} className="scroll-mt-40 text-xl font-bold text-brand-ink outline-none!">{tf('projet.public.parcours', 'Votre parcours')}</h2>
              <p className="mb-5 mt-1 text-sm text-subtle">{tm(TYPE[parcours.kind].nom)}. {tf('projet.public.parcours_aide', 'L’ordre est un conseil : commencez par l’étape que vous voulez.')}</p>
              <ParcoursPropose contexte={{ kind: parcours.kind, ...reperesApi(parcours.reperes) }} marques={parcours.marques} />
            </>
          ) : exemple}
        </aside>
      )}
    </div>
  );
}
