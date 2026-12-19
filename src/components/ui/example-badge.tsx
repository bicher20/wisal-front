/**
 * Badge « Exemple » : contenu de démonstration (données d'exemple chargées par l'équipe Wisal),
 * à distinguer d'une vraie annonce. Neutre et lisible, sans icône.
 */
export function ExampleBadge({ show, className = '' }: { show?: boolean | null | undefined; className?: string }) {
  if (!show) return null;
  return (
    <span
      title="Contenu d’exemple publié pour la démonstration de Wisal : il ne correspond à aucune offre réelle."
      className={`inline-flex items-center rounded-full border border-line-strong bg-page px-2 py-0.5 text-xs font-semibold text-subtle ${className}`}
      data-example-badge=""
    >
      Exemple
    </span>
  );
}
