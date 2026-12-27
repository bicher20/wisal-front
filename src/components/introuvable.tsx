import { dict } from '@/lib/content/dictionary';
import { SortiesIntrouvable } from './sorties-introuvable';

/**
 * Page « introuvable ». `annonce` : l'adresse est celle d'une annonce, sans que l'on sache si elle a existé. `terminee` : l'API confirme
 * qu'elle était en ligne et que sa durée est finie. Ailleurs, texte neutre.
 */
export async function Introuvable({ cas = 'page' }: { cas?: 'page' | 'annonce' | 'terminee' }) {
  const { t: tf } = await dict();
  const [titre, texte] = {
    page: [tf('site.commun.cette_page_est_introuvable', 'Cette page est introuvable'), tf('introuvable.page_texte', 'L’adresse est peut-être incomplète, ou la page a été déplacée ou retirée.')],
    annonce: [tf('introuvable.annonce_titre', 'Cette annonce est introuvable'), tf('introuvable.annonce_texte', 'Elle a peut-être été retirée, ou l’adresse est incomplète.')],
    terminee: [tf('introuvable.terminee_titre', 'Cette annonce n’est plus en ligne'), tf('introuvable.terminee_texte', 'Sa durée de publication est finie. Regardez les annonces en ligne : l’une d’elles vous conviendra peut-être.')],
  }[cas] as [string, string];
  return (
    <div className="mx-auto grid max-w-[1280px] items-center gap-10 px-4 py-14 sm:px-6 md:grid-cols-[minmax(0,1fr)_360px] md:py-20 lg:px-8">
      <div className="flex flex-col items-start gap-4">
        <p className="text-sm font-semibold text-brand-ink">{tf('site.commun.erreur_404', 'Erreur 404')}</p>
        <h1 className="text-3xl font-bold text-brand-ink sm:text-4xl">{titre}</h1>
        <p className="max-w-xl text-subtle">{texte}</p>
        <SortiesIntrouvable annonce={cas !== 'page'} />
      </div>
      {/* Illustration décorative du site (SVG original) */}
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG statique décoratif */}
      <img src="/illustrations/introuvable.svg" alt="" width={360} height={360} className="mx-auto hidden w-full max-w-[360px] rounded-[2rem] md:block" />
    </div>
  );
}
