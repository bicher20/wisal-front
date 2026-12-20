'use client';

import { Bell } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { NotificationItems } from '@/components/account/notification-list';
import { usePopover } from '@/components/ui/use-popover';
import { useDictionary } from '@/lib/content/use-dictionary';
import { useMarkRead, useNotifications } from '@/lib/notifications';
import { useMe } from '@/lib/session';

/** Pastille du nombre de non lues (99+ au-delà), lue par les lecteurs d'écran via le libellé du bouton. */
export function UnreadBadge({ count, className = '' }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return <span aria-hidden className={`min-w-5 rounded-full bg-brand px-1.5 text-center text-xs font-bold leading-5 text-white ${className}`}>{count > 99 ? '99+' : count}</span>;
}

/**
 * Cloche de l'en-tête (ordinateur) : nombre de non lues, 8 dernières notifications, « Tout marquer comme lu » et lien
 * vers la page complète. Benchmark : Leboncoin, Airbnb, LinkedIn (cloche à droite, pastille, panneau déroulant).
 */
export function NotificationBell() {
  const { t: tf } = useDictionary();
  const { data: me } = useMe();
  const q = useNotifications(!!me);
  const markRead = useMarkRead();
  const pop = usePopover();
  if (!me) return null;
  const unread = q.data?.unread ?? 0;
  const label = unread > 1 ? tf('site.commun.notifications_non_lues', 'Notifications, {count} non lues', { count: unread }) : unread === 1 ? tf('site.commun.notifications_une_non_lue', 'Notifications, 1 non lue') : tf('site.commun.notifications', 'Notifications');
  return (
    <div className="relative">
      <button type="button" {...pop.triggerProps} aria-label={label} className="relative flex size-11 shrink-0 items-center justify-center rounded-full text-brand-ink hover:bg-page">
        <Bell size={22} aria-hidden />
        <UnreadBadge count={unread} className="absolute right-0.5 top-0.5" />
      </button>
      {pop.open && (
        <div {...pop.panelProps} role="dialog" aria-label={tf('site.commun.notifications', 'Notifications')} className="absolute right-0 top-12 z-40 w-[380px] max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-card p-2 shadow-card">
          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <p className="font-semibold text-ink">{tf('site.commun.notifications', 'Notifications')}</p>
            {unread > 0 && (
              <button type="button" onClick={() => markRead.mutate('all')} className="rounded-lg px-2 py-1 text-sm font-semibold text-brand-ink hover:bg-page">
                {tf('site.commun.tout_marquer_comme_lu', 'Tout marquer comme lu')}
              </button>
            )}
          </div>
          <div className="max-h-[60vh] overflow-y-auto">
            {q.isPending ? <div className="h-24 animate-pulse rounded-xl bg-page" aria-busy /> : <NotificationItems items={(q.data?.items ?? []).slice(0, 8)} onNavigate={() => pop.close()} compact />}
          </div>
          <Link href="/espace/notifications" onClick={() => pop.close()} className="mt-1 flex h-11 items-center justify-center rounded-xl text-sm font-semibold text-brand-ink hover:bg-page">
            {tf('site.commun.voir_toutes_les_notifications', 'Voir toutes les notifications')}
          </Link>
        </div>
      )}
    </div>
  );
}
