import Link from 'next/link';
import type { ComponentProps } from 'react';
import { dict } from '@/lib/content/dictionary';

const LIEN = 'inline-flex min-h-11 items-center rounded-full border-[1.5px] border-line-strong bg-card px-5 font-semibold text-brand-ink hover:border-brand';

type Href = ComponentProps<typeof Link>['href'];

/** Pagination des listes publiques : libellés modifiables dans l'admin (Libellés et listes > Menus et navigation). */
export async function Pagination({ page, pages, prev, next }: { page: number; pages: number; prev: Href; next: Href }) {
  const { t } = await dict();
  return (
    <nav aria-label={t('site.commun.pagination', 'Pagination')} className="flex items-center justify-between gap-3 pt-3 text-[0.9375rem]">
      {page > 1 ? <Link href={prev} className={LIEN}>{t('commun.precedent', 'Précédent')}</Link> : <span />}
      <span className="text-subtle">{t('commun.page', 'Page {page} sur {pages}', { page, pages })}</span>
      {page < pages ? <Link href={next} className={LIEN}>{t('commun.suivant', 'Suivant')}</Link> : <span />}
    </nav>
  );
}
