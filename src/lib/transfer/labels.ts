/** Libellés des caractéristiques d'une cession (les listes de valeurs viennent de l'API : /api/transfer/meta). */
export const PATIENTS: Record<string, string> = { lt_500: 'Moins de 500', '500_1500': '500 à 1 500', '1500_3000': '1 500 à 3 000', gt_3000: 'Plus de 3 000' };
export const REASON: Record<string, string> = { retirement: 'Départ à la retraite', relocation: 'Déménagement', career_change: 'Changement de projet', health: 'Raisons de santé', other: 'Autre' };
export const TIMELINE: Record<string, string> = { immediate: 'Immédiate', lt_6_months: 'Moins de 6 mois', '6_12_months': '6 à 12 mois', gt_12_months: 'Plus de 12 mois' };
export const PREMISES: Record<string, string> = { lease: 'Local en location (bail)', owned: 'Murs en propriété' };

export const SHORT_TX: Record<string, string> = {
  full_sale: 'Cession totale',
  progressive_sale: 'Cession progressive',
  collaboration: 'Collaboration',
  association: 'Association',
  wanted: 'Recherche',
};

export const CITIES = ['Casablanca', 'Rabat', 'Marrakech', 'Tanger', 'Fès', 'Agadir', 'Meknès', 'Oujda', 'Kénitra', 'Tétouan', 'El Jadida', 'Salé'];

export const formatMad = (n: number) => `${new Intl.NumberFormat('fr-MA').format(n)} MAD`;
