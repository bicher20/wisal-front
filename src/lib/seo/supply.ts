/**
 * Textes SEO d'une page catégorie Supply (/supply?categorie=<slug>) : une seule source pour le <title>, la meta
 * description, le h1, le sous-titre et le fil d'Ariane (page, métadonnées et JSON-LD restent alignés).
 */
type Cat = { slug: string; name: string };

export const SUPPLY_DEFAULT_HEADING = {
  h1: 'Consommables dentaires',
  subtitle: 'Hygiène, restauration, empreintes, endodontie : prix dégressifs selon la quantité, livraison partout au Maroc.',
};

export const supplyCategoryPath = (slug: string) => `/supply?categorie=${encodeURIComponent(slug)}`;

export function supplyCategorySeo(category: Cat, parent: Cat | null = null) {
  const name = category.name;
  return {
    title: `${name} : consommables dentaires en ligne`,
    description: `${name} pour cabinet dentaire : prix dégressifs par quantité, livraison partout au Maroc, paiement à la livraison ou par carte sur Wisal Supply.`,
    h1: `${name} pour cabinet dentaire`,
    subtitle: 'Prix dégressifs selon la quantité, livraison partout au Maroc.',
    /** Fil d'Ariane après « Accueil / Supply » : catégorie parente éventuelle, puis la catégorie (page courante). */
    crumbs: [...(parent ? [{ name: parent.name, path: supplyCategoryPath(parent.slug) }] : []), { name, path: supplyCategoryPath(category.slug) }],
  };
}
