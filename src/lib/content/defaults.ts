import type { Block } from './blocks';

/**
 * Accueil par défaut (texte d'avant l'admin) : servi si la page « accueil » du CMS n'est pas publiée ou si l'API ne répond pas.
 * Le contenu publié se modifie dans l'admin : Contenus > Pages et blocs > Accueil.
 */
export const DEFAULT_HOME: Block[] = [
  {
    type: 'hero',
    eyebrow: 'La plateforme des dentistes au Maroc',
    title: 'Tout le dentaire, connecté.',
    subtitle: 'Trouver un local, reprendre un cabinet, financer son installation, s’équiper : un seul endroit, des annonces vérifiées et une équipe qui vous rappelle.',
    withSearch: true,
    searchLabel: 'Ville',
    searchPlaceholder: 'Casablanca, Rabat, Tanger…',
    ctaLabel: 'Chercher un local',
    ctaHref: '/immo',
    bullets: ['Annonceurs vérifiés', 'Réponse sous 2 h ouvrées', 'Gratuit pour les praticiens'],
    // Refonte du 20/12/2026 : les tuiles deviennent les choix de « Je cherche » dans la recherche du bandeau
    tiles: ['immo', 'transfer', 'career', 'academy'],
    links: [
      { label: 'Cabinets à reprendre', href: '/transfer' },
      { label: 'Offres d’emploi', href: '/career' },
      { label: 'Équipement d’occasion', href: '/equip' },
      { label: 'Formations', href: '/academy' },
    ],
  },
  {
    // Entrées par projet (26/12/2026) : ce que la personne veut faire, avant le nom de nos rubriques
    type: 'cards',
    title: 'Quel est votre projet ?',
    items: [
      { icon: 'immo', title: 'Je m’installe', text: 'Trouver un local, le financer et l’aménager.', href: '/immo' },
      { icon: 'transfer', title: 'Je reprends ou je cède', text: 'Cabinets à reprendre et estimation, en toute confidentialité.', href: '/transfer' },
      { icon: 'career', title: 'Je recrute ou je cherche un poste', text: 'Emplois, remplacements et stages partout au Maroc.', href: '/career' },
      { icon: 'equip', title: 'J’équipe mon cabinet', text: 'Matériel neuf ou d’occasion, livraison et installation organisées.', href: '/equip' },
    ],
  },
  {
    type: 'listings',
    title: 'Dernières annonces immobilières',
    text: 'Locaux et cabinets relus par l’équipe Wisal avant publication.',
    rubric: 'immo',
    limit: 3,
    moreLabel: 'Voir toutes les annonces',
    moreHref: '/immo',
    emptyText: 'Les premières annonces arrivent bientôt.',
  },
  {
    type: 'rubric_grid',
    title: 'Toutes les rubriques',
    text: '12 rubriques pour chaque étape de votre vie professionnelle.',
    // Toutes les rubriques sont lancées (19/12/2026) : plus de badge « Bientôt » (l'équipe peut en remettre dans l'admin)
    items: ['immo', 'transfer', 'finance', 'equip', 'career', 'academy', 'design', 'build', 'supply', 'campus', 'lab', 'media'].map((rubric) => ({ rubric })),
  },
  {
    // Engagements réellement tenus par l'API et l'équipe : aucun chiffre ni témoignage
    type: 'cards',
    title: 'Pourquoi passer par Wisal ?',
    items: [
      { icon: 'verifie', title: 'Des structures vérifiées', text: 'L’équipe Wisal examine chaque structure avant d’afficher son badge.' },
      { icon: 'confidentiel', title: 'Des cessions anonymes', text: 'Ni nom ni adresse dans l’annonce. Le dossier s’ouvre avec l’accord du cédant.' },
      { icon: 'coordonnees', title: 'Vos coordonnées protégées', text: 'Elles ne vont à aucun partenaire sans votre accord.' },
      { icon: 'rappel', title: 'Un conseiller vous rappelle', text: 'Sous 2 heures ouvrées. C’est gratuit pour les praticiens.' },
    ],
  },
  {
    type: 'listings',
    title: 'À la une',
    rubric: 'immo',
    limit: 3,
    featured: true,
  },
  {
    type: 'cta',
    title: 'Vous cédez votre cabinet ?',
    text: 'Un conseiller Wisal prépare avec vous une annonce anonyme et ne transmet votre dossier qu’à des repreneurs vérifiés. Gratuit et confidentiel.',
    ctaLabel: 'Estimer mon cabinet',
    ctaHref: '/transfer/estimation',
    tone: 'navy',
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
      {
        title: 'Simulez',
        text: 'Estimez votre mensualité et votre capacité d’emprunt en quelques secondes.',
      },
      {
        title: 'Déposez votre dossier',
        text: 'Décrivez votre projet et ajoutez vos pièces en ligne, en toute confidentialité.',
      },
      {
        title: 'Un conseiller vous rappelle',
        text: 'Sous 2 heures ouvrées, il vérifie le dossier et le présente aux partenaires financiers adaptés.',
      },
    ],
  },
  {
    type: 'faq',
    title: 'Questions fréquentes',
    items: [
      {
        question: 'La simulation vaut-elle offre de crédit ?',
        answer:
          '<p>Non. Les résultats sont indicatifs et calculés à partir d’une fourchette de taux. Le taux, la durée et l’accord dépendent de l’étude de votre dossier par le partenaire financier.</p>',
      },
      {
        question: 'Crédit ou leasing : que choisir ?',
        answer:
          '<p>Le crédit convient au local, à la reprise d’un cabinet et aux travaux : vous êtes propriétaire tout de suite. Le leasing convient à l’équipement : vous louez le matériel et pouvez le racheter en fin de contrat pour la valeur résiduelle.</p>',
      },
      {
        question: 'Le service est-il payant ?',
        answer: '<p>L’étude de votre demande par Wisal est gratuite et sans engagement.</p>',
      },
      {
        question: 'Quelles pièces préparer ?',
        answer:
          '<p>En général : pièce d’identité, diplôme et inscription à l’Ordre, justificatifs de revenus, relevés bancaires et devis de l’objet à financer. La liste exacte s’affiche selon votre situation au moment du dépôt.</p>',
      },
    ],
  },
  {
    type: 'notice',
    label: 'Mention importante :',
    text: 'Simulation indicative, sans valeur d’offre. Le taux, la durée et l’accord dépendent de l’étude de votre dossier par le partenaire financier. Wisal met en relation avec des établissements de crédit et de leasing et n’octroie pas de crédit. Un crédit vous engage et doit être remboursé : vérifiez vos capacités de remboursement avant de vous engager.',
  },
];

