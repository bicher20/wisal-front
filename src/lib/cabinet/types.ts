/** Projet de cabinet : types de l'API `/api/cabinet-projects` (contrat du 27/12/2026). Une étape n'a pas d'état stocké : l'API le calcule. */
export const STEPS = ['preparation', 'local', 'finance', 'design', 'formalities', 'build', 'equip', 'team', 'opening'] as const;
export type Step = (typeof STEPS)[number];
export type StepState = 'todo' | 'active' | 'waiting' | 'answered' | 'blocked' | 'done' | 'skipped';
/** Ce que la personne dit d'une étape. */
export const MARKS = ['in_progress', 'blocked', 'done', 'skipped'] as const;
export type Mark = (typeof MARKS)[number];
export const BLOCK_MOTIVES = ['answer', 'document', 'budget', 'decision', 'other'] as const;
export type BlockMotive = (typeof BLOCK_MOTIVES)[number];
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
/** `reason` : clé de la raison, choisie par l'API sur des faits ; `since` : date du fait ; `prepare` : pièces réellement demandées. Absents d'une API antérieure. */
export type NextAction = { key: string; step: Step; href: string; vars: Vars; reason?: string; since?: string; prepare?: string[] };
/** Rien à faire : la plus ancienne démarche en cours, et depuis quand. */
export type Waiting = { key: 'reponse' | 'realisation'; step: Step; since: string | null; href: string; total: number };
/** `hidden` : étape que le propriétaire ne partage pas ; l'API en tait l'état. */
/**
 * `inProgress` : proposition retenue, chantier ou commande en route ; `reply` : étape bloquée, mais une réponse attend ;
 * `outdated` : la marque enregistrée est dépassée par une réponse plus récente.
 */
export type StepSummary = { key: Step; state: StepState; hidden?: boolean; inProgress?: boolean; reply?: boolean; outdated?: boolean };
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
  waiting?: Waiting | null;
  openingDate: string | null;
  updatedAt: string;
};
export type StepDetail = StepSummary & { mark: Mark | null; dueDate: string | null; note: string | null; leads: ProjectLead[]; items: ProjectItem[] } & Partial<{
  blockMotive: BlockMotive | null;
  blockReason: string | null;
  plannedMad: number | null;
  updatedAt: string | null;
  requiredDocuments: { leadId: string; reference: string; href: string; items: string[]; sent: number; toComplete: boolean }[];
}>;
export type Evenement = { at: string; key: string; step: Step | null; vars: Vars; href: string | null };
export type BudgetEtape = {
  step: Step;
  plannedMad: number | null;
  estimates: { kind: 'listing' | 'product' | 'simulation'; title: string | null; href: string | null; amountMad: number; unit: string; monthlyMad?: number; months?: number }[];
  /** Éléments gardés sans prix affiché. */
  unpriced: number;
  quotes: { reference: string; href: string; total: number; minMad: number | null; maxMad: number | null }[];
  confirmed: { source: 'quote' | 'order'; reference: string; href: string; amountMad: number | null }[];
};
export type Budget = { declaredMad: number | null; plannedMad: number | null; confirmedMad: number | null; partial: boolean; steps: BudgetEtape[] };
export type Demarche = { title: string; description: string; authority: string; url: string; verifiedAt: string };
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
  timeline: Evenement[];
  sinceLastVisit?: { at: string; total: number; items: Evenement[] } | null;
  budget?: Budget | null;
  formalities?: { published: boolean; items: Demarche[] } | null;
  /** Une demande est liée au projet : l'équipe Wisal voit ses étapes, et la raison d'un blocage. */
  teamSees?: boolean;
};
/** Le propriétaire modifie son projet tant qu'il n'est pas archivé (l'API refuse sinon). */
export const modifiable = (p: Pick<ProjectSummary, 'role' | 'status'>) => p.role === 'owner' && p.status !== 'archived';
/** Repères d'un projet : tous facultatifs. */
export type Reperes = { name: string; city: string; chairs: string; surfaceM2: string; budgetMad: string; openingDate: string };
export const SANS_REPERE: Reperes = { name: '', city: '', chairs: '', surfaceM2: '', budgetMad: '', openingDate: '' };
