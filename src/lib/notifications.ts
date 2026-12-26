'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { pollUnlessRefused } from '@/lib/query-client';
import { accountOf } from './account-data';
import { clientFetch } from './api';
import { fuseauMaroc } from './fuseau';

/** Notification de la cloche (API GET /api/notifications : 30 dernières + nombre de non lues). */
export type AppNotification = { id: string; type: string; title: string; body: string | null; link: string | null; readAt: string | null; createdAt: string };
export type NotificationList = { items: AppNotification[]; unread: number };

export const NOTIFICATIONS_QK = ['notifications'];

/** Cloche : liste rafraîchie toutes les minutes (et au retour sur l'onglet), uniquement pour un compte connecté. */
export function useNotifications(enabled: boolean) {
  return useQuery({
    queryKey: NOTIFICATIONS_QK,
    enabled,
    refetchInterval: pollUnlessRefused(60_000),
    refetchOnWindowFocus: true,
    queryFn: () => clientFetch<NotificationList>('/api/notifications'),
  });
}

/** Marque comme lues des notifications (ou toutes) : mise à jour immédiate de la cloche, puis relecture. */
export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[] | 'all') => clientFetch('/api/notifications/read', { body: { ids } }),
    onMutate: (ids) => {
      const prev = qc.getQueryData<NotificationList>(NOTIFICATIONS_QK);
      if (prev) {
        const now = new Date().toISOString();
        const marked = prev.items.filter((n) => !n.readAt && (ids === 'all' || ids.includes(n.id))).map((n) => n.id);
        const items = prev.items.map((n) => (marked.includes(n.id) ? { ...n, readAt: now } : n));
        qc.setQueryData<NotificationList>(NOTIFICATIONS_QK, { items, unread: ids === 'all' ? 0 : Math.max(0, prev.unread - marked.length) });
      }
      return { prev, account: accountOf(qc) };
    },
    // Session finie ou autre compte entre-temps : la liste du compte précédent ne revient pas
    onError: (_e, _ids, ctx) => ctx?.prev && ctx.account === accountOf(qc) && qc.setQueryData(NOTIFICATIONS_QK, ctx.prev),
    onSettled: () => void qc.invalidateQueries({ queryKey: NOTIFICATIONS_QK }),
  });
}

/** Lien interne sûr d'une notification (jamais d'URL externe ni de « javascript: »). */
export function safeLink(link: string | null): string | null {
  return link && link.startsWith('/') && !link.startsWith('//') ? link : null;
}

/** « il y a 5 min », « hier »… dans la langue du site, sans texte en dur. */
export function relativeTime(iso: string, now = Date.now()): string {
  const rtf = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' });
  const s = Math.round((new Date(iso).getTime() - now) / 1000);
  const abs = Math.abs(s);
  if (abs < 60) return rtf.format(s, 'second');
  if (abs < 3600) return rtf.format(Math.round(s / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(s / 3600), 'hour');
  if (abs < 7 * 86400) return rtf.format(Math.round(s / 86400), 'day');
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: fuseauMaroc(new Date(iso)) }).format(new Date(iso));
}
