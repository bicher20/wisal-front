/**
 * Variantes de largeur servies par l'API (L-IMG-VARIANTES, 22/12/2026 ; docs/00-decisions.md du backend) : champ
 * additif `variants: [{ w, url, type }]` des photos d'annonces et des images de la médiathèque, de la plus petite à la
 * plus grande, AVIF avant WebP à largeur égale. Liste vide ou absente (photo antérieure) : affichage habituel.
 * Logique pure, sans React : testée seule.
 */
export type ImageVariant = { w: number; url: string; type: 'image/webp' | 'image/avif' | string };

/** Vrai si la photo a des variantes exploitables (au moins une en WebP, format lu par tous les navigateurs visés). */
export function hasVariants(v: readonly ImageVariant[] | null | undefined): v is readonly ImageVariant[] {
  return !!v && v.some((x) => x.type === 'image/webp');
}

/** Variantes d'un format, triées par largeur croissante, sans doublon de largeur. */
export function variantsOf(v: readonly ImageVariant[], type: 'image/webp' | 'image/avif'): ImageVariant[] {
  const byWidth = new Map<number, ImageVariant>();
  for (const x of v) if (x.type === type && x.w > 0 && !byWidth.has(x.w)) byWidth.set(x.w, x);
  return [...byWidth.values()].sort((a, b) => a.w - b.w);
}

/** Attribut `srcset` en descripteurs de largeur réels (« url 480w, url 960w ») ; vide si aucune variante de ce format. */
export function srcSetOf(v: readonly ImageVariant[], type: 'image/webp' | 'image/avif'): string {
  return variantsOf(v, type)
    .map((x) => `${x.url} ${x.w}w`)
    .join(', ');
}

/** Plus grande variante WebP (plein écran, zoom) ; null sans variante. */
export function largestVariant(v: readonly ImageVariant[] | null | undefined): ImageVariant | null {
  if (!hasVariants(v)) return null;
  return variantsOf(v, 'image/webp').at(-1) ?? null;
}
