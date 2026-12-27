import type { Metadata } from 'next';
import { Breadcrumb } from '@/components/breadcrumb';
import { EntreePublique } from '@/components/cabinet/entree-publique';
import { dict } from '@/lib/content/dictionary';
import { pageMetadata } from '@/lib/seo/metadata';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return pageMetadata({
    title: t('projet.public.meta_titre', 'Mon projet de cabinet dentaire : les étapes'),
    description: t('projet.public.meta_description', 'Création, reprise, travaux ou nouveau matériel : obtenez les étapes de votre projet de cabinet dentaire au Maroc et les pages utiles, sans compte.'),
    path: '/mon-projet',
  });
}

export default async function Page() {
  const { t } = await dict();
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8 lg:pb-16">
      <Breadcrumb items={[{ t: ['projet.public.ariane', 'Mon projet'] }]} />
      <header className="mb-8 mt-4 max-w-3xl">
        <h1 className="text-[2rem] font-bold leading-tight text-brand-ink sm:text-[2.75rem]">{t('projet.public.titre', 'Un projet de cabinet, un seul endroit pour avancer')}</h1>
        <p className="mt-3 text-lg leading-relaxed text-subtle">{t('projet.public.texte', 'Dites-nous où vous en êtes. Vous voyez tout de suite les étapes de votre projet et les pages utiles, sans créer de compte.')}</p>
      </header>
      <EntreePublique />
    </div>
  );
}
