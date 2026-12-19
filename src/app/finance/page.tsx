import { Buildings, Handshake, Hammer, Tooth, Wallet } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Blocks } from '@/components/content/blocks';
import { CapacityCalculator } from '@/components/finance/capacity';
import { FrLocale } from '@/components/finance/locale';
import { Simulator } from '@/components/finance/simulator';
import { splitAroundMain } from '@/lib/content/blocks';
import { DEFAULT_FINANCE } from '@/lib/content/defaults';
import { dict } from '@/lib/content/dictionary';
import { getBlockPage } from '@/lib/content/pages';
import { getRubrics } from '@/lib/content/rubrics';
import { getFinanceMeta } from '@/lib/finance/data';
import { FALLBACK_META } from '@/lib/finance/types';
import { rubricMetadata } from '@/lib/seo/rubric';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

/** Valeurs par défaut ; la rédaction peut les remplacer dans l’admin (SEO des rubriques). */
// @dictionnaire seo.rubrics
const BASE_METADATA: Metadata = {
  title: 'Financement pour dentistes : crédit et leasing',
  description: 'Simulez un crédit ou un leasing (local, reprise de cabinet, équipement dentaire), calculez votre capacité d’emprunt et faites étudier votre dossier sans frais.',
  alternates: { canonical: '/finance' },
};

export function generateMetadata() {
  return rubricMetadata('finance', BASE_METADATA);
}

const OBJECT_ICONS = { premises: Buildings, transfer: Handshake, equipment: Tooth, works: Hammer, cash: Wallet } as const;

/**
 * Accueil de la rubrique : blocs de la page CMS « rubrique-finance » (introduction, étapes, FAQ, mention…) placés
 * autour du contenu propre à la rubrique (simulateurs, ce que nous finançons), réordonnables dans l'admin.
 */
export default async function FinancePage() {
  const { t: tf } = await dict();
  const [page, rubrics, { t }] = await Promise.all([getBlockPage('rubrique-finance'), getRubrics(), dict()]);
  const { before, after } = splitAroundMain(page?.blocks.some((b) => b.type === 'main') ? page.blocks : DEFAULT_FINANCE);
  // @dictionnaire rubriques
  const label = rubrics.find((r) => r.key === 'finance')?.label ?? 'Financement';
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8">
      <nav aria-label={tf('site.financement.fil_d_ariane', 'Fil d’Ariane')} className="text-sm text-subtle-2">
        <Link href="/" className="hover:text-ink">{t('menu.breadcrumb_home', 'Accueil')}</Link> <span aria-hidden>/</span> <span className="text-subtle">{label}</span>
      </nav>

      <Blocks blocks={before} rubrics={rubrics} layout="rubric" media={page?.media} />

      <Suspense fallback={<CalculatorsSkeleton />}>
        <Calculators />
      </Suspense>

      <section aria-labelledby="objets" className="mt-12">
        <h2 id="objets" className="text-2xl font-bold text-ink">{t('finance.objets_titre', 'Ce que nous finançons')}</h2>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Object.entries(FALLBACK_META.objects).map(([k, label]) => {
            const Icon = OBJECT_ICONS[k as keyof typeof OBJECT_ICONS] ?? Wallet;
            return (
              <li key={k}>
                <Link href={`/finance/demande?objet=${k}`} className="flex h-full flex-col gap-3 rounded-[var(--radius)] border border-line bg-card p-4 transition-colors hover:border-line-strong">
                  <Icon size={28} className="text-brand" aria-hidden />
                  <span className="font-semibold text-ink">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <Blocks blocks={after} rubrics={rubrics} layout="rubric" media={page?.media} />
    </div>
  );
}

/** Simulateurs : dépendent des taux indicatifs réglés par l'équipe Wisal (lus depuis l'API, mis en cache 1 h). */
async function Calculators() {
  const meta = await getFinanceMeta();
  return (
    <FrLocale>
      <div className="mt-8">
        <Simulator meta={meta} />
      </div>
      <div className="mt-8">
        <CapacityCalculator meta={meta} />
      </div>
    </FrLocale>
  );
}

function CalculatorsSkeleton() {
  return (
    <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]" aria-busy>
      <div className="h-[560px] animate-pulse rounded-[var(--radius)] bg-card" />
      <div className="h-[320px] animate-pulse rounded-[var(--radius)] bg-card" />
    </div>
  );
}
