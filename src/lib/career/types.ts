/** Types de la rubrique Career / Campus (contrat de l'API /api/career et /api/campus). */
export type Labels = Record<string, string>;

export type CareerMeta = {
  contractTypes: Labels;
  professions: Labels;
  experienceLevels: Labels;
  schedules: Labels;
  salaryPeriods: Labels;
  specialties: Labels;
  languages: Labels;
  benefits: Labels;
  applicationStatuses: Labels;
  campusEventKinds: Labels;
  cvUnlockCost: number;
};

export type JobInfo = { experienceLevel: string | null; schedule: string | null; salaryMax: number | null; salaryPeriod: string | null; startDate: string | null };

import type { TagChip } from '../tags/types';

export type JobCard = {
  /** Tags communs (spécialités, compétences). */
  tags?: TagChip[];
  /** Donnée d'exemple (démo) : badge « Exemple ». */
  isExample?: boolean;
  id: string;
  slug: string;
  transaction: string;
  category: string;
  title: string;
  city: string;
  district: string | null;
  price: number | null;
  priceUnit: string | null;
  featured: boolean;
  verified: boolean;
  publisher: string | null;
  publishedAt: string | null;
  job?: JobInfo;
};

export type FeaturedJobCard = JobCard & { featuredKind: 'sponsored' | 'editorial'; promotionId: string };
export type JobSearch = { items: JobCard[]; featured?: FeaturedJobCard[]; /** Voir SearchResult (lib/immo/types.ts). */ featuredTotal?: number; total: number; page: number; perPage: number; pages: number; /** API injoignable : repli à annoncer « momentanément indisponible » (A05-3). */ unavailable?: boolean };

export type JobDetails = {
  experienceLevel: string;
  schedule: string;
  salaryMax?: number;
  salaryPeriod?: string;
  salaryVisible?: boolean;
  startDate?: string;
  endDate?: string;
  daysPerWeek?: number;
  specialties?: string[];
  languages?: string[];
  benefits?: string[];
  positions?: number;
  urgent?: boolean;
};

export type JobDetail = JobCard & {
  description: string;
  details: JobDetails;
  status?: string;
  rejectionReason?: string | null;
  expiresAt?: string | null;
  viewsCount?: number;
  contactsCount?: number;
};

export type CandidateProfile = {
  userId: string;
  headline: string;
  profession: string;
  specialties: string[];
  experienceLevel: string;
  yearsExperience: number;
  city: string;
  mobilityCities: string[];
  contractTypes: string[];
  availableFrom: string | null;
  summary: string | null;
  skills: string[];
  languages: string[];
  experiences: { title: string; employer: string; city?: string; from: string; to?: string }[];
  education: { diploma: string; school: string; year?: number }[];
  isStudent: boolean;
  school: string | null;
  graduationYear: number | null;
  visibility: 'applications_only' | 'searchable' | 'hidden';
  cvDocumentId: string | null;
};

export type CvMeta = { id: string; filename: string; sizeBytes: number; createdAt: string } | null;

export type MyApplication = {
  id: string;
  status: string;
  statusChangedAt: string;
  createdAt: string;
  job: { id: string; slug: string; title: string; city: string; transaction: string; category: string; status: string };
  organization: string | null;
};

export type ManagedJob = {
  id: string;
  slug: string;
  title: string;
  city: string;
  transaction: string;
  category: string;
  status: string;
  rejectionReason: string | null;
  publishedAt: string | null;
  expiresAt: string | null;
  viewsCount: number;
  canEdit: boolean;
  /** Suppression définitive : propriétaire de l'offre, et seulement sans candidature ni paiement liés. */
  canDelete?: boolean;
  deletable: boolean;
  blockers: ('applications' | 'access_requests' | 'orders' | 'payments' | 'registrations')[];
  applications: number;
  newApplications: number;
};

export type ReceivedApplication = {
  id: string;
  status: string;
  createdAt: string;
  statusChangedAt: string;
  candidate: { id: string; firstName: string; lastName: string };
  headline: string | null;
  experienceLevel: string | null;
  city: string | null;
};

export type AnonymousCandidate = {
  id: string;
  headline: string;
  profession: string;
  professionLabel: string;
  specialties: string[];
  experienceLevel: string;
  yearsExperience: number;
  city: string;
  mobilityCities: string[];
  contractTypes: string[];
  availableFrom: string | null;
  skills: string[];
  languages: string[];
  isStudent: boolean;
  graduationYear: number | null;
  hasCv: boolean;
  /** Profil de démonstration : signalé, jamais débloqué contre un crédit. */
  isExample?: boolean;
  updatedAt: string;
  unlocked?: boolean;
};

export type FullCandidate = AnonymousCandidate & Pick<CandidateProfile, 'summary' | 'experiences' | 'education' | 'school'>;

export type CandidateView =
  | { access: 'anonymous'; profile: AnonymousCandidate; unlockCost: number }
  | { access: 'unlocked' | 'applicant'; profile: FullCandidate; contact: { firstName: string; lastName: string; email: string; phone: string }; cv: CvMeta };

export type CampusEvent = {
  /** Donnée d'exemple (démo) : badge « Exemple ». */
  isExample?: boolean;
  id: string;
  slug: string;
  title: string;
  kind: string;
  description: string;
  city: string;
  venue: string | null;
  startsAt: string;
  endsAt: string | null;
  organizer: string | null;
  externalUrl: string | null;
};

export type CmsCard = { slug: string; title: string; excerpt: string | null; publishedAt?: string | null };
