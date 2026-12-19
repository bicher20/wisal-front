import type { Metadata } from 'next';
import { NotificationPreferences } from '@/components/account/notification-preferences';

export const metadata: Metadata = { title: 'Notifications' };

/** Préférences de notification (lien « Préférences de notification » de chaque e-mail). */
export default function Page() {
  return <NotificationPreferences />;
}
