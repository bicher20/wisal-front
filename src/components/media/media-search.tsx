import { MagnifyingGlass } from '@phosphor-icons/react/dist/ssr';

/** Recherche dans les articles : simple formulaire GET (fonctionne sans JavaScript, URL partageable). */
export function MediaSearch({ defaultValue }: { defaultValue?: string }) {
  return (
    <form action="/media" role="search" className="flex w-full items-center gap-2 rounded-xl border border-line-strong bg-card px-3 sm:max-w-sm">
      <MagnifyingGlass size={18} className="shrink-0 text-subtle-2" aria-hidden />
      <label htmlFor="media-q" className="sr-only">
        Rechercher un article
      </label>
      <input id="media-q" name="q" type="search" defaultValue={defaultValue} placeholder="Rechercher un article, un guide…" maxLength={100} className="h-11 w-full bg-transparent text-sm text-ink outline-none placeholder:text-subtle-2" />
    </form>
  );
}
