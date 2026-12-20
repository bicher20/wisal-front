'use client';

import { Button, toast } from '@heroui/react';
import { Info } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ApiError, clientFetch } from '@/lib/api';
import { useDictionary } from '@/lib/content/use-dictionary';
import { ADS_LISTS, ADS_TEXTS, type AdsTextKey } from '@/lib/espace/my-ads-texts';
import { STATUS as STATUS_DEFAULT } from '@/lib/publish/form';

/**
 * Listes « Mes annonces » de l'espace (Immo, Cession, Reventes d'équipement) : même carte, mêmes actions.
 * Règle (19/12/2026, benchmark Leboncoin, Avito, Indeed, Doctolib) : « Supprimer » efface définitivement une annonce
 * sans candidature, demande de dossier, commande ni paiement liés ; sinon seul « Retirer » est possible et le bouton
 * « Supprimer » explique pourquoi au moment où l'annonceur le choisit. Confirmation simple, en une étape.
 */

export type AdAction = 'renew' | 'archive' | 'republish' | 'delete';
export type Blocker = 'applications' | 'access_requests' | 'orders' | 'payments' | 'registrations';

export type MyAd = {
  id: string;
  title: string;
  photo: string | null;
  status: string;
  rejectionReason: string | null;
  expiresAt?: string | null;
  deletable: boolean;
  blockers: Blocker[];
};

/** Textes de l'espace annonceur (dictionnaire éditable, repli sur le code). */
export function useAdsTexts() {
  const d = useDictionary();
  const tx = (key: AdsTextKey, vars?: Record<string, string | number>) => d.t(key, ADS_TEXTS[key], vars);
  const status = (s: string) => {
    const base = STATUS_DEFAULT[s] ?? { label: s, tone: 'bg-page text-subtle', hint: '' };
    return { ...base, label: d.label('statut.annonce', s, base.label), hint: d.description('statut.annonce', s, base.hint) };
  };
  /** « des candidatures et des paiements » */
  const blockers = (list: Blocker[]) => {
    const words = list.map((b) => d.label('espace.annonces.liens', b, ADS_LISTS['espace.annonces.liens']!.find((i) => i.value === b)?.label ?? b));
    return words.length > 1 ? `${words.slice(0, -1).join(', ')} et ${words.at(-1)}` : (words[0] ?? '');
  };
  return { tx, status, blockers, dict: d };
}

/**
 * Actions d'une liste : POST <base>/<id>/<action> (renew, archive, republish) ou DELETE <base>/<id>,
 * message de succès, rafraîchissement de la liste. Le message d'erreur de l'API (ex. suppression refusée) est affiché.
 */
export function useAdActions(base: string, queryKey: readonly unknown[]) {
  const qc = useQueryClient();
  const { tx } = useAdsTexts();
  const done: Record<AdAction, AdsTextKey> = { renew: 'espace.annonces.prolonger_ok', archive: 'espace.annonces.retirer_ok', republish: 'espace.annonces.republier_ok', delete: 'espace.annonces.supprimer_ok' };
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: AdAction }) =>
      action === 'delete' ? clientFetch(`${base}/${id}`, { method: 'DELETE' }) : clientFetch(`${base}/${id}/${action}`, { method: 'POST' }),
    onSuccess: (_r, v) => {
      toast.success(tx(done[v.action]));
      void qc.invalidateQueries({ queryKey });
    },
    onError: (e) => {
      toast.danger(e instanceof ApiError ? e.message : tx('espace.annonces.erreur_action'));
      void qc.invalidateQueries({ queryKey });
    },
  });
}

const btn = 'inline-flex h-9 items-center rounded-lg px-3 text-sm font-semibold';

