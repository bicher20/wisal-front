import Link from 'next/link';
import type { ReactNode } from 'react';
import { Breadcrumb } from '@/components/breadcrumb';
import { Unavailable } from '@/components/unavailable';
import { dict } from '@/lib/content/dictionary';
import { categoryTexts, searchHref, type CategoryPageData } from '@/lib/seo/categories';
import { breadcrumbLd, itemListLd, JsonLd } from '@/lib/seo/jsonld';
import { getRubrics } from '@/lib/content/rubrics';

type Props = {
  category: CategoryPageData;
  all: CategoryPageData[];
  /** Nombre de résultats affichés (phrase d'introduction). */
  total: number;
  items: { name: string; path: string }[];
  children: ReactNode;
  /** API injoignable : le nombre de contenus est inconnu, la phrase « aucun » serait fausse (A05-3). */
  unavailable?: boolean | undefined;
};

/**
 * Page catégorie (#51), même structure que les pages ville : réponse directe dès la première phrase (nombre de
 * contenus, catégorie), liste, texte d'introduction rédigé dans l'écran « Catégories » (description), puis maillage
 * vers les autres catégories de la rubrique (seulement celles qui ont du contenu) et vers la recherche filtrée.
 */
export async function CategoryPage({ category, all, total, items, children, unavailable }: Props) {
  const [{ t }, texts, rubrics] = await Promise.all([dict(), categoryTexts(category, total), getRubrics()]);
  const rubricName = rubrics.find((r) => r.key === category.rubric)?.label ?? category.rubric;
  const parent = category.parentSlug ? all.find((c) => c.slug === category.parentSlug) : null;
  const others = all.filter((c) => c.slug !== category.slug && c.count > 0 && !c.parentSlug).slice(0, 16);
  const children_ = all.filter((c) => c.parentSlug === category.slug && c.count > 0);
  // rien-en-dur: fil d'Ariane des données structurées (JSON-LD), non affiché
  const crumbs = [{ name: 'Accueil', path: '/' }, { name: rubricName, path: `/${category.rubric}` }, ...(parent ? [{ name: parent.label, path: parent.path }] : []), { name: category.label, path: category.path }];
  return (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8" data-category-page={category.rubric}>
      <JsonLd data={breadcrumbLd(crumbs)} />
      {items.length > 0 && <JsonLd data={itemListLd(texts.h1, items)} />}
      <Breadcrumb items={[{ rubric: category.rubric, href: `/${category.rubric}` }, ...(parent ? [{ label: parent.label, href: parent.path }] : []), { label: category.label }]} />
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-brand-ink sm:text-3xl">{texts.h1}</h1>
        {!unavailable && <p className="max-w-3xl text-subtle">{texts.intro}</p>}
        <p>
          <Link href={searchHref(category)} className="text-sm font-semibold text-brand-ink hover:underline">{t('categorie.affiner', 'Affiner la recherche')}</Link>
        </p>
      </header>
      {unavailable ? <Unavailable /> : children}
      {category.description && <p className="max-w-3xl whitespace-pre-line leading-[1.75] text-ink/90">{category.description}</p>}
      {(children_.length > 0 || others.length > 0) && (
        <aside className="border-t border-line pt-6">
          <h2 className="mb-2 text-base font-semibold text-brand-ink">{t('categorie.autres', 'Autres catégories')}</h2>
          <ul className="flex flex-wrap gap-2 text-sm">
            {[...children_, ...others].map((c) => (
              <li key={c.slug}>
                <Link href={c.path} className="inline-flex rounded-full border border-line px-3 py-1 text-subtle hover:border-line-strong hover:text-ink">
                  {c.label} ({c.count})
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </div>
  );
}
