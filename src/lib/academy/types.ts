export type Dict = Record<string, string>;

export type AcademyMeta = { themes: Dict; formats: Dict; audiences: Dict; levels: Dict; languages: Dict; cities: string[] };

export type CourseCard = {
  /** Donnée d'exemple (démo) : badge « Exemple ». */
  isExample?: boolean;
  id: string;
  slug: string;
  title: string;
  summary: string;
  theme: string;
  format: 'in_person' | 'live_online' | 'elearning';
  level: string;
  language: string;
  audiences: string[];
  durationHours: number | null;
  accreditation: string | null;
  elearningPrice: number | null;
  publishedAt: string | null;
  organizationName: string;
  organizationVerified: boolean;
  nextStartsAt: string | null;
  nextCity: string | null;
  minPrice: number | null;
  upcomingSessions: number;
};

export type CourseSearch = { items: CourseCard[]; total: number; page: number; perPage: number; pages: number; /** API injoignable : repli à annoncer « momentanément indisponible » (A05-3). */ unavailable?: boolean };

export type MyRegistrationRef = { id: string; status: RegistrationStatus } | null;
export type RegistrationStatus = 'confirmed' | 'waitlisted' | 'cancelled' | 'attended' | 'no_show' | 'pending_payment';

export type PublicSession = {
  id: string;
  startsAt: string;
  endsAt: string;
  city: string | null;
  venue: string | null;
  price: number;
  capacity: number | null;
  seatsLeft: number | null;
  full: boolean;
  status: 'scheduled' | 'cancelled';
  cancelReason: string | null;
  registrationDeadline: string | null;
  registrationOpen: boolean;
  onlineUrl: string | null;
  myRegistration: MyRegistrationRef;
};

export type CourseDetail = {
  /** Tags communs (spécialités, thèmes, compétences). */
  tags?: import('../tags/types').TagChip[];
  /** Donnée d'exemple (démo) : badge « Exemple ». */
  isExample?: boolean;
  id: string;
  slug: string;
  status: string;
  title: string;
  summary: string;
  description: string;
  objectives: string[];
  theme: string;
  audiences: string[];
  level: string;
  format: CourseCard['format'];
  language: string;
  durationHours: number | null;
  trainers: string | null;
  accreditation: string | null;
  elearningPrice: number | null;
  elearningUrl: string | null;
  publishedAt: string | null;
  updatedAt: string;
  organization: { id: string | null; name: string | null; city: string | null; verified: boolean };
  canManage: boolean;
  /** Formations payantes réglées par carte sur Wisal (sinon auprès de l'organisateur). */
  cardPayment?: boolean;
  myRegistration: MyRegistrationRef;
  sessions: PublicSession[];
};

export type ManagedSession = {
  id: string;
  courseId: string;
  startsAt: string;
  endsAt: string;
  city: string | null;
  venue: string | null;
  onlineUrl: string | null;
  capacity: number | null;
  seatsTaken: number;
  price: number;
  registrationDeadline: string | null;
  status: 'scheduled' | 'cancelled';
  cancelReason: string | null;
  waitlisted: number;
};

export type ManagedCourse = {
  id: string;
  slug: string;
  organizationId: string | null;
  title: string;
  summary: string;
  description: string;
  objectives: string[];
  theme: string;
  audiences: string[];
  level: string;
  format: CourseCard['format'];
  language: string;
  durationHours: number | null;
  trainers: string | null;
  accreditation: string | null;
  elearningPrice: number | null;
  elearningUrl: string | null;
  status: 'draft' | 'pending_review' | 'published' | 'rejected' | 'archived';
  rejectionReason: string | null;
  updatedAt: string;
};

export type MyCourse = ManagedCourse & { organizationName: string; upcomingSessions: number; registrations: number; waitlisted: number };
export type CourseWithSessions = ManagedCourse & { sessions: ManagedSession[]; elearningEnrolled: number };

export type Registrant = { id: string; status: RegistrationStatus; message: string | null; createdAt: string; promotedAt: string | null; paidOnline?: boolean; paymentDueAt?: string | null; firstName: string; lastName: string; /** Nul tant que l'inscription n'est pas confirmée. */ email: string | null; phone: string | null };

export type MyRegistration = {
  id: string;
  status: RegistrationStatus;
  createdAt: string;
  paidOnline: boolean;
  paymentDueAt: string | null;
  canPay: boolean;
  priceMad: number;
  course: { id: string; slug: string; title: string; format: CourseCard['format']; organizationName: string };
  session: { id: string; startsAt: string; endsAt: string; city: string | null; venue: string | null; price: number; status: string; onlineUrl: string | null } | null;
  elearningUrl: string | null;
};
