export type FinanceMeta = {
  objects: Record<string, string>;
  types: Record<'credit' | 'leasing', string>;
  situations: Record<'installed' | 'installing' | 'student', string>;
  indicativeRates: { credit: { min: number; max: number }; leasing: { min: number; max: number }; maxDebtRatio: number; updatedLabel: string };
  disclaimer: string;
};

// @dictionnaire option.type_financement (repli de /api/finance/meta : objets, types, situations, avertissement)
export const FALLBACK_META: FinanceMeta = {
  objects: { premises: 'Achat du local', transfer: 'Reprise de cabinet', equipment: 'Équipement', works: 'Travaux d’aménagement', cash: 'Trésorerie d’installation' },
  types: { credit: 'Crédit bancaire', leasing: 'Leasing (crédit-bail)' },
  situations: { installed: 'Déjà installé', installing: 'En cours d’installation', student: 'Étudiant / jeune diplômé' },
  indicativeRates: { credit: { min: 5.5, max: 7.5 }, leasing: { min: 6, max: 8.5 }, maxDebtRatio: 0.4, updatedLabel: 'Fourchette indicative, à confirmer par le partenaire' },
  disclaimer: 'Simulation indicative, sans valeur d’offre. Le taux, la durée et l’accord dépendent de l’étude de votre dossier par le partenaire financier.',
};
