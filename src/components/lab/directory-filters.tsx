'use client';

import { Button, Drawer, Input, Label, TextField } from '@heroui/react';
import { Funnel, MagnifyingGlass } from '@phosphor-icons/react/dist/ssr';
import { parseAsString, useQueryStates } from 'nuqs';
import { useState, useTransition } from 'react';
import { FilterSelect } from '@/components/ui/filter-select';
import type { LabMeta } from '@/lib/lab/types';
import { useDictionary } from '@/lib/content/use-dictionary';

const parsers = { q: parseAsString, city: parseAsString, workType: parseAsString, material: parseAsString, digital: parseAsString, verified: parseAsString, page: parseAsString };

/** Filtres de l'annuaire écrits dans l'URL ; panneau depuis le bas sur mobile (comme Immo et Equip). */
export function DirectoryFilters({ meta }: { meta: LabMeta }) {
  const allCities = useDictionary().t('commun.toutes_villes', 'Toutes les villes');
  const [q, setQ] = useQueryStates(parsers, { shallow: false, scroll: false });
  const [pending, startTransition] = useTransition();
  const [search, setSearch] = useState(q.q ?? '');
  const set = (patch: Partial<Record<keyof typeof parsers, string | null>>) => startTransition(() => void setQ({ ...patch, page: null }));
  const active = [q.q, q.city, q.workType, q.material, q.digital, q.verified].filter(Boolean).length;
  const groups = Object.entries(meta.workCategories);
  const workOptions: [string, string][] = groups.flatMap(([cat, label]) => [
    [`__${cat}`, `— ${label} —`] as [string, string],
    ...Object.entries(meta.workTypes)
      .filter(([, w]) => w.category === cat)
      .map(([k, w]) => [k, w.label] as [string, string]),
  ]).filter(([k]) => !k.startsWith('__'));

  const toggle = (key: 'digital' | 'verified', label: string) => {
    const on = q[key] === 'true';
    return (
      <button type="button" aria-pressed={on} onClick={() => set({ [key]: on ? null : 'true' })} className={`h-11 rounded-full border px-4 text-sm font-medium transition-colors ${on ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line bg-card text-subtle hover:text-ink'}`}>
        {label}
      </button>
    );
  };

  const body = (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.3fr)_repeat(3,minmax(0,1fr))] lg:items-end">
      <form
        role="search"
        className="sm:col-span-2 lg:col-span-1"
        onSubmit={(e) => {
          e.preventDefault();
          set({ q: search.trim() || null });
        }}
      >
        <TextField value={search} onChange={setSearch} className="w-full">
          <Label className="text-xs font-medium text-subtle-2">Rechercher</Label>
          <div className="relative">
            <MagnifyingGlass size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle-2" aria-hidden />
            <Input placeholder="Nom du laboratoire, spécialité…" className="h-11 w-full pl-9" />
          </div>
        </TextField>
      </form>
      <FilterSelect label="Ville" value={q.city} onChange={(v) => set({ city: v })} options={meta.cities.map((c) => [c, c])} allLabel={allCities} />
      <FilterSelect label="Type de travail" value={q.workType} onChange={(v) => set({ workType: v })} options={workOptions} allLabel="Tous les travaux" />
      <FilterSelect label="Matériau" value={q.material} onChange={(v) => set({ material: v })} options={Object.entries(meta.materials)} allLabel="Tous les matériaux" />
      <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
        {toggle('verified', 'Vérifiés uniquement')}
        {toggle('digital', 'Empreintes numériques')}
        {active > 0 && (
          <button type="button" onClick={() => { setSearch(''); set({ q: null, city: null, workType: null, material: null, digital: null, verified: null }); }} className="h-11 px-2 text-sm font-semibold text-brand-ink hover:underline">
            Effacer les filtres
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div aria-busy={pending}>
      <div className="hidden rounded-[var(--radius)] border border-line bg-card p-4 shadow-card lg:block">{body}</div>
      <div className="lg:hidden">
        <Drawer>
          <Button variant="outline" className="h-11 w-full bg-card font-semibold">
            <Funnel size={18} aria-hidden /> Filtres{active ? ` (${active})` : ''}
          </Button>
          <Drawer.Backdrop>
            <Drawer.Content placement="bottom">
              <Drawer.Dialog className="max-h-[90dvh]">
                <Drawer.CloseTrigger aria-label="Fermer les filtres" />
                <Drawer.Header>
                  <Drawer.Heading>Filtres</Drawer.Heading>
                </Drawer.Header>
                <Drawer.Body className="overflow-y-auto">{body}</Drawer.Body>
                <Drawer.Footer>
                  <Button slot="close" isPending={pending} className="h-12 w-full bg-brand font-semibold text-white">
                    Voir les laboratoires
                  </Button>
                </Drawer.Footer>
              </Drawer.Dialog>
            </Drawer.Content>
          </Drawer.Backdrop>
        </Drawer>
      </div>
    </div>
  );
}