/** Carte d'une annonce de l'espace : statut, motif de refus, actions selon le statut, confirmations en ligne. */
export function MyAdCard({
  ad,
  subtitle,
  meta,
  editHref,
  viewHref,
  canRenew = false,
  onAction,
  pending,
  badges,
  children,
  highlight = false,
  archiveWarning,
}: {
  ad: MyAd;
  /** parcours-16 : avertissement ajouté à la confirmation du retrait (mise en avant « À la une » en cours ou programmée). */
  archiveWarning?: string | null | undefined;
  /** Annonce visée par un lien (notification, e-mail : ?annonce= ou ?promouvoir=) : mise en évidence et défilement. */
  highlight?: boolean;
  subtitle?: React.ReactNode;
  meta?: React.ReactNode;
  editHref?: string | null;
  viewHref?: string | null;
  canRenew?: boolean;
  onAction: (action: AdAction) => void;
  pending: AdAction | null;
  badges?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const { tx, status, blockers } = useAdsTexts();
  const [confirm, setConfirm] = useState<'archive' | 'delete' | null>(null);
  const ref = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (highlight) ref.current?.scrollIntoView({ block: 'center' });
  }, [highlight]);
  const st = status(ad.status);
  const archived = ad.status === 'archived';
  const editLabel = ad.status === 'draft' ? tx('espace.annonces.terminer') : ad.status === 'rejected' ? tx('espace.annonces.corriger') : tx('espace.annonces.modifier');

  return (
    <li
      ref={ref}
      className={`flex min-w-0 scroll-mt-24 flex-col gap-3 rounded-[var(--radius)] border bg-card p-3 ${highlight ? 'border-brand ring-2 ring-brand/30' : 'border-line'}`}
      data-ad={ad.id}
      data-status={ad.status}
      data-highlight={highlight || undefined}
      aria-current={highlight ? 'true' : undefined}
    >
      {/* Mobile d'abord : vignette compacte à gauche, informations à droite, actions sur toute la largeur */}
      <div className="flex min-w-0 gap-3 sm:gap-4">
        <div className="relative aspect-[4/3] w-24 shrink-0 self-start overflow-hidden rounded-lg bg-page sm:w-40 sm:rounded-xl">
          {ad.photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- vignette déjà optimisée par l'API
            <img src={ad.photo} alt="" className="h-full w-full object-cover" />
          ) : null}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.tone}`}>{st.label}</span>
            {badges}
          </div>
          <p className="line-clamp-2 font-semibold text-ink sm:truncate">{ad.title}</p>
          {subtitle && <p className="text-sm text-subtle">{subtitle}</p>}
          {meta && <div className="flex flex-wrap items-center gap-3 text-xs text-subtle">{meta}</div>}
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        {ad.status === 'rejected' && ad.rejectionReason && (
          <p className="rounded-lg bg-danger/5 p-2 text-sm text-ink" data-testid="motif">
            {tx('espace.annonces.motif', { motif: ad.rejectionReason })}
          </p>
        )}
        {['draft', 'pending_review', 'expired', 'archived'].includes(ad.status) && st.hint && <p className="text-xs text-subtle">{st.hint}</p>}

        {confirm === 'archive' && (
          <div role="group" aria-label={tx('espace.annonces.retirer')} className="flex flex-wrap items-center gap-2 rounded-lg bg-page p-2 text-sm text-ink">
            <span className="min-w-0 flex-1">
              {tx('espace.annonces.retirer_question')}
              {archiveWarning && <strong className="mt-1 block font-semibold text-ink" data-testid="retrait-a-la-une">{archiveWarning}</strong>}
            </span>
            <Button size="sm" variant="danger-soft" isPending={pending === 'archive'} onPress={() => onAction('archive')}>
              {tx('espace.annonces.retirer')}
            </Button>
            <Button size="sm" variant="ghost" onPress={() => setConfirm(null)}>
              {tx('espace.annonces.annuler')}
            </Button>
          </div>
        )}
        {confirm === 'delete' &&
          (ad.deletable ? (
            <div role="alertdialog" aria-label={tx('espace.annonces.supprimer')} className="flex flex-wrap items-center gap-2 rounded-lg bg-danger/5 p-2 text-sm text-ink">
              <span className="min-w-0 flex-1 basis-full sm:basis-0">{tx('espace.annonces.supprimer_question')}</span>
              <Button size="sm" variant="danger" isPending={pending === 'delete'} onPress={() => onAction('delete')}>
                {tx('espace.annonces.supprimer_confirmer')}
              </Button>
              <Button size="sm" variant="ghost" onPress={() => setConfirm(null)}>
                {tx('espace.annonces.annuler')}
              </Button>
            </div>
          ) : (
            <div role="status" className="flex flex-wrap items-start gap-2 rounded-lg bg-page p-2 text-sm text-ink" data-testid="suppression-impossible">
              <Info size={18} className="mt-0.5 shrink-0 text-brand-ink" aria-hidden />
              <span className="min-w-0 flex-1">
                {tx('espace.annonces.supprimer_impossible', { liens: blockers(ad.blockers) })}
                {archived && ` ${tx('espace.annonces.deja_retiree')}`}
              </span>
              <span className="flex w-full justify-end gap-1 sm:w-auto">
                {!archived && (
                  <Button size="sm" variant="danger-soft" isPending={pending === 'archive'} onPress={() => onAction('archive')}>
                    {tx('espace.annonces.retirer')}
                  </Button>
                )}
                <Button size="sm" variant="ghost" onPress={() => setConfirm(null)}>
                  {tx('espace.annonces.annuler')}
                </Button>
              </span>
            </div>
          ))}

        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2">
          <div className="flex flex-wrap gap-1">
            {editHref && !archived && (
              <Link href={editHref} className={`${btn} border border-line text-ink hover:bg-page`}>
                {editLabel}
              </Link>
            )}
            {viewHref && !archived && (
              <Link href={viewHref} className={`${btn} text-brand-ink hover:bg-page`}>
                {ad.status === 'published' ? tx('espace.annonces.voir') : tx('espace.annonces.apercu')}
              </Link>
            )}
            {canRenew && ['published', 'expired'].includes(ad.status) && (
              <Button size="sm" variant="ghost" isPending={pending === 'renew'} onPress={() => onAction('renew')}>
                {tx('espace.annonces.prolonger')}
              </Button>
            )}
            {archived && (
              <Button size="sm" variant="secondary" isPending={pending === 'republish'} onPress={() => onAction('republish')}>
                {tx('espace.annonces.republier')}
              </Button>
            )}
            {!archived && confirm !== 'archive' && (
              <Button size="sm" variant="ghost" className="text-subtle" onPress={() => setConfirm('archive')}>
                {tx('espace.annonces.retirer')}
              </Button>
            )}
            {confirm !== 'delete' && (
              <Button size="sm" variant="ghost" className="text-danger" onPress={() => setConfirm('delete')}>
                {tx('espace.annonces.supprimer')}
              </Button>
            )}
          </div>
        </div>
        {children}
      </div>
    </li>
  );
}

/** Paramètres des liens entrants : ?annonce=<id> (mise en évidence) et ?promouvoir=<id> (choix « À la une » ouvert). */
export function useFocusParams() {
  const params = useSearchParams();
  const promote = params.get('promouvoir');
  return { focus: promote ?? params.get('annonce'), promote };
}

/** Squelette, erreur ou liste vide : même rendu pour toutes les listes de l'espace. */
export function MyAdsSkeleton() {
  return <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />;
}

/**
 * Bouton « Supprimer » autonome (pages de détail : offre d'emploi, formation) : confirmation en une étape si la
 * suppression est possible ; sinon explication et proposition de retrait. `onDeleted` : redirection après succès.
 */
export function DeleteControl({
  url,
  deletable,
  blockers,
  archived,
  onArchive,
  archivePending,
  onDeleted,
  what,
}: {
  url: string;
  deletable: boolean;
  blockers: Blocker[];
  archived: boolean;
  onArchive: () => void;
  archivePending?: boolean;
  onDeleted: () => void;
  /** Texte de l'explication pour un autre objet qu'une annonce (ex. « cette formation »). */
  what?: string;
}) {
  const { tx, blockers: words } = useAdsTexts();
  const [open, setOpen] = useState(false);
  const del = useMutation({
    mutationFn: () => clientFetch(url, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success(tx('espace.annonces.supprimer_ok'));
      onDeleted();
    },
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : tx('espace.annonces.erreur_action')),
  });
  if (!open)
    return (
      <Button variant="ghost" size="sm" className="text-danger" onPress={() => setOpen(true)}>
        {tx('espace.annonces.supprimer')}
      </Button>
    );
  const explanation = tx('espace.annonces.supprimer_impossible', { liens: words(blockers) });
  return (
    <div role={deletable ? 'alertdialog' : 'status'} className={`flex basis-full flex-wrap items-center gap-2 rounded-lg p-2 text-sm text-ink ${deletable ? 'bg-danger/5' : 'bg-page'}`}>
      <span className="min-w-0 flex-1 basis-full sm:basis-0">
        {deletable ? tx('espace.annonces.supprimer_question') : what ? explanation.replace(/cette annonce/i, what) : explanation}
        {!deletable && archived && ` ${tx('espace.annonces.deja_retiree')}`}
      </span>
      {deletable ? (
        <Button size="sm" variant="danger" isPending={del.isPending} onPress={() => del.mutate()}>
          {tx('espace.annonces.supprimer_confirmer')}
        </Button>
      ) : (
        !archived && (
          <Button size="sm" variant="danger-soft" isPending={archivePending} onPress={onArchive}>
            {tx('espace.annonces.retirer')}
          </Button>
        )
      )}
      <Button size="sm" variant="ghost" onPress={() => setOpen(false)}>
        {tx('espace.annonces.annuler')}
      </Button>
    </div>
  );
}
