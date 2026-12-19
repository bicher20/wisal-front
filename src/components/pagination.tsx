import Link from 'next/link';
import type { ComponentProps } from 'react';
import { dict } from '@/lib/content/dictionary';

type Href = ComponentProps<typeof Link>['href'];

/** Pagination des listes publiques : libellés modifiables dans l'admin (Libellés et listes > Menus et navigation). */
export async function Pagination({ page, pages, prev, next }: { page: number; pages: number; prev: Href; next: Href }) {
  const { t: tf } = await dict();
  const { t } = await dict();
  return (
    <nav aria-label={tf('site.commun.pagination', 'Pagination')} className="flex items-center justify-between pt-2 text-sm">
      {page > 1 ? <Link href={prev} className="rounded-xl border border-line bg-card px-4 py-2 font-semibold">{t('commun.precedent', 'Précédent')}</Link> : <span />}
      <span className="text-subtle">{t('commun.page', 'Page {page} sur {pages}', { page, pages })}</span>
      {page < pages ? <Link href={next} className="rounded-xl border border-line bg-card px-4 py-2 font-semibold">{t('commun.suivant', 'Suivant')}</Link> : <span />}
    </nav>
  );
}
