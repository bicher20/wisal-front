import { dictRecord } from '@/lib/content/current';
/** Tags communs (vocabulaire géré par l'équipe Wisal) : voir wisal-backend/docs/rubriques/tags.md. */
export type TagFacet = 'specialty' | 'skill' | 'theme' | 'clinical_use' | 'space';
export type TagChip = { slug: string; label: string; facet: TagFacet };
export type PublicTarget = 'listing' | 'course' | 'page' | 'product' | 'inspiration';
export type TagPreview = { target: PublicTarget; id: string; slug: string; title: string; subtitle: string | null; image: string | null; kind: string | null; score?: number; /** Contenu d'exemple. Absent : API précédente. */ isExample?: boolean; tags: TagChip[] };
export type TagPageData = {
  tag: { slug: string; label: string; labelAr: string | null; description: string | null; facet: TagFacet; facetLabel: string };
  total: number;
  indexable: boolean;
  groups: Partial<Record<PublicTarget, { total: number; items: TagPreview[] }>>;
};
export type TagOption = { slug: string; label: string; facet: TagFacet; facetLabel: string; usage: number };

/** Libellés des blocs par type de contenu (pages tag, suggestions croisées). */
// @dictionnaire option.contenus_tag
export const TARGET_TITLES: Record<PublicTarget, string> = dictRecord('option.contenus_tag', {
  listing: 'Offres d’emploi et stages',
  course: 'Formations',
  page: 'Articles et guides',
  product: 'Fournitures',
  inspiration: 'Idées d’aménagement',
});

/** Adresse publique d'un contenu. */
export function previewHref(p: Pick<TagPreview, 'target' | 'slug' | 'kind'>): string {
  switch (p.target) {
    case 'listing':
      return `/career/${p.slug}`;
    case 'course':
      return `/academy/${p.slug}`;
    case 'page':
      return p.kind === 'guide' ? `/media/guides/${p.slug}` : `/media/${p.slug}`;
    case 'product':
      return `/supply/${p.slug}`;
    case 'inspiration':
      return p.kind === 'build' ? '/build' : '/design';
  }
}
