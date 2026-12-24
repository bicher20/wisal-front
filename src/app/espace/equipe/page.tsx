import type { Metadata } from 'next';
import { TeamPage } from '@/components/account/team';
import { dict } from '@/lib/content/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('espace.equipe.titre', 'Équipe') };
}

export default function Page() {
  return <TeamPage />;
}
