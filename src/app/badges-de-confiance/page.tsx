import { StatutConfiance, STATUTS_CONFIANCE, STATUTS_ORDRE } from '@/components/ui/statut-confiance';
import { dict } from '@/lib/content/dictionary';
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
 * « Ce que signifient nos badges » (lot L-CONFIANCE) : une ligne par statut de StatutConfiance, avec le même texte que
 * son infobulle. Textes modifiables dans l'admin (dictionnaire, groupe « Fiches… », clés site.confiance.*).
 */
export default async function BadgesPage() {
  const { t } = await dict();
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
            <dd className="text-sm text-ink">{STATUTS_CONFIANCE[s].explication()}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-subtle">{t('site.confiance.absence', 'Sans badge, la vérification correspondante n’a pas été faite ou n’est pas encore terminée.')}</p>
    </div>
  );
}
