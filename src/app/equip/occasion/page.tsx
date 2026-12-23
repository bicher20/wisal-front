import { dict } from '@/lib/content/dictionary';
import { SealCheck } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import { CatalogSuspense, EquipHeader, KEYS, type SearchParams } from '@/components/equip/catalog-view';
import { listSearchMetadata } from '@/lib/seo/search-metadata';
import { STATUTS_CONFIANCE } from '@/components/ui/statut-confiance';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const { t } = await dict();
  return listSearchMetadata('/equip/occasion', await searchParams, KEYS, {
  title: t('site.equipement.materiel_dentaire_d_occasion_verifie', 'Matériel dentaire d’occasion vérifié'),
  description: t('site.equipement.materiel_dentaire_d_occasion_et', 'Matériel dentaire d’occasion et reconditionné vendu par des praticiens, contrôlé par l’équipe Wisal avant publication.'),
  alternates: { canonical: '/equip/occasion' },
});
}

export default async function OccasionPage({ searchParams }: { searchParams: SearchParams }) {
  const { t: tf } = await dict();
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <EquipHeader current="occasion" title={tf('site.equipement.occasion_verifiee', 'Occasion vérifiée')} subtitle={tf('site.equipement.du_materiel_revendu_par_des_praticiens', 'Du matériel revendu par des praticiens, contrôlé par l’équipe Wisal avant publication : photos, état et documents vérifiés.')} />
      <p className="flex items-start gap-2 rounded-[var(--radius)] shadow-card bg-card p-4 text-sm text-subtle">
        <SealCheck size={20} weight="fill" className="mt-px shrink-0 text-ok" aria-hidden />
        <span>
          {tf('site.equipement.le_badge', 'Le badge') + ' '}<strong className="text-ink">{STATUTS_CONFIANCE.occasion.libelle()}</strong>{' ' + tf('site.equipement.signifie_que_l_annonce_et_ses_photos_ont', 'signifie que l’annonce et ses photos ont été contrôlées. Vous voulez revendre votre matériel ? Publiez-le depuis votre espace : l’équipe le vérifie avant mise en ligne.')}</span>
      </p>
      <CatalogSuspense searchParams={searchParams} seller="practitioner" base="/equip/occasion" />
    </div>
  );
}
