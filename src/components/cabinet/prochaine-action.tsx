'use client';

import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { hrefAction } from '@/lib/cabinet/etapes';
import { actionDe, ETAPE } from '@/lib/cabinet/textes';
import type { NextAction, StepSummary } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';

/** La seule action mise en avant du projet, avec la donnée réelle qui la justifie. `onCompleter` : se fait ici, sans quitter la page. */
export function ProchaineAction({ projet, action, steps, onCompleter, titre: Titre = 'h2' }: { projet: string; action: NextAction; steps: StepSummary[]; onCompleter?: () => void; titre?: 'h2' | 'h3' }) {
  const { t: tf, tm } = useDictionary();
  const a = actionDe(action, steps.find((s) => s.key === action.step)?.state);
  const vars = { ...action.vars, etape: tm(ETAPE[action.step].nom) };
  const style = 'inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 font-semibold text-brand-ink hover:bg-brand-soft focus-visible:outline-white sm:w-auto';
  const contenu = <>{tm(a.bouton, vars)} <ArrowRight size={18} weight="bold" aria-hidden /></>;
  return (
    <section aria-labelledby="prochaine-action" className="flex flex-col gap-5 rounded-[var(--radius)] bg-navy p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-7">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-navy-soft">{tf('projet.prochaine_action', 'Prochaine action')} · {vars.etape}</p>
        <Titre id="prochaine-action" className="mt-1 text-xl font-bold leading-snug text-white sm:text-2xl">{tm(a.titre, vars)}</Titre>
        <p className="mt-1.5 text-navy-soft">{tm(a.raison, vars)}</p>
      </div>
      {action.key === 'completer_projet' && onCompleter ? (
        <button type="button" onClick={onCompleter} className={style}>{contenu}</button>
      ) : (
        <Link href={hrefAction(projet, action)} className={style}>{contenu}</Link>
      )}
    </section>
  );
}
