import type { Icon } from '@phosphor-icons/react';
import { ChatCircleDots, CheckCircle, Circle, CircleHalf, Hourglass, LockSimple, MinusCircle, WarningOctagon } from '@phosphor-icons/react/dist/ssr';
import { msg, type Msg } from '@/lib/content/shared';
import type { BlockMotive, Kind, Step, StepState, Vars } from './types';

/** Textes et icônes du projet de cabinet, une seule fois pour la liste, la page, la création et la page publique. */
export const ETAPE: Record<Step, { nom: Msg; aide: Msg; rubrique: string | null }> = {
  preparation: { nom: msg('projet.etape.preparation', 'Préparation'), aide: msg('projet.etape_aide.preparation', 'Le type de projet, la ville et vos premiers repères.'), rubrique: null },
  local: { nom: msg('projet.etape.local', 'Local'), aide: msg('projet.etape_aide.local', 'Trouver un local ou un cabinet à reprendre.'), rubrique: 'immo' },
  finance: { nom: msg('projet.etape.finance', 'Financement'), aide: msg('projet.etape_aide.finance', 'Estimer une mensualité, puis déposer un dossier.'), rubrique: 'finance' },
  design: { nom: msg('projet.etape.design', 'Aménagement'), aide: msg('projet.etape_aide.design', 'Faire dessiner le cabinet par un architecte ou un designer.'), rubrique: 'design' },
  formalities: { nom: msg('projet.etape.formalities', 'Démarches et autorisations'), aide: msg('projet.etape_aide.formalities', 'Suivre vos démarches auprès des organismes compétents.'), rubrique: null },
  build: { nom: msg('projet.etape.build', 'Travaux'), aide: msg('projet.etape_aide.build', 'Comparer les devis des entreprises.'), rubrique: 'build' },
  equip: { nom: msg('projet.etape.equip', 'Équipement'), aide: msg('projet.etape_aide.equip', 'Choisir le matériel et les premières fournitures.'), rubrique: 'equip' },
  team: { nom: msg('projet.etape.team', 'Équipe'), aide: msg('projet.etape_aide.team', 'Recruter assistante, secrétaire ou confrère.'), rubrique: 'career' },
  opening: { nom: msg('projet.etape.opening', 'Ouverture'), aide: msg('projet.etape_aide.opening', 'Les derniers points avant de recevoir vos patients.'), rubrique: null },
};

/** Étape ajoutée par une API plus récente que ce site. */
const ETAPE_AUTRE = { nom: msg('projet.etape.autre', 'Autre étape'), aide: msg('projet.etape_aide.autre', 'Rechargez la page pour la voir en détail.'), rubrique: null };
export const etapeDe = (s: string) => ETAPE[s as Step] ?? ETAPE_AUTRE;

type Etat = { nom: Msg; precision?: Msg; icone: Icon; ton: string; poids: 'regular' | 'fill' };
const EN_COURS = msg('projet.etat.active', 'En cours');
/**
 * Cinq mots pour la personne (À faire, En cours, Bloqué, Terminé, Pas concerné), et une précision quand ses demandes en disent plus.
 * Un état se lit toujours par une icône ET un mot. Terminé est discret ; ce qui attend la personne ressort.
 */
