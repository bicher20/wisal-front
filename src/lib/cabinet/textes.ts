import type { Icon } from '@phosphor-icons/react';
import { ChatCircleDots, CheckCircle, Circle, CircleHalf, Hourglass, LockSimple, MinusCircle } from '@phosphor-icons/react/dist/ssr';
import { msg, type Msg } from '@/lib/content/shared';
import type { Kind, Step, StepState, Vars } from './types';

/** Textes et icônes du projet de cabinet, une seule fois pour la liste, la page, la création et la page publique. */
export const ETAPE: Record<Step, { nom: Msg; aide: Msg; rubrique: string | null }> = {
  preparation: { nom: msg('projet.etape.preparation', 'Préparation'), aide: msg('projet.etape_aide.preparation', 'Le type de projet, la ville et vos premiers repères.'), rubrique: null },
  local: { nom: msg('projet.etape.local', 'Local'), aide: msg('projet.etape_aide.local', 'Trouver un local ou un cabinet à reprendre.'), rubrique: 'immo' },
  finance: { nom: msg('projet.etape.finance', 'Financement'), aide: msg('projet.etape_aide.finance', 'Estimer une mensualité, puis déposer un dossier.'), rubrique: 'finance' },
  design: { nom: msg('projet.etape.design', 'Aménagement'), aide: msg('projet.etape_aide.design', 'Faire dessiner le cabinet par un architecte ou un designer.'), rubrique: 'design' },
  build: { nom: msg('projet.etape.build', 'Travaux'), aide: msg('projet.etape_aide.build', 'Comparer les devis des entreprises.'), rubrique: 'build' },
  equip: { nom: msg('projet.etape.equip', 'Équipement'), aide: msg('projet.etape_aide.equip', 'Choisir le matériel et les premières fournitures.'), rubrique: 'equip' },
  team: { nom: msg('projet.etape.team', 'Équipe'), aide: msg('projet.etape_aide.team', 'Recruter assistante, secrétaire ou confrère.'), rubrique: 'career' },
  opening: { nom: msg('projet.etape.opening', 'Ouverture'), aide: msg('projet.etape_aide.opening', 'Les derniers points avant de recevoir vos patients.'), rubrique: null },
};

type Etat = { nom: Msg; icone: Icon; ton: string; poids: 'regular' | 'fill' };
/** Un état se lit toujours par une icône ET un mot. Réglé est discret ; ce qui attend la personne ressort. */
export const ETAT: Record<StepState | 'recue' | 'hidden', Etat> = {
  todo: { nom: msg('projet.etat.todo', 'À faire'), icone: Circle, ton: 'text-subtle-2', poids: 'regular' },
  active: { nom: msg('projet.etat.active', 'Commencé'), icone: CircleHalf, ton: 'text-brand-ink', poids: 'fill' },
  waiting: { nom: msg('projet.etat.waiting', 'En cours'), icone: Hourglass, ton: 'text-brand-ink', poids: 'regular' },
  answered: { nom: msg('projet.etat.answered', 'À vous de répondre'), icone: ChatCircleDots, ton: 'text-tone-orange', poids: 'fill' },
  /** Vu par un membre : la réponse est pour le propriétaire. */
  recue: { nom: msg('projet.etat.recue', 'Réponse reçue'), icone: ChatCircleDots, ton: 'text-brand-ink', poids: 'fill' },
  done: { nom: msg('projet.etat.done', 'Réglé'), icone: CheckCircle, ton: 'text-ok', poids: 'fill' },
  skipped: { nom: msg('projet.etat.skipped', 'Pas concerné'), icone: MinusCircle, ton: 'text-subtle-2', poids: 'regular' },
  hidden: { nom: msg('projet.etat.hidden', 'Non partagé'), icone: LockSimple, ton: 'text-subtle-2', poids: 'regular' },
};

