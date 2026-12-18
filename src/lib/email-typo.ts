/**
 * Suggestion de correction d'adresse email (« gmial.com » → « gmail.com »), comme Mailcheck (Kickstarter, Mailchimp).
 * Une faute dans le domaine empêche de recevoir le code de confirmation : on propose la correction sans jamais l'imposer.
 */
const DOMAINS = [
  'gmail.com', 'hotmail.com', 'hotmail.fr', 'outlook.com', 'outlook.fr', 'live.fr', 'live.com', 'yahoo.com', 'yahoo.fr',
  'icloud.com', 'me.com', 'msn.com', 'aol.com', 'menara.ma', 'protonmail.com', 'proton.me', 'gmx.fr', 'laposte.net', 'orange.fr', 'free.fr',
];
const TLD_FIX: Record<string, string> = { con: 'com', cmo: 'com', ocm: 'com', vom: 'com', xom: 'com', cm: 'com', co: 'com', om: 'com', comm: 'com', fe: 'fr', ft: 'fr', frr: 'fr', mma: 'ma', am: 'ma' };

/** Distance de Damerau-Levenshtein (transpositions comptées comme une seule faute). */
function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i]![j] = Math.min(d[i]![j]!, d[i - 2]![j - 2]! + 1);
    }
  return d[a.length]![b.length]!;
}

/** Adresse corrigée proposée, ou null si l'adresse paraît juste (ou n'est pas une adresse). */
export function suggestEmail(input: string): string | null {
  const email = input.trim().toLowerCase();
  const at = email.lastIndexOf('@');
  if (at < 1 || at === email.length - 1) return null;
  const local = email.slice(0, at);
  let domain = email.slice(at + 1);
  if (DOMAINS.includes(domain)) return null;
  // Extension mal tapée (« .con », « .fe »)
  const dot = domain.lastIndexOf('.');
  if (dot > 0) {
    const tld = domain.slice(dot + 1);
    if (TLD_FIX[tld]) domain = `${domain.slice(0, dot)}.${TLD_FIX[tld]}`;
  } else domain = `${domain}.com`;
  let best: string | null = null;
  let bestD = Infinity;
  for (const d of DOMAINS) {
    const dist = distance(domain, d);
    if (dist < bestD) [best, bestD] = [d, dist];
  }
  // Seuil prudent : 1 faute pour un domaine court (« gmx.com » est réel), 2 au-delà de 10 caractères
  const max = domain.length >= 10 ? 2 : 1;
  if (best && bestD > 0 && bestD <= max) return `${local}@${best}`;
  const fixed = `${local}@${domain}`;
  if (DOMAINS.includes(domain) && fixed !== email) return fixed;
  return null;
}
