import Link from 'next/link';
import { getDesignBuildMeta, getPro } from '@/lib/designbuild/data';
import { RUBRIC_COPY } from '@/lib/designbuild/format';
import type { Rubric } from '@/lib/designbuild/types';
import { ProjectForm } from './project-form';

type SP = Promise<Record<string, string | string[] | undefined>>;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Page du formulaire : professionnel souhaité (?pro=slug) et annonce Immo liée (?annonce=id) facultatifs. */
export async function RequestPage({ rubric, searchParams }: { rubric: Rubric; searchParams: SP }) {
  const sp = await searchParams;
  const proSlug = typeof sp.pro === 'string' && /^[a-z0-9-]{3,120}$/.test(sp.pro) ? sp.pro : null;
  const listingId = typeof sp.annonce === 'string' && UUID.test(sp.annonce) ? sp.annonce : null;
  const [meta, pro] = await Promise.all([getDesignBuildMeta(), proSlug ? getPro(proSlug) : null]);
  return <ProjectForm rubric={rubric} meta={meta} wishedPro={pro ? { id: pro.id, name: pro.name } : null} listingId={listingId} />;
}

export function RequestShell({ rubric, children }: { rubric: Rubric; children: React.ReactNode }) {
  const copy = RUBRIC_COPY[rubric];
  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-5 px-4 py-6 sm:px-6 lg:py-10">
      <nav aria-label="Fil d’Ariane" className="text-sm text-subtle-2">
        <Link href="/" className="hover:text-ink">Accueil</Link> <span aria-hidden>/</span> <Link href={`/${rubric}`} className="hover:text-ink">{copy.name}</Link> <span aria-hidden>/</span> <span className="text-subtle">{copy.request}</span>
      </nav>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-ink">{rubric === 'design' ? 'Décrivez votre projet de cabinet' : 'Demandez des devis de travaux'}</h1>
        <p className="text-subtle">Deux minutes suffisent. L’équipe Wisal lit chaque demande et la transmet aux professionnels vérifiés les plus adaptés.</p>
      </header>
      {children}
    </div>
  );
}