export const TYPE: Record<Kind, { nom: Msg; aide: Msg; court: Msg }> = {
  creation: { nom: msg('projet.type.creation', 'Je crée mon cabinet'), aide: msg('projet.type_aide.creation', 'Du local à l’ouverture.'), court: msg('projet.type_court.creation', 'Création') },
  takeover: { nom: msg('projet.type.takeover', 'Je reprends un cabinet'), aide: msg('projet.type_aide.takeover', 'Trouver le cabinet, le financer, l’adapter.'), court: msg('projet.type_court.takeover', 'Reprise') },
  extension: { nom: msg('projet.type.extension', 'J’agrandis ou je rénove'), aide: msg('projet.type_aide.extension', 'Plans, travaux et matériel de votre cabinet actuel.'), court: msg('projet.type_court.extension', 'Agrandissement ou rénovation') },
  equipment: { nom: msg('projet.type.equipment', 'Je renouvelle mon matériel'), aide: msg('projet.type_aide.equipment', 'Comparer, demander un devis, financer.'), court: msg('projet.type_court.equipment', 'Matériel') },
};

type Action = { titre: Msg; raison: Msg; bouton: Msg };
/** Prochaine action : la clé vient de l'API, la phrase d'ici. `_un` : une seule chose ; `_sans_ville` : ville non renseignée ;
 * `_reprise` : cabinet à reprendre plutôt que local. */
