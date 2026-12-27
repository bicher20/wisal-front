import { msg, type Msg } from '@/lib/content/shared';
/**
 * Actions rapides de l'espace connecté, selon le profil choisi à l'inscription (simplification UX 18/12).
 * Benchmark : tableau de bord hôte Airbnb (« Terminez votre annonce »), Malt et LinkedIn (profil à compléter),
 * Leboncoin (« Déposer une annonce » toujours à portée) : un nouveau compte voit tout de suite quoi faire.
 * La première action est l'action principale du profil.
 */
/** `rubric` : icône de la rubrique ouverte (RubricIcon). */
export type QuickAction = { label: Msg; hint: Msg; href: string; rubric?: string };

const PUBLISH: QuickAction = { label: msg('espace.apercu.publier_une_annonce', 'Publier une annonce'), hint: msg('espace.apercu.local_cabinet_ou_plateau_medical', 'Local, cabinet ou plateau médical'), href: '/immo/publier' };
const MY_LISTINGS: QuickAction = { label: msg('espace.apercu.suivre_mes_annonces', 'Suivre mes annonces'), hint: msg('espace.apercu.brouillons_verification_demandes_recues', 'Brouillons, vérification, demandes reçues'), href: '/espace/annonces' };
const WRITE_TEAM: QuickAction = { label: msg('espace.apercu.ecrire_a_l_equipe_wisal', 'Écrire à l’équipe Wisal'), hint: msg('espace.apercu.une_question_un_partenariat', 'Une question, un partenariat'), href: '/espace/messages' };

