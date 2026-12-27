import { dict } from '@/lib/content/dictionary';
import Link from 'next/link';
import { getDesignBuildMeta, getPro } from '@/lib/designbuild/data';
import { RUBRIC_COPY } from '@/lib/designbuild/format';
import type { Rubric } from '@/lib/designbuild/types';
import { lirePrefillProjet } from '@/lib/projet/prefill';
import { ProjectForm } from './project-form';
import { Breadcrumb } from '@/components/breadcrumb';

type SP = Promise<Record<string, string | string[] | undefined>>;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Page du formulaire : professionnel souhaité (?pro=slug) et annonce Immo liée (?annonce=id) facultatifs ;
 * ville et surface préremplies depuis une fiche d'annonce (?ville=, ?surface=, bloc « Étapes suivantes »), modifiables.
 */
export async function RequestPage({ rubric, searchParams }: { rubric: Rubric; searchParams: SP }) {
  const sp = await searchParams;
  const proSlug = typeof sp.pro === 'string' && /^[a-z0-9-]{3,120}$/.test(sp.pro) ? sp.pro : null;
  const listingId = typeof sp.annonce === 'string' && UUID.test(sp.annonce) ? sp.annonce : null;
  const [meta, pro] = await Promise.all([getDesignBuildMeta(), proSlug ? getPro(proSlug) : null]);
  return <ProjectForm rubric={rubric} meta={meta} wishedPro={pro ? { id: pro.id, name: pro.name } : null} listingId={listingId} prefill={lirePrefillProjet(sp)} />;
}

export async function RequestShell({ rubric, children }: { rubric: Rubric; children: React.ReactNode }) {
  const { t: tf } = await dict();
  const copy = RUBRIC_COPY[rubric];
  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-5 px-4 py-6 sm:px-6 lg:py-10">
      <Breadcrumb items={[{ rubric, href: `/${rubric}` }, { t: [`${rubric}.bouton`, copy.request] }]} />
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-brand-ink">{rubric === 'design' ? tf('site.projets.decrivez_votre_projet_de_cabinet_2', 'Décrivez votre projet de cabinet') : tf('site.projets.demandez_des_devis_de_travaux', 'Demandez des devis de travaux')}</h1>
        <p className="text-subtle">{tf('site.projets.deux_minutes_suffisent_l_equipe_wisal', 'Deux minutes suffisent. L’équipe Wisal lit votre demande et la présente aux professionnels adaptés, sans vos coordonnées. Celles-ci ne partent qu’avec votre accord, professionnel par professionnel.')}</p>
      </header>
      {children}
    </div>
  );
}
