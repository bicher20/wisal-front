import type { Metadata } from 'next';
import { Blocks, type BlockRender } from '@/components/content/blocks';
import { Breadcrumb } from '@/components/breadcrumb';
import { Editeur } from '@/components/a-propos/editeur';
import { DEFAULT_A_PROPOS } from '@/lib/content/defaults';
import { dict } from '@/lib/content/dictionary';
import { getBlockPage } from '@/lib/content/pages';
import { getRubrics } from '@/lib/content/rubrics';
import { ABOUT_PATH } from '@/lib/rubrics';
import { pageMetadata } from '@/lib/seo/metadata';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return pageMetadata({ title: t('apropos.titre', 'Qui sommes-nous'), description: t('apropos.seo_description', 'Le rôle de Wisal, la mise en relation, les vérifications faites par l’équipe et l’éditeur de la plateforme.'), path: ABOUT_PATH });
}

const RENDU: BlockRender = (b, i) => (b.type === 'main' ? <Editeur key={i} /> : undefined);

/**
 * Page par blocs (CMS, page « qui-sommes-nous ») ; le bloc « Contenu de la rubrique » place l'éditeur, l'équipe, les partenaires, les
 * chiffres et les témoignages. Page dépubliée ou sans ce bloc : contenu d'origine, l'éditeur doit toujours être identifiable.
 */
export default async function QuiSommesNousPage() {
  const [page, rubrics] = await Promise.all([getBlockPage('qui-sommes-nous'), getRubrics()]);
  const blocks = page?.blocks.some((b) => b.type === 'main') ? page.blocks : DEFAULT_A_PROPOS;
  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-8 pt-6 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ t: ['apropos.titre', 'Qui sommes-nous'] }]} />
      <Blocks blocks={blocks} rubrics={rubrics} layout="rubric" media={page?.media} render={RENDU} />
    </div>
  );
}
