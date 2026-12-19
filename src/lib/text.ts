/**
 * Texte saisi dans un champ « texte brut » mais qui contient du HTML (anciennes données d'exemple, copier-coller
 * depuis un éditeur) : les balises deviennent des sauts de ligne puis sont retirées, jamais affichées (parcours-03 :
 * formulaire de l'organisme ; l'affichage de la fiche utilise src/lib/academy/text.ts de CORRECTIFS-A).
 * Aucune balise n'est interprétée : le résultat reste du texte, rendu par React (pas de risque d'injection).
 */
export function stripHtml(text: string): string {
  if (!/<\/?[a-z][^>]*>/i.test(text)) return text;
  return text
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|div|h[1-6]|ul|ol|blockquote)\s*>/gi, '\n\n')
    .replace(/<\s*li[^>]*>/gi, '\n• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, '\u00a0')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, '\u2019')
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
