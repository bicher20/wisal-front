'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { StaleNotice } from '@/components/stale-notice';
import { PageTitle } from '@/components/account/account-shell';
import { SuiteType } from '@/components/account/suivi-demande';
import { LeadRow } from '@/components/account/lead-row';
import type { MyLead } from '@/lib/account';
import { clientFetch } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { ACCESS_STATUS_DEFAULT } from '@/lib/transfer/access-status';
import type { MyAccessRequest } from '@/lib/transfer/types';
import { useDictionary } from '@/lib/content/use-dictionary';

export default function Requests() {
  const { t: tf } = useDictionary();
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const ACCESS_STATUS = dictionary.labels('statut.acces_dossier', ACCESS_STATUS_DEFAULT);
  const q = useQuery({ queryKey: ['my-requests'], queryFn: () => clientFetch<{ items: MyLead[] }>('/api/leads/mine') });
  const access = useQuery({ queryKey: ['my-transfer-requests'], queryFn: () => clientFetch<{ items: MyAccessRequest[] }>('/api/transfer/my-requests') });
  return (
    <>
      <PageTitle title={tf('espace.demandes.mes_demandes', 'Mes demandes')} subtitle={tf('espace.demandes.chaque_demande_est_suivie_par_un', 'Chaque demande est suivie par un conseiller Wisal, qui vous rappelle {rappel}.')} />
      <StaleNotice query={q} />
      {q.isPending ? (
        <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : !q.data ? (
        <p role="alert" className="text-sm text-danger">{tf('espace.demandes.impossible_de_charger_vos_demandes', 'Impossible de charger vos demandes. Réessayez dans un instant.')}</p>
      ) : q.data.items.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] shadow-card bg-card">
          {q.data.items.map((l) => (
            <LeadRow key={l.id} lead={l} />
          ))}
        </ul>
      ) : (
        <section className="rounded-[var(--radius)] bg-card p-5 shadow-card sm:p-8" aria-labelledby="aucune-demande">
          <h2 id="aucune-demande" className="text-lg font-semibold text-brand-ink">{tf('suivi.vide_titre', 'Aucune demande pour l’instant')}</h2>
          <p className="mt-1 max-w-prose text-base text-subtle">{tf('suivi.vide_texte', 'Contactez une annonce, demandez un devis ou un financement : votre demande arrive ici. Voici ce qui se passe ensuite.')}</p>
          <Link href="/immo" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-brand px-5 font-semibold text-white">{tf('espace.demandes.voir_les_annonces', 'Voir les annonces')}</Link>
          <SuiteType />
        </section>
      )}

      {access.data && access.data.items.length > 0 && (
        <section className="mt-8" aria-labelledby="dossiers-cession">
          <h2 id="dossiers-cession" className="mb-1 text-lg font-bold text-brand-ink">{tf('espace.demandes.dossiers_de_cession_demandes', 'Dossiers de cession demandés')}</h2>
          <p className="mb-3 text-base text-subtle">{tf('espace.demandes.acces_aux_dossiers_confidentiels_apres', 'Accès aux dossiers confidentiels, après engagement de confidentialité.')}</p>
          <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] shadow-card bg-card">
            {access.data.items.map((r) => {
              const st = r.suspended ? { label: tf('site.cession.dossier_suspendu', 'Dossier suspendu'), tone: 'bg-page text-subtle' } : ACCESS_STATUS[r.status];
              return (
                <li key={r.id} className="relative flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-page">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">
                      <Link href={r.status === 'approved' ? `/transfer/dossier/${r.listingId}` : `/transfer/annonce/${r.listingSlug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
                        {r.listingTitle}
                      </Link>
                    </p>
                    <p className="text-sm text-subtle">
                      {tf('espace.demandes.demandee_le', 'Demandée le') + ' '}{formatDate(r.createdAt)}{' ' + tf('espace.demandes.confidentialite_v', '· Confidentialité v')}{r.ndaVersion}
                    </p>
                    {r.suspended && <p className="mt-1 text-sm text-subtle">{tf('site.cession.dossier_suspendu_texte', 'Cette cession n’est pas en ligne pour le moment. Votre accès reprendra tout seul à sa remise en ligne.')}</p>}
                  </div>
                  <span className={`rounded-full px-3 py-1 text-sm font-semibold ${st.tone}`}>{st.label}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}
