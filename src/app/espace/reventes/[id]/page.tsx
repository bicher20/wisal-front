'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { MyAdsSkeleton, useAdsTexts } from '@/components/account/my-ads';
import { ResaleForm, type Resale } from '@/components/espace/resale-form';
import { clientFetch } from '@/lib/api';

/** Modifier une revente : champs, photos, envoi en vérification (brouillon ou refusée). */
export default function EditResale() {
  const { id } = useParams<{ id: string }>();
  const { tx } = useAdsTexts();
  const q = useQuery({ queryKey: ['my-resale', id], queryFn: () => clientFetch<Resale>(`/api/equip/my-resales/${id}`) });
  if (q.isPending) return <MyAdsSkeleton />;
  if (q.isError)
    return (
      <div className="grid gap-4">
        <Link href="/espace/reventes" className="text-sm font-semibold text-brand-ink hover:underline">{tx('espace.form.retour')}</Link>
        <p role="alert" className="text-sm text-danger">{tx('espace.form.introuvable')}</p>
      </div>
    );
  return <ResaleForm key={q.data.id} resale={q.data} />;
}
