import type { Metadata } from 'next';
import { CITY_MIN_LISTINGS, cityFromSlug, cityIntro, cityStats, type CityRubric } from './cities';
import { pageMetadata } from './metadata';
import { getCities } from '../content/cities-server';

const DESCRIPTION: Record<CityRubric, (city: string, n: number) => string> = {
  immo: (c, n) => `${n > 0 ? `${n} annonce${n > 1 ? 's' : ''} de` : 'Annonces de'} locaux pour cabinet dentaire à ${c} : location, vente, cession de bail et partage de cabinet. Annonces vérifiées par Wisal.ma.`,
  transfer: (c, n) => `${n > 0 ? `${n} cabinet${n > 1 ? 's' : ''} dentaire${n > 1 ? 's' : ''}` : 'Cabinets dentaires'} à céder ou à reprendre à ${c}, en toute confidentialité. Estimation et accompagnement par Wisal.ma.`,
  career: (c, n) => `${n > 0 ? `${n} offre${n > 1 ? 's' : ''} d’emploi` : 'Offres d’emploi'} dans le dentaire à ${c} : chirurgiens-dentistes, assistant(e)s, prothésistes, remplacements. Candidature en ligne sur Wisal.ma.`,
};
const TITLE: Record<CityRubric, (c: string) => string> = {
  immo: (c) => `Locaux pour cabinet dentaire à ${c}`,
  transfer: (c) => `Cabinet dentaire à reprendre à ${c}`,
  career: (c) => `Emploi dentaire à ${c}`,
};

/** Métadonnées d'une page ville ; noindex sous le seuil d'annonces actives (pas de page mince dans l'index). */
export async function cityMetadata(rubric: CityRubric, slug: string): Promise<Metadata> {
  const [stats, known] = await Promise.all([cityStats(), getCities()]);
  const city = cityFromSlug(slug, stats, known);
  if (!city) return { title: 'Ville introuvable', robots: { index: false } };
  const n = stats.find((s) => s.rubric === rubric && s.slug === slug)?.count ?? 0;
  const intro = await cityIntro(rubric, slug);
  return pageMetadata({
    title: intro?.seo.title ?? TITLE[rubric](city),
    description: intro?.seo.description ?? DESCRIPTION[rubric](city, n),
    path: `/${rubric}/ville/${slug}`,
    noindex: n < CITY_MIN_LISTINGS,
  });
}
