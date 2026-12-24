'use client';

import { StaleNotice } from '@/components/stale-notice';
import { useDictionary } from '@/lib/content/use-dictionary';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { Unavailable } from '@/components/unavailable';
import { clientFetch } from '@/lib/api';
import { rubricLabel } from '@/lib/rubrics';

type Alert = { id: string; rubric: 'immo' | 'transfer' | 'career'; name: string; filters: Record<string, string>; frequency: 'daily' | 'weekly'; active: boolean; createdAt: string };

/** Page de la rubrique avec les filtres de l'alerte (pour revoir la recherche). */
function searchHref(a: Alert) {
  const qs = new URLSearchParams(Object.entries(a.filters).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)]));
  return `/${a.rubric}${qs.size ? `?${qs.toString()}` : ''}`;
}

/** Alertes de recherche : email quotidien ou hebdomadaire des nouvelles annonces (créées depuis une liste vide ou une recherche). */
export default function Alerts() {
  const { t: tf } = useDictionary();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['alerts'], queryFn: () => clientFetch<{ items: Alert[] }>('/api/alerts') });
  const patch = useMutation({
    mutationFn: ({ id, ...body }: Partial<Alert> & { id: string }) => clientFetch(`/api/alerts/${id}`, { method: 'PATCH', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['alerts'] }),
  });
  const remove = useMutation({
    mutationFn: (id: string) => clientFetch(`/api/alerts/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['alerts'] }),
  });
  return (
    <>
      <PageTitle title={tf('espace.alertes.alertes', 'Alertes')} subtitle={tf('espace.alertes.un_email_vous_previent_des_nouvelles', 'Un email vous prévient des nouvelles annonces qui correspondent à vos recherches.')} />
      <StaleNotice query={q} />
      {q.isPending ? (
        <div className="h-40 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : !q.data ? (
        <Unavailable onRetry={() => void q.refetch()} />
      ) : q.data.items.length ? (
        <ul className="grid gap-3">
          {q.data.items.map((a) => (
            <li key={a.id} className={`flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius)] shadow-card bg-card p-4 ${a.active ? '' : 'opacity-70'}`}>
              <div className="min-w-0">
                <Link href={searchHref(a)} className="font-semibold text-ink hover:underline">{a.name}</Link>
                <p className="text-sm text-subtle">
                  {rubricLabel(a.rubric)} · {a.active ? (a.frequency === 'daily' ? tf('espace.alertes.chaque_jour', 'chaque jour') : tf('espace.alertes.chaque_semaine', 'chaque semaine')) : tf('espace.alertes.en_pause', 'en pause')}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-sm">
                {/* Deux choix courts et exclusifs : pastilles (refonte du 20/12/2026) plutôt qu'une liste déroulante */}
                <div role="group" aria-label={tf('espace.alertes.frequence_de_l_alerte_name', 'Fréquence de l’alerte {name}', { name: a.name })} className="inline-flex rounded-full bg-page p-1">
                  {(
                    [
                      ['daily', tf('espace.alertes.chaque_jour_2', 'Chaque jour')],
                      ['weekly', tf('espace.alertes.chaque_semaine_2', 'Chaque semaine')],
                    ] as const
                  ).map(([v, l]) => (
                    <button key={v} type="button" aria-pressed={a.frequency === v} onClick={() => a.frequency !== v && patch.mutate({ id: a.id, frequency: v })} className={`min-h-10 rounded-full px-4 font-semibold transition-colors ${a.frequency === v ? 'bg-navy text-white' : 'text-brand-ink hover:bg-card'}`}>
                      {l}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => patch.mutate({ id: a.id, active: !a.active })} className="min-h-11 rounded-full border-[1.5px] border-line-strong px-4 font-semibold text-brand-ink hover:border-brand">
                  {a.active ? tf('espace.alertes.mettre_en_pause', 'Mettre en pause') : tf('espace.alertes.reactiver', 'Réactiver')}
                </button>
                <button type="button" onClick={() => remove.mutate(a.id)} className="min-h-11 rounded-full px-4 font-semibold text-danger hover:underline">
                  {tf('espace.alertes.supprimer', 'Supprimer')}</button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={tf('espace.alertes.aucune_alerte', 'Aucune alerte')}
          text={tf('espace.alertes.depuis_une_recherche_d_offres_d_emploi', 'Depuis une recherche d’offres d’emploi, de locaux ou de cabinets à reprendre, touchez « Créer une alerte » pour être prévenu(e) des nouvelles annonces.')}
          action={<Link href="/career" className="rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white">{tf('espace.alertes.voir_les_offres_d_emploi', 'Voir les offres d’emploi')}</Link>}
        />
      )}
    </>
  );
}
