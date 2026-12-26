import { ct } from '@/lib/content/current';
import { dictLabels, dictRecord } from '@/lib/content/current';
import { fuseauMaroc } from '@/lib/fuseau';

export function formatPriceMad(n: number | null | undefined): string {
  if (n === null || n === undefined) return ct('site.formation.prix_non_communique', 'Prix non communiqué');
  if (n === 0) return ct('site.formation.gratuit', 'Gratuit');
  return ct('site.formation.montant_mad', '{montant} MAD', { montant: new Intl.NumberFormat('fr-FR').format(n) });
}

export function formatDay(d: string | Date): string {
  return new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: fuseauMaroc(new Date(d)) }).format(new Date(d));
}

export function formatTime(d: string | Date): string {
  return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: fuseauMaroc(new Date(d)) }).format(new Date(d));
}

/** « mar. 12 mai 2026, 09:00 – 17:00 » ou sur plusieurs jours « 12 → 14 mai 2026 ». */
export function formatSessionDates(start: string | Date, end: string | Date): string {
  const s = new Date(start);
  const e = new Date(end);
  const sameDay = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeZone: fuseauMaroc(s) }).format(s) === new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeZone: fuseauMaroc(e) }).format(e);
  if (sameDay) return `${formatDay(s)}, ${formatTime(s)} – ${formatTime(e)}`;
  return `${formatDay(s)} → ${formatDay(e)}`;
}

// @dictionnaire option.format_formation_court
export const FORMAT_SHORT: Record<string, string> = dictRecord('option.format_formation_court', { in_person: 'Présentiel', live_online: 'En ligne', elearning: 'E-learning' });

// @dictionnaire statut.inscription_formation
export const REG_STATUS: Record<string, { label: string; tone: string }> = dictLabels('statut.inscription_formation', {
  confirmed: { label: 'Confirmée', tone: 'bg-ok-soft text-ok' },
  waitlisted: { label: 'Liste d’attente', tone: 'bg-brand-soft text-brand-ink' },
  cancelled: { label: 'Annulée', tone: 'bg-page text-subtle-2' },
  attended: { label: 'Présent(e)', tone: 'bg-ok-soft text-ok' },
  no_show: { label: 'Absent(e)', tone: 'bg-page text-subtle' },
  pending_payment: { label: 'En attente de paiement', tone: 'bg-brand-soft text-brand-ink' },
});

// @dictionnaire statut.formation
export const COURSE_STATUS: Record<string, { label: string; tone: string }> = dictLabels('statut.formation', {
  draft: { label: 'Brouillon', tone: 'bg-page text-subtle' },
  pending_review: { label: 'En modération', tone: 'bg-brand-soft text-brand-ink' },
  published: { label: 'Publiée', tone: 'bg-ok-soft text-ok' },
  rejected: { label: 'À corriger', tone: 'bg-danger/10 text-danger' },
  archived: { label: 'Archivée', tone: 'bg-page text-subtle-2' },
});

/** Valeur pour <input type="datetime-local"> à l'heure du Maroc. */
export function toLocalInput(d: string | Date | null | undefined): string {
  if (!d) return '';
  const parts = new Intl.DateTimeFormat('sv-SE', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: fuseauMaroc(new Date(d)) }).format(new Date(d));
  return parts.replace(' ', 'T');
}

/**
 * Saisie <input type="datetime-local"> (heure du Maroc) → ISO UTC.
 * Le décalage du Maroc a changé plusieurs fois (fuseau.ts) : on calcule celui de cette date.
 */
export function fromLocalInput(v: string): string | null {
  if (!v) return null;
  const asUtc = new Date(`${v}:00Z`);
  const shown = toLocalInput(asUtc);
  const diffMs = new Date(`${shown}:00Z`).getTime() - asUtc.getTime();
  return new Date(asUtc.getTime() - diffMs).toISOString();
}
