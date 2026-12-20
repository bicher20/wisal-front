'use client';

import { Images, Plus, SealCheck } from '@phosphor-icons/react/dist/ssr';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { MyAdCard, MyAdsSkeleton, useAdActions, useAdsTexts, useFocusParams, type MyAd } from '@/components/account/my-ads';
import { clientFetch } from '@/lib/api';
import { formatPrice } from '@/lib/format';

type MyResale = MyAd & {
  slug: string;
  name: string;
  brand: string | null;
  conditionLabel: string;
  condition: string;
  price: number | null;
  verifiedByWisal: boolean;
  photosCount: number;
  category: { name: string } | null;
};

const KEY = ['my-resales'] as const;

/** Mes reventes d'équipement : même liste et mêmes actions que « Mes annonces ». */
export default function MyResales() {
  const { tx, dict } = useAdsTexts();
  const q = useQuery({ queryKey: KEY, queryFn: () => clientFetch<{ items: MyResale[] }>('/api/equip/my-resales') });
  const act = useAdActions('/api/equip/my-resales', KEY);
  const { focus } = useFocusParams();
  const cta = (
    <Link href="/espace/reventes/nouvelle" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-white">
      <Plus size={18} aria-hidden /> {tx('espace.reventes.bouton')}
    </Link>
  );
  const empty = !q.isPending && !q.isError && q.data.items.length === 0;
  return (
    <>
      <PageTitle title={tx('espace.reventes.titre')} subtitle={tx('espace.reventes.sous_titre')} action={empty ? undefined : cta} />
      {q.isPending ? (
        <MyAdsSkeleton />
      ) : q.isError ? (
        <p role="alert" className="text-sm text-danger">{tx('espace.annonces.erreur_chargement')}</p>
      ) : empty ? (
        <EmptyState title={tx('espace.reventes.vide_titre')} text={tx('espace.reventes.vide_texte')} action={cta} />
      ) : (
        <ul className="grid gap-3">
          {q.data.items.map((p) => (
            <MyAdCard
              key={p.id}
              highlight={focus === p.id}
              ad={{ ...p, title: p.brand ? `${p.name} (${p.brand})` : p.name }}
              badges={
                p.verifiedByWisal && p.status === 'published' ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-ok">
                    <SealCheck size={14} weight="fill" aria-hidden /> {tx('espace.reventes.verifie')}
                  </span>
                ) : null
              }
              subtitle={[p.category?.name, dict.label('espace.reventes.etats', p.condition, p.conditionLabel), formatPrice(p.price, 'total')].filter(Boolean).join(' · ')}
              meta={
                <span className="inline-flex items-center gap-1">
                  <Images size={14} aria-hidden /> {tx('espace.annonces.photos', { n: p.photosCount })}
                </span>
              }
              editHref={`/espace/reventes/${p.id}`}
              viewHref={p.status === 'published' ? `/equip/${p.slug}` : null}
              pending={act.isPending && act.variables?.id === p.id ? act.variables.action : null}
              onAction={(a) => act.mutate({ id: p.id, action: a })}
            />
          ))}
        </ul>
      )}
    </>
  );
}
