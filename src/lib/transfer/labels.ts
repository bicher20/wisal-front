import { dictRecord } from '@/lib/content/current';
/** Libellés des caractéristiques d'une cession (les listes de valeurs viennent de l'API : /api/transfer/meta). */
// @dictionnaire option.patients_cession
export const PATIENTS: Record<string, string> = dictRecord('option.patients_cession', { lt_500: 'Moins de 500', '500_1500': '500 à 1 500', '1500_3000': '1 500 à 3 000', gt_3000: 'Plus de 3 000' });
// @dictionnaire option.motif_cession
/** Motif de la cession : confidentiel, à n'afficher que dans le dossier ouvert (décision du 24/12/2026). */
export const SALE_REASON: Record<string, string> = dictRecord('option.motif_cession', { retirement: 'Départ à la retraite', relocation: 'Déménagement', career_change: 'Changement de projet', health: 'Raisons de santé', other: 'Autre' });
// @dictionnaire option.delai_cession
export const TIMELINE: Record<string, string> = dictRecord('option.delai_cession', { immediate: 'Immédiate', lt_6_months: 'Moins de 6 mois', '6_12_months': '6 à 12 mois', gt_12_months: 'Plus de 12 mois' });
// @dictionnaire option.local_cession
export const PREMISES: Record<string, string> = dictRecord('option.local_cession', { lease: 'Local en location (bail)', owned: 'Murs en propriété' });

// @dictionnaire option.transaction_cession_courte
export const SHORT_TX: Record<string, string> = dictRecord('option.transaction_cession_courte', {
  full_sale: 'Cession totale',
  progressive_sale: 'Cession progressive',
  collaboration: 'Collaboration',
  association: 'Association',
  wanted: 'Recherche',
});


export const formatMad = (n: number) => `${new Intl.NumberFormat('fr-FR').format(n)} MAD`;
