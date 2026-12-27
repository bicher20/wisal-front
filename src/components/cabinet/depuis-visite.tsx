'use client';

import { BellRinging } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { etapeDe, HISTORIQUE, HISTORIQUE_AUTRE } from '@/lib/cabinet/textes';
import type { Evenement, ProjectDetail } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { formatDate } from '@/lib/format';

const VISIBLES = 3;

/** « Depuis votre dernière visite » : réponses, devis et changements faits par d'autres. Rien de neuf : rien d'affiché. */
export function DepuisVisite({ project: p }: { project: ProjectDetail }) {
  const { t: tf, tm } = useDictionary();
  const v = p.sinceLastVisit;
  if (!v?.total) return null;
  const ligne = (e: Evenement, i: number) => {
    const texte = tm(HISTORIQUE[e.key] ?? HISTORIQUE_AUTRE, e.vars);
    return (
      <li key={i} className="py-1.5 text-ink">
        {e.href ? <Link href={e.href} className="inline-flex min-h-11 items-center font-semibold text-brand-ink underline-offset-4 hover:underline">{texte}</Link> : texte}
        <span className="block text-sm text-subtle">{[formatDate(e.at), e.step && tm(etapeDe(e.step).nom)].filter(Boolean).join(' · ')}</span>
      </li>
    );
  };
  return (
    <section aria-labelledby="depuis-visite" className="rounded-[var(--radius)] bg-card p-5 shadow-card sm:p-6">
      <h2 id="depuis-visite" className="flex items-start gap-2 text-lg font-bold text-brand-ink"><BellRinging size={22} aria-hidden className="mt-0.5 shrink-0 text-brand" /> {tf('projet.visite.titre', 'Depuis votre dernière visite, le {date}', { date: formatDate(v.at) })}</h2>
      <ul className="mt-2">{v.items.slice(0, VISIBLES).map(ligne)}</ul>
      {v.items.length > VISIBLES && (
        <details>
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-brand-ink">{tf('projet.visite.suite', 'Voir les autres nouveautés ({n})', { n: v.items.length - VISIBLES })}</summary>
          <ul>{v.items.slice(VISIBLES).map(ligne)}</ul>
        </details>
      )}
    </section>
  );
}
