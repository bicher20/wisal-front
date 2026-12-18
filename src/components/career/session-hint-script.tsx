import { SESSION_HINT_SCRIPT } from '@/lib/session-hint';

/**
 * À placer avant le panneau « Postuler » : choisit, avant le premier affichage, le squelette visiteur ou connecté
 * (src/lib/session-hint.ts). Contenu constant, sans donnée injectée.
 */
export function SessionHintScript() {
  return <script dangerouslySetInnerHTML={{ __html: SESSION_HINT_SCRIPT }} />;
}
