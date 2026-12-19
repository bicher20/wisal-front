import { ct } from '@/lib/content/current';
/**
 * Badge « Exemple » : contenu de démonstration (données d'exemple chargées par l'équipe Wisal),
 * à distinguer d'une vraie annonce. Neutre et lisible, sans icône.
 */
/** Synchrone (affiché aussi par des composants du navigateur) : textes lus dans le dictionnaire courant. */
export function ExampleBadge({ show, className = '' }: { show?: boolean | null | undefined; className?: string }) {
  const tf = ct;
  if (!show) return null;
  return (
    <span
      title={tf('site.commun.contenu_d_exemple_publie_pour_la', 'Contenu d’exemple publié pour la démonstration de Wisal : il ne correspond à aucune offre réelle.')}
      className={`inline-flex items-center rounded-full border border-line-strong bg-page px-2 py-0.5 text-xs font-semibold text-subtle ${className}`}
      data-example-badge=""
    >
      {tf('site.commun.exemple', 'Exemple')}</span>
  );
}
