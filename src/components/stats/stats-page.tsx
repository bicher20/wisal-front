'use client';

import { useEffect, useRef } from 'react';
import { setPageContext, track } from '@/lib/stats/tracker';

type Scalar = string | number | boolean | null | undefined;

/**
 * Fiche consultée (annonce, offre, formation, produit, professionnel, laboratoire, article) : pose le contexte de la page
 * (rubrique, catégorie, ville, « À la une », exemple) pour les événements suivants (contact, partage) et envoie
 * `fiche_vue` une fois. Aucune donnée personnelle : identifiants publics (rubrique, slugs) seulement.
 */
export function StatsFiche({ rubrique, categorie, ville, aLaUne, exemple, type }: { rubrique: string; categorie?: Scalar; ville?: Scalar; aLaUne?: boolean; exemple?: boolean; type?: Scalar }) {
  useEffect(() => {
    const fiche = location.pathname.toLowerCase().replace(/[^a-z0-9/_-]/g, '').slice(0, 160);
    const props = { rubrique, categorie: slugOf(categorie), ville: slugOf(ville), type: slugOf(type) };
    setPageContext({ props, example: Boolean(exemple) });
    track('fiche_vue', { ...props, fiche, a_la_une: aLaUne ?? undefined });
    return () => setPageContext(null);
  }, [rubrique, categorie, ville, aLaUne, exemple, type]);
  // Repère rendu côté serveur : la page vue d'une fiche d'exemple est reconnue même avant l'hydratation de la fiche
  return exemple ? <span hidden data-stats-exemple="" /> : null;
}

/**
 * Recherche sur une liste : `recherche` à chaque nouvelle combinaison (termes + filtres), et `recherche_sans_resultat`
 * quand elle ne renvoie rien (opportunité de contenu). Les valeurs des filtres ne sont pas envoyées, seulement leurs
 * clés ; le terme est nettoyé par l'API (adresse e-mail ou numéro masqués).
 */
export function StatsSearch({ rubrique, terme, filtres, resultats, categorie, ville }: { rubrique: string; terme?: string | null; filtres?: object; resultats: number; categorie?: Scalar; ville?: Scalar }) {
  const last = useRef<string | null>(null);
  const f = (filtres ?? {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === 'string' ? v : undefined);
  terme ??= str(f.q) ?? str(f.recherche);
  ville ??= str(f.city) ?? str(f.ville);
  categorie ??= str(f.category) ?? str(f.categorie);
  const keys = Object.entries(f)
    .filter(([k]) => !IGNORED_KEYS.has(k))
    .filter(([, v]) => (Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && v !== '' && v !== false))
    .map(([k]) => k.replace(/[^a-zA-Z_]/g, '').replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`).replace(/^_/, ''))
    .filter(Boolean)
    .sort()
    .join(',');
  const q = (terme ?? '').trim();
  useEffect(() => {
    // Liste sans terme ni filtre : simple consultation, déjà comptée comme page vue
    if (!q && !keys) return;
    const signature = `${rubrique}|${q}|${keys}|${resultats}`;
    if (last.current === signature) return;
    last.current = signature;
    const props = { rubrique, terme: q || undefined, filtres: keys || undefined, categorie: slugOf(categorie), ville: slugOf(ville) };
    track('recherche', { ...props, resultats });
    if (resultats === 0) track('recherche_sans_resultat', props);
  }, [rubrique, q, keys, resultats, categorie, ville]);
  return null;
}

/** Paramètres de liste qui ne sont pas des filtres (terme, pagination, tri). */
const IGNORED_KEYS = new Set(['q', 'recherche', 'page', 'sort', 'tri', 'ordre', 'perPage', 'vue', 'view']);

/** Valeur courte en forme de slug (« Casablanca » → « casablanca », « Maârif » → « maarif »). */
export function slugOf(v: Scalar): string | undefined {
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return undefined;
  const s = String(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return s || undefined;
}
