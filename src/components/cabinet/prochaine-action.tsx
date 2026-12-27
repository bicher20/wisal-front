'use client';

import { ArrowRight, Hourglass } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { hrefAction, surPlace } from '@/lib/cabinet/etapes';
import { actionDe, etapeDe } from '@/lib/cabinet/textes';
import type { NextAction, Step, Waiting } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { formatDate } from '@/lib/format';

const BLOC = 'flex flex-col gap-5 rounded-[var(--radius)] p-5 sm:p-7';
const BOUTON = 'inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-full px-6 font-semibold sm:w-auto';

type Props = {
  projet: string;
  action: NextAction;
  /** Se font ici, sans quitter la page : compléter les repères, ouvrir une étape. */
  onCompleter?: () => void;
  onEtape?: (s: Step) => void;
  /** Les actions d'après, en une ligne. */
  ensuite?: NextAction[];
  titre?: 'h2' | 'h3';
};

/**
 * « Votre prochaine étape » : la seule action mise en avant, sa raison (un fait, avec sa date) et ce qu'il faut préparer quand un module le
 * demande vraiment. L'API choisit l'action et la raison ; aucune durée n'est annoncée, aucune source ne la donne.
 */
export function ProchaineAction({ projet, action, onCompleter, onEtape, ensuite = [], titre: Titre = 'h2' }: Props) {
  const { t: tf, tm } = useDictionary();
  const varsDe = (x: NextAction) => ({ ...x.vars, etape: tm(etapeDe(x.step).nom) });
  const vars = varsDe(action);
  const a = actionDe(action);
  const vers = (x: NextAction, className: string, contenu: ReactNode) => {
    const ici = x.key === 'completer_projet' ? onCompleter : surPlace(x) && onEtape ? () => onEtape(x.step) : undefined;
    return ici ? <button type="button" onClick={ici} className={className}>{contenu}</button> : <Link href={hrefAction(projet, x)} className={className}>{contenu}</Link>;
  };
  return (
    <section aria-labelledby="prochaine-action" className={`${BLOC} bg-navy text-white`}>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-navy-soft">{tf('projet.prochaine_etape', 'Votre prochaine étape')} · {vars.etape}</p>
          <Titre id="prochaine-action" className="mt-1 text-xl font-bold leading-snug text-white sm:text-2xl">{tm(a.titre, vars)}</Titre>
          <p className="mt-1.5 text-navy-soft">{tm(a.raison, vars)}{action.since && ` ${tf('projet.prochaine_etape_depuis', 'Depuis le {date}.', { date: formatDate(action.since) })}`}</p>
        </div>
        {vers(action, `${BOUTON} bg-white text-brand-ink hover:bg-brand-soft focus-visible:outline-white`, <>{tm(a.bouton, vars)} <ArrowRight size={18} weight="bold" aria-hidden /></>)}
      </div>
      {!!action.prepare?.length && (
        <div className="border-t border-navy-raised pt-4">
          <p className="font-semibold">{tf('projet.a_preparer', 'À préparer')}</p>
          <ul className="mt-1.5 grid list-disc gap-x-8 gap-y-1 ps-5 text-navy-soft sm:grid-cols-2">{action.prepare.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      )}
      {ensuite.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-4 border-t border-navy-raised pt-2 text-sm text-navy-soft">
          {tf('projet.ensuite', 'Ensuite :')}
          {ensuite.map((x) => <span key={`${x.key}-${x.step}-${x.href}`}>{vers(x, 'inline-flex min-h-11 items-center text-left font-semibold text-white underline-offset-4 hover:underline focus-visible:outline-white', tm(actionDe(x).titre, varsDe(x)))}</span>)}
        </p>
      )}
    </section>
  );
}

/** Rien à faire pour l'instant : ce qui est attendu et depuis quand, sans délai annoncé. */
export function AttenteProjet({ attente: w, titre: Titre = 'h2' }: { attente: Waiting; titre?: 'h2' | 'h3' }) {
  const { t: tf, tm } = useDictionary();
  const vars = { etape: tm(etapeDe(w.step).nom), date: w.since ? formatDate(w.since) : '' };
  return (
    <section aria-labelledby="attente-projet" className={`${BLOC} bg-brand-soft sm:flex-row sm:items-center sm:justify-between`}>
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-brand-ink"><Hourglass size={18} aria-hidden /> {vars.etape}</p>
        <Titre id="attente-projet" className="mt-1 text-xl font-bold leading-snug text-brand-ink">{tf('projet.attente.titre', 'Rien à faire de votre côté pour le moment')}</Titre>
        <p className="mt-1.5 text-ink">
          {w.key === 'realisation' ? tf('projet.attente.realisation', 'Une proposition retenue ou une commande suit son cours.') : tf('projet.attente.reponse', 'Votre demande attend une réponse.')}
          {w.since && ` ${tf('projet.attente.depuis', 'Elle date du {date}.', vars)}`}
          {w.total > 1 && ` ${tf('projet.attente.total', 'Démarches en cours : {n}.', { n: w.total })}`}
        </p>
      </div>
      <Link href={w.href} className={`${BOUTON} border-[1.5px] border-line-strong bg-card text-brand-ink hover:border-brand`}>{tf('projet.attente.voir', 'Voir où elle en est')} <ArrowRight size={18} weight="bold" aria-hidden /></Link>
    </section>
  );
}
