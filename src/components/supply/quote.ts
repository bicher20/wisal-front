'use client';
import { ct } from '@/lib/content/current';

import { ApiError } from '@/lib/api';
import { env } from '@/lib/env';
import { fetchWithSession } from '@/lib/session-refresh';

/** Télécharge le PDF d'un devis (compte requis, devis nominatif). */
export async function downloadQuote(id: string, number: string) {
  const res = await fetchWithSession('GET', () => fetch(`${env.NEXT_PUBLIC_API_URL}/api/supply/quotes/${id}/pdf`, { credentials: 'include' }));
  if (!res.ok) throw new ApiError(res.status, 'PDF', ct('site.fournitures.telechargement_impossible', 'Téléchargement impossible. Réessayez.'));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(await res.blob());
  a.download = `devis-${number}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
