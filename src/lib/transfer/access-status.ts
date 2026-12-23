import type { MyAccessRequest } from './types';

/** États d'une demande d'accès, côté repreneur ; libellés modifiables dans l'admin (Libellés et listes > Statuts). */
// @dictionnaire statut.acces_dossier
export const ACCESS_STATUS_DEFAULT: Record<MyAccessRequest['status'], { label: string; tone: string }> = {
  requested: { label: 'En cours d’étude', tone: 'bg-page text-subtle' },
  prequalified: { label: 'Transmise au cédant', tone: 'bg-brand-soft text-brand-ink' },
  approved: { label: 'Dossier ouvert', tone: 'bg-ok-soft text-ok' },
  declined: { label: 'Non retenue', tone: 'bg-page text-subtle-2' },
};
