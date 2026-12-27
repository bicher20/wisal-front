'use client';

import { ArrowRight, CaretRight, ChatCircleText, CheckCircle, FileText, Handshake, Tray } from '@phosphor-icons/react/dist/ssr';
import type { Icon } from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { PageTitle } from '@/components/account/account-shell';
import { LeadRow } from '@/components/account/lead-row';
import { ApercuProjet, projetEnCours } from '@/components/cabinet/apercu-projet';
import { StaleNotice } from '@/components/stale-notice';
import { RubricIcon } from '@/components/ui/rubric-icon';
import { LEAD_TYPE, type MyLead } from '@/lib/account';
import { quickActionsFor } from '@/lib/account-actions';
import { clientFetch } from '@/lib/api';
import { concerne, useProjets } from '@/lib/cabinet/api';
import { useDictionary } from '@/lib/content/use-dictionary';
import type { MyProjectItem, ProRequestItem } from '@/lib/designbuild/types';
import { useMe } from '@/lib/session';

type Attente = { key: string; icon: Icon; texte: string; href: string };

/** Aperçu : où en est mon projet, ce qui attend une réponse, puis ce que je peux lancer. */
export default function Overview() {
  const { t: tf, tm } = useDictionary();
  const { data: me } = useMe();
  const proDuCabinet = me?.accountType === 'designbuild_pro' || !!me?.organizations?.some((o) => ['design_firm', 'contractor'].includes(o.type));
  const projets = useProjets();
  // Six actions suffisent à démarrer ; le reste s'ouvre à la demande
  const [plus, setPlus] = useState(false);
  const toutes = quickActionsFor(me?.accountType);
  const actions = plus ? toutes : toutes.slice(0, 6);
  const leads = useQuery({ queryKey: ['my-requests'], queryFn: () => clientFetch<{ items: MyLead[] }>('/api/leads/mine') });
  const unread = useQuery({ queryKey: ['chat-unread'], queryFn: () => clientFetch<{ unread: number }>('/api/chat/unread') });
  const recues = useQuery({ queryKey: ['pro-requests'], enabled: proDuCabinet, queryFn: () => clientFetch<{ items: ProRequestItem[] }>('/api/pros/me/requests') });
  const requests = useQuery({ queryKey: ['my-projects'], queryFn: () => clientFetch<{ items: MyProjectItem[] }>('/api/projects/mine') });
  const miens = projets.data?.items ?? [];

  const demandes = leads.data?.items ?? [];
  const chantiers = new Map(requests.data?.items.map((r) => [r.reference, r]));

  const nouvelles = recues.data?.items.filter((r) => r.status === 'sent' || r.status === 'viewed').length ?? 0;
  const messages = unread.data?.unread ?? 0;
  // Déjà mise en avant au-dessus comme prochaine action : pas répétée ici
  const enTete = projetEnCours(miens);
  const dite = enTete?.nextAction && ['comparer_devis', 'lire_reponse', 'repondre_accord'].includes(enTete.nextAction.key) ? enTete.nextAction.href.split('?')[0] : null;
  /** Une demande attend sa réponse, qu'elle soit ou non dans un projet : devis sans choix, offre envoyée, accord demandé. */
  const attendues = demandes.flatMap((l): Attente[] => {
    if (l.status === 'closed') return [];
    const chantier = chantiers.get(l.reference);
    const href = chantier ? `/espace/projets/demandes/${chantier.id}` : `/espace/demandes/${l.id}`;
    const titre = l.title || LEAD_TYPE[l.type] || l.reference;
    if (href === dite) return [];
    // Aménagement et travaux : leur propre état dit si une proposition est déjà retenue
    if (chantier ? chantier.status === 'quoted' : l.status === 'answered') return [{ key: l.id, icon: FileText, texte: tf('projet.apercu.reponse_demande', '{titre} : une réponse vous attend', { titre }), href }];
    return l.consentAsked ? [{ key: l.id, icon: Handshake, texte: tf('projet.apercu.accord_demande', '{titre} : votre accord est demandé', { titre }), href }] : [];
  });
  const attente: Attente[] = [
    ...attendues,
    ...(nouvelles ? [{ key: 'pro', icon: Tray, texte: nouvelles > 1 ? tf('projet.apercu.demandes_pro_n', '{n} demandes de projet à traiter', { n: nouvelles }) : tf('projet.apercu.demandes_pro_1', '1 demande de projet à traiter'), href: '/espace/pro/demandes' }] : []),
    ...(messages ? [{ key: 'messages', icon: ChatCircleText, texte: messages > 1 ? tf('projet.apercu.messages_n', '{n} messages non lus', { n: messages }) : tf('projet.apercu.messages_1', '1 message non lu'), href: '/espace/messages' }] : []),
  ];
  const lu = !projets.isPending && !unread.isPending && !leads.isPending && !requests.isPending && (!proDuCabinet || !recues.isPending);
  // Une lecture en panne : ne jamais conclure que rien n'attend
  const sur = !!unread.data && !!leads.data && !!requests.data && (!!projets.data || !concerne(me?.accountType)) && (!proDuCabinet || !!recues.data);
  // L'API ne dit pas si un accord est demandé : sans rien d'autre à montrer, on se tait
  const muet = lu && sur && !attente.length && demandes.some((l) => l.status !== 'closed' && l.consentAsked === undefined);

  return (
    <>
      <PageTitle title={tf('espace.apercu.bonjour_v', 'Bonjour {prenom}', { prenom: me?.firstName ?? '' })} />
      <div className="flex flex-col gap-10">
        {me && <ApercuProjet accountType={me.accountType} query={projets} />}

        {!muet && <section aria-labelledby="attente">
          <h2 id="attente" className="mb-3 text-lg font-bold text-brand-ink">{tf('projet.apercu.attente', 'Ce qui attend votre réponse')}</h2>
          {!lu ? (
            <div className="h-14 animate-pulse rounded-2xl bg-page" aria-busy />
          ) : attente.length ? (
            <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] bg-card shadow-card">
              {attente.map((a) => (
                <li key={a.key}>
                  <Link href={a.href} className="flex min-h-14 items-center gap-3 px-4 py-3 font-semibold text-ink hover:bg-page">
                    <a.icon size={22} weight="fill" aria-hidden className="shrink-0 text-tone-orange" />
                    <span className="grow">{a.texte}</span>
                    <CaretRight size={18} aria-hidden className="shrink-0 text-brand-ink" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : sur ? (
            <p className="flex items-center gap-2 text-subtle"><CheckCircle size={20} aria-hidden className="shrink-0 text-ok" /> {dite ? tf('projet.apercu.rien_autre', 'Rien d’autre ne vous attend pour le moment.') : tf('projet.apercu.rien', 'Rien ne vous attend pour le moment.')}</p>
          ) : (
            <p role="alert" className="text-sm text-danger">
              {tf('projet.apercu.attente_erreur', 'Cette liste n’a pas pu être lue en entier.')}{' '}
              <button type="button" onClick={() => { void projets.refetch(); void unread.refetch(); void leads.refetch(); void requests.refetch(); if (proDuCabinet) void recues.refetch(); }} className="min-h-11 font-semibold underline">{tf('site.commun.reessayer', 'Réessayer')}</button>
            </p>
          )}
        </section>}

        {me && (
          <section aria-labelledby="actions-rapides">
            <h2 id="actions-rapides" className="mb-3 text-lg font-bold text-brand-ink">{tf('espace.apercu.que_voulez_vous_faire', 'Que voulez-vous faire ?')}</h2>
            <ul className="grid gap-x-8 border-t border-line sm:grid-cols-2">
              {actions.map((a) => (
                <li key={a.href} className="border-b border-line">
                  <Link href={a.href} className="group flex min-h-16 items-center gap-3 py-2.5">
                    {a.rubric && <RubricIcon rubric={a.rubric} size="sm" />}
                    <span className="flex min-w-0 grow flex-col">
                      <span className="font-semibold text-ink group-hover:underline">{tm(a.label)}</span>
                      <span className="text-sm text-subtle">{tm(a.hint)}</span>
                    </span>
                    <CaretRight size={18} className="shrink-0 text-brand-ink" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
            {toutes.length > actions.length && (
              <button type="button" onClick={() => setPlus(true)} className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-brand hover:underline">
                {tf('espace.apercu.autres_actions', 'Voir les {n} autres', { n: toutes.length - actions.length })}
              </button>
            )}
          </section>
        )}

        <section aria-labelledby="dernieres-demandes">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="dernieres-demandes" className="text-lg font-bold text-brand-ink">{tf('espace.apercu.dernieres_demandes', 'Dernières demandes')}</h2>
            <Link href="/espace/demandes" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand-ink hover:underline">
              {tf('espace.apercu.tout_voir', 'Tout voir') + ' '}<ArrowRight size={14} aria-hidden />
            </Link>
          </div>
          <StaleNotice query={leads} />
          {leads.isPending ? (
            <div className="h-40 animate-pulse rounded-[var(--radius)] bg-page" aria-busy />
          ) : !leads.data ? (
            <p role="alert" className="text-sm text-danger">
              {tf('projet.apercu.demandes_erreur', 'Vos demandes n’ont pas pu être chargées.')}{' '}
              <button type="button" onClick={() => void leads.refetch()} className="min-h-11 font-semibold underline">{tf('site.commun.reessayer', 'Réessayer')}</button>
            </p>
          ) : leads.data.items.length ? (
            <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] bg-card shadow-card">
              {leads.data.items.slice(0, 5).map((l) => <LeadRow key={l.id} lead={l} />)}
            </ul>
          ) : (
            <p className="text-subtle">{tf('espace.apercu.aucune_demande_pour_l_instant_vos', 'Aucune demande pour l’instant. Vos contacts d’annonces, demandes de financement et de devis apparaîtront ici, avec la réponse de l’équipe Wisal.')}</p>
          )}
        </section>
      </div>
    </>
  );
}
