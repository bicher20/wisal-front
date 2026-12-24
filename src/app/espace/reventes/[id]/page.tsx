'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { MyAdsSkeleton, useAdsTexts } from '@/components/account/my-ads';
import { ResaleForm, type Resale } from '@/components/espace/resale-form';
import { LoadFailure } from '@/components/load-failure';
import { clientFetch } from '@/lib/api';

/** Modifier une revente : champs, photos, envoi en vérification (brouillon ou refusée). */
export default function EditResale() {
  const { id } = useParams<{ id: string }>();
  const { tx } = useAdsTexts();
  const q = useQuery({ queryKey: ['my-resale', id], queryFn: () => clientFetch<Resale>(`/api/equip/my-resales/${id}`) });
  if (q.isPending) return <MyAdsSkeleton />;
  if (!q.data)
    return (
      <div className="grid gap-4">
        <Link href="/espace/reventes" className="text-sm font-semibold text-brand-ink hover:underline">{tx('espace.form.retour')}</Link>
        <LoadFailure error={q.error} onRetry={() => void q.refetch()}>{tx('espace.form.introuvable')}</LoadFailure>
      </div>
    );
  return <ResaleForm key={q.data.id} resale={q.data} />;
}
