'use client';

import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { etapesUtiles, liensEtape, type ContexteLiens } from '@/lib/cabinet/etapes';
import { ETAPE } from '@/lib/cabinet/textes';
import type { Mark, Step } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { EtatEtape, RepereEtape } from './etat-etape';

/** Parcours conseillé pour ce type de projet, avec les pages utiles déjà réglées sur la ville et les repères saisis. */
export function ParcoursPropose({ contexte, marques }: { contexte: ContexteLiens; marques: Partial<Record<Step, Mark>> }) {
  const { tm } = useDictionary();
  const steps = etapesUtiles(contexte.kind).filter((s) => s !== 'preparation');
  return (
    <ol>
      {steps.map((s, i) => {
        const step = { state: marques[s] ?? ('todo' as const) };
        const [premier, ...autres] = marques[s] ? [] : liensEtape(s, contexte);
        return (
          <li key={s} className="relative flex gap-3 sm:gap-4">
            {i < steps.length - 1 && <span aria-hidden className="absolute bottom-0 left-5 top-12 w-px bg-line-strong" />}
            <RepereEtape step={step} />
            <div className={`min-w-0 grow ${i < steps.length - 1 ? 'pb-5' : ''}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className={`font-display text-[1.0625rem] font-semibold ${marques[s] ? 'text-subtle' : 'text-brand-ink'}`}>{tm(ETAPE[s].nom)}</p>
                {marques[s] && <EtatEtape step={step} />}
              </div>
              {!marques[s] && <p className="text-subtle">{tm(ETAPE[s].aide)}</p>}
              {premier && (
                <ul className="flex flex-wrap gap-x-5">
                  <li><Link href={premier.href} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand hover:underline">{tm(premier.texte)} <ArrowRight size={14} weight="bold" aria-hidden /></Link></li>
                  {autres.map((l) => <li key={l.cle}><Link href={l.href} className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-ink hover:underline">{tm(l.texte)}</Link></li>)}
                </ul>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
