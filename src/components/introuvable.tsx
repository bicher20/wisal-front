'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ApiError, clientFetch } from '@/lib/api';
import { useDictionary } from '@/lib/content/use-dictionary';
import { useHydrated, useMe } from '@/lib/session';

const PLEIN = 'inline-flex h-11 items-center rounded-full bg-brand px-5 font-semibold text-white hover:bg-brand-hover';
const CONTOUR = 'inline-flex h-11 items-center rounded-full border-[1.5px] border-line-strong bg-card px-5 font-semibold text-brand-ink hover:border-brand';

/** Adresses d'annonce : la rubrique où en chercher une autre, et la lecture qui dit si l'annonce était en ligne (jamais pour une cession). */
function annonceDe(pathname: string): { rubrique: 'immo' | 'transfer' | 'career'; api: string | null } | null {
  const m = /^\/(?:(immo|transfer)\/annonce|(career)(?!\/(?:ville|metier)\/?$))\/([^/]+)\/?$/.exec(pathname);
  if (!m) return null;
  const rubrique = (m[1] ?? m[2]) as 'immo' | 'transfer' | 'career';
  return { rubrique, api: rubrique === 'transfer' ? null : `/api/${rubrique === 'immo' ? 'immo/listings' : 'career/jobs'}/${m[3]}` };
}

/**
 * Page « introuvable », unique (Next n'en rend qu'une avec un vrai statut 404). Texte neutre dans le HTML ; sur l'adresse d'une annonce, il
 * parle d'une annonce une fois la page prête, et ne dit « plus en ligne » que si l'API le confirme (`LISTING_ENDED`) : elle répond pareil
 * pour une annonce inconnue, retirée, retenue ou une cession.
 */
export function Introuvable() {
  const { t: tf } = useDictionary();
  const { data: me } = useMe();
  const demandee = usePathname() ?? '/';
  const annonce = annonceDe(useHydrated() ? demandee : '/');
  const { data: terminee = false } = useQuery({
    queryKey: ['annonce-terminee', annonce?.api],
    enabled: !!annonce?.api,
    retry: false,
    queryFn: () => clientFetch(annonce!.api!).then(() => false, (e: unknown) => e instanceof ApiError && e.code === 'LISTING_ENDED'),
  });
  const [titre, texte] = !annonce
    ? [tf('site.commun.cette_page_est_introuvable', 'Cette page est introuvable'), tf('introuvable.page_texte', 'L’adresse est peut-être incomplète, ou la page a été déplacée ou retirée.')]
    : terminee
      ? [tf('introuvable.terminee_titre', 'Cette annonce n’est plus en ligne'), tf('introuvable.terminee_texte', 'Sa durée de publication est finie. Regardez les annonces en ligne : l’une d’elles vous conviendra peut-être.')]
      : [tf('introuvable.annonce_titre', 'Cette annonce est introuvable'), tf('introuvable.annonce_texte', 'Elle a peut-être été retirée, ou l’adresse est incomplète.')];
  const recherche = {
    immo: { href: '/immo', label: tf('site.commun.voir_les_annonces', 'Voir les annonces') },
    transfer: { href: '/transfer', label: tf('introuvable.voir_cessions', 'Voir les cabinets à reprendre') },
    career: { href: '/career', label: tf('introuvable.voir_offres', 'Voir les offres d’emploi') },
  }[annonce?.rubrique ?? 'immo'];
  const accueil = <Link href="/" className={annonce ? CONTOUR : PLEIN}>{tf('site.commun.retour_a_l_accueil', 'Retour à l’accueil')}</Link>;
  return (
    <div className="mx-auto grid max-w-[1280px] items-center gap-10 px-4 py-14 sm:px-6 md:grid-cols-[minmax(0,1fr)_360px] md:py-20 lg:px-8">
      <div className="flex flex-col items-start gap-4">
        <p className="text-sm font-semibold text-brand-ink">{tf('site.commun.erreur_404', 'Erreur 404')}</p>
        <h1 className="text-3xl font-bold text-brand-ink sm:text-4xl">{titre}</h1>
        <p className="max-w-xl text-subtle">{texte}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {!annonce && accueil}
          <Link href={recherche.href} className={annonce ? PLEIN : CONTOUR}>{recherche.label}</Link>
          {annonce && accueil}
          {me && <Link href="/espace" className={CONTOUR}>{tf('site.commun.mon_espace', 'Mon espace')}</Link>}
        </div>
      </div>
      {/* Illustration décorative du site (SVG original) */}
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG statique décoratif */}
      <img src="/illustrations/introuvable.svg" alt="" width={360} height={360} className="mx-auto hidden w-full max-w-[360px] rounded-[2rem] md:block" />
    </div>
  );
}
