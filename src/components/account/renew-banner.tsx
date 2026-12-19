'use client';

import { Button, toast } from '@heroui/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { formatDate } from '@/lib/format';

type Renewable = { id: string; title: string; rubric: string; status: string; expiresAt: string | null; renewable: boolean };

/**
 * Renouvellement en un clic depuis le rappel d'expiration (lien /espace/annonces?renouveler=<id>, toutes rubriques).
 * L'ouverture du lien ne renouvelle rien : un bouton confirme (les antivirus de messagerie ouvrent les liens).
 */
export function RenewBanner() {
  const params = useSearchParams();
  const router = useRouter();
  const qc = useQueryClient();
  const id = params.get('renouveler');
  const valid = !!id && /^[0-9a-f-]{36}$/i.test(id);
  const q = useQuery({ queryKey: ['renewable', id], queryFn: () => clientFetch<Renewable>(`/api/account/listings/${id}`), enabled: valid, retry: false });
  const renew = useMutation({
    mutationFn: () => clientFetch<{ expiresAt: string }>(`/api/account/listings/${id}/renew`, { method: 'POST' }),
    onSuccess: (r) => {
      toast.success(`Annonce renouvelée jusqu’au ${formatDate(r.expiresAt)}.`);
      void qc.invalidateQueries({ queryKey: ['my-listings'] });
      router.replace('/espace/annonces');
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  if (!valid || q.isPending) return null;
  if (q.isError) return <p role="alert" className="mb-5 rounded-[var(--radius)] border border-line bg-card p-4 text-sm text-ink">Cette annonce est introuvable ou ne vous appartient pas.</p>;
  const l = q.data;
  return (
    <section aria-labelledby="renew-title" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius)] border border-brand/40 bg-card p-4" data-testid="renew-banner">
      <div>
        <h2 id="renew-title" className="font-semibold text-ink">
          {l.renewable ? `Renouveler « ${l.title} »` : `« ${l.title} »`}
        </h2>
        <p className="text-sm text-subtle">
          {l.renewable ? (l.expiresAt ? `En ligne jusqu’au ${formatDate(l.expiresAt)}. Un clic la prolonge pour une nouvelle période.` : 'Un clic la remet en ligne pour une nouvelle période.') : 'Cette annonce ne peut pas être renouvelée dans son état actuel.'}
        </p>
      </div>
      {l.renewable && (
        <Button className="bg-brand font-semibold text-white" isPending={renew.isPending} onPress={() => renew.mutate()}>
          Renouveler maintenant
        </Button>
      )}
    </section>
  );
}
