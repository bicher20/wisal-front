import type { Block } from './blocks';

/**
 * Accueil par défaut (texte d'avant l'admin) : servi si la page « accueil » du CMS n'est pas publiée ou si l'API ne répond pas.
 * Le contenu publié se modifie dans l'admin : Contenus > Pages et blocs > Accueil.
 */
const LIVE = new Set(['immo', 'transfer', 'finance', 'equip']);
export const DEFAULT_HOME: Block[] = [
  {
    type: 'hero',
    eyebrow: 'La plateforme des dentistes au Maroc',
    title: 'Tout le dentaire, connecté.',
    subtitle: 'Trouver un local, reprendre un cabinet, financer son installation, s’équiper : un seul endroit, des annonces vérifiées et une équipe qui vous rappelle.',
    withSearch: true,
    searchLabel: 'Ville',
    searchPlaceholder: 'Ville : Casablanca, Rabat, Tanger…',
    ctaLabel: 'Chercher un local',
    ctaHref: '/immo',
    bullets: ['Annonceurs vérifiés', 'Réponse sous 2 h ouvrées', 'Gratuit pour les praticiens'],
    tiles: ['immo', 'transfer', 'finance', 'equip'],
  },
  { type: 'listings', title: 'Dernières annonces immobilières', rubric: 'immo', limit: 4, moreLabel: 'Tout voir', moreHref: '/immo', emptyText: 'Les premières annonces arrivent bientôt.' },
  {
    type: 'rubric_grid',
    title: 'Les 12 rubriques',
    items: ['immo', 'transfer', 'finance', 'equip', 'career', 'academy', 'design', 'build', 'supply', 'campus', 'lab', 'media'].map((rubric) => (LIVE.has(rubric) ? { rubric } : { rubric, badge: 'Bientôt' })),
  },
];

/** Page Financement par défaut (texte d'avant l'admin) : Contenus > Pages et blocs > Financement. */
export const DEFAULT_FINANCE: Block[] = [
  {
    type: 'intro',
    eyebrow: 'Financement',
    title: 'Financez votre cabinet dentaire',
    text: 'Crédit ou leasing pour un local, une reprise, de l’équipement ou des travaux : simulez, déposez votre dossier, un conseiller Wisal le présente aux partenaires adaptés.',
  },
  { type: 'main' },
  {
    type: 'steps',
    title: 'Comment ça marche',
    numbering: 'badge',
    items: [
      { title: 'Simulez', text: 'Estimez votre mensualité et votre capacité d’emprunt en quelques secondes.' },
      { title: 'Déposez votre dossier', text: 'Décrivez votre projet et ajoutez vos pièces en ligne, en toute confidentialité.' },
      { title: 'Un conseiller vous rappelle', text: 'Sous 2 heures ouvrées, il vérifie le dossier et le présente aux partenaires financiers adaptés.' },
    ],
  },
  {
    type: 'faq',
    title: 'Questions fréquentes',
    items: [
      { question: 'La simulation vaut-elle offre de crédit ?', answer: '<p>Non. Les résultats sont indicatifs et calculés à partir d’une fourchette de taux. Le taux, la durée et l’accord dépendent de l’étude de votre dossier par le partenaire financier.</p>' },
      { question: 'Crédit ou leasing : que choisir ?', answer: '<p>Le crédit convient au local, à la reprise d’un cabinet et aux travaux : vous êtes propriétaire tout de suite. Le leasing convient à l’équipement : vous louez le matériel et pouvez le racheter en fin de contrat pour la valeur résiduelle.</p>' },
      { question: 'Le service est-il payant ?', answer: '<p>L’étude de votre demande par Wisal est gratuite et sans engagement.</p>' },
      { question: 'Quelles pièces préparer ?', answer: '<p>En général : pièce d’identité, diplôme et inscription à l’Ordre, justificatifs de revenus, relevés bancaires et devis de l’objet à financer. La liste exacte s’affiche selon votre situation au moment du dépôt.</p>' },
    ],
  },
  {
    type: 'notice',
    label: 'Mention importante :',
    text: 'Simulation indicative, sans valeur d’offre. Le taux, la durée et l’accord dépendent de l’étude de votre dossier par le partenaire financier. Wisal met en relation avec des établissements de crédit et de leasing et n’octroie pas de crédit. Un crédit vous engage et doit être remboursé : vérifiez vos capacités de remboursement avant de vous engager.',
  },
];
