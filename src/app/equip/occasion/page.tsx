import { SealCheck } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import { CatalogSuspense, EquipHeader, type SearchParams } from '@/components/equip/catalog-view';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export const metadata: Metadata = {
  title: 'Matériel dentaire d’occasion vérifié',
  description: 'Matériel dentaire d’occasion et reconditionné vendu par des praticiens, contrôlé par l’équipe Wisal avant publication.',
  alternates: { canonical: '/equip/occasion' },
};

export default function OccasionPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <EquipHeader current="occasion" title="Occasion vérifiée" subtitle="Du matériel revendu par des praticiens, contrôlé par l’équipe Wisal avant publication : photos, état et documents vérifiés." />
      <p className="flex items-start gap-2 rounded-[var(--radius)] border border-line bg-card p-4 text-sm text-subtle">
        <SealCheck size={20} weight="fill" className="mt-px shrink-0 text-ok" aria-hidden />
        <span>
          Le badge <strong className="text-ink">Vérifié par Wisal</strong> signifie que l’annonce et ses photos ont été contrôlées. Vous voulez revendre votre matériel ? Publiez-le depuis votre espace : l’équipe le vérifie avant mise en ligne.
        </span>
      </p>
      <CatalogSuspense searchParams={searchParams} seller="practitioner" base="/equip/occasion" />
    </div>
  );
}
