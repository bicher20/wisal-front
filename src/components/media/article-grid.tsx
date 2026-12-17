import Link from 'next/link';
import type { ArticleList, ListFilters } from '@/lib/media/types';
import { ArticleCard } from './article-card';

/** Grille d'articles + pagination par liens (indexable, sans JavaScript). */
export function ArticleGrid({ list, basePath, filters }: { list: ArticleList; basePath: string; filters: ListFilters }) {
  const href = (page: number) => {
    const q = new URLSearchParams(Object.entries({ ...filters, page: page > 1 ? String(page) : undefined }).filter((e): e is [string, string] => typeof e[1] === 'string' && e[1] !== ''));
    const s = q.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {list.items.map((a, i) => (
          <ArticleCard key={a.path} article={a} priority={i < 3} />
        ))}
      </div>
      {list.pages > 1 && (
        <nav aria-label="Pagination" className="mt-8 flex items-center justify-between text-sm">
          {list.page > 1 ? (
            <Link href={href(list.page - 1)} rel="prev" className="rounded-xl border border-line bg-card px-4 py-2 font-semibold">Plus récents</Link>
          ) : (
            <span />
          )}
          <span className="text-subtle">Page {list.page} sur {list.pages}</span>
          {list.page < list.pages ? (
            <Link href={href(list.page + 1)} rel="next" className="rounded-xl border border-line bg-card px-4 py-2 font-semibold">Plus anciens</Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
