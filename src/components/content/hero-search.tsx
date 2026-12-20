'use client';

import { ListBox, Select } from '@heroui/react';
import { MagnifyingGlass } from '@phosphor-icons/react/dist/ssr';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Label } from '@/components/ui/field-label';
import { useDictionary } from '@/lib/content/use-dictionary';

type Target = { key: string; label: string; href: string };

/**
 * Recherche du bandeau d'accueil (maquette piste A) : « Je cherche » (rubriques choisies dans l'admin) + ville, dans une
 * pilule blanche. Sans JavaScript, le formulaire part vers la première rubrique (attribut action) avec la ville saisie.
 * Une seule rubrique proposée : simple champ ville, comme avant.
 */
export function HeroSearch({ targets, action, cityLabel, placeholder, submitLabel }: { targets: Target[]; action: string; cityLabel: string; placeholder?: string | undefined; submitLabel: string }) {
  const { t: tf } = useDictionary();
  const router = useRouter();
  const [target, setTarget] = useState(targets[0]?.key ?? '');
  const href = targets.find((x) => x.key === target)?.href ?? action;
  return (
    <form
      action={href}
      onSubmit={(e) => {
        e.preventDefault();
        const city = String(new FormData(e.currentTarget).get('city') ?? '').trim();
        router.push(city ? `${href}?city=${encodeURIComponent(city)}` : href);
      }}
      className="flex w-full max-w-[40rem] flex-col gap-1 rounded-[1.75rem] bg-card p-2 shadow-raised sm:flex-row sm:items-center sm:rounded-full"
    >
      {targets.length > 1 && (
        <>
          <Select value={target} onChange={(v) => v && setTarget(String(v))} className="hero-search__select min-w-0 flex-1">
            <Label className="px-5 pt-2 text-xs font-semibold text-brand-ink sm:pt-1">{tf('site.accueil.je_cherche', 'Je cherche')}</Label>
            <Select.Trigger className="hero-search__trigger">
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {targets.map((x) => (
                  <ListBox.Item key={x.key} id={x.key} textValue={x.label}>
                    {x.label}
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>
          <span aria-hidden className="mx-5 h-px bg-line sm:mx-0 sm:h-9 sm:w-px" />
        </>
      )}
      <label className="flex min-w-0 flex-1 flex-col gap-0.5 px-5 py-2 sm:py-1">
        <span className="text-xs font-semibold text-brand-ink">{cityLabel}</span>
        <input name="city" placeholder={placeholder} autoComplete="address-level2" className="h-7 w-full bg-transparent text-base text-ink outline-none placeholder:text-subtle-2" />
      </label>
      <button className="inline-flex h-14 shrink-0 items-center justify-center gap-2.5 rounded-full bg-navy px-6 text-base font-semibold text-white transition-colors hover:bg-navy-raised">
        <MagnifyingGlass size={18} weight="bold" aria-hidden />
        {submitLabel}
      </button>
    </form>
  );
}
