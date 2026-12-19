import { dict } from '@/lib/content/dictionary';
import Link from 'next/link';
import type { ArticleList, ListFilters } from '@/lib/media/types';
import { ArticleCard } from './article-card';

/** Grille d'articles + pagination par liens (indexable, sans JavaScript). */
export async function ArticleGrid({ list, basePath, filters }: { list: ArticleList; basePath: string; filters: ListFilters }) {
  const { t: tf } = await dict();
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
        <nav aria-label={tf('site.actualites.pagination', 'Pagination')} className="mt-8 flex items-center justify-between text-sm">
          {list.page > 1 ? (
            <Link href={href(list.page - 1)} rel="prev" className="rounded-xl border border-line bg-card px-4 py-2 font-semibold">{tf('site.actualites.plus_recents', 'Plus récents')}</Link>
          ) : (
            <span />
          )}
          <span className="text-subtle">{tf('site.actualites.page', 'Page') + ' '}{list.page}{' ' + tf('site.actualites.sur', 'sur') + ' '}{list.pages}</span>
          {list.page < list.pages ? (
            <Link href={href(list.page + 1)} rel="next" className="rounded-xl border border-line bg-card px-4 py-2 font-semibold">{tf('site.actualites.plus_anciens', 'Plus anciens')}</Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
