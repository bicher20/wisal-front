import type { Metadata } from 'next';
import { dict } from '@/lib/content/dictionary';
import { NotificationCenter } from '@/components/account/notification-center';
import { NotificationPreferences } from '@/components/account/notification-preferences';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('espace.notifications.notifications', 'Notifications') };
}

/** Notifications de la cloche (parcours-06), puis préférences (lien « Préférences de notification » de chaque e-mail). */
export default function Page() {
  return (
    <>
      <NotificationCenter />
      <NotificationPreferences />
    </>
  );
}