export const ETAT: Record<StepState | 'realisation' | 'recue' | 'hidden', Etat> = {
  todo: { nom: msg('projet.etat.todo', 'À faire'), icone: Circle, ton: 'text-subtle-2', poids: 'regular' },
  active: { nom: EN_COURS, icone: CircleHalf, ton: 'text-brand-ink', poids: 'fill' },
  waiting: { nom: EN_COURS, precision: msg('projet.precision.attente', 'réponse attendue'), icone: Hourglass, ton: 'text-brand-ink', poids: 'regular' },
  realisation: { nom: EN_COURS, precision: msg('projet.precision.realisation', 'proposition retenue ou commande en route'), icone: CircleHalf, ton: 'text-brand-ink', poids: 'fill' },
  answered: { nom: EN_COURS, precision: msg('projet.precision.reponse', 'réponse reçue, à vous de répondre'), icone: ChatCircleDots, ton: 'text-tone-orange', poids: 'fill' },
  /** Vu par un membre : la réponse est pour le propriétaire. */
  recue: { nom: EN_COURS, precision: msg('projet.precision.recue', 'réponse reçue'), icone: ChatCircleDots, ton: 'text-brand-ink', poids: 'fill' },
  blocked: { nom: msg('projet.etat.blocked', 'Bloqué'), icone: WarningOctagon, ton: 'text-danger', poids: 'fill' },
  done: { nom: msg('projet.etat.done', 'Terminé'), icone: CheckCircle, ton: 'text-ok', poids: 'fill' },
  skipped: { nom: msg('projet.etat.skipped', 'Pas concerné'), icone: MinusCircle, ton: 'text-subtle-2', poids: 'regular' },
  hidden: { nom: msg('projet.etat.hidden', 'Non partagé'), icone: LockSimple, ton: 'text-subtle-2', poids: 'regular' },
};

/** Motifs de blocage proposés ; le texte libre reste facultatif. */
export const MOTIF: Record<BlockMotive, Msg> = {
  answer: msg('projet.motif.answer', 'J’attends une réponse'),
  document: msg('projet.motif.document', 'Il me manque un document'),
  budget: msg('projet.motif.budget', 'Mon budget ne suffit pas'),
  decision: msg('projet.motif.decision', 'J’hésite encore'),
  other: msg('projet.motif.other', 'Autre raison'),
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
  repondre_accord: { titre: msg('projet.action.repondre_accord', 'Dites si vos coordonnées peuvent être transmises'), raison: msg('projet.action_raison.repondre_accord', 'Un partenaire attend votre accord. Sans lui, il ne reçoit ni vos coordonnées, ni votre message, ni vos fichiers.'), bouton: msg('projet.action_bouton.repondre_accord', 'Voir la demande') },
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
  lire_reponse: { titre: msg('projet.action.lire_reponse', 'Faites le point sur l’offre reçue'), raison: msg('projet.action_raison.lire_reponse', 'L’équipe a noté une offre pour cette demande. Demandez-lui le détail : il n’est pas affiché ici.'), bouton: msg('projet.action_bouton.lire_reponse', 'Voir la demande') },
  deposer_pieces: { titre: msg('projet.action.deposer_pieces', 'Déposez les pièces de votre dossier'), raison: msg('projet.action_raison.deposer_pieces', 'Votre demande de financement est envoyée, sans aucune pièce pour l’instant.'), bouton: msg('projet.action_bouton.deposer_pieces', 'Déposer mes pièces') },
  suivre_demarches: { titre: msg('projet.action.suivre_demarches', 'Faites le point sur vos démarches'), raison: msg('projet.action_raison.suivre_demarches', 'Points à vérifier pour votre type de projet : {total}.'), bouton: msg('projet.action_bouton.suivre_demarches', 'Voir l’étape') },
  /** Étape que la personne mène hors de Wisal. */
  mettre_a_jour_etape: { titre: msg('projet.action.mettre_a_jour_etape', 'Où en est l’étape {etape} ?'), raison: msg('projet.action_raison.mettre_a_jour_etape', 'Vous l’avez marquée « En cours ».'), bouton: msg('projet.action_bouton.mettre_a_jour_etape', 'Mettre à jour') },
  debloquer_budget: { titre: msg('projet.action.debloquer_budget', 'Estimez un financement pour débloquer l’étape {etape}'), raison: msg('projet.action_raison.debloquer_budget', 'Vous avez indiqué que votre budget ne suffit pas.'), bouton: msg('projet.action_bouton.debloquer_budget', 'Ouvrir le simulateur') },
  debloquer_reponse: { titre: msg('projet.action.debloquer_reponse', 'Voyez où en est votre demande'), raison: msg('projet.action_raison.debloquer_reponse', 'Vous avez indiqué attendre une réponse.'), bouton: msg('projet.action_bouton.debloquer_reponse', 'Voir la demande') },
  debloquer_document: { titre: msg('projet.action.debloquer_document', 'Complétez les pièces de votre dossier'), raison: msg('projet.action_raison.debloquer_document', 'Vous avez indiqué qu’il manque un document.'), bouton: msg('projet.action_bouton.debloquer_document', 'Voir le dossier') },
  debloquer_etape: { titre: msg('projet.action.debloquer_etape', 'Débloquez l’étape {etape}'), raison: msg('projet.action_raison.debloquer_etape', 'Vous l’avez marquée « Bloqué ». Mettez-la à jour, ou demandez de l’aide à l’équipe Wisal.'), bouton: msg('projet.action_bouton.debloquer_etape', 'Voir l’étape') },
  /** Démarche close : menée à bien, ou sans suite. */
  marquer_etape_reglee: { titre: msg('projet.action.marquer_etape_reglee', 'Marquez l’étape {etape} comme terminée'), raison: msg('projet.action_raison.marquer_etape_reglee', 'Votre démarche est terminée.'), bouton: msg('projet.action_bouton.marquer_etape_reglee', 'Voir l’étape') },
  relancer_demande: { titre: msg('projet.action.relancer_demande', 'Faites une nouvelle demande'), raison: msg('projet.action_raison.relancer_demande', 'La démarche précédente est close.'), bouton: msg('projet.action_bouton.relancer_demande', 'Continuer') },
  preparer_ouverture: { titre: msg('projet.action.preparer_ouverture', 'Préparez l’ouverture'), raison: msg('projet.action_raison.preparer_ouverture', 'Toutes les autres étapes sont terminées ou ne vous concernent pas.'), bouton: msg('projet.action_bouton.preparer_ouverture', 'Voir l’étape') },
};
/** Clé inconnue du site (API plus récente) : le nom de l'étape suffit, rien d'inventé. */
const ACTION_AUTRE: Action = { titre: msg('projet.action.autre', 'Continuez l’étape {etape}'), raison: msg('projet.action_raison.autre', 'C’est la prochaine étape de votre projet.'), bouton: msg('projet.action_bouton.autre', 'Continuer') };

