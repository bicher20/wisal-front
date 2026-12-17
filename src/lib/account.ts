export type MyLead = { id: string; reference: string; rubric: string; type: string; createdAt: string; status: 'received' | 'in_progress' | 'answered' | 'transferred' | 'closed'; title?: string | null };

export const LEAD_STATUS: Record<MyLead['status'], { label: string; tone: string }> = {
  received: { label: 'Reçue', tone: 'bg-page text-subtle' },
  in_progress: { label: 'En cours', tone: 'bg-brand-soft text-brand-ink' },
  answered: { label: 'Offre envoyée', tone: 'bg-ok-soft text-ok' },
  transferred: { label: 'Transmise au partenaire', tone: 'bg-ok-soft text-ok' },
  closed: { label: 'Clôturée', tone: 'bg-page text-subtle-2' },
};

export const LEAD_TYPE: Record<string, string> = {
  contact_annonce: 'Contact sur une annonce',
  demande_financement: 'Demande de financement',
  demande_credits: 'Demande de crédits',
  devis: 'Demande de devis',
  demande_dossier: 'Accès à un dossier de cession',
  financement_reprise: 'Financement d’une reprise',
};

export const RUBRIC_LABEL: Record<string, string> = { immo: 'Immo', transfer: 'Transfer', finance: 'Finance', equip: 'Equip', career: 'Career', academy: 'Academy' };

export type Conversation = { id: string; subject: string; status: 'open' | 'closed'; userUnread: number; lastMessageAt: string; leadId: string | null };
export type Message = { id: string; conversationId: string; authorId: string; fromStaff: boolean; body: string; createdAt: string };
