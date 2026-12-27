import type { ReactNode } from 'react';
import { dict } from '@/lib/content/dictionary';
import { msg } from '@/lib/content/shared';
import { FeaturedBeacons } from './a-la-une-mesure';

/** Mise en avant rendue par l'API avec la recherche : les mêmes champs dans les trois rubriques d'annonces. */
export type MiseEnAvant = { id: string; promotionId: string; featuredKind: 'sponsored' | 'editorial'; isExample?: boolean };

const GENRE = {
  sponsored: { label: msg('site.immo.sponsorise', 'Sponsorisé'), hint: msg('site.immo.annonce_payee_par_l_annonceur', 'Annonce payée par l’annonceur') },
  editorial: { label: msg('site.immo.selection_wisal', 'Sélection Wisal'), hint: msg('site.immo.choisie_par_l_equipe_wisal', 'Choisie par l’équipe Wisal') },
};

/**
 * Pourquoi cette annonce est là. Rien pour un exemple (son badge « Exemple » le dit) : personne ne l'a payée ni choisie.
 * `court` : étiquette seule, à hauteur constante, l'explication restant lue.
 */
export async function EtiquetteUne({ annonce: l, court = false }: { annonce: MiseEnAvant; court?: boolean }) {
  const { tm } = await dict();
  if (l.isExample) return court ? <span className="block h-7" aria-hidden /> : null;
  const { label, hint } = GENRE[l.featuredKind];
  return (
    <span className={`flex items-center gap-2 text-sm ${court ? 'h-7' : ''}`} data-genre-une={l.featuredKind}>
      <span className={`shrink-0 rounded-full px-2.5 py-0.5 font-semibold ${l.featuredKind === 'sponsored' ? 'bg-card text-subtle ring-1 ring-line-strong' : 'bg-ok-soft text-ok'}`}>{tm(label)}</span>
      <span className={court ? 'sr-only' : 'text-subtle'}>{tm(hint)}</span>
    </span>
  );
}

/** Une ligne d'étiquettes se réserve seulement si une carte au moins en porte une. */
export const aDesEtiquettes = (items: MiseEnAvant[]): boolean => items.some((l) => !l.isExample);

/**
 * Encart « À la une » d'une page de résultats : une seule mise en avant avant les résultats, dite comme telle et hors du tri.
 * Les autres suivent la liste (`ALaUneSuite`) : aucune annonce visible n'est perdue, et le total de la page les compte.
 * Affichages et clics mesurés de façon agrégée, sans cookie ni donnée personnelle.
 */
export async function ALaUne<T extends MiseEnAvant>({ items, rendre }: { items: T[]; rendre: (l: T) => ReactNode }) {
  const { t: tf } = await dict();
  const l = items[0];
  if (!l) return null;
  return (
    <section aria-labelledby="a-la-une" className="flex flex-col gap-2" data-featured-list>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 id="a-la-une" className="text-lg font-semibold text-brand-ink">{tf('site.immo.a_la_une', 'À la une')}</h2>
        <EtiquetteUne annonce={l} />
      </div>
      <div data-promotion-id={l.promotionId}>{rendre(l)}</div>
      <FeaturedBeacons promotionIds={items.map((i) => i.promotionId)} />
    </section>
  );
}

/** Les mises en avant suivantes, après les résultats : bande à faire défiler sur téléphone, grille ensuite. */
export async function ALaUneSuite<T extends MiseEnAvant>({ items, rendre, colonnes = 'sm:grid-cols-2' }: { items: T[]; rendre: (l: T) => ReactNode; colonnes?: string }) {
  const { t: tf } = await dict();
  const suite = items.slice(1);
  if (!suite.length) return null;
  const etiquettes = aDesEtiquettes(suite);
  return (
    <section aria-labelledby="a-la-une-suite" className="mt-4 flex flex-col gap-3 border-t border-line pt-6" data-featured-list>
      <h2 id="a-la-une-suite" className="text-lg font-semibold text-brand-ink">{tf('site.une.autres', 'Autres annonces à la une')}</h2>
      <ul className={suite.length > 1 ? `bande sm:bande-fin sm:grid sm:gap-4 ${colonnes}` : 'grid'}>
        {suite.map((l) => (
          <li key={l.promotionId} data-promotion-id={l.promotionId} className={suite.length > 1 ? 'w-[85%] shrink-0 sm:w-auto' : ''}>
            {etiquettes && <div className="mb-1.5"><EtiquetteUne annonce={l} court /></div>}
            {rendre(l)}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Suite du total d'une liste : « 18 annonces, dont 2 à la une ». */
export async function dontUne(n: number | undefined): Promise<string> {
  const { t: tf } = await dict();
  return n ? `, ${tf('site.une.dont', 'dont {n} à la une', { n })}` : '';
}
