import { msg, type Msg } from '@/lib/content/shared';

/**
 * Ce que recouvre chaque prestation (27/12/2026) : définition générale du métier, jamais une promesse du professionnel.
 * Prestation ajoutée par l'équipe dans la taxonomie : son nom seul est affiché.
 */
export const PRESTATIONS: Record<string, Msg> = {
  space_planning: msg('site.prestation.space_planning', 'Répartition des salles et trajets des patients et de l’équipe.'),
  interior_design: msg('site.prestation.interior_design', 'Volumes, matériaux et ambiance des espaces.'),
  sterilization_room: msg('site.prestation.sterilization_room', 'Circuit du matériel, du retour de soin au rangement stérile.'),
  radiology_room: msg('site.prestation.radiology_room', 'Emplacement et préparation de la salle de radiologie.'),
  furniture: msg('site.prestation.furniture', 'Banque d’accueil, rangements et plans de travail.'),
  lighting: msg('site.prestation.lighting', 'Éclairage des soins, de l’attente et des circulations.'),
  signage: msg('site.prestation.signage', 'Enseigne, plaques et repères dans le cabinet.'),
  permits: msg('site.prestation.permits', 'Préparation des dossiers demandés avant les travaux.'),
  project_management: msg('site.prestation.project_management', 'Suivi des entreprises et du calendrier sur place.'),
  '3d_rendering': msg('site.prestation.3d_rendering', 'Images du futur cabinet avant les travaux.'),
  dental_plumbing: msg('site.prestation.dental_plumbing', 'Eau, évacuations et aspiration jusqu’aux fauteuils.'),
  electricity: msg('site.prestation.electricity', 'Alimentation des équipements, réseau informatique et téléphone.'),
  radiation_protection: msg('site.prestation.radiation_protection', 'Protection des murs et des portes de la salle de radiologie.'),
  hvac: msg('site.prestation.hvac', 'Température et renouvellement de l’air des salles.'),
  joinery: msg('site.prestation.joinery', 'Meubles, portes et aménagements sur mesure.'),
  flooring: msg('site.prestation.flooring', 'Sols adaptés au passage et au nettoyage fréquent.'),
  painting: msg('site.prestation.painting', 'Murs, plafonds et dernières finitions.'),
  partitions: msg('site.prestation.partitions', 'Séparation des salles et passage des réseaux.'),
  compressed_air: msg('site.prestation.compressed_air', 'Compresseur et arrivée d’air aux fauteuils.'),
  turnkey: msg('site.prestation.turnkey', 'Une seule entreprise coordonne tous les corps de métier.'),
};
