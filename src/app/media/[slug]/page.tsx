import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ArticlePage, articleMetadata } from '@/components/media/article-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return articleMetadata('article', (await params).slug);
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<div className="mx-auto h-[70vh] max-w-[1200px] animate-pulse px-4 py-6" aria-busy />}>
      <Article params={params} />
    </Suspense>
  );
}

async function Article({ params }: Props) {
  return <ArticlePage type="article" slug={(await params).slug} />;
}
