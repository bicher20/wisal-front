/** Infos publiques de l'éditeur et du contact (GET /api/site/info), réglées dans l'admin (Paramètres › Société et contact). */
export type Bilingual = { fr: string; ar: string };
export type WhatsAppKind = 'page' | 'listing' | 'order' | 'payment';
export type SiteInfo = {
  company: {
    name: string;
    legalForm: Bilingual;
    capitalMad: number;
    rcNumber: string;
    rcCity: Bilingual;
    address: Bilingual;
    publicationDirector: Bilingual;
    /** Absents tant qu'ils ne sont pas renseignés : jamais de ligne vide affichée. */
    ice?: string;
    taxId?: string;
    legalLine: string;
  };
  contact: { phone: string; phoneHref: string; email: string; privacyEmail: string; hours: Bilingual };
  /** null : boutons WhatsApp désactivés dans l'admin. */
  whatsapp: {
    number: string;
    floating: boolean;
    messages: Record<WhatsAppKind, string>;
    include: string[];
    exclude: string[];
    paymentButton: boolean;
  } | null;
  termsVersion: string;
};
