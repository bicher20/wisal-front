export type WorkType = { label: string; category: string; teeth: 'required' | 'optional' | 'none' };
export type ShadeSystems = Record<string, { label: string; values: string[] }>;
export type OrderStatus = 'sent' | 'received' | 'in_production' | 'try_in' | 'shipped' | 'delivered' | 'cancelled';

export type LabMeta = {
  workCategories: Record<string, string>;
  workTypes: Record<string, WorkType>;
  materials: Record<string, string>;
  shadeSystems: ShadeSystems;
  statuses: Record<OrderStatus, string>;
  teeth: { permanent: number[]; deciduous: number[] };
  cities: string[];
  files: { maxBytes: number; maxPerOrder: number; accepted: string[] };
};

export type LabCard = {
  /** Donnée d'exemple (démo) : badge « Exemple ». */
  isExample?: boolean;
  id: string;
  slug: string;
  name: string;
  city: string | null;
  verified: boolean;
  /** Un bon de travail peut lui être envoyé. Absent : API précédente (`verified`). */
  acceptsOrders?: boolean;
  description: string;
  workTypes: string[];
  materials: string[];
  citiesServed: string[];
  turnaroundDays: number | null;
  acceptsDigital: boolean;
  photo: string | null;
  photos: { large: string; small: string }[];
};
export type LabDetail = LabCard & { phone: string | null; website: string | null };
export type Directory = { items: LabCard[]; total: number; page: number; pages: number; /** API injoignable : repli à annoncer « momentanément indisponible » (A05-3). */ unavailable?: boolean };

export type LabOrder = {
  id: string;
  reference: string;
  labOrganizationId: string;
  patientRef: string;
  workType: string;
  workTypeLabel: string;
  teeth: number[];
  material: string | null;
  materialLabel: string | null;
  shadeSystem: string | null;
  shade: string | null;
  dueDate: string | null;
  notes: string;
  status: OrderStatus;
  statusLabel: string;
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
};
export type OrderListItem = LabOrder & { labName: string; dentistName: string; unreadMessages: number };
export type OrderDetail = {
  order: LabOrder;
  lab: { id: string; name: string; city: string | null; slug: string | null; phone: string | null } | null;
  dentist: { name: string; phone: string | null; email: string } | null;
  events: { status: OrderStatus; note: string | null; createdAt: string }[];
  role: { isDentist: boolean; isLab: boolean; isStaff: boolean };
  allowedTransitions: OrderStatus[];
  canCancel: boolean;
  files: { id: string; filename: string; mime: string; sizeBytes: number; createdAt: string; /** La personne peut retirer cette pièce ; absent : API antérieure. */ removable?: boolean }[];
};
export type MyLab = { id: string; name: string; city: string | null; verificationStatus: 'pending' | 'approved' | 'rejected'; role: string };
export type LabMessage = { id: string; body: string; fromLab: boolean; createdAt: string; authorFirst: string | null; mine: boolean };