export const ACTION: Record<string, Action> = {
  comparer_devis: { titre: msg('projet.action.comparer_devis', 'Comparez vos {total} devis'), raison: msg('projet.action_raison.comparer_devis', 'Des professionnels vous ont répondu. Aucun n’est encore choisi.'), bouton: msg('projet.action_bouton.comparer_devis', 'Comparer les devis') },
  comparer_devis_un: { titre: msg('projet.action.comparer_devis_un', 'Lisez le devis reçu'), raison: msg('projet.action_raison.comparer_devis_un', 'Un professionnel vous a répondu. Vous n’avez pas encore choisi.'), bouton: msg('projet.action_bouton.comparer_devis_un', 'Lire le devis') },
  repondre_accord: { titre: msg('projet.action.repondre_accord', 'Dites si vos coordonnées peuvent être transmises'), raison: msg('projet.action_raison.repondre_accord', 'Un partenaire attend votre accord. Sans lui, il ne reçoit rien.'), bouton: msg('projet.action_bouton.repondre_accord', 'Voir la demande') },
  completer_projet: { titre: msg('projet.action.completer_projet', 'Complétez vos repères'), raison: msg('projet.action_raison.completer_projet', 'La ville et la surface, les fauteuils ou le budget : ils sont ensuite proposés dans vos demandes.'), bouton: msg('projet.action_bouton.completer_projet', 'Compléter') },
  chercher_local: { titre: msg('projet.action.chercher_local', 'Cherchez votre local à {ville}'), raison: msg('projet.action_raison.chercher_local', 'Aucun local gardé dans ce projet pour l’instant.'), bouton: msg('projet.action_bouton.chercher_local', 'Voir les annonces') },
  chercher_local_reprise: { titre: msg('projet.action.chercher_local_reprise', 'Cherchez un cabinet à reprendre à {ville}'), raison: msg('projet.action_raison.chercher_local_reprise', 'Aucun cabinet gardé dans ce projet pour l’instant.'), bouton: msg('projet.action_bouton.chercher_local_reprise', 'Voir les cessions') },
  chercher_local_sans_ville: { titre: msg('projet.action.chercher_local_sans_ville', 'Cherchez votre local'), raison: msg('projet.action_raison.chercher_local_sans_ville', 'Aucun local gardé dans ce projet pour l’instant.'), bouton: msg('projet.action_bouton.chercher_local_sans_ville', 'Voir les annonces') },
  comparer_locaux: { titre: msg('projet.action.comparer_locaux', 'Contactez l’un de vos {total} locaux gardés'), raison: msg('projet.action_raison.comparer_locaux', 'Vous avez gardé des annonces, sans demande en cours.'), bouton: msg('projet.action_bouton.comparer_locaux', 'Voir mes locaux') },
  comparer_locaux_un: { titre: msg('projet.action.comparer_locaux_un', 'Demandez à visiter le local gardé'), raison: msg('projet.action_raison.comparer_locaux_un', 'Vous avez gardé une annonce, sans demande en cours.'), bouton: msg('projet.action_bouton.comparer_locaux_un', 'Voir le local') },
  simuler_financement: { titre: msg('projet.action.simuler_financement', 'Estimez votre mensualité'), raison: msg('projet.action_raison.simuler_financement', 'Aucune simulation dans ce projet. Le calcul est immédiat et n’engage à rien.'), bouton: msg('projet.action_bouton.simuler_financement', 'Ouvrir le simulateur') },
  envoyer_dossier_financement: { titre: msg('projet.action.envoyer_dossier_financement', 'Déposez votre dossier de financement'), raison: msg('projet.action_raison.envoyer_dossier_financement', 'Votre simulation est faite. Un conseiller Wisal étudie ensuite votre dossier.'), bouton: msg('projet.action_bouton.envoyer_dossier_financement', 'Préparer le dossier') },
  decrire_amenagement: { titre: msg('projet.action.decrire_amenagement', 'Décrivez l’aménagement souhaité'), raison: msg('projet.action_raison.decrire_amenagement', 'Aucune demande d’aménagement envoyée. Vos repères sont déjà repris.'), bouton: msg('projet.action_bouton.decrire_amenagement', 'Décrire mon projet') },
  demander_devis_travaux: { titre: msg('projet.action.demander_devis_travaux', 'Demandez des devis de travaux'), raison: msg('projet.action_raison.demander_devis_travaux', 'Aucune entreprise sollicitée pour l’instant.'), bouton: msg('projet.action_bouton.demander_devis_travaux', 'Demander des devis') },
  choisir_equipement: { titre: msg('projet.action.choisir_equipement', 'Choisissez votre équipement'), raison: msg('projet.action_raison.choisir_equipement', 'Aucun matériel gardé dans ce projet pour l’instant.'), bouton: msg('projet.action_bouton.choisir_equipement', 'Voir le catalogue') },
  demander_devis_equipement: { titre: msg('projet.action.demander_devis_equipement', 'Demandez un devis pour votre équipement'), raison: msg('projet.action_raison.demander_devis_equipement', 'Du matériel est gardé, sans demande en cours.'), bouton: msg('projet.action_bouton.demander_devis_equipement', 'Demander un devis') },
  preparer_recrutement: { titre: msg('projet.action.preparer_recrutement', 'Préparez votre recrutement'), raison: msg('projet.action_raison.preparer_recrutement', 'Aucune offre d’emploi dans ce projet pour l’instant.'), bouton: msg('projet.action_bouton.preparer_recrutement', 'Publier une offre') },
  /** Démarche close : menée à bien, ou sans suite. */
  marquer_etape_reglee: { titre: msg('projet.action.marquer_etape_reglee', 'Marquez cette étape comme réglée'), raison: msg('projet.action_raison.marquer_etape_reglee', 'Votre démarche est terminée.'), bouton: msg('projet.action_bouton.marquer_etape_reglee', 'Voir l’étape') },
  relancer_demande: { titre: msg('projet.action.relancer_demande', 'Faites une nouvelle demande'), raison: msg('projet.action_raison.relancer_demande', 'La démarche précédente est close.'), bouton: msg('projet.action_bouton.relancer_demande', 'Continuer') },
  preparer_ouverture: { titre: msg('projet.action.preparer_ouverture', 'Préparez l’ouverture'), raison: msg('projet.action_raison.preparer_ouverture', 'Toutes les autres étapes sont réglées ou ne vous concernent pas.'), bouton: msg('projet.action_bouton.preparer_ouverture', 'Voir l’étape') },
};
/** Clé inconnue du site (API plus récente) : le nom de l'étape suffit, rien d'inventé. */
const ACTION_AUTRE: Action = { titre: msg('projet.action.autre', 'Continuez l’étape {etape}'), raison: msg('projet.action_raison.autre', 'C’est la prochaine étape de votre projet.'), bouton: msg('projet.action_bouton.autre', 'Continuer') };

/** Raisons qui disent « rien pour l'instant » : fausses dès que l'étape est commencée (élément gardé, demande close). */
const RIEN_ENCORE = ['chercher_local', 'decrire_amenagement', 'demander_devis_travaux', 'choisir_equipement'];
const DEJA_COMMENCEE = msg('projet.action_raison.commencee', 'Cette étape est commencée, sans demande en cours.');

