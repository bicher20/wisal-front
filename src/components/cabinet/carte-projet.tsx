'use client';

import { ArrowRight, CaretRight } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { hrefAction } from '@/lib/cabinet/etapes';
import { actionDe, etapeDe, TYPE } from '@/lib/cabinet/textes';
import type { ProjectStatus, ProjectSummary } from '@/lib/cabinet/types';
import { msg } from '@/lib/content/shared';
import { useDictionary } from '@/lib/content/use-dictionary';
import { formatDate } from '@/lib/format';
import { Frise } from './frise';

const STATUT: Record<Exclude<ProjectStatus, 'active'>, ReturnType<typeof msg>> = {
  paused: msg('projet.statut.paused', 'En pause'),
  completed: msg('projet.statut.completed', 'Terminé'),
  archived: msg('projet.statut.archived', 'Archivé'),
};
export function StatutProjet({ status }: { status: ProjectStatus }) {
  const { tm } = useDictionary();
  if (status === 'active') return null;
  return <span className="rounded-full bg-page px-2.5 py-1 text-sm font-semibold text-subtle">{tm(STATUT[status])}</span>;
}

/** Carte d'un projet : nom, ville, étapes d'un coup d'œil, prochaine action. `lecture` : aperçu sans lien (exemple). */
export function CarteProjet({ project: p, titre: Titre = 'h2', lecture = false }: { project: ProjectSummary; titre?: 'h2' | 'h3'; lecture?: boolean }) {
  const { t: tf, tm } = useDictionary();
  const next = p.status === 'active' ? p.nextAction : null;
  const action = next && actionDe(next);
  const href = `/espace/projets/${p.id}`;
  return (
    <article className="flex h-full flex-col gap-4 rounded-[var(--radius)] bg-card p-5 shadow-card sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Titre className="text-lg font-bold leading-snug text-brand-ink [overflow-wrap:anywhere]">{lecture ? p.name : <Link href={href} className="hover:underline">{p.name}</Link>}</Titre>
          <p className="mt-0.5 text-sm text-subtle">{[tm(TYPE[p.kind].court), p.city].filter(Boolean).join(' · ')}</p>
        </div>
        <StatutProjet status={p.status} />
      </div>
      {p.role === 'member' && <p className="-mt-2 text-sm text-subtle">{tf('projet.partage.recu', 'Partagé avec votre structure, en lecture seule.')}</p>}
      <Frise project={p} />
      <div className="mt-auto flex flex-col gap-3 border-t border-line pt-4">
        {next && action && p.role === 'owner' && (
          <p className="text-sm text-subtle">
            {tf('projet.prochaine_etape', 'Votre prochaine étape')}
            <span className="mt-0.5 block font-semibold text-ink">{tm(action.titre, { ...next.vars, etape: tm(etapeDe(next.step).nom) })}</span>
          </p>
        )}
        {!next && p.waiting && (
          <p className="text-sm text-subtle">
            {tf('projet.attente.titre', 'Rien à faire de votre côté pour le moment')}
            {p.waiting.since && <span className="mt-0.5 block font-semibold text-ink">{tf('projet.attente.carte', '{etape} : en attente depuis le {date}', { etape: tm(etapeDe(p.waiting.step).nom), date: formatDate(p.waiting.since) })}</span>}
          </p>
        )}
        {!lecture && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {next && action && p.role === 'owner' && (
              <Link href={hrefAction(p.id, next)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover">
                {tm(action.bouton)} <ArrowRight size={16} weight="bold" aria-hidden />
              </Link>
            )}
            <Link href={href} aria-label={tf('projet.ouvrir_nom', 'Ouvrir le projet {nom}', { nom: p.name })} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand-ink hover:underline">
              {tf('projet.ouvrir', 'Ouvrir le projet')} <CaretRight size={14} aria-hidden />
            </Link>
          </div>
        )}
      </div>
    </article>
  );
}
