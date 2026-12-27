import type { Metadata } from 'next';
import { Introuvable } from '@/components/introuvable';
import { dict } from '@/lib/content/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('site.commun.page_introuvable', 'Page introuvable'), robots: { index: false, follow: true } };
}

/** Toute adresse sans page. Le proxy y envoie aussi les fiches absentes, pour un vrai statut 404. */
export default function NotFound() {
  return <Introuvable />;
}
