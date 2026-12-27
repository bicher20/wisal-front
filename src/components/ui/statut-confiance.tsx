import { CheckCircle, SealCheck } from '@phosphor-icons/react/dist/ssr';
import type { ReactNode } from 'react';
import { ct } from '@/lib/content/current';

/**
 * Statuts de confiance (lot L-CONFIANCE, 22/12/2026) : un badge par statut réellement tenu par l'API, jamais un
 * « Vérifié » générique. Chaque statut dit ce qui a été vérifié et par qui (infobulle `title` + texte lu par les lecteurs
 * d'écran). Aucun badge sans processus réel derrière : le champ source de chaque statut est cité ci-dessous
 * (dépôt bicher20/wisal-backend). Page d'explication : /badges-de-confiance.
 */
export type StatutConfianceType = 'annonceur' | 'professionnel' | 'occasion' | 'organisme' | 'exemple';

type Definition = { libelle: () => string; explication: () => string; icone: 'coche' | 'sceau' | null };

/** Synchrone (affiché aussi par des composants du navigateur) : textes lus dans le dictionnaire courant. */
export const STATUTS_CONFIANCE: Record<StatutConfianceType, Definition> = {
  /**
   * Source : `organizations.verification_status = 'approved'` de la structure qui publie l'annonce (champ `verified` de
   * `publicCard`, src/modules/listings/listings.service.ts), décidé par l'équipe Wisal dans l'admin
   * (src/modules/organizations/organizations.service.ts, `decide`). Affiché sur les annonces Immo et les offres
   * d'emploi (même `publicCard`).
   */
  annonceur: {
    libelle: () => ct('site.confiance.annonceur_verifie', 'Annonceur vérifié'),
    explication: () => ct('site.confiance.annonceur_verifie_explication', 'L’équipe Wisal a examiné puis validé la structure qui publie cette annonce.'),
    icone: 'coche',
  },
  /**
   * Source : `organizations.verification_status = 'approved'` de la structure du professionnel (champ `verified` des
   * fiches Design/Build, src/modules/designbuild/designbuild.service.ts, et des laboratoires, src/modules/lab/lab.service.ts),
   * même décision de l'équipe Wisal (`decide`). Ce n'est pas `users.professional_verification` (vérification du
   * numéro de praticien d'un compte), qui n'est exposé sur aucune carte publique.
   */
  professionnel: {
    libelle: () => ct('site.confiance.professionnel_verifie', 'Professionnel vérifié'),
    explication: () => ct('site.confiance.professionnel_verifie_explication', 'L’équipe Wisal a examiné puis validé la structure de ce professionnel.'),
    icone: 'coche',
  },
  /**
   * Source : `products.verified_by_wisal`, mis à vrai seulement quand l'équipe Wisal approuve une revente de praticien
   * (au moins 2 photos) et remis à faux à chaque modification (src/modules/equip/equip.service.ts, `verifyResale` et
   * `updateResale`).
   */
  occasion: {
    libelle: () => ct('site.confiance.occasion_controlee', 'Occasion contrôlée par Wisal'),
    explication: () => ct('site.confiance.occasion_controlee_explication', 'L’équipe Wisal a contrôlé cette annonce d’occasion et ses photos avant sa mise en ligne.'),
    icone: 'sceau',
  },
  /**
   * Source : `organizations.verification_status = 'approved'` de l'organisme de formation (champs `organizationVerified`
   * et `organization.verified`, src/modules/academy/academy.service.ts). Une formation sans organisme est proposée par
   * Wisal elle-même (l'API renvoie alors vrai).
   */
  organisme: {
    libelle: () => ct('site.confiance.organisme_verifie', 'Organisme vérifié'),
    explication: () => ct('site.confiance.organisme_verifie_explication', 'L’équipe Wisal a examiné puis validé l’organisme qui propose cette formation.'),
    icone: 'sceau',
  },
  /** Source : colonne `is_example` (données de démonstration chargées par l'équipe Wisal), champ `isExample` de l'API. */
  exemple: {
    libelle: () => ct('site.commun.exemple', 'Exemple'),
    explication: () => ct('site.commun.contenu_d_exemple_publie_pour_la', 'Contenu d’exemple publié pour la démonstration de Wisal : il ne correspond à aucune offre réelle.'),
    icone: null,
  },
};

/** Ordre d'affichage de la page « Ce que signifient nos badges ». */
export const STATUTS_ORDRE: StatutConfianceType[] = ['annonceur', 'professionnel', 'occasion', 'organisme', 'exemple'];

const FOND = {
  /** Pastille sur fond blanc ou gris bleuté (fiches, cartes) : sarcelle foncé sur sarcelle doux. */
  doux: 'bg-ok-soft px-2.5 py-0.5',
  /** Pastille posée sur une photo : fond blanc et ombre douce. */
  photo: 'bg-card px-2.5 py-0.5 shadow-card',
} as const;

/** Texte lu seulement, retenu dans le badge : sans parent positionné, il sort des listes défilantes et élargit la page sur téléphone. */
const Lu = ({ children }: { children: ReactNode }) => (
  <span className="relative">
    <span className="sr-only">{children}</span>
  </span>
);

/**
 * Badge de confiance. `statut` absent, nul ou faux : rien n'est affiché.
 * `affichage="icone"` : icône seule (texte gardé pour les lecteurs d'écran et dans l'infobulle), pour les lignes serrées.
 */
export function StatutConfiance({
  statut,
  surface = 'doux',
  affichage = 'pastille',
  decrire = true,
  className = '',
}: {
  statut?: StatutConfianceType | null | false;
  surface?: keyof typeof FOND;
  affichage?: 'pastille' | 'icone';
  /** Faux : explication non répétée aux lecteurs d'écran (elle est déjà écrite à côté, page des badges). */
  decrire?: boolean;
  className?: string;
}) {
  if (!statut) return null;
  const d = STATUTS_CONFIANCE[statut];
  const libelle = d.libelle();
  const explication = d.explication();
  const Icone = d.icone === 'sceau' ? SealCheck : d.icone === 'coche' ? CheckCircle : null;
  if (affichage === 'icone' && Icone)
    return (
      <span title={`${libelle}. ${explication}`} className={`inline-flex shrink-0 text-ok ${className}`} data-statut-confiance={statut}>
        <Icone size={16} weight="fill" aria-hidden />
        <Lu>{libelle} ({explication})</Lu>
      </span>
    );
  if (statut === 'exemple')
    return (
      <span
        title={explication}
        className={`inline-flex items-center rounded-full border border-line-strong bg-page px-2.5 py-0.5 text-sm font-semibold text-subtle ${className}`}
        data-example-badge=""
        data-statut-confiance={statut}
      >
        {libelle}{decrire && <Lu> ({explication})</Lu>}
      </span>
    );
  return (
    <span
      title={explication}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full text-sm font-semibold text-ok ${FOND[surface]} ${className}`}
      data-statut-confiance={statut}
    >
      {Icone && <Icone size={14} weight={d.icone === 'sceau' ? 'fill' : 'bold'} aria-hidden />}
      {libelle}{decrire && <Lu> ({explication})</Lu>}
    </span>
  );
}
