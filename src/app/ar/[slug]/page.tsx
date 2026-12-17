import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { legalMetadata, LegalPageView } from '@/components/legal/legal-page';
import { isLegalSlug, LEGAL_SLUGS } from '@/lib/legal/data';

type Props = { params: Promise<{ slug: string }> };

/** Version arabe des textes légaux uniquement (/ar/mentions-legales, /ar/confidentialite…) ; toute autre adresse répond 404. */
export function generateStaticParams() {
  return LEGAL_SLUGS.map((slug) => ({ slug }));
}

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  if (!isLegalSlug(slug)) return {};
  return legalMetadata(slug, 'ar');
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<div className="mx-auto h-[60vh] max-w-[820px] animate-pulse px-4 py-8" />}>
      <ArabicLegal params={params} />
    </Suspense>
  );
}

async function ArabicLegal({ params }: Props) {
  const { slug } = await params;
  if (!isLegalSlug(slug)) notFound();
  return <LegalPageView slug={slug} locale="ar" />;
}
