'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { MagnifyingGlass, X } from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { clientFetch } from '@/lib/api';
import type { TagChip, TagFacet, TagOption } from '@/lib/tags/types';

/**
 * Choix de tags dans le vocabulaire Wisal (comme les compétences LinkedIn) : recherche, suggestions en boutons,
 * tags choisis retirables. Aucune création : la liste est gérée par l'équipe. Cibles tactiles de 44 px.
 */
export function TagPicker({
  label,
  description,
  facets,
  value,
  onChange,
  max = 10,
}: {
  label: string;
  description?: string;
  facets: TagFacet[];
  value: TagChip[];
  onChange: (v: TagChip[]) => void;
  max?: number;
}) {
  const { t: tf } = useDictionary();
  const id = useId();
  const [q, setQ] = useState('');
  const query = new URLSearchParams({ limit: '12', ...(q.trim() ? { q: q.trim() } : {}) });
  for (const f of facets) query.append('facet', f);
  const opts = useQuery({
    queryKey: ['tag-options', facets.join(','), q.trim()],
    queryFn: () => clientFetch<{ items: TagOption[] }>(`/api/tags?${query.toString()}`),
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  });
  const chosen = new Set(value.map((v) => v.slug));
  const suggestions = (opts.data?.items ?? []).filter((o) => !chosen.has(o.slug));
  const full = value.length >= max;
  return (
    <fieldset className="grid gap-2" aria-describedby={description ? `${id}-d` : undefined}>
      <legend className="mb-1 text-sm font-medium text-ink">{label}</legend>
      {description ? (
        <p id={`${id}-d`} className="text-xs text-subtle-2">
          {description}
        </p>
      ) : null}
      {value.length ? (
        <ul aria-label={`${label} choisies`} className="flex flex-wrap gap-2">
          {value.map((t) => (
            <li key={t.slug}>
              <button
                type="button"
                onClick={() => onChange(value.filter((x) => x.slug !== t.slug))}
                className="inline-flex h-11 items-center gap-1.5 rounded-full border border-brand bg-brand-soft pl-3 pr-2 text-sm font-medium text-brand-ink"
                aria-label={tf('site.commun.retirer_label', 'Retirer {label}', { label: t.label })}
              >
                {t.label} <X size={16} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <label className="relative mt-1 block">
        <span className="sr-only">{tf('site.commun.rechercher', 'Rechercher')}</span>
        <MagnifyingGlass size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle-2" aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          disabled={full}
          placeholder={full ? tf('site.commun.max_au_maximum', '{max} au maximum', { max }) : tf('site.commun.rechercher_dans_la_liste', 'Rechercher dans la liste')}
          className="h-11 w-full rounded-xl border border-line bg-card pl-10 pr-3 text-sm text-ink outline-none focus:border-brand disabled:opacity-60"
          data-testid="tag-picker-search"
        />
      </label>
      {!full ? (
        <div className="flex flex-wrap gap-2" aria-live="polite">
          {suggestions.map((o) => (
            <button
              key={o.slug}
              type="button"
              onClick={() => {
                onChange([...value, { slug: o.slug, label: o.label, facet: o.facet }]);
                setQ('');
              }}
              className="inline-flex h-11 items-center rounded-full border border-line bg-card px-3 text-sm text-subtle transition-colors hover:border-line-strong hover:text-ink"
            >
              + {o.label}
            </button>
          ))}
          {!suggestions.length && !opts.isFetching ? <p className="text-sm text-subtle">{tf('site.commun.aucun_resultat_dans_la_liste_choisissez', 'Aucun résultat dans la liste. Choisissez le terme le plus proche.')}</p> : null}
        </div>
      ) : null}
    </fieldset>
  );
}
