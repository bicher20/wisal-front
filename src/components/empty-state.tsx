import { ct } from '@/lib/content/current';
import Link from 'next/link';
import type { ReactNode } from 'react';

export type EmptyLink = { href: string; label: string };

/**
 * État vide utile (Indeed, Welcome to the Jungle, Leboncoin, Airbnb) : jamais un cul-de-sac.
 * Un titre qui dit ce qui manque, une phrase qui dit quoi faire, une action principale
 * (souvent « Créer une alerte ») et des chemins de repli (élargir la recherche, rubrique proche).
 */
export function EmptyState({ title, text, action, links = [], compact = false }: { title: string; text?: string; action?: ReactNode; links?: EmptyLink[]; compact?: boolean }) {
  return (
    <div className={`rounded-[var(--radius)] border border-dashed border-line-strong bg-card text-center ${compact ? 'p-6' : 'p-10'}`} data-testid="empty-state">
      <p className="font-semibold text-ink">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-xl text-sm text-subtle">{text}</p>}
      {(action || links.length > 0) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {action}
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="inline-flex min-h-11 items-center rounded-full border border-line bg-card px-4 text-sm font-semibold text-ink hover:border-line-strong">
              {l.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Chemins de repli d'une recherche vide (Airbnb « retirer des filtres », Leboncoin « élargir ») :
 * toutes les villes si une ville est choisie, effacer les filtres s'il y en a, puis les liens proches.
 */
export function broaden(
  base: string,
  filters: Record<string, string | undefined>,
  related: EmptyLink[] = [],
  /** Libellés du dictionnaire (Libellés et listes > Pages de recherche / États vides) */
  labels: { allCities: string; clear: string; withoutQuery?: string } = { allCities: ct('commun.toutes_villes', 'Toutes les villes'), clear: ct('commun.effacer_filtres', 'Effacer les filtres') },
): EmptyLink[] {
  const active = Object.entries(filters).filter(([k, v]) => v && !['page', 'sort'].includes(k));
  const out: EmptyLink[] = [];
  // Recherche libre avec d'autres filtres : relancer sans le texte (les filtres sont gardés)
  if (filters.q && labels.withoutQuery && active.length > 1) {
    const rest = new URLSearchParams(active.filter(([k]) => k !== 'q') as [string, string][]);
    out.push({ href: `${base}?${rest.toString()}`, label: labels.withoutQuery });
  }
  if (filters.city && active.length > 1) {
    const rest = new URLSearchParams(active.filter(([k]) => k !== 'city') as [string, string][]);
    out.push({ href: `${base}?${rest.toString()}`, label: labels.allCities });
  }
  if (active.length) out.push({ href: base, label: labels.clear });
  return [...out, ...related];
}
