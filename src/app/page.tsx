import type { Metadata } from 'next';
import { Blocks } from '@/components/content/blocks';
import { DEFAULT_HOME } from '@/lib/content/defaults';
import { getBlockPage } from '@/lib/content/pages';
import { getRubrics } from '@/lib/content/rubrics';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export const metadata: Metadata = { alternates: { canonical: '/' } };

export default async function Home() {
  const [page, rubrics] = await Promise.all([getBlockPage('accueil'), getRubrics()]);
  return <Blocks blocks={page?.blocks.length ? page.blocks : DEFAULT_HOME} rubrics={rubrics} layout="home" media={page?.media} />;
}
