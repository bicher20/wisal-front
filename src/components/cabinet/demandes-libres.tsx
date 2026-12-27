'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { StaleNotice } from '@/components/stale-notice';
import { clientFetch } from '@/lib/api';
import { useDictionary } from '@/lib/content/use-dictionary';
import { PROJECT_STATUS, RUBRIC_COPY } from '@/lib/designbuild/format';
import type { MyProjectItem } from '@/lib/designbuild/types';
import { formatDate } from '@/lib/format';

/**
 * Demandes d'aménagement et de travaux hors projet. Une API qui ne dit pas encore à quel projet une demande est rattachée
 * (`cabinetProjectId` absent) : toutes sont montrées, sans affirmer qu'elles sont libres.
 */
export function DemandesLibres({ avecProjets }: { avecProjets: boolean }) {
  const { t: tf, labels } = useDictionary();
  const statuts = labels('statut.projet', PROJECT_STATUS);
  const q = useQuery({ queryKey: ['my-projects'], queryFn: () => clientFetch<{ items: (MyProjectItem & { cabinetProjectId?: string | null })[] }>('/api/projects/mine') });
  if (q.isPending) return <div className="mt-10 h-32 animate-pulse rounded-[var(--radius)] bg-page" aria-busy />;
  const items = q.data?.items.filter((p) => !p.cabinetProjectId) ?? [];
  if (q.data && !items.length) return null;
  const connu = items.length > 0 && items.every((p) => p.cabinetProjectId === null);
  return (
    <section className="mt-10" aria-labelledby="demandes-libres">
      <h2 id="demandes-libres" className="text-lg font-bold text-brand-ink">{tf('projet.libres.titre', 'Vos demandes d’aménagement et de travaux')}</h2>
      {connu && avecProjets && <p className="mt-1 text-sm text-subtle">{tf('projet.libres.texte', 'Elles ne sont rattachées à aucun projet. Pour les regrouper, ouvrez un projet puis « Rattacher une démarche existante ».')}</p>}
      <div className="mt-3">
        <StaleNotice query={q} />
        {!q.data ? (
          <p role="alert" className="text-sm text-danger">
            {tf('projet.libres.erreur', 'Ces demandes n’ont pas pu être chargées.')}{' '}
            <button type="button" onClick={() => void q.refetch()} className="min-h-11 font-semibold underline">{tf('site.commun.reessayer', 'Réessayer')}</button>
          </p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] bg-card shadow-card">
            {items.map((p) => {
              const st = statuts[p.status]!;
              return (
                <li key={p.id} className="relative flex flex-wrap items-center justify-between gap-x-3 gap-y-1 p-4 hover:bg-page">
                  <div className="min-w-0">
                    <Link href={`/espace/projets/demandes/${p.id}`} className="font-semibold text-ink after:absolute after:inset-0 after:content-['']">{RUBRIC_COPY[p.rubric].name} · {p.city}</Link>
                    <p className="text-sm text-subtle">{p.reference} · {formatDate(p.createdAt)}{p.quotesCount ? tf('espace.projets.quotescount_devis', ' · {quotesCount} devis', { quotesCount: p.quotesCount }) : ''}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.tone}`}>{st.label}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
