'use client';

import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useEtapes } from '@/lib/cabinet/api';
import { liensEtape, type ContexteLiens } from '@/lib/cabinet/etapes';
import { etapeDe } from '@/lib/cabinet/textes';
import type { Kind, Mark, Step } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { EtatEtape, RepereEtape } from './etat-etape';

export type Marques = Partial<Record<Step, Mark>>;
/** Étapes montrées pendant la création, et la première dont rien n'est encore dit : la prochaine. */
export function useApercuParcours(kind: Kind, marques: Marques) {
  const etapes = useEtapes(kind).filter((s) => s !== 'preparation');
  return { etapes, prochaine: etapes.find((s) => !marques[s]) ?? null, terminees: etapes.filter((s) => marques[s] === 'done').length };
}

/**
 * Parcours conseillé pour ce type de projet, avec les pages utiles réglées sur la ville et les repères saisis. Une seule étape est mise en
 * avant ; les autres tiennent sur une ligne, avec leur lien principal.
 */
export function ParcoursPropose({ contexte, marques }: { contexte: ContexteLiens; marques: Marques }) {
  const { t: tf, tm } = useDictionary();
  const { etapes, prochaine } = useApercuParcours(contexte.kind, marques);
  return (
    <ol>
      {etapes.map((s, i) => {
        const marque = marques[s];
        const step = { state: marque === 'in_progress' ? ('active' as const) : (marque ?? ('todo' as const)) };
        const enAvant = s === prochaine;
        const ferme = marque === 'done' || marque === 'skipped';
        const liens = ferme ? [] : liensEtape(s, contexte).slice(0, enAvant ? undefined : 1);
        return (
          <li key={s} className="relative flex gap-3 sm:gap-4">
            {i < etapes.length - 1 && <span aria-hidden className="absolute bottom-0 left-5 top-12 w-px bg-line-strong" />}
            <RepereEtape step={step} />
            <div className={`min-h-14 min-w-0 grow ${i < etapes.length - 1 ? 'pb-4' : ''} ${enAvant ? '' : 'pt-2'} ${enAvant ? 'mb-4 rounded-2xl bg-brand-soft px-4 pt-3' : ''}`}>
              {enAvant && <p className="text-sm font-semibold text-brand">{tf('projet.prochaine_etape', 'Votre prochaine étape')}</p>}
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className={`font-display text-[1.0625rem] font-semibold ${ferme ? 'text-subtle' : 'text-brand-ink'}`}>{tm(etapeDe(s).nom)}</p>
                {marque && <EtatEtape step={step} />}
              </div>
              {enAvant && <p className="text-subtle">{tm(etapeDe(s).aide)}</p>}
              {liens.length > 0 && (
                <ul className="flex flex-wrap gap-x-5">
                  {liens.map((l, n) => (
                    <li key={l.cle}><Link href={l.href} className={`inline-flex min-h-11 items-center gap-1 text-sm font-semibold hover:underline ${enAvant && n === 0 ? 'text-brand' : 'text-brand-ink'}`}>{tm(l.texte)} {enAvant && n === 0 && <ArrowRight size={14} weight="bold" aria-hidden />}</Link></li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