/** `etat` : celui de l'étape concernée, pour ne donner que des raisons vraies. */
export function actionDe(a: { key: string; vars: Vars; href: string }, etat?: StepState): Action {
  const action = phrase(a);
  return etat === 'active' && RIEN_ENCORE.includes(a.key) ? { ...action, raison: DEJA_COMMENCEE } : action;
}
function phrase({ key, vars, href }: { key: string; vars: Vars; href: string }): Action {
  if (vars.total !== undefined && Number(vars.total) === 1 && ACTION[`${key}_un`]) return ACTION[`${key}_un`]!;
  if (vars.ville && href.startsWith('/transfer') && ACTION[`${key}_reprise`]) return ACTION[`${key}_reprise`]!;
  if (!vars.ville && ACTION[`${key}_sans_ville`]) return ACTION[`${key}_sans_ville`]!;
  return ACTION[key] ?? ACTION_AUTRE;
}

/** Historique et dates : phrases des clés envoyées par l'API. */
export const HISTORIQUE: Record<string, Msg> = {
  projet_cree: msg('projet.historique.projet_cree', 'Projet créé'),
  projet_repris: msg('projet.historique.projet_repris', 'Projet repris'),
  projet_en_pause: msg('projet.historique.projet_en_pause', 'Projet mis en pause'),
  projet_termine: msg('projet.historique.projet_termine', 'Projet terminé'),
  projet_archive: msg('projet.historique.projet_archive', 'Projet archivé'),
  projet_partage: msg('projet.historique.projet_partage', 'Projet partagé avec votre structure'),
  partage_arrete: msg('projet.historique.partage_arrete', 'Partage arrêté'),
  etape_reglee: msg('projet.historique.etape_reglee', 'Étape réglée'),
  etape_ecartee: msg('projet.historique.etape_ecartee', 'Étape marquée « pas concerné »'),
  etape_rouverte: msg('projet.historique.etape_rouverte', 'Étape rouverte'),
  element_garde: msg('projet.historique.element_garde', 'Élément gardé'),
  element_retire: msg('projet.historique.element_retire', 'Élément retiré'),
  demande_rattachee: msg('projet.historique.demande_rattachee', 'Demande {reference} rattachée au projet'),
  demande_detachee: msg('projet.historique.demande_detachee', 'Demande détachée du projet'),
  demande_envoyee: msg('projet.historique.demande_envoyee', 'Demande {reference} envoyée'),
  demande_prise_en_charge: msg('projet.historique.demande_prise_en_charge', 'Demande {reference} : premier contact de l’équipe Wisal'),
  demande_cloturee: msg('projet.historique.demande_cloturee', 'Demande {reference} clôturée'),
  demande_transmise: msg('projet.historique.demande_transmise', 'Demande {reference} présentée à des professionnels'),
  devis_choisi: msg('projet.historique.devis_choisi', 'Devis retenu pour la demande {reference}'),
  devis_recu: msg('projet.historique.devis_recu', 'Devis reçu pour la demande {reference}'),
  demande_en_cours: msg('projet.historique.demande_en_cours', 'Demande {reference} en cours de réalisation'),
  demande_terminee: msg('projet.historique.demande_terminee', 'Demande {reference} terminée'),
  demande_annulee: msg('projet.historique.demande_annulee', 'Demande {reference} annulée'),
};
export const HISTORIQUE_AUTRE = msg('projet.historique.autre', 'Mise à jour du projet');

export const DATE: Record<string, Msg> = {
  ouverture: msg('projet.date.ouverture', 'Ouverture souhaitée'),
  echeance: msg('projet.date.echeance', 'Échéance de l’étape'),
  devis_valable: msg('projet.date.devis_valable', 'Fin de validité d’un devis, demande {reference}'),
};
export const DATE_AUTRE = msg('projet.date.autre', 'Date à retenir');

export const DEMANDE_SANS_TITRE = msg('projet.demande.sans_titre', 'Demande {reference}');
