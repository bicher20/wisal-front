import type { Metadata } from 'next';
import { CITY_MIN_LISTINGS, cityFromSlug, cityIntro, cityStats, type CityRubric } from './cities';
import { pageMetadata } from './metadata';
import { getCities } from '../content/cities-server';
import { dict } from '../content/dictionary';

/** Titres et descriptions SEO par défaut des pages ville : modèles modifiables dans l'admin (Pages ville), {ville} et {nombre}. */
const DEFAULTS: Record<CityRubric, { title: string; none: string; one: string; many: string }> = {
  immo: {
    title: 'Locaux pour cabinet dentaire à {ville}',
    none: 'Annonces de locaux pour cabinet dentaire à {ville} : location, vente, cession de bail et partage de cabinet. Annonces vérifiées par Wisal.ma.',
    one: '1 annonce de locaux pour cabinet dentaire à {ville} : location, vente, cession de bail et partage de cabinet. Annonces vérifiées par Wisal.ma.',
    many: '{nombre} annonces de locaux pour cabinet dentaire à {ville} : location, vente, cession de bail et partage de cabinet. Annonces vérifiées par Wisal.ma.',
  },
  transfer: {
    title: 'Cabinet dentaire à reprendre à {ville}',
    none: 'Cabinets dentaires à céder ou à reprendre à {ville}, en toute confidentialité. Estimation et accompagnement par Wisal.ma.',
    one: '1 cabinet dentaire à céder ou à reprendre à {ville}, en toute confidentialité. Estimation et accompagnement par Wisal.ma.',
    many: '{nombre} cabinets dentaires à céder ou à reprendre à {ville}, en toute confidentialité. Estimation et accompagnement par Wisal.ma.',
  },
  career: {
    title: 'Emploi dentaire à {ville}',
    none: 'Offres d’emploi dans le dentaire à {ville} : chirurgiens-dentistes, assistant(e)s, prothésistes, remplacements. Candidature en ligne sur Wisal.ma.',
    one: '1 offre d’emploi dans le dentaire à {ville} : chirurgiens-dentistes, assistant(e)s, prothésistes, remplacements. Candidature en ligne sur Wisal.ma.',
    many: '{nombre} offres d’emploi dans le dentaire à {ville} : chirurgiens-dentistes, assistant(e)s, prothésistes, remplacements. Candidature en ligne sur Wisal.ma.',
  },
};

/** Métadonnées d'une page ville ; noindex sous le seuil d'annonces actives (pas de page mince dans l'index). */
export async function cityMetadata(rubric: CityRubric, slug: string): Promise<Metadata> {
  const [stats, known] = await Promise.all([cityStats(), getCities()]);
  const city = cityFromSlug(slug, stats, known);
  if (!city) return { title: 'Ville introuvable', robots: { index: false } };
  const n = stats.find((s) => s.rubric === rubric && s.slug === slug)?.count ?? 0;
  const [intro, { t }] = await Promise.all([cityIntro(rubric, slug), dict()]);
  const d = DEFAULTS[rubric];
  const vars = { ville: city, nombre: n };
  const description = n > 1 ? t(`ville.${rubric}.seo_description_plusieurs`, d.many, vars) : n === 1 ? t(`ville.${rubric}.seo_description_une`, d.one, vars) : t(`ville.${rubric}.seo_description_aucune`, d.none, vars);
  return pageMetadata({
    title: intro?.seo.title ?? t(`ville.${rubric}.seo_titre`, d.title, vars),
    description: intro?.seo.description ?? description,
    path: `/${rubric}/ville/${slug}`,
    noindex: n < CITY_MIN_LISTINGS,
  });
}
