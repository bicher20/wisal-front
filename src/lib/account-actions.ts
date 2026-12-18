/**
 * Actions rapides de l'espace connecté, selon le profil choisi à l'inscription (simplification UX 18/12).
 * Benchmark : tableau de bord hôte Airbnb (« Terminez votre annonce »), Malt et LinkedIn (profil à compléter),
 * Leboncoin (« Déposer une annonce » toujours à portée) : un nouveau compte voit tout de suite quoi faire.
 * La première action est l'action principale du profil.
 */
export type QuickAction = { label: string; hint: string; href: string };

const PUBLISH: QuickAction = { label: 'Publier une annonce', hint: 'Local, cabinet ou plateau médical', href: '/immo/publier' };
const MY_LISTINGS: QuickAction = { label: 'Suivre mes annonces', hint: 'Brouillons, vérification, demandes reçues', href: '/espace/annonces' };
const WRITE_TEAM: QuickAction = { label: 'Écrire à l’équipe Wisal', hint: 'Une question, un partenariat', href: '/espace/messages' };

export const QUICK_ACTIONS: Record<string, QuickAction[]> = {
  practitioner: [
    { label: 'Trouver un local', hint: 'Locaux et cabinets à louer ou à vendre', href: '/immo' },
    { label: 'Demander un financement', hint: 'Simulation puis dossier en ligne', href: '/finance' },
    { label: 'Envoyer un bon au laboratoire', hint: 'Laboratoires vérifiés, suivi en direct', href: '/espace/lab/nouveau' },
    { label: 'Commander des consommables', hint: 'Livraison partout au Maroc', href: '/supply' },
    { label: 'Recruter', hint: 'Publier une offre d’emploi', href: '/espace/career/offres/nouvelle' },
    { label: 'Se former', hint: 'Formations continues', href: '/academy' },
  ],
  owner: [PUBLISH, MY_LISTINGS, WRITE_TEAM],
  agency: [PUBLISH, MY_LISTINGS, WRITE_TEAM],
  lab: [
    { label: 'Compléter ma fiche laboratoire', hint: 'Indispensable pour recevoir des bons', href: '/espace/lab/fiche' },
    { label: 'Voir les bons reçus', hint: 'Accuser réception, suivre la fabrication', href: '/espace/lab' },
    WRITE_TEAM,
  ],
  training_org: [
    { label: 'Proposer une formation', hint: 'Vérifiée par l’équipe avant publication', href: '/espace/academy/organisateur/nouvelle' },
    { label: 'Gérer mes formations', hint: 'Sessions et inscrits', href: '/espace/academy/organisateur' },
    WRITE_TEAM,
  ],
  buyer: [
    { label: 'Cabinets à reprendre', hint: 'Cessions vérifiées partout au Maroc', href: '/transfer' },
    { label: 'Estimer un cabinet', hint: 'Fourchette de valeur en deux minutes', href: '/transfer/estimation' },
    { label: 'Financer une reprise', hint: 'Crédit ou leasing', href: '/finance' },
  ],
  supplier: [WRITE_TEAM, { label: 'Voir le catalogue d’équipement', hint: 'Équipements présentés aux dentistes', href: '/equip' }],
  advertiser: [WRITE_TEAM, { label: 'Lire les actualités', hint: 'Actualités et guides du dentaire', href: '/media' }],
  candidate: [
    { label: 'Compléter mon profil candidat', hint: 'Les cabinets vous trouvent dans la CVthèque', href: '/espace/career/profil' },
    { label: 'Voir les offres d’emploi', hint: 'Assistant(e), secrétaire, prothésiste…', href: '/career' },
  ],
  student: [
    { label: 'Compléter mon profil', hint: 'Stages et premiers postes', href: '/espace/career/profil' },
    { label: 'Découvrir le Campus', hint: 'Stages, événements, premier emploi', href: '/campus' },
  ],
};

export function quickActionsFor(accountType: string | undefined): QuickAction[] {
  return QUICK_ACTIONS[accountType ?? ''] ?? QUICK_ACTIONS.practitioner!;
}
