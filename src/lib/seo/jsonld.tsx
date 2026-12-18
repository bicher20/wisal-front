import type { BreadcrumbList, ItemList, Organization, ProfessionalService, Thing, WebSite, WithContext } from 'schema-dts';
import { SITE, siteUrl } from './site';

/** Balise JSON-LD sûre : « < » échappé pour qu'aucun contenu ne puisse fermer la balise script. */
export function JsonLd({ data }: { data: WithContext<Thing> | WithContext<Thing>[] | Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

export const ORG_ID = () => siteUrl('/#organisation');
export const WEBSITE_ID = () => siteUrl('/#site');

/** L'entité Wisal.ma, éditée par ALL MEDICAL SARL AU (Meknès). Référencée par @id dans les autres données. */
export function organizationLd(): WithContext<Organization> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': ORG_ID(),
    name: SITE.name,
    alternateName: SITE.alternateName,
    legalName: SITE.publisher.legalName,
    url: siteUrl('/'),
    logo: { '@type': 'ImageObject', url: siteUrl('/apple-icon.png') },
    description: SITE.description,
    slogan: SITE.tagline,
    areaServed: { '@type': 'Country', name: 'Maroc' },
    address: { '@type': 'PostalAddress', addressLocality: SITE.publisher.city, addressCountry: SITE.publisher.country },
    knowsAbout: ['cabinet dentaire', 'cession de cabinet dentaire', 'matériel dentaire', 'consommables dentaires', 'prothèse dentaire', 'emploi dentaire', 'formation continue dentaire'],
    ...(SITE.sameAs.length ? { sameAs: [...SITE.sameAs] } : {}),
  };
}

export function websiteLd(): WithContext<WebSite> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': WEBSITE_ID(),
    name: SITE.name,
    alternateName: SITE.alternateName,
    url: siteUrl('/'),
    inLanguage: SITE.language,
    publisher: { '@id': ORG_ID() },
    // Recherche plein texte des locaux (champ « q » de /immo)
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${siteUrl('/immo')}?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    } as never,
  };
}

/** Fil d'Ariane : [{ name: 'Accueil', path: '/' }, …] ; le dernier élément est la page courante. */
export function breadcrumbLd(items: { name: string; path: string }[]): WithContext<BreadcrumbList> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: siteUrl(it.path) })),
  };
}

/** Liste de résultats (pages villes, catégories) : liens vers les fiches. */
export function itemListLd(name: string, items: { name: string; path: string }[]): WithContext<ItemList> {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, url: siteUrl(it.path), name: it.name })),
  };
}

type ProLike = { slug: string; name: string; headline: string; description?: string; cities: string[]; services: string[]; website?: string | null; photos?: { large: string }[]; cover?: string | null };

/** Architecte, designer ou entreprise de travaux : ProfessionalService avec zones desservies (LocalBusiness pour Google). */
export function professionalServiceLd(p: ProLike, path: string, serviceLabel: string): WithContext<ProfessionalService> {
  const image = p.photos?.length ? p.photos.slice(0, 6).map((ph) => ph.large) : p.cover ? [p.cover] : undefined;
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': `${siteUrl(path)}#pro`,
    name: p.name,
    url: siteUrl(path),
    description: (p.description || p.headline).slice(0, 500),
    ...(image ? { image } : {}),
    ...(p.cities[0] ? { address: { '@type': 'PostalAddress', addressLocality: p.cities[0], addressCountry: 'MA' } } : {}),
    areaServed: p.cities.map((c) => ({ '@type': 'City', name: c })),
    knowsAbout: [serviceLabel, ...p.services].slice(0, 10),
    ...(p.website ? { sameAs: [p.website] } : {}),
  };
}

/** Le même professionnel peut être en Design et en Build : une seule adresse canonique (Design en priorité). */
export const proCanonical = (p: { slug: string; rubrics: string[] }) => `/${p.rubrics.includes('design') ? 'design' : (p.rubrics[0] ?? 'design')}/pro/${p.slug}`;