/** Page Espace candidats par défaut (texte d'avant l'admin) : Contenus > Pages et blocs > Espace candidats. */
export const DEFAULT_CANDIDATS: Block[] = [
  {
    type: 'intro',
    eyebrow: 'Espace candidats',
    title: 'Votre prochain poste dans le dentaire commence ici.',
    text: 'Un espace dédié pour chercher un emploi ou un stage, envoyer votre CV et suivre vos candidatures, avec un profil visible seulement par les recruteurs que vous choisissez.',
  },
  {
    type: 'main',
  },
  {
    type: 'steps',
    title: 'Comment ça marche',
    numbering: 'label',
    items: [
      {
        title: 'Créez votre profil',
        text: 'Métier, expérience, villes souhaitées et CV. Deux minutes suffisent.',
      },
      {
        title: 'Trouvez les offres',
        text: 'CDI, CDD, remplacements, vacations, stages : filtrez par ville et par métier.',
      },
      {
        title: 'Postulez en un clic',
        text: 'Votre profil et votre CV partent directement au recruteur.',
      },
      {
        title: 'Suivez vos candidatures',
        text: 'Reçue, vue, entretien… vous voyez où en est chaque candidature.',
      },
    ],
  },
  {
    type: 'notice',
    text: 'Par défaut, seuls les recruteurs auxquels vous postulez voient votre profil. Vous pouvez choisir d’apparaître de façon anonyme dans la CVthèque des cabinets.',
  },
  {
    type: 'cta',
    title: 'Vous recrutez ?',
    ctaLabel: 'Publiez une offre et consultez la CVthèque',
    ctaHref: '/career',
  },
];

