'use client';

import { CaretRight } from '@phosphor-icons/react/dist/ssr';
import type { UseQueryResult } from '@tanstack/react-query';
import Link from 'next/link';
import { concerne } from '@/lib/cabinet/api';
import { TYPE } from '@/lib/cabinet/textes';
import type { ProjectSummary } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { CarteProjet } from './carte-projet';
import { Frise } from './frise';
import { InvitationProjet } from './invitation-projet';
import { AttenteProjet, ProchaineAction } from './prochaine-action';

/** Projet montré en tête : le mien d'abord, sinon celui que ma structure partage. */
export function projetEnCours(items: ProjectSummary[]) {
  const actifs = items.filter((p) => p.status === 'active');
  return actifs.find((p) => p.role === 'owner') ?? actifs[0];
}

/** En tête de l'aperçu : le projet en cours et sa prochaine action, ou l'invitation à en commencer un. */
export function ApercuProjet({ accountType, query: q }: { accountType: string; query: UseQueryResult<{ items: ProjectSummary[] }> }) {
  const { t: tf, tm } = useDictionary();
  const concerneCompte = concerne(accountType);
  if (q.isPending) return concerneCompte ? <div className="h-72 animate-pulse rounded-[var(--radius)] bg-page" aria-busy /> : null;
  const actifs = q.data?.items.filter((p) => p.status === 'active') ?? [];
  const p = projetEnCours(actifs);
  if (!p) {
    // Liste illisible : on ne propose pas d'en créer un premier, il existe peut-être ; un projet en pause se retrouve dans la liste
    if (!concerneCompte || !q.data || q.data.items.some((x) => x.role === 'owner')) return null;
    return <InvitationProjet />;
  }
  if (p.role === 'member') return <CarteProjet project={p} />;
  return (
    <section aria-labelledby="projet-en-cours">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
        <div>
          <h2 id="projet-en-cours" className="text-xl font-bold text-brand-ink [overflow-wrap:anywhere]">{p.name}</h2>
          <p className="text-sm text-subtle">{[tm(TYPE[p.kind].court), p.city].filter(Boolean).join(' · ')}</p>
        </div>
        <span className="flex flex-wrap gap-x-5">
          {actifs.length > 1 && <Link href="/espace/projets" className="inline-flex min-h-11 items-center text-sm font-semibold text-subtle hover:underline">{tf('projet.apercu.tous', 'Tous mes projets')}</Link>}
          <Link href={`/espace/projets/${p.id}`} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand-ink hover:underline">{tf('projet.ouvrir', 'Ouvrir le projet')} <CaretRight size={14} aria-hidden /></Link>
        </span>
      </div>
      {(p.nextAction || p.waiting) && <div className="mb-5">{p.nextAction ? <ProchaineAction projet={p.id} action={p.nextAction} titre="h3" /> : <AttenteProjet attente={p.waiting!} titre="h3" />}</div>}
      <Frise project={p} />
    </section>
  );
}
