import type { Journey, LeadStep } from '@/lib/account';
import type { ProjectProfessional } from '@/lib/consents';
export type Rubric = 'design' | 'build';

export type DesignBuildMeta = {
  designServices: Record<string, string>;
  buildTrades: Record<string, string>;
  timelines: Record<string, string>;
  premises: Record<string, string>;
  priceUnits: Record<string, string>;
  /** Mesures demandées selon l'état du local : la règle de l'API. Absente : API antérieure. */
  sizeRules?: SizeRules;
};
export type SizeField = 'surfaceM2' | 'chairs';
export type SizeRules = { unknownPremises: string[]; required: Record<Rubric, SizeField[]> };

export type ProPhoto = { /** Rendue au professionnel et à l'équipe : voir lib/media/origine.ts. */ origine?: import('@/lib/media/origine').Origine; id: string; caption: string | null; large: string; small: string; width: number; height: number };

export type ProCard = {
  /** Donnée d'exemple (démo) : badge « Exemple ». */
  isExample?: boolean;
  id: string;
  slug: string;
  name: string;
  verified: boolean;
  rubrics: Rubric[];
  headline: string;
  services: string[];
  cities: string[];
  priceMinMad: number | null;
  priceMaxMad: number | null;
  priceUnit: 'per_m2' | 'per_project' | 'per_day' | null;
  yearsExperience: number | null;
  dentalProjectsCount: number | null;
  cover: string | null;
  photosCount: number;
};

export type ProDetail = ProCard & { description: string; website: string | null; photos: ProPhoto[]; publishedAt: string | null };

export type ProSearch = { items: ProCard[]; total: number; page: number; perPage: number; pages: number; /** API injoignable : repli à annoncer « momentanément indisponible » (A05-3). */ unavailable?: boolean };

export type Inspiration = {
  /** Donnée d'exemple (démo) : badge « Exemple ». */
  isExample?: boolean;
  id: string;
  slug: string;
  rubric: Rubric;
  title: string;
  description: string;
  tags: string[];
  image: { large: string; small: string } | null;
  width: number | null;
  height: number | null;
};

export type ProjectStatus = 'received' | 'forwarded' | 'quoted' | 'in_progress' | 'completed' | 'cancelled';

export type MyProjectItem = { id: string; reference: string; rubric: Rubric; city: string; status: ProjectStatus; /** Étape de la suite commune ; absente : API antérieure. */ step?: LeadStep; createdAt: string; quotesCount?: number };

export type ProjectQuote = {
  forwardId: string;
  profileSlug: string;
  proName: string;
  verified: boolean;
  quoteId: string | null;
  amountMad: number | null;
  delayWeeks: number | null;
  message: string | null;
  validUntil: string | null;
  documentId: string | null;
  quotedAt: string | null;
  /** Proposition retenue par le praticien ; absent : API antérieure, le choix n'est pas proposé. */
  chosen?: boolean;
};

export type MyProject = {
  id: string;
  reference: string;
  rubric: Rubric;
  city: string;
  status: ProjectStatus;
  /** Où en est la demande ; absente : API antérieure. */
  journey?: Journey;
  details: Record<string, unknown>;
  message: string | null;
  listingId: string | null;
  partnerConsent: boolean;
  /** Professionnels sollicités et accord donné à chacun ; absent : API antérieure. */
  professionals?: ProjectProfessional[];
  createdAt: string;
  timeline: { type: string; note: string | null; createdAt: string }[];
  quotes: ProjectQuote[];
  documents: { id: string; filename: string; mime: string; sizeBytes: number; createdAt: string }[];
};

export type ProRequestItem = {
  forwardId: string;
  reference: string;
  rubric: Rubric;
  city: string;
  details: Record<string, unknown>;
  projectStatus: ProjectStatus;
  status: 'sent' | 'viewed' | 'quoted' | 'declined';
  profileName: string;
  hasQuote: boolean;
  forwardedAt: string;
};

export type ProRequestDetail = {
  forwardId: string;
  reference: string;
  rubric: Rubric;
  city: string;
  details: Record<string, unknown>;
  message: string | null;
  noteFromWisal: string | null;
  status: 'viewed' | 'quoted' | 'declined';
  projectStatus: ProjectStatus;
  contact: { name: string; email: string | null; phone: string | null } | null;
  documents: { id: string; filename: string; mime: string; sizeBytes: number }[];
  quote: { amountMad: number | null; delayWeeks: number | null; message: string; documentId: string | null } | null;
  forwardedAt: string;
};

export type MyProfile = ProCard & {
  status: 'draft' | 'pending' | 'published' | 'rejected' | 'suspended';
  rejectionReason: string | null;
  description: string;
  website: string | null;
  organizationName: string;
  role: 'owner' | 'admin' | 'member';
  photos: ProPhoto[];
};
