'use client';

import { Plus } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { PageTitle } from '@/components/account/account-shell';
import { LoadFailure } from '@/components/load-failure';
import { StaleNotice } from '@/components/stale-notice';
import { useProjets } from '@/lib/cabinet/api';
import { useDictionary } from '@/lib/content/use-dictionary';
import { CarteProjet } from './carte-projet';
import { DemandesLibres } from './demandes-libres';
import { InvitationProjet } from './invitation-projet';

/** /espace/projets : mes projets de cabinet, puis les demandes d'aménagement et de travaux hors projet. */
export function ListeProjets() {
  const { t: tf } = useDictionary();
  const q = useProjets();
  const projets = q.data?.items ?? [];
  const visibles = projets.filter((p) => p.status !== 'archived');
  const archives = projets.filter((p) => p.status === 'archived');
  return (
    <>
      <PageTitle
        title={tf('projet.liste.titre', 'Mes projets de cabinet')}
        subtitle={tf('projet.liste.texte', 'Un projet réunit vos démarches, du local à l’ouverture.')}
        action={
          projets.length ? (
            <Link href="/espace/projets/nouveau" className="inline-flex h-11 items-center gap-1.5 rounded-full border-[1.5px] border-line-strong bg-card px-5 text-sm font-semibold text-brand-ink hover:bg-page">
              <Plus size={16} weight="bold" aria-hidden /> {tf('projet.liste.nouveau', 'Nouveau projet')}
            </Link>
          ) : undefined
        }
      />
      <StaleNotice query={q} />
      {q.isPending ? (
        <div className="grid gap-4 xl:grid-cols-2" aria-busy>
          <div className="h-72 animate-pulse rounded-[var(--radius)] bg-page" />
        </div>
      ) : !q.data ? (
        <LoadFailure error={q.error} onRetry={() => void q.refetch()}>{tf('projet.liste.erreur', 'Vos projets n’ont pas pu être chargés. Réessayez dans un instant.')}</LoadFailure>
      ) : visibles.length ? (
        <ul className={`grid gap-4 ${visibles.length > 1 ? 'xl:grid-cols-2' : ''}`}>
          {visibles.map((p) => <li key={p.id}><CarteProjet project={p} /></li>)}
        </ul>
      ) : (
        <InvitationProjet />
      )}
      {archives.length > 0 && (
        <details className="mt-6">
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-brand-ink">{tf('projet.liste.archives', 'Projets archivés ({n})', { n: archives.length })}</summary>
          <ul className="mt-3 grid gap-4 xl:grid-cols-2">
            {archives.map((p) => <li key={p.id}><CarteProjet project={p} /></li>)}
          </ul>
        </details>
      )}
      <DemandesLibres avecProjets={visibles.some((p) => p.role === 'owner')} />
    </>
  );
}
