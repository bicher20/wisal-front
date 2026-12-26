/**
 * Identité vérifiée puis modifiée (décisions du 24/12/2026, H1 et X2 à X4) : mêmes règles que l'API, pour prévenir la personne
 * avant d'enregistrer. L'API reste seule à décider.
 */
const plain = (v: string) => v.normalize('NFKC').replace(/\p{Cf}/gu, '').replace(/[\s\p{Cc}]+/gu, ' ').trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** Même nom ou même ville : casse, accents et espaces en trop ne comptent pas. */
export const sameName = (a: string | null | undefined, b: string | null | undefined) => plain(a ?? '') === plain(b ?? '');

type Structure = { name: string; type: string; city?: string | null | undefined; verificationStatus?: string | undefined };
/**
 * Ce que perdrait une structure en changeant de nom ou de ville. `structure` : elle repasse en vérification. `practice` : ville
 * d'exercice changée, un praticien vérifié propriétaire du cabinet peut repasser en vérification lui aussi.
 */
export function identityChange(org: Structure, next: { name?: string | undefined; city?: string | undefined }) {
  // Première ville connue : rien de vérifié n'a changé. La ville compte où l'on exerce, et où partent les bons
  const moved = next.city !== undefined && !!org.city && !sameName(next.city, org.city);
  const renamed = next.name !== undefined && !sameName(next.name, org.name);
  return { structure: org.verificationStatus === 'approved' && (renamed || (moved && ['cabinet', 'lab'].includes(org.type))), practice: moved && org.type === 'cabinet' };
}
