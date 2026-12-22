/**
 * Textes de la galerie, lus dans le dictionnaire côté serveur (MediaGallery) puis passés au composant navigateur.
 * Les modèles gardent leurs variables ({alt}, {n}, {numero}, {index}, {total}) : remplies à l'affichage.
 */
export type GalleryLabels = {
  /** Bouton d'une vignette : « Agrandir la photo : {alt} ». */
  enlarge: string;
  /** Pastille de la mosaïque : « +{n} photos ». */
  more: string;
  /** Nom accessible de la pastille : « Voir les {total} photos en plein écran ». */
  seeAll: string;
  /** Pastille de la photo unique en tête (Cession) : « {n} photos ». */
  count: string;
  /** Vignette de la fiche produit : « Afficher la photo {numero} ». */
  show: string;
  /** Groupe des vignettes de la fiche produit. */
  choose: string;
  previous: string;
  next: string;
  close: string;
  lightbox: string;
  carousel: string;
  slide: string;
  /** « Photo {index} sur {total} » (modèle de la lightbox). */
  position: string;
  zoomIn: string;
  zoomOut: string;
  thumbnails: string;
};
