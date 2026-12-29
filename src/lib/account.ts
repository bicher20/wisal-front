import { clabel, ct, dictLabels, dictMap, dictRecord } from '@/lib/content/current';
import type { LeadConsents } from './consents';
import { RUBRICS } from './rubrics';
export type MyLead = { id: string; reference: string; rubric: string; rubricLabel?: string; type: string; createdAt: string; status: 'received' | 'in_progress' | 'answered' | 'transferred' | 'closed'; title?: string | null; /** Étape de la suite commune. Absente : API antérieure, `status` suffit. */ step?: LeadStep; callbackBy?: string | null; /** L'équipe attend un accord pour un partenaire. Absent : l'API ne le dit pas dans la liste. */ consentAsked?: boolean };

/** Détail d'une demande (GET /api/leads/mine/:id). */
export type MyLeadDetail = {
  id: string;
  reference: string;
  rubric: string;
  rubricLabel: string;
  type: string;
  title: string;
  status: MyLead['status'];
  /** Absente : API antérieure. */
  journey?: Journey;
  /** Demande d'aménagement ou de travaux : sa page. */
  projectRequestId?: string | null;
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

/** Où en est une demande : mêmes clés et mêmes mots que la fiche de l'équipe (`LEAD_STEPS` de l'API). */
export type LeadStep = MyLead['status'] | 'consent_requested' | 'cancelled';
// @dictionnaire statut.demande
export const LEAD_STEPS: Record<LeadStep, { label: string; hint: string; tone: string }> = dictLabels('statut.demande', {
  received: { label: 'Reçue', hint: 'Votre demande est enregistrée. Seule l’équipe Wisal la lit.', tone: 'bg-page text-subtle' },
  in_progress: { label: 'Prise en charge par Wisal', hint: 'Un conseiller lit votre demande et prend contact avec vous.', tone: 'bg-brand-soft text-brand-ink' },
  consent_requested: { label: 'Accord demandé', hint: 'Wisal vous dit à qui vos coordonnées seraient transmises. Vous acceptez ou non, nom par nom.', tone: 'bg-warning-soft text-warning' },
  transferred: { label: 'Transmise avec accord', hint: 'Seuls ceux que vous avez acceptés reçoivent vos coordonnées.', tone: 'bg-ok-soft text-ok' },
  answered: { label: 'Réponse reçue', hint: 'Les devis reçus s’affichent ici. Pour une offre suivie par l’équipe, votre conseiller vous en donne le détail.', tone: 'bg-ok-soft text-ok' },
  closed: { label: 'Clôturée', hint: 'La demande est terminée.', tone: 'bg-page text-subtle' },
  cancelled: { label: 'Annulée', hint: 'La demande est arrêtée : plus rien n’est transmis.', tone: 'bg-page text-subtle' },
});

/** Suite d'une demande, donnée par l'API avec ses libellés : chaque étape faite est un évènement enregistré. */
export type Journey = {
  step: LeadStep;
  stepLabel?: string;
  steps: { key: LeadStep; state: 'done' | 'waiting' | 'next'; at: string | null; names: string[]; label?: string; description?: string }[];
  /** Professionnels à qui le projet est présenté, sans coordonnées. */
  presentedTo: string[];
  retained: string | null;
  cancelledBy: 'client' | 'team' | null;
  /** Date limite du rappel promis ; nulle après une réponse. */
  callbackBy: string | null;
};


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
