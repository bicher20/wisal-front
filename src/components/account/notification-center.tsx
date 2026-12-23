'use client';

import { Button } from '@heroui/react';
import { StaleNotice } from '@/components/stale-notice';
import { NotificationItems } from '@/components/account/notification-list';
import { PageTitle } from '@/components/account/account-shell';
import { useDictionary } from '@/lib/content/use-dictionary';
import { useMarkRead, useNotifications } from '@/lib/notifications';

/** Page /espace/notifications : toutes les notifications de la cloche (30 dernières), puis les préférences. */
export function NotificationCenter() {
  const { t: tf } = useDictionary();
  const q = useNotifications(true);
  const markRead = useMarkRead();
  const unread = q.data?.unread ?? 0;
  return (
    <>
      <PageTitle
        title={tf('espace.notifications.notifications', 'Notifications')}
        subtitle={unread > 1 ? tf('espace.notifications.count_non_lues', '{count} non lues', { count: unread }) : unread === 1 ? tf('espace.notifications.une_non_lue', '1 non lue') : tf('espace.notifications.tout_est_lu', 'Tout est lu.')}
        action={
          <div className="flex flex-wrap gap-2">
            {unread > 0 && (
              <Button variant="outline" isPending={markRead.isPending} onPress={() => markRead.mutate('all')}>
                {tf('espace.notifications.tout_marquer_comme_lu', 'Tout marquer comme lu')}
              </Button>
            )}
            <a href="#preferences" className="inline-flex h-10 items-center rounded-xl px-3 text-sm font-semibold text-brand-ink hover:bg-page">
              {tf('espace.notifications.regler_les_preferences', 'Régler les préférences')}
            </a>
          </div>
        }
      />
      <section aria-label={tf('espace.notifications.liste', 'Dernières notifications')} className="mb-10 rounded-[var(--radius)] shadow-card bg-card p-2">
        <StaleNotice query={q} />
        {q.isPending ? (
          <div className="h-40 animate-pulse rounded-xl bg-page" aria-busy />
        ) : !q.data ? (
          <p role="alert" className="p-4 text-sm text-danger">{tf('espace.notifications.impossible_de_charger', 'Impossible de charger vos notifications. Réessayez dans un instant.')}</p>
        ) : (
          <NotificationItems items={q.data.items} />
        )}
      </section>
    </>
  );
}
