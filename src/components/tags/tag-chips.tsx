import { ct } from '@/lib/content/current';
import Link from 'next/link';
import type { TagChip } from '@/lib/tags/types';

/**
 * Puces de tags cliquables. `hrefFor` : liste filtrée de la rubrique (ex. `/career?tag=…`) ;
 * par défaut la page du tag, commune à toutes les rubriques. Cible tactile ≥ 44 px (zone de clic étendue).
 */
export function TagChips({ tags, hrefFor, label = ct('site.commun.tags', 'Tags'), max }: { tags: TagChip[]; hrefFor?: (slug: string) => string; label?: string; max?: number }) {
  if (!tags.length) return null;
  const shown = max ? tags.slice(0, max) : tags;
  return (
    <ul aria-label={label} className="flex flex-wrap gap-2">
      {shown.map((t) => (
        <li key={t.slug}>
          <Link
            href={hrefFor ? hrefFor(t.slug) : `/tags/${t.slug}`}
            className="relative inline-flex min-h-8 items-center rounded-full border border-line bg-page px-3 py-1 text-sm text-subtle transition-colors before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-[''] hover:border-line-strong hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {t.label}
          </Link>
        </li>
      ))}
      {max && tags.length > max ? <li className="inline-flex min-h-8 items-center px-1 text-sm text-subtle">+{tags.length - max}</li> : null}
    </ul>
  );
}