/** Page Aménagement par défaut (texte d'avant l'admin) : Contenus > Pages et blocs > Aménagement. */
export const DEFAULT_DESIGN: Block[] = [
  {
    type: 'hero',
    title: 'Concevez votre cabinet dentaire avec des architectes qui connaissent le métier',
    subtitle: 'Décrivez votre projet en deux minutes. L’équipe Wisal le lit, choisit les architectes ou designers vérifiés les plus adaptés et vous transmet leurs propositions.',
    ctaLabel: 'Décrire mon projet',
    ctaHref: '/design/projet',
    secondaryLabel: 'Voir les professionnels',
    secondaryHref: '#annuaire',
    withSearch: false,
    bullets: ['Professionnels vérifiés par l’équipe Wisal', 'Un conseiller suit votre demande', 'Gratuit et sans engagement pour les dentistes'],
    tiles: [],
  },
  {
    type: 'steps',
    title: 'Comment ça marche',
    numbering: 'badge',
    items: [
      {
        title: 'Décrivez votre projet',
        text: 'Surface, fauteuils, budget, ville et délai. Sans compte si vous le souhaitez.',
      },
      {
        title: 'Wisal sélectionne',
        text: 'Un conseiller vérifie la demande et la transmet aux professionnels adaptés, avec votre accord pour vos coordonnées.',
      },
      {
        title: 'Comparez les propositions',
        text: 'Devis et délais arrivent dans votre espace, au même endroit.',
      },
    ],
  },
  {
    type: 'main',
  },
  {
    type: 'cta',
    title: 'Vous êtes architecte ou designer ?',
    text: 'Créez votre profil gratuitement, montrez vos réalisations de cabinets dentaires et recevez des demandes qualifiées, transmises par l’équipe Wisal.',
    ctaLabel: 'Créer mon profil professionnel',
    ctaHref: '/espace/pro',
  },
];

/** Page Travaux par défaut (texte d'avant l'admin) : Contenus > Pages et blocs > Travaux. */
export const DEFAULT_BUILD: Block[] = [
  {
    type: 'hero',
    title: 'Vos travaux de cabinet dentaire, par des entreprises habituées aux contraintes du dentaire',
    subtitle: 'Plomberie dentaire, électricité, radioprotection, climatisation, menuiserie : une seule demande, et l’équipe Wisal la transmet aux entreprises vérifiées de votre ville.',
    ctaLabel: 'Demander des devis',
    ctaHref: '/build/devis',
    secondaryLabel: 'Voir les professionnels',
    secondaryHref: '#annuaire',
    withSearch: false,
    bullets: ['Professionnels vérifiés par l’équipe Wisal', 'Un conseiller suit votre demande', 'Gratuit et sans engagement pour les dentistes'],
    tiles: [],
  },
  {
    type: 'steps',
    title: 'Comment ça marche',
    numbering: 'badge',
    items: [
      {
        title: 'Demandez vos devis',
        text: 'Corps de métier, surface, délai. Avec un compte, joignez plans et photos.',
      },
      {
        title: 'Wisal transmet',
        text: 'Un conseiller choisit les entreprises adaptées. Vos coordonnées ne partent qu’avec votre accord.',
      },
      {
        title: 'Recevez des devis PDF',
        text: 'Chaque entreprise répond dans votre espace ; vous comparez et décidez.',
      },
    ],
  },
  {
    type: 'main',
  },
  {
    type: 'cta',
    title: 'Vous êtes une entreprise de travaux ?',
    text: 'Créez votre profil gratuitement, montrez vos réalisations de cabinets dentaires et recevez des demandes qualifiées, transmises par l’équipe Wisal.',
    ctaLabel: 'Créer mon profil professionnel',
    ctaHref: '/espace/pro',
  },
];
