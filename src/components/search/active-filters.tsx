'use client';

import { X } from '@phosphor-icons/react/dist/ssr';
import { useDictionary } from '@/lib/content/use-dictionary';

export type ActiveFilter = { key: string; label: string };

/**
 * Filtres actifs d'une recherche (L8), visibles sur mobile comme sur ordinateur : une pastille par filtre,
 * chacune retirable, et « Tout réinitialiser ». Rien n'est affiché sans filtre actif.
 */
export function ActiveFilters({ filters, onRemove, onReset }: { filters: ActiveFilter[]; onRemove: (key: string) => void; onReset: () => void }) {
  const { t: tf } = useDictionary();
  if (filters.length === 0) return null;
  return (
    <div role="group" aria-label={tf('filtres_actifs.titre', 'Filtres actifs')} className="flex flex-wrap items-center gap-2" data-testid="active-filters">
      {filters.map((f) => (
        <button
          key={f.key}
          type="button"
          onClick={() => onRemove(f.key)}
          aria-label={tf('filtres_actifs.retirer', 'Retirer le filtre {filtre}', { filtre: f.label })}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-brand bg-brand-soft px-3 text-sm font-medium text-brand-ink hover:border-brand-ink"
        >
          {f.label}
          <X size={14} aria-hidden />
        </button>
      ))}
      <button type="button" onClick={onReset} className="min-h-9 px-2 text-sm font-semibold text-brand-ink hover:underline">
        {tf('filtres_actifs.tout_reinitialiser', 'Tout réinitialiser')}
      </button>
    </div>
  );
}
