import type { Metadata } from 'next';
import { dict } from '@/lib/content/dictionary';
import { NotificationPreferences } from '@/components/account/notification-preferences';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('espace.notifications.notifications', 'Notifications') };
}

/** Préférences de notification (lien « Préférences de notification » de chaque e-mail). */
export default function Page() {
  return <NotificationPreferences />;
}
