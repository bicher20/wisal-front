import { ct } from '@/lib/content/current';
/**
 * Textes SEO d'une page catégorie Supply (/supply?categorie=<slug>) : une seule source pour le <title>, la meta
 * description, le h1, le sous-titre et le fil d'Ariane (page, métadonnées et JSON-LD restent alignés).
 */
type Cat = { slug: string; name: string };

export const SUPPLY_DEFAULT_HEADING = {
  get h1() {
    return ct('site.fournitures.titre_catalogue', 'Consommables dentaires');
  },
  get subtitle() {
    return ct('site.fournitures.sous_titre_catalogue', 'Hygiène, restauration, empreintes, endodontie : prix dégressifs selon la quantité, livraison partout au Maroc.');
  },
};

export const supplyCategoryPath = (slug: string) => `/supply?categorie=${encodeURIComponent(slug)}`;

export function supplyCategorySeo(category: Cat, parent: Cat | null = null) {
  const name = category.name;
  return {
    title: ct('site.fournitures.categorie_titre_seo', '{categorie} : consommables dentaires en ligne', { categorie: name }),
    description: ct('site.fournitures.categorie_description_seo', '{categorie} pour cabinet dentaire : prix dégressifs par quantité, livraison partout au Maroc, paiement à la livraison ou par carte sur Wisal.', { categorie: name }),
    h1: ct('site.fournitures.categorie_titre', '{categorie} pour cabinet dentaire', { categorie: name }),
    subtitle: ct('site.fournitures.categorie_sous_titre', 'Prix dégressifs selon la quantité, livraison partout au Maroc.'),
    /** Fil d'Ariane après « Accueil / Supply » : catégorie parente éventuelle, puis la catégorie (page courante). */
    crumbs: [...(parent ? [{ name: parent.name, path: supplyCategoryPath(parent.slug) }] : []), { name, path: supplyCategoryPath(category.slug) }],
  };
}
