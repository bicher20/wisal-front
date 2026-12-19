import type { Metadata } from 'next';
import { CandidatesBlocks } from '@/components/career/candidates-page';
import { DEFAULT_CANDIDATS } from '@/lib/content/defaults';
import { getBlockPage } from '@/lib/content/pages';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export const metadata: Metadata = {
  title: 'Espace candidats : emploi et stages dans le dentaire',
  description: 'Chirurgiens-dentistes, assistant(e)s, prothésistes, étudiants : créez votre profil, déposez votre CV, postulez et suivez vos candidatures sur Wisal.ma.',
  alternates: { canonical: '/candidats' },
};

/** Page par blocs (Contenus > Pages et blocs > Espace candidats) ; blocs par défaut si la page n'est pas publiée. */
export default async function CandidatesPage() {
  const page = await getBlockPage('rubrique-candidats');
  return <CandidatesBlocks blocks={page?.blocks.some((b) => b.type === 'main') ? page.blocks : DEFAULT_CANDIDATS} media={page?.media} />;
}
