const TZ = 'Africa/Casablanca';

export function formatPriceMad(n: number | null | undefined): string {
  if (n === null || n === undefined) return 'Prix non communiqué';
  if (n === 0) return 'Gratuit';
  return `${new Intl.NumberFormat('fr-FR').format(n)} MAD`;
}

export function formatDay(d: string | Date): string {
  return new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ }).format(new Date(d));
}

export function formatTime(d: string | Date): string {
  return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: TZ }).format(new Date(d));
}

/** « mar. 12 mai 2026, 09:00 – 17:00 » ou sur plusieurs jours « 12 → 14 mai 2026 ». */
export function formatSessionDates(start: string | Date, end: string | Date): string {
  const s = new Date(start);
  const e = new Date(end);
  const sameDay = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeZone: TZ }).format(s) === new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeZone: TZ }).format(e);
  if (sameDay) return `${formatDay(s)}, ${formatTime(s)} – ${formatTime(e)}`;
  return `${formatDay(s)} → ${formatDay(e)}`;
}

export const FORMAT_SHORT: Record<string, string> = { in_person: 'Présentiel', live_online: 'En ligne', elearning: 'E-learning' };

export const REG_STATUS: Record<string, { label: string; tone: string }> = {
  confirmed: { label: 'Confirmée', tone: 'bg-ok-soft text-ok' },
  waitlisted: { label: 'Liste d’attente', tone: 'bg-brand-soft text-brand-ink' },
  cancelled: { label: 'Annulée', tone: 'bg-page text-subtle-2' },
  attended: { label: 'Présent(e)', tone: 'bg-ok-soft text-ok' },
  no_show: { label: 'Absent(e)', tone: 'bg-page text-subtle' },
  pending_payment: { label: 'En attente de paiement', tone: 'bg-brand-soft text-brand-ink' },
};

export const COURSE_STATUS: Record<string, { label: string; tone: string }> = {
  draft: { label: 'Brouillon', tone: 'bg-page text-subtle' },
  pending_review: { label: 'En modération', tone: 'bg-brand-soft text-brand-ink' },
  published: { label: 'Publiée', tone: 'bg-ok-soft text-ok' },
  rejected: { label: 'À corriger', tone: 'bg-danger/10 text-danger' },
  archived: { label: 'Archivée', tone: 'bg-page text-subtle-2' },
};

/** Valeur pour <input type="datetime-local"> à l'heure du Maroc. */
export function toLocalInput(d: string | Date | null | undefined): string {
  if (!d) return '';
  const parts = new Intl.DateTimeFormat('sv-SE', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ }).format(new Date(d));
  return parts.replace(' ', 'T');
}

/**
 * Saisie <input type="datetime-local"> (heure du Maroc) → ISO UTC.
 * Le Maroc est à UTC+1 sauf pendant le Ramadan (UTC+0) : on calcule le décalage réel à cette date.
 */
export function fromLocalInput(v: string): string | null {
  if (!v) return null;
  const asUtc = new Date(`${v}:00Z`);
  const shown = toLocalInput(asUtc);
  const diffMs = new Date(`${shown}:00Z`).getTime() - asUtc.getTime();
  return new Date(asUtc.getTime() - diffMs).toISOString();
}
