import { DEFAULT_CITIES } from './cities';
import { dict } from './dictionary';

/** Villes de l'admin côté serveur (pages ville, plan des villes) ; liste par défaut si l'API ne répond pas. */
export async function getCities() {
  return (await dict()).free('villes', DEFAULT_CITIES);
}
