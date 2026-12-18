import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { Suspense } from 'react';
import { Blocks } from '@/components/content/blocks';
import { splitAroundMain, type Block, type MediaMap } from '@/lib/content/blocks';
import { getRubrics } from '@/lib/content/rubrics';
import { env } from '@/lib/env';

export const metadata: Metadata = { title: 'Aperçu', robots: { index: false, follow: false } };

type SP = Promise<Record<string, string | string[] | undefined>>;

/**
 * Aperçu d'une page par blocs avant enregistrement (bouton « Aperçu » de l'admin).
 * Les blocs, compressés dans l'adresse, sont validés et nettoyés par l'API avec la session du rédacteur :
 * un visiteur ou un lien fabriqué n'affiche rien (aucun HTML n'est rendu sans passer par l'API).
 */
export default function PreviewPage({ searchParams }: { searchParams: SP }) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-[1200px] animate-pulse bg-card" aria-busy />}>
      <Preview searchParams={searchParams} />
    </Suspense>
  );
}

async function loadBlocks(d: string): Promise<{ blocks: Block[]; media: MediaMap } | { error: string }> {
  const token = (await cookies()).get('wisal_at')?.value;
  if (!token) return { error: 'Aperçu réservé à l’équipe Wisal : connectez-vous à l’admin, puis relancez l’aperçu.' };
  const url = new URL('/api/admin/cms/preview', env.API_INTERNAL_URL ?? env.NEXT_PUBLIC_API_URL);
  url.searchParams.set('d', d);
  const res = await fetch(url, { headers: { Accept: 'application/json', Cookie: `wisal_at=${token}` }, cache: 'no-store', signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (!res) return { error: 'L’API ne répond pas. Réessayez dans un instant.' };
  const body = (await res.json().catch(() => null)) as { blocks?: Block[]; media?: MediaMap; message?: string } | null;
  if (res.status === 401 || res.status === 403) return { error: 'Session expirée ou droits insuffisants : rechargez l’admin, puis relancez l’aperçu.' };
  if (!res.ok || !body?.blocks) return { error: body?.message ?? 'Aperçu impossible.' };
  return { blocks: body.blocks, media: body.media ?? {} };
}

async function Preview({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const d = typeof sp.d === 'string' ? sp.d : '';
  const layout = sp.page === 'accueil' ? 'home' : 'rubric';
  const [r, rubrics] = await Promise.all([d ? loadBlocks(d) : Promise.resolve({ error: 'Aucun contenu à prévisualiser.' }), getRubrics()]);
  const banner = (
    <div className="border-b border-line bg-brand-soft px-4 py-2 text-center text-sm font-semibold text-brand-ink" role="status">
      Aperçu non enregistré — seul l’éditeur le voit. Fermez cet onglet pour revenir à l’admin.
    </div>
  );
  if ('error' in r)
    return (
      <>
        {banner}
        <p className="mx-auto max-w-[1200px] px-4 py-16 text-subtle">
          {r.error} <Link href="/" className="font-semibold text-brand-ink underline">Accueil du site</Link>
        </p>
      </>
    );
  if (layout === 'home')
    return (
      <>
        {banner}
        <Blocks blocks={r.blocks} rubrics={rubrics} layout="home" media={r.media} />
      </>
    );
  const { before, after } = splitAroundMain(r.blocks);
  return (
    <>
      {banner}
      <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8">
        <Blocks blocks={before} rubrics={rubrics} layout="rubric" media={r.media} />
        {r.blocks.some((b) => b.type === 'main') && (
          <div className="mt-8 flex h-40 items-center justify-center rounded-[var(--radius)] border border-dashed border-line-strong bg-card text-sm text-subtle">
            Contenu de la rubrique (simulateurs, annuaire, résultats…)
          </div>
        )}
        <Blocks blocks={after} rubrics={rubrics} layout="rubric" media={r.media} />
      </div>
    </>
  );
}
