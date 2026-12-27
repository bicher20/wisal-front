import type { Metadata } from 'next';
import { Introuvable } from '@/components/introuvable';
import { dict } from '@/lib/content/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('site.commun.page_introuvable', 'Page introuvable'), robots: { index: false, follow: true } };
}

/** Adresse inconnue, quelle qu'elle soit. Les fiches d'annonce ont la leur : app/introuvable (choisie par le proxy). */
export default function NotFound() {
  return <Introuvable />;
}
