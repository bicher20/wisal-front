import type { Metadata } from 'next';
import { ChoixAnnonce } from '@/components/publish/choix-annonce';
import { dict } from '@/lib/content/dictionary';
import { PUBLISH_PATH } from '@/lib/rubrics';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return {
    title: t('publier.titre', 'Que voulez-vous publier ?'),
    description: t('publier.intro', 'Publier est gratuit. L’équipe Wisal relit les annonces avant leur mise en ligne, sauf celles des structures déjà vérifiées.'),
    robots: { index: false, follow: true },
    alternates: { canonical: PUBLISH_PATH },
  };
}

/** « Publier une annonce » : le type d'abord, puis le bon formulaire. */
export default async function Page() {
  const { t } = await dict();
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <h1 className="text-[1.875rem] font-bold leading-tight text-brand-ink sm:text-[2.25rem]">{t('publier.titre', 'Que voulez-vous publier ?')}</h1>
      <p className="mt-2 max-w-2xl text-[1.0625rem] text-subtle">{t('publier.intro', 'Publier est gratuit. L’équipe Wisal relit les annonces avant leur mise en ligne, sauf celles des structures déjà vérifiées.')}</p>
      <ChoixAnnonce />
    </div>
  );
}
