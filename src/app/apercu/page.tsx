import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { Suspense } from 'react';
import { CandidatesBlocks } from '@/components/career/candidates-page';
import { Blocks } from '@/components/content/blocks';
import { DesignBuildBlocks } from '@/components/designbuild/rubric-page';
import { splitAroundMain, type Block, type MediaMap } from '@/lib/content/blocks';
import { getRubrics } from '@/lib/content/rubrics';
import { env } from '@/lib/env';

export const metadata: Metadata = { title: 'Aperçu', robots: { index: false, follow: false } };

type SP = Promise<Record<string, string | string[] | undefined>>;

/**
 * Aperçu d'une page par blocs, réservé aux rédacteurs connectés (validé par l'API avec leur session ; un visiteur ou un
 * lien fabriqué n'affiche rien) :
 * - `?d=…` : blocs non enregistrés (bouton « Aperçu » de l'admin), compressés dans l'adresse ;
 * - `?brouillon=<id>` : brouillon enregistré d'une page (bouton « Aperçu du brouillon »), partageable dans l'équipe.
 * Les pages Espace candidats, Aménagement et Travaux sont montrées avec leur propre mise en page.
 */
export default function PreviewPage({ searchParams }: { searchParams: SP }) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-[1200px] animate-pulse bg-card" aria-busy />}>
      <Preview searchParams={searchParams} />
    </Suspense>
  );
}

async function loadBlocks(d: string, draftId?: string): Promise<{ blocks: Block[]; media: MediaMap; slug?: string; isDraft?: boolean } | { error: string }> {
  const token = (await cookies()).get('wisal_at')?.value;
  if (!token) return { error: 'Aperçu réservé à l’équipe Wisal : connectez-vous à l’admin, puis relancez l’aperçu.' };
  const url = draftId ? new URL(`/api/admin/cms/pages/${encodeURIComponent(draftId)}/draft/preview`, env.API_INTERNAL_URL ?? env.NEXT_PUBLIC_API_URL) : new URL('/api/admin/cms/preview', env.API_INTERNAL_URL ?? env.NEXT_PUBLIC_API_URL);
  if (!draftId) url.searchParams.set('d', d);
  const res = await fetch(url, { headers: { Accept: 'application/json', Cookie: `wisal_at=${token}` }, cache: 'no-store', signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (!res) return { error: 'L’API ne répond pas. Réessayez dans un instant.' };
  const body = (await res.json().catch(() => null)) as { blocks?: Block[]; media?: MediaMap; message?: string; slug?: string; isDraft?: boolean } | null;
  if (res.status === 401 || res.status === 403) return { error: 'Session expirée ou droits insuffisants : rechargez l’admin, puis relancez l’aperçu.' };
  if (!res.ok || !body?.blocks) return { error: body?.message ?? 'Aperçu impossible.' };
  return { blocks: body.blocks, media: body.media ?? {}, ...(body.slug ? { slug: body.slug } : {}), ...(body.isDraft !== undefined ? { isDraft: body.isDraft } : {}) };
}

async function Preview({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const d = typeof sp.d === 'string' ? sp.d : '';
  const draftId = typeof sp.brouillon === 'string' && /^[0-9a-f-]{36}$/.test(sp.brouillon) ? sp.brouillon : undefined;
  const [r, rubrics] = await Promise.all([d || draftId ? loadBlocks(d, draftId) : Promise.resolve({ error: 'Aucun contenu à prévisualiser.' }), getRubrics()]);
  const slug = ('slug' in r && r.slug) || (typeof sp.page === 'string' ? sp.page : '');
  const layout = slug === 'accueil' ? 'home' : 'rubric';
  const banner = (
    <div className="border-b border-line bg-brand-soft px-4 py-2 text-center text-sm font-semibold text-brand-ink" role="status">
      {draftId
        ? 'isDraft' in r && r.isDraft === false
          ? 'Aperçu : aucun brouillon en cours, voici la version publiée.'
          : 'Aperçu du brouillon enregistré — pas encore publié, visible seulement par l’équipe Wisal.'
        : 'Aperçu non enregistré — seul l’éditeur le voit. Fermez cet onglet pour revenir à l’admin.'}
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
  if (slug === 'rubrique-candidats')
    return (
      <>
        {banner}
        <CandidatesBlocks blocks={r.blocks} media={r.media} />
      </>
    );
  if (slug === 'rubrique-design' || slug === 'rubrique-build')
    return (
      <>
        {banner}
        <DesignBuildBlocks rubric={slug === 'rubrique-design' ? 'design' : 'build'} blocks={r.blocks} media={r.media} searchParams={Promise.resolve({})} />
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
