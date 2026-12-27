import Link from 'next/link';
import { Fragment } from 'react';
import { dict } from '@/lib/content/dictionary';
import { getRubrics } from '@/lib/content/rubrics';

/**
 * Élément du fil d'Ariane : une rubrique (nom suivi de la liste « rubriques » de l'admin), un texte du dictionnaire
 * (`t` : [clé, texte par défaut]) ou un libellé venant des données (nom d'annonce, de ville…). Sans `href` : page courante.
 */
export type Crumb = { rubric?: string; t?: [string, string]; label?: string; href?: string };

/** Fil d'Ariane des pages publiques : « Accueil » et noms modifiables dans l'admin (Libellés et listes). */
export async function Breadcrumb({ items, className = 'text-sm text-subtle-2' }: { items: Crumb[]; className?: string }) {
  const { t: tf } = await dict();
  const [{ t }, rubrics] = await Promise.all([dict(), getRubrics()]);
  const text = (c: Crumb) => (c.rubric ? (rubrics.find((r) => r.key === c.rubric)?.label ?? c.rubric) : c.t ? t(c.t[0], c.t[1]) : (c.label ?? ''));
  return (
    <nav aria-label={tf('site.commun.fil_d_ariane', 'Fil d’Ariane')} className={className}>
      <Link href="/" className="-my-3 inline-block py-3 hover:text-ink">{t('menu.breadcrumb_home', 'Accueil')}</Link>
      {items.map((c, i) => (
        <Fragment key={i}>
          {' '}
          <span aria-hidden>/</span>{' '}
          {c.href ? <Link href={c.href} className="-my-3 inline-block py-3 hover:text-ink">{text(c)}</Link> : <span className="text-subtle">{text(c)}</span>}
        </Fragment>
      ))}
    </nav>
  );
}
