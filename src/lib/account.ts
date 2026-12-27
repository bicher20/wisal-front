import { clabel, ct, dictLabels, dictMap, dictRecord } from '@/lib/content/current';
import type { LeadConsents } from './consents';
import { RUBRICS } from './rubrics';
export type MyLead = { id: string; reference: string; rubric: string; rubricLabel?: string; type: string; createdAt: string; status: 'received' | 'in_progress' | 'answered' | 'transferred' | 'closed'; title?: string | null; /** L'équipe attend un accord pour un partenaire. Absent : l'API ne le dit pas dans la liste. */ consentAsked?: boolean };

/** Détail d'une demande (GET /api/leads/mine/:id). */
export type MyLeadDetail = {
  id: string;
  reference: string;
  rubric: string;
  rubricLabel: string;
  type: string;
  title: string;
  status: MyLead['status'];
  city: string | null;
  message: string | null;
  data: Record<string, unknown>;
  createdAt: string;
  firstContactAt: string | null;
  closedAt: string | null;
  documents: { id: string; filename: string; mime: string; sizeBytes: number; createdAt: string }[];
  canAddDocuments: boolean;
  /** Absents : API antérieure aux accords par partenaire. */
} & Partial<LeadConsents>;

// @dictionnaire statut.demande
export const LEAD_STATUS: Record<MyLead['status'], { label: string; tone: string }> = dictLabels('statut.demande', {
  received: { label: 'Reçue', tone: 'bg-page text-subtle' },
  in_progress: { label: 'En cours', tone: 'bg-brand-soft text-brand-ink' },
  answered: { label: 'Offre envoyée', tone: 'bg-ok-soft text-ok' },
  transferred: { label: 'Transmise au partenaire', tone: 'bg-ok-soft text-ok' },
  closed: { label: 'Clôturée', tone: 'bg-page text-subtle-2' },
});

// @dictionnaire option.type_demande
export const LEAD_TYPE: Record<string, string> = dictRecord('option.type_demande', {
  contact_annonce: 'Contact sur une annonce',
  demande_financement: 'Demande de financement',
  demande_credits: 'Demande de crédits',
  devis: 'Demande de devis',
  demande_dossier: 'Accès à un dossier de cession',
  financement_reprise: 'Financement d’une reprise',
  cession_cabinet: 'Cession de cabinet',
  demande_devis: 'Demande de devis',
  demande_demo: 'Demande de démonstration',
  demande_rappel: 'Demande de rappel',
});

// @dictionnaire rubriques (et espace.demandes.rubrique_compte)
export const RUBRIC_LABEL: Record<string, string> = dictMap<Record<string, string>>({ account: 'Compte', ...Object.fromEntries(RUBRICS.map((r) => [r.key, r.label])) }, (k, v) =>
  k === 'account' ? ct('espace.demandes.rubrique_compte', 'Compte') : clabel('rubriques', k, v),
);

/** Libellé de rubrique d'une demande : celui de l'API (« Compte » pour les crédits…), sinon table locale. */
export function leadRubricLabel(lead: Pick<MyLead, 'rubric' | 'rubricLabel'>): string {
  return lead.rubricLabel ?? RUBRIC_LABEL[lead.rubric] ?? lead.rubric;
}

export type Conversation = { id: string; subject: string; status: 'open' | 'closed'; userUnread: number; lastMessageAt: string; leadId: string | null };
export type Message = { id: string; conversationId: string; authorId: string; fromStaff: boolean; body: string; createdAt: string };
