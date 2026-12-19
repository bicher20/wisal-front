import { dict } from '@/lib/content/dictionary';
import Link from 'next/link';
import type { MediaCategory } from '@/lib/media/types';

/** Rubriques éditoriales en pastilles défilantes (mobile) ; la rubrique courante est mise en évidence. */
export async function CategoryNav({ categories, current }: { categories: MediaCategory[]; current?: string | 'guides' }) {
  const { t: tf } = await dict();
  const item = (href: string, label: string, active: boolean) => (
    <li key={href} className="shrink-0">
      <Link
        href={href}
        aria-current={active ? 'page' : undefined}
        className={`inline-flex h-10 items-center rounded-full border px-4 text-sm font-medium transition-colors ${active ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line bg-card text-subtle hover:text-ink'}`}
      >
        {label}
      </Link>
    </li>
  );
  return (
    <nav aria-label={tf('site.actualites.rubriques_des_actualites', 'Rubriques des actualités')} className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex gap-2 pb-1">
        {item('/media', tf('site.actualites.tout', 'Tout'), !current)}
        {item('/media/guides', tf('ariane.guides', 'Guides'), current === 'guides')}
        {categories.filter((c) => (c.count ?? 0) > 0 || c.slug === current).map((c) => item(`/media/categorie/${c.slug}`, c.name, current === c.slug))}
      </ul>
    </nav>
  );
}
