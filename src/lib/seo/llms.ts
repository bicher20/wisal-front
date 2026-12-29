import { listArticles } from '../media/data';
import { SITE, siteUrl } from './site';
import { sitemapSection, sitemapSections } from './sitemap';
import { withoutExamples } from './example';

/**
 * Présentation des rubriques pour les moteurs génératifs : phrases autonomes et factuelles,
 * réponse directe dès la première phrase (citabilité). Aucun chiffre inventé.
 */
export const RUBRIC_FACTS: { key: string; name: string; path: string; summary: string }[] = [
  { key: 'immo', name: 'Immobilier', path: '/immo', summary: 'Annonces de locaux pour cabinet dentaire au Maroc (location, vente, cession de bail, partage de cabinet), avec position approximative et contact accompagné par l’équipe Wisal.' },
  { key: 'transfer', name: 'Cession de cabinets', path: '/transfer', summary: 'Cession et reprise de cabinets dentaires au Maroc, en toute confidentialité : annonces anonymisées, estimation de la valeur d’un cabinet et accompagnement de la transmission.' },
  { key: 'finance', name: 'Financement', path: '/finance', summary: 'Simulateur de crédit et de leasing pour l’installation, l’équipement ou la reprise d’un cabinet dentaire. L’équipe Wisal étudie la demande ; rien n’est transmis à un établissement sans l’accord du dentiste.' },
  { key: 'equip', name: 'Équipement', path: '/equip', summary: 'Catalogue de matériel dentaire neuf et d’occasion vérifié (fauteuils, autoclaves, radiologie, scanners intra-oraux), avec comparateur et demande de devis.' },
  { key: 'supply', name: 'Fournitures', path: '/supply', summary: 'Boutique en ligne de consommables dentaires vendus par ALL MEDICAL SARL AU, avec livraison au Maroc et paiement à la livraison.' },
  { key: 'career', name: 'Emploi', path: '/career', summary: 'Offres d’emploi et de remplacement dans le dentaire au Maroc (chirurgiens-dentistes, assistant(e)s, prothésistes, secrétaires), avec candidature en ligne et CV.' },
  { key: 'campus', name: 'Campus', path: '/campus', summary: 'Stages, premiers emplois et événements pour les étudiants et jeunes diplômés en médecine dentaire au Maroc.' },
  { key: 'academy', name: 'Formation', path: '/academy', summary: 'Formations continues pour dentistes et assistant(e)s dentaires au Maroc : sessions en présentiel, en ligne et e-learning, avec inscription en ligne.' },
  { key: 'lab', name: 'Laboratoires', path: '/lab', summary: 'Annuaire des laboratoires de prothèse dentaire au Maroc et envoi de commandes de travaux de prothèse en ligne.' },
  { key: 'design', name: 'Aménagement', path: '/design', summary: 'Architectes et designers spécialisés dans la conception de cabinets dentaires au Maroc, avec dépôt d’un projet et réception de propositions.' },
  { key: 'build', name: 'Travaux', path: '/build', summary: 'Entreprises de travaux et d’aménagement de cabinets dentaires au Maroc, avec demande de devis comparatifs.' },
  { key: 'media', name: 'Actualités', path: '/media', summary: 'Actualités et guides pratiques du secteur dentaire au Maroc : installation, gestion du cabinet, réglementation, équipement.' },
];

const ENTITY = `Wisal.ma est une plateforme marocaine éditée par ${SITE.publisher.legalName} (${SITE.publisher.city}, ${SITE.publisher.registry}). Son slogan est « ${SITE.tagline} ».`;

export function llmsTxt() {
  return [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description}`,
    '',
    ENTITY,
    'Langue : français (certaines pages légales existent en arabe sous /ar/). Pays : Maroc. Prix en dirhams (MAD).',
    '',
    '## Rubriques',
    '',
    ...RUBRIC_FACTS.map((r) => `- [${r.name}](${siteUrl(r.path)}) : ${r.summary}`),
    '',
    '## Pages utiles',
    '',
    `- [Annonces par ville](${siteUrl('/villes')}) : locaux, cabinets à céder et emplois dentaires ville par ville.`,
    `- [Guides pratiques](${siteUrl('/media/guides')}) : réponses détaillées aux questions des dentistes au Maroc.`,
    `- [Espace candidats](${siteUrl('/candidats')}) : emploi et stages dans le dentaire.`,
    `- [Tarifs et fonctionnement](${siteUrl('/tarifs')}) : ce qui est gratuit, ce qui est payant et comment régler.`,
    `- [Qui sommes-nous](${siteUrl('/qui-sommes-nous')}) : rôle de Wisal, mise en relation, vérifications et éditeur.`,
    `- [Mentions légales](${siteUrl('/mentions-legales')}) : éditeur, hébergeur et contact.`,
    '',
    '## Optional',
    '',
    `- [Version détaillée pour les IA](${siteUrl('/llms-full.txt')})`,
    `- [Plan du site](${siteUrl('/sitemap.xml')})`,
    `- [Flux RSS des actualités Wisal](${siteUrl('/media/rss.xml')})`,
    '',
  ].join('\n');
}

/** Version longue : rubriques détaillées, derniers guides et articles (titre + résumé), liste des pages par section. */
export async function llmsFullTxt() {
  let articles: { path: string; title: string; excerpt?: string | null }[] = [];
  try {
    articles = withoutExamples((await listArticles({ perPage: '30' })).items);
  } catch {
    articles = [];
  }
  const sections = await sitemapSections();
  const lists = await Promise.all(
    sections.filter((s) => s.name !== 'media').map(async (s) => ({ name: s.name, items: (await sitemapSection(s.name)).slice(0, 50) })),
  );
  return [
    llmsTxt().trimEnd(),
    '',
    '## À propos de Wisal.ma',
    '',
    ENTITY,
    'Wisal.ma réunit en un seul endroit les services dont un chirurgien-dentiste a besoin au Maroc, de l’installation à la cession du cabinet : trouver un local, financer et équiper le cabinet, recruter, se former, travailler avec un laboratoire de prothèse, aménager le cabinet, puis le céder.',
    'Les annonces sont relues par l’équipe Wisal avant publication, sauf celles des structures déjà vérifiées. L’adresse exacte d’un local n’est jamais publiée : la carte montre une position approximative.',
    '',
    ...(articles.length
      ? ['## Derniers guides et articles', '', ...articles.map((a) => `- [${a.title}](${siteUrl(a.path)})${a.excerpt ? ` : ${a.excerpt.replace(/\s+/g, ' ').trim()}` : ''}`), '']
      : []),
    ...lists.flatMap((l) => (l.items.length ? [`## Pages : ${l.name}`, '', ...l.items.map((i) => `- ${siteUrl(i.path)}`), ''] : [])),
  ].join('\n');
}

export const TEXT_HEADERS = { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' };
