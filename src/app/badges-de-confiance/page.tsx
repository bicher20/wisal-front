import { StatutConfiance, STATUTS_CONFIANCE, STATUTS_ORDRE, type StatutConfianceType } from '@/components/ui/statut-confiance';
import { dict } from '@/lib/content/dictionary';
import { msg, type Msg } from '@/lib/content/shared';
import { breadcrumbLd, JsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export async function generateMetadata() {
  const { t } = await dict();
  return pageMetadata({
    title: t('site.confiance.seo_titre', 'Ce que signifient nos badges'),
    description: t('site.confiance.seo_description', 'Annonceur vérifié, professionnel vérifié, occasion contrôlée, organisme vérifié, exemple : ce que chaque badge de Wisal garantit et qui l’a vérifié.'),
    path: '/badges-de-confiance',
  });
}

/**
 * Comment la vérification est faite : exactement ce que l'équipe fait dans l'admin (écrans « Vérifications » et « Reventes »), rien de plus.
 * Structures : décision d'une personne sur le nom, le type et la ville déclarés (organizations.service.ts de l'API, `decide`) ; un nom
 * changé relance la vérification (account.service.ts). Occasion : `verifyResale`, deux photos au moins, relue après chaque modification.
 */
const STRUCTURE = msg('site.confiance.comment_structure', 'Une personne de l’équipe Wisal lit le nom, le type et la ville déclarés par la structure, puis la valide ou la refuse. Si la structure change de nom, le badge disparaît jusqu’à une nouvelle vérification.');
const COMMENT: Record<StatutConfianceType, Msg> = {
  annonceur: STRUCTURE,
  professionnel: STRUCTURE,
  organisme: STRUCTURE,
  occasion: msg('site.confiance.comment_occasion', 'Une personne de l’équipe Wisal relit le texte et les photos, deux au minimum. Si le vendeur modifie son annonce, elle est relue avant de revenir en ligne.'),
  exemple: msg('site.confiance.comment_exemple', 'Il montre comment le site fonctionne. Il ne porte jamais de badge de vérification ni de mention de paiement.'),
};

/**
 * « Ce que signifient nos badges » (lot L-CONFIANCE) : une ligne par statut de StatutConfiance, avec le même texte que
 * son infobulle, puis comment la vérification est faite. Textes modifiables dans l'admin (dictionnaire, groupe « Fiches… », clés site.confiance.*).
 */
export default async function BadgesPage() {
  const { t, tm } = await dict();
  return (
    <div className="mx-auto flex max-w-[900px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <JsonLd data={breadcrumbLd([{ name: 'Accueil', path: '/' }, { name: t('site.confiance.ariane', 'Nos badges'), path: '/badges-de-confiance' }])} />
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-brand-ink sm:text-3xl">{t('site.confiance.titre', 'Ce que signifient nos badges')}</h1>
        <p className="max-w-3xl text-subtle">{t('site.confiance.texte', 'Chaque badge correspond à une vérification réellement faite par l’équipe Wisal. Voici, pour chacun, ce qui a été vérifié et par qui.')}</p>
      </header>
      <dl className="grid gap-3">
        {STATUTS_ORDRE.map((s) => (
          <div key={s} className="flex flex-col gap-2 rounded-[var(--radius)] bg-card p-4 shadow-card sm:flex-row sm:items-start sm:gap-4">
            <dt className="sm:w-60 sm:shrink-0">
              <StatutConfiance statut={s} decrire={false} />
            </dt>
            <dd className="flex flex-col gap-1.5">
              <p className="text-ink">{STATUTS_CONFIANCE[s].explication()}</p>
              <p className="text-subtle">{tm(COMMENT[s])}</p>
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-subtle">{t('site.confiance.absence', 'Sans badge, la vérification correspondante n’a pas été faite ou n’est pas encore terminée.')}</p>
      <section aria-labelledby="limites">
        <h2 id="limites" className="text-xl font-bold text-brand-ink">{t('site.confiance.limites_titre', 'Ce qu’un badge ne dit pas')}</h2>
        <p className="mt-2 text-ink">{t('site.confiance.limites_texte', 'Un badge ne garantit ni le prix, ni l’état d’un local ou d’un appareil, ni les documents. Visitez, comparez et lisez les documents avant de payer.')}</p>
      </section>
      <section aria-labelledby="une">
        <h2 id="une" className="text-xl font-bold text-brand-ink">{t('site.confiance.une_titre', 'Les annonces « À la une »')}</h2>
        <p className="mt-2 text-ink">{t('site.confiance.une_texte', '« Sponsorisé » : l’annonceur a payé pour cette place. « Sélection Wisal » : l’équipe Wisal a choisi l’annonce. Ni l’un ni l’autre n’est une vérification, et l’ordre des autres résultats ne change pas.')}</p>
      </section>
    </div>
  );
}
