'use client';

import { Bell, Check } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useDictionary } from '@/lib/content/use-dictionary';
import { type AppNotification, relativeTime, safeLink, useMarkRead } from '@/lib/notifications';

/**
 * Liste des notifications (cloche de l'en-tête, menu mobile, page /espace/notifications) : non lues en premier plan
 * (pastille + fond), clic = marquée lue puis ouverture de la cible ; bouton « marquer comme lue » sans quitter la page.
 */
export function NotificationItems({ items, onNavigate, compact = false }: { items: AppNotification[]; onNavigate?: () => void; compact?: boolean }) {
  const { t: tf } = useDictionary();
  const markRead = useMarkRead();
  if (!items.length)
    return (
      <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
        <Bell size={28} className="text-subtle" aria-hidden />
        <p className="font-semibold text-ink">{tf('site.commun.notifications_vide_titre', 'Aucune notification')}</p>
        <p className="max-w-xs text-sm text-subtle">{tf('site.commun.notifications_vide_texte', 'Les réponses à vos demandes, les messages et le suivi de vos annonces s’afficheront ici.')}</p>
      </div>
    );
  return (
    <ul className={`grid ${compact ? 'gap-0.5' : 'gap-1'}`}>
      {items.map((n) => {
        const href = safeLink(n.link);
        const unread = !n.readAt;
        const content = (
          <>
            <span className={`mt-1.5 size-2 shrink-0 rounded-full ${unread ? 'bg-brand' : 'bg-transparent'}`} aria-hidden />
            <span className="min-w-0 flex-1">
              <span className={`block text-sm ${unread ? 'font-semibold text-ink' : 'text-ink'}`}>
                {unread && <span className="sr-only">{tf('site.commun.notification_non_lue', 'Non lue :') + ' '}</span>}
                {n.title}
              </span>
              {n.body && <span className={`mt-0.5 block text-sm text-subtle ${compact ? 'line-clamp-2' : ''}`}>{n.body}</span>}
              <span className="mt-0.5 block text-xs text-subtle">
                <time dateTime={n.createdAt}>{relativeTime(n.createdAt)}</time>
              </span>
            </span>
          </>
        );
        const rowClass = `flex flex-1 gap-3 rounded-xl px-3 py-2.5 text-left ${unread ? 'bg-brand-soft/50' : ''}`;
        return (
          <li key={n.id} className="flex items-start gap-1">
            {href ? (
              <Link href={href} onClick={() => { if (unread) markRead.mutate([n.id]); onNavigate?.(); }} className={`${rowClass} hover:bg-page`}>
                {content}
              </Link>
            ) : (
              <div className={rowClass}>{content}</div>
            )}
            {unread && (
              <button type="button" onClick={() => markRead.mutate([n.id])} aria-label={tf('site.commun.marquer_comme_lue_titre', 'Marquer comme lue : {titre}', { titre: n.title })} title={tf('site.commun.marquer_comme_lue', 'Marquer comme lue')} className="mt-1 flex size-11 shrink-0 items-center justify-center rounded-xl text-subtle hover:bg-page hover:text-ink">
                <Check size={18} aria-hidden />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
