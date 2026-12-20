/**
 * Programme en paragraphes (texte brut, comme le formulaire de l'organisme). Données plus anciennes saisies en HTML
 * (parcours-03) : balises retirées, paragraphes et sauts de ligne conservés ; React échappe le reste.
 */
export function paragraphs(text: string) {
  const plain = /<[a-z/][^>]*>/i.test(text)
    ? text
        .replace(/<\/(p|div|li|h[1-6])>\s*/gi, '\n\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
    : text;
  return plain.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
}