/** Raison choisie par l'API sur des faits (`reason`) : ici, seulement sa phrase. */
const RAISON: Record<string, Msg> = {
  ...Object.fromEntries(Object.entries(ACTION).map(([k, a]) => [k, a.raison])),
  commencee: msg('projet.action_raison.commencee', 'Cette étape est commencée, sans demande en cours.'),
  demarches_en_validation: msg('projet.action_raison.demarches_en_validation', 'Notre liste de démarches n’est pas encore publiée : un professionnel doit d’abord la relire. En attendant, renseignez-vous auprès des organismes compétents.'),
};

export function actionDe(a: { key: string; vars: Vars; href: string; reason?: string }): Action {
  const action = phrase(a);
  return { ...action, raison: RAISON[a.reason ?? ''] ?? action.raison };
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
  etape_reglee: msg('projet.historique.etape_reglee', 'Étape terminée'),
  etape_ecartee: msg('projet.historique.etape_ecartee', 'Étape marquée « pas concerné »'),
  etape_en_cours: msg('projet.historique.etape_en_cours', 'Étape en cours'),
  etape_bloquee: msg('projet.historique.etape_bloquee', 'Étape bloquée'),
  etape_datee: msg('projet.historique.etape_datee', 'Date prévue modifiée'),
  etape_montant: msg('projet.historique.etape_montant', 'Montant prévu modifié'),
  offre_recue: msg('projet.historique.offre_recue', 'Réponse reçue pour la demande {reference}'),
  accord_demande: msg('projet.historique.accord_demande', 'Votre accord est demandé pour la demande {reference}'),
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
