import { StatutConfiance } from './statut-confiance';

/**
 * Badge « Exemple » : contenu de démonstration (données d'exemple chargées par l'équipe Wisal), à distinguer d'une
 * vraie annonce. Neutre et lisible, sans icône. Variante « exemple » de StatutConfiance (même texte, même infobulle).
 */
export function ExampleBadge({ show, className = '' }: { show?: boolean | null | undefined; className?: string }) {
  return <StatutConfiance statut={show ? 'exemple' : null} className={className} />;
}