export const QUICK_ACTIONS: Record<string, QuickAction[]> = {
  practitioner: [
    { label: msg('espace.apercu.trouver_un_local', 'Trouver un local'), hint: msg('espace.apercu.locaux_et_cabinets_a_louer_ou_a_vendre', 'Locaux et cabinets à louer ou à vendre'), href: '/immo', rubric: 'immo' },
    { label: msg('projet.apercu.reprendre', 'Reprendre un cabinet'), hint: msg('projet.apercu.reprendre_aide', 'Annonces anonymes, dossier sur demande'), href: '/transfer', rubric: 'transfer' },
    { label: msg('espace.apercu.demander_un_financement', 'Demander un financement'), hint: msg('espace.apercu.simulation_puis_dossier_en_ligne', 'Simulation puis dossier en ligne'), href: '/finance', rubric: 'finance' },
    { label: msg('projet.apercu.amenager', 'Aménager mon cabinet'), hint: msg('projet.apercu.amenager_aide', 'Architectes et designers'), href: '/design/projet', rubric: 'design' },
    { label: msg('projet.apercu.travaux', 'Demander des devis de travaux'), hint: msg('projet.apercu.travaux_aide', 'Entreprises choisies par l’équipe Wisal'), href: '/build/devis', rubric: 'build' },
    { label: msg('projet.apercu.equiper', 'M’équiper'), hint: msg('projet.apercu.equiper_aide', 'Matériel neuf et d’occasion, sur devis'), href: '/equip', rubric: 'equip' },
    { label: msg('espace.apercu.envoyer_un_bon_au_laboratoire', 'Envoyer un bon au laboratoire'), hint: msg('espace.apercu.laboratoires_verifies_suivi_en_direct', 'Laboratoires vérifiés, suivi en direct'), href: '/espace/lab/nouveau', rubric: 'lab' },
    { label: msg('espace.apercu.commander_des_consommables', 'Commander des consommables'), hint: msg('espace.apercu.livraison_partout_au_maroc', 'Livraison partout au Maroc'), href: '/supply', rubric: 'supply' },
    { label: msg('espace.apercu.recruter', 'Recruter'), hint: msg('espace.apercu.publier_une_offre_d_emploi', 'Publier une offre d’emploi'), href: '/espace/career/offres/nouvelle', rubric: 'career' },
    { label: msg('espace.apercu.se_former', 'Se former'), hint: msg('espace.apercu.formations_continues', 'Formations continues'), href: '/academy', rubric: 'academy' },
    { label: msg('projet.apercu.revendre', 'Revendre du matériel'), hint: msg('projet.apercu.revendre_aide', 'Contrôlé par l’équipe avant la mise en ligne'), href: '/espace/reventes/nouvelle', rubric: 'equip' },
    { label: msg('projet.apercu.ceder', 'Céder mon cabinet'), hint: msg('projet.apercu.ceder_aide', 'Demande confidentielle, rien n’est publié'), href: '/transfer/ceder', rubric: 'transfer' },
  ],
  owner: [PUBLISH, MY_LISTINGS, WRITE_TEAM],
  agency: [PUBLISH, MY_LISTINGS, WRITE_TEAM],
  lab: [
    { label: msg('espace.apercu.completer_ma_fiche_laboratoire', 'Compléter ma fiche laboratoire'), hint: msg('espace.apercu.indispensable_pour_recevoir_des_bons', 'Indispensable pour recevoir des bons'), href: '/espace/lab/fiche' },
    { label: msg('espace.apercu.voir_les_bons_recus', 'Voir les bons reçus'), hint: msg('espace.apercu.accuser_reception_suivre_la_fabrication', 'Accuser réception, suivre la fabrication'), href: '/espace/lab' },
    WRITE_TEAM,
  ],
  training_org: [
    { label: msg('espace.apercu.proposer_une_formation', 'Proposer une formation'), hint: msg('espace.apercu.verifiee_par_l_equipe_avant_publication', 'Vérifiée par l’équipe avant publication'), href: '/espace/academy/organisateur/nouvelle' },
    { label: msg('espace.apercu.gerer_mes_formations', 'Gérer mes formations'), hint: msg('espace.apercu.sessions_et_inscrits', 'Sessions et inscrits'), href: '/espace/academy/organisateur' },
    WRITE_TEAM,
  ],
  buyer: [
    { label: msg('espace.apercu.cabinets_a_reprendre', 'Cabinets à reprendre'), hint: msg('espace.apercu.cessions_verifiees_partout_au_maroc', 'Cessions vérifiées partout au Maroc'), href: '/transfer', rubric: 'transfer' },
    { label: msg('espace.apercu.estimer_un_cabinet', 'Estimer un cabinet'), hint: msg('espace.apercu.fourchette_de_valeur_en_deux_minutes', 'Fourchette de valeur en deux minutes'), href: '/transfer/estimation', rubric: 'transfer' },
    { label: msg('espace.apercu.financer_une_reprise', 'Financer une reprise'), hint: msg('espace.apercu.credit_ou_leasing', 'Crédit ou leasing'), href: '/finance', rubric: 'finance' },
  ],
  supplier: [WRITE_TEAM, { label: msg('espace.apercu.voir_le_catalogue_d_equipement', 'Voir le catalogue d’équipement'), hint: msg('espace.apercu.equipements_presentes_aux_dentistes', 'Équipements présentés aux dentistes'), href: '/equip', rubric: 'equip' }],
  advertiser: [WRITE_TEAM, { label: msg('espace.apercu.lire_les_actualites', 'Lire les actualités'), hint: msg('espace.apercu.actualites_et_guides_du_dentaire', 'Actualités et guides du dentaire'), href: '/media', rubric: 'media' }],
  // parcours-24 : architectes et entreprises de travaux (profil professionnel Aménagement / Travaux)
  designbuild_pro: [
    { label: msg('espace.apercu.creer_mon_profil_professionnel', 'Créer mon profil professionnel'), hint: msg('espace.apercu.conception_ou_travaux_realisations_zones', 'Conception ou travaux, réalisations, zones d’intervention'), href: '/espace/pro' },
    { label: msg('espace.apercu.voir_les_demandes_de_projet', 'Voir les demandes de projet'), hint: msg('espace.apercu.devis_et_suivi_des_chantiers', 'Devis et suivi des chantiers'), href: '/espace/pro/demandes' },
    WRITE_TEAM,
  ],
  candidate: [
    { label: msg('espace.apercu.completer_mon_profil_candidat', 'Compléter mon profil candidat'), hint: msg('espace.apercu.les_cabinets_vous_trouvent_dans_la', 'Les cabinets vous trouvent dans la CVthèque'), href: '/espace/career/profil' },
    { label: msg('espace.apercu.voir_les_offres_d_emploi', 'Voir les offres d’emploi'), hint: msg('espace.apercu.assistant_e_secretaire_prothesiste', 'Assistant(e), secrétaire, prothésiste…'), href: '/career' },
  ],
  student: [
    { label: msg('espace.apercu.completer_mon_profil', 'Compléter mon profil'), hint: msg('espace.apercu.stages_et_premiers_postes', 'Stages et premiers postes'), href: '/espace/career/profil' },
    { label: msg('espace.apercu.decouvrir_le_campus', 'Découvrir le Campus'), hint: msg('espace.apercu.stages_evenements_premier_emploi', 'Stages, événements, premier emploi'), href: '/campus' },
  ],
};

export function quickActionsFor(accountType: string | undefined): QuickAction[] {
  return QUICK_ACTIONS[accountType ?? ''] ?? QUICK_ACTIONS.practitioner!;
}
