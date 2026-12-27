'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useDictionary } from '@/lib/content/use-dictionary';
import { useHydrated, useMe } from '@/lib/session';

const PLEIN = 'inline-flex h-11 items-center rounded-full bg-brand px-5 font-semibold text-white hover:bg-brand-hover';
const CONTOUR = 'inline-flex h-11 items-center rounded-full border-[1.5px] border-line-strong bg-card px-5 font-semibold text-brand-ink hover:border-brand';

/**
 * Sorties d'une page introuvable : la recherche (celle de la rubrique de l'adresse demandée), l'accueil, et l'espace si l'on est connecté.
 * L'adresse demandée n'est lue qu'une fois la page prête : le serveur, lui, voit celle de la page « introuvable ».
 */
export function SortiesIntrouvable({ annonce }: { annonce: boolean }) {
  const { t: tf } = useDictionary();
  const { data: me } = useMe();
  const demandee = usePathname() ?? '/';
  const pathname = useHydrated() ? demandee : '/';
  const recherche = pathname.startsWith('/career')
    ? { href: '/career', label: tf('introuvable.voir_offres', 'Voir les offres d’emploi') }
    : pathname.startsWith('/transfer')
      ? { href: '/transfer', label: tf('introuvable.voir_cessions', 'Voir les cabinets à reprendre') }
      : { href: '/immo', label: tf('site.commun.voir_les_annonces', 'Voir les annonces') };
  const accueil = <Link href="/" className={annonce ? CONTOUR : PLEIN}>{tf('site.commun.retour_a_l_accueil', 'Retour à l’accueil')}</Link>;
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {!annonce && accueil}
      <Link href={recherche.href} className={annonce ? PLEIN : CONTOUR}>{recherche.label}</Link>
      {annonce && accueil}
      {me && <Link href="/espace" className={CONTOUR}>{tf('site.commun.mon_espace', 'Mon espace')}</Link>}
    </div>
  );
}
