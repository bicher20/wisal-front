/** Projet de cabinet : types de l'API `/api/cabinet-projects` (contrat du 27/12/2026). Une étape n'a pas d'état stocké : l'API le calcule. */
export const STEPS = ['preparation', 'local', 'finance', 'design', 'build', 'equip', 'team', 'opening'] as const;
export type Step = (typeof STEPS)[number];
export type StepState = 'todo' | 'active' | 'waiting' | 'answered' | 'done' | 'skipped';
export type Mark = 'done' | 'skipped';
export const KINDS = ['creation', 'takeover', 'extension', 'equipment'] as const;
export type Kind = (typeof KINDS)[number];
export type ProjectStatus = 'active' | 'paused' | 'completed' | 'archived';
export type Vars = Record<string, string | number>;

export type RefKind = 'listing' | 'product' | 'professional' | 'order' | 'job_offer';
export type Simulation = { amountMad: number; months: number; purpose: string; mode: 'credit' | 'leasing'; monthlyMad: number };
export type ItemInput = { kind: RefKind; refId: string; step?: Step } | { kind: 'simulation'; data: Simulation };

export type ProjectItem = {
  id: string;
  kind: RefKind | 'simulation';
  refId: string | null;
  step: Step;
  title: string | null;
  subtitle: string | null;
  href: string | null;
  imageUrl: string | null;
  available: boolean;
  /** Simulation : le calcul ; offre d'emploi : son état. */
  data?: Partial<Simulation> & { status?: string };
  createdAt: string;
};
export type ProjectLead = {
  id: string;
  reference: string;
  rubric: string;
  type: string;
  title: string | null;
  step: Step;
  status: string;
  statusLabel: string;
  closed: boolean;
  createdAt: string;
  href: string;
  quotes?: { total: number; chosen: boolean };
};
export type NextAction = { key: string; step: Step; href: string; vars: Vars };
/** `hidden` : étape que le propriétaire ne partage pas ; l'API en tait l'état. */
export type StepSummary = { key: Step; state: StepState; hidden?: boolean };
export type ProjectSummary = {
  id: string;
  name: string;
  kind: Kind;
  status: ProjectStatus;
  city: string | null;
  role: 'owner' | 'member';
  steps: StepSummary[];
  progress: { done: number; total: number };
  nextAction: NextAction | null;
  openingDate: string | null;
  updatedAt: string;
};
export type StepDetail = StepSummary & { mark: Mark | null; dueDate: string | null; note: string | null; leads: ProjectLead[]; items: ProjectItem[] };
export type ProjectDetail = Omit<ProjectSummary, 'steps'> & {
  chairs: number | null;
  surfaceM2: number | null;
  budgetMad: number | null;
  sharedWith: { id: string; name: string } | null;
  createdAt: string;
  steps: StepDetail[];
  nextActions: NextAction[];
  documents: { id: string; filename: string; leadId: string; step: Step; createdAt: string; href: string }[];
  partners: { leadId: string; name: string; step: Step; consentAt: string }[];
  dates: { date: string; key: string; step: Step | null; vars: Vars }[];
  timeline: { at: string; key: string; step: Step | null; vars: Vars; href: string | null }[];
};
/** Le propriétaire modifie son projet tant qu'il n'est pas archivé (l'API refuse sinon). */
export const modifiable = (p: Pick<ProjectSummary, 'role' | 'status'>) => p.role === 'owner' && p.status !== 'archived';
/** Repères d'un projet : tous facultatifs. */
export type Reperes = { name: string; city: string; chairs: string; surfaceM2: string; budgetMad: string; openingDate: string };
export const SANS_REPERE: Reperes = { name: '', city: '', chairs: '', surfaceM2: '', budgetMad: '', openingDate: '' };
