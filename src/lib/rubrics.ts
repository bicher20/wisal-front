/** Les 12 rubriques Wisal (libellés d'interface ; les textes marketing viennent du CMS). */
export const RUBRICS = [
  { key: 'immo', label: 'Immo', href: '/immo', description: 'Locaux et cabinets' },
  { key: 'transfer', label: 'Transfer', href: '/transfer', description: 'Cession de cabinets' },
  { key: 'finance', label: 'Finance', href: '/finance', description: 'Crédit et leasing' },
  { key: 'equip', label: 'Equip', href: '/equip', description: 'Équipement dentaire' },
  { key: 'career', label: 'Career', href: '/career', description: 'Emploi et remplacements' },
  { key: 'academy', label: 'Academy', href: '/academy', description: 'Formations' },
  { key: 'design', label: 'Design', href: '/design', description: 'Conception de cabinet' },
  { key: 'build', label: 'Build', href: '/build', description: 'Travaux' },
  { key: 'supply', label: 'Supply', href: '/supply', description: 'Consommables' },
  { key: 'campus', label: 'Campus', href: '/campus', description: 'Étudiants' },
  { key: 'lab', label: 'Lab', href: '/lab', description: 'Laboratoires' },
  { key: 'media', label: 'Media', href: '/media', description: 'Actualités' },
] as const;

export const PRIMARY_NAV = RUBRICS.slice(0, 6);
