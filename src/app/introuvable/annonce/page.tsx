import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { dict } from '@/lib/content/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('introuvable.annonce_meta', 'Annonce introuvable'), robots: { index: false, follow: true } };
}

/** Jamais une vraie page : le proxy y envoie la fiche d'une annonce absente (lib/seo/not-found-proxy.ts), rendue en 404. */
export default function Page(): never {
  notFound();
}
