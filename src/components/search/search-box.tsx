'use client';

import { Input, TextField } from '@heroui/react';
import { MagnifyingGlass, MapPin, X } from '@phosphor-icons/react/dist/ssr';
import { useRouter } from 'next/navigation';
import { parseAsString, useQueryStates } from 'nuqs';
import { useEffect, useId, useRef, useState, useTransition, type FormEvent, type KeyboardEvent } from 'react';
import { Label } from '@/components/ui/field-label';
import { useDictionary } from '@/lib/content/use-dictionary';
import { formatNumber } from '@/lib/format';
import { fetchSuggestions, SUGGEST_MIN_LENGTH, type SuggestRubric, type Suggestions } from '@/lib/search/suggest';

const parsers = { q: parseAsString, city: parseAsString, page: parseAsString };
const DEBOUNCE_MS = 250;

type Option = { id: string; kind: 'listing'; slug: string; title: string; city: string } | { id: string; kind: 'city'; name: string; count: number };

/**
 * Recherche libre d'une rubrique (L8) : le texte est écrit dans l'URL (`q`), l'API trie alors par pertinence.
 * Pendant la saisie, suggestions (annonces publiées et villes) en liste accessible (motif « combobox » ARIA 1.2) :
 * flèches pour parcourir, Entrée pour choisir ou lancer la recherche, Échap pour fermer.
 */
export function SearchBox({ rubric, placeholder }: { rubric: SuggestRubric; placeholder: string }) {
  const { t: tf } = useDictionary();
  const router = useRouter();
  const [params, setParams] = useQueryStates(parsers, { shallow: false, scroll: false });
  const [text, setText] = useState(params.q ?? '');
  const [data, setData] = useState<Suggestions>({ items: [], cities: [] });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [pending, startTransition] = useTransition();
  const listId = useId();
  const typed = useRef(false);

  // L'URL change (retour arrière, filtre retiré) : le champ suit (ajustement pendant le rendu, sans effet)
  const [urlQ, setUrlQ] = useState(params.q);
  if (urlQ !== params.q) {
    setUrlQ(params.q);
    setText(params.q ?? '');
  }

  useEffect(() => {
    if (!typed.current) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchSuggestions(text, rubric, controller.signal)
        .then((r) => {
          setData(r);
          setActive(-1);
          setOpen(r.items.length + r.cities.length > 0);
        })
        .catch(() => undefined);
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [text, rubric]);

  const options: Option[] =
    text.trim().length >= SUGGEST_MIN_LENGTH
      ? [
          ...data.items.map((i) => ({ id: `${listId}-a-${i.slug}`, kind: 'listing' as const, slug: i.slug, title: i.title, city: i.city })),
          ...data.cities.map((c) => ({ id: `${listId}-v-${c.name}`, kind: 'city' as const, name: c.name, count: c.count })),
        ]
      : [];

  const submit = (value: string) => {
    setOpen(false);
    typed.current = false;
    startTransition(() => void setParams({ q: value.trim() || null, page: null }));
  };

  const choose = (o: Option) => {
    setOpen(false);
    typed.current = false;
    if (o.kind === 'listing') {
      router.push(`/${rubric}/annonce/${o.slug}`);
      return;
    }
    // Ville : devient le filtre « ville » ; la recherche libre est retirée (elle portait sur ce nom)
    setText('');
    startTransition(() => void setParams({ city: o.name, q: null, page: null }));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && options.length) {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % options.length);
    } else if (e.key === 'ArrowUp' && options.length) {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i <= 0 ? options.length - 1 : i - 1));
    } else if (e.key === 'Escape') {
      setOpen(false);
      setActive(-1);
    } else if (e.key === 'Enter' && open && active >= 0 && options[active]) {
      e.preventDefault();
      choose(options[active]);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit(text);
  };

  const listings = options.filter((o) => o.kind === 'listing');
  const cities = options.filter((o) => o.kind === 'city');
  const showList = open && options.length > 0;

  const optionRow = (o: Option) => {
    const index = options.indexOf(o);
    return (
      <li
        key={o.id}
        id={o.id}
        role="option"
        aria-selected={index === active}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => choose(o)}
        onMouseEnter={() => setActive(index)}
        className={`flex cursor-pointer items-start gap-2 rounded-xl px-3 py-2 text-sm ${index === active ? 'bg-page text-ink' : 'text-ink'}`}
      >
        {o.kind === 'listing' ? (
          <>
            <MagnifyingGlass size={16} className="mt-0.5 shrink-0 text-subtle-2" aria-hidden />
            <span className="min-w-0">
              <span className="block truncate">{o.title}</span>
              <span className="block text-xs text-subtle">{o.city}</span>
            </span>
          </>
        ) : (
          <>
            <MapPin size={16} className="mt-0.5 shrink-0 text-subtle-2" aria-hidden />
            <span className="min-w-0">
              <span className="block">{o.name}</span>
              <span className="block text-xs text-subtle">
                {o.count > 1 ? tf('recherche.ville_compte_n', '{n} annonces', { n: formatNumber(o.count) }) : tf('recherche.ville_compte_1', '{n} annonce', { n: formatNumber(o.count) })}
              </span>
            </span>
          </>
        )}
      </li>
    );
  };

  return (
    <form role="search" onSubmit={onSubmit} aria-busy={pending} className="relative flex items-end gap-2">
      <TextField value={text} onChange={(v) => {
        typed.current = true;
        setText(v);
        if (!v.trim()) setOpen(false);
      }} className="relative w-full">
        <Label className="text-xs font-medium text-subtle-2 max-lg:sr-only">{tf('recherche.champ', 'Rechercher')}</Label>
        <Input
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={showList && active >= 0 ? options[active]?.id : undefined}
          autoComplete="off"
          enterKeyHint="search"
          maxLength={100}
          placeholder={placeholder}
          onKeyDown={onKeyDown}
          onBlur={() => setOpen(false)}
          onFocus={() => options.length > 0 && typed.current && setOpen(true)}
          className="h-11 pe-10"
        />
        {text && (
          <button
            type="button"
            onClick={() => {
              setText('');
              setOpen(false);
              if (params.q) submit('');
            }}
            aria-label={tf('recherche.effacer', 'Effacer la recherche')}
            className="absolute end-2 bottom-1.5 flex h-8 w-8 items-center justify-center rounded-full text-subtle hover:text-ink"
          >
            <X size={16} aria-hidden />
          </button>
        )}
      </TextField>
      <button type="submit" className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover">
        <MagnifyingGlass size={18} aria-hidden />
        <span className="hidden sm:inline">{tf('recherche.bouton', 'Rechercher')}</span>
        <span className="sr-only sm:hidden">{tf('recherche.bouton', 'Rechercher')}</span>
      </button>
      <div
        id={listId}
        role="listbox"
        aria-label={tf('recherche.suggestions', 'Suggestions')}
        hidden={!showList}
        className="absolute inset-x-0 top-full z-30 mt-2 max-h-80 overflow-y-auto rounded-2xl bg-card p-2 shadow-float"
      >
        {listings.length > 0 && (
          <ul role="group" aria-label={tf('recherche.groupe_annonces', 'Annonces')} className="grid gap-0.5">
            {listings.map(optionRow)}
          </ul>
        )}
        {cities.length > 0 && (
          <ul role="group" aria-label={tf('recherche.groupe_villes', 'Villes')} className={`grid gap-0.5 ${listings.length ? 'mt-1 border-t border-line pt-1' : ''}`}>
            {cities.map(optionRow)}
          </ul>
        )}
      </div>
    </form>
  );
}
