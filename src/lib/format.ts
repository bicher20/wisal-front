const nf = new Intl.NumberFormat('fr-FR');

/** 18 000 MAD / mois ; prix masqué → « Prix sur demande ». */
export function formatPrice(price: number | null, unit?: string | null): string {
  if (price === null || price === undefined) return 'Prix sur demande';
  const suffix = unit === 'month' ? ' / mois' : unit === 'half_day' ? ' / demi-journée' : '';
  return `${nf.format(price)} MAD${suffix}`;
}

export const formatNumber = (n: number) => nf.format(n);

export function formatDate(d: string | Date): string {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Casablanca' }).format(new Date(d));
}

export function citySlug(city: string): string {
  return city.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
