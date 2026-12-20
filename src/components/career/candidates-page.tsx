import { Briefcase, CheckCircle, FileText, GraduationCap, MagnifyingGlass, ShieldCheck } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { CandidateEntry } from '@/components/career/candidate-entry';
import { Blocks, type BlockRender } from '@/components/content/blocks';
import type { Block, MediaMap } from '@/lib/content/blocks';
import { dict } from '@/lib/content/dictionary';
import { getRubrics } from '@/lib/content/rubrics';

/** Icônes des étapes : elles suivent la position (la 1re étape garde l'icône « profil »…). */
const STEP_ICONS = [FileText, MagnifyingGlass, Briefcase, CheckCircle];

// @dictionnaire candidats.profils
const PROFILES = {
  candidate: { title: 'Je cherche un emploi', text: 'Chirurgien-dentiste, assistant(e), secrétaire médicale, prothésiste, hygiéniste : CDI, CDD, remplacements et vacations.', link: 'Voir les offres d’emploi' },
  student: { title: 'Je cherche un stage ou un premier emploi', text: 'Étudiants et jeunes diplômés : stages, premiers postes, événements et guides pour démarrer avec le Campus Wisal.', link: 'Découvrir le Campus' },
};

/**
 * Espace candidats : blocs de la page (Contenus > Pages et blocs > Espace candidats), réordonnables, autour du bloc
 * « Contenu de la rubrique » (les deux entrées « emploi » et « stage »), avec la mise en page propre à cette page.
 * Utilisé par la page publique et par l'aperçu des brouillons (/apercu).
 */
export async function CandidatesBlocks({ blocks, media }: { blocks: Block[]; media?: MediaMap | undefined }) {
  const [rubrics, { t, label, description }] = await Promise.all([getRubrics(), dict()]);
  const p = (k: keyof typeof PROFILES) => ({ title: label('candidats.profils', k, PROFILES[k].title), text: description('candidats.profils', k, PROFILES[k].text), link: label('candidats.liens', k, PROFILES[k].link) });
  const [cand, stud] = [p('candidate'), p('student')];
  const render: BlockRender = (b, i) => {
    switch (b.type) {
      case 'intro':
        return (
          <>
            {b.eyebrow && <p className="mb-3 inline-flex rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-ink">{b.eyebrow}</p>}
            <h1 className="max-w-3xl text-3xl font-bold leading-tight text-brand-ink sm:text-5xl">{b.title}</h1>
            {b.text && <p className="mt-4 max-w-2xl text-lg text-subtle">{b.text}</p>}
          </>
        );
      case 'main':
        return (
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <CandidateEntry profile="candidate" icon={<Briefcase size={28} className="text-brand" aria-hidden />} title={cand.title} text={cand.text} browseHref="/career" browseLabel={cand.link} />
            <CandidateEntry profile="student" icon={<GraduationCap size={28} className="text-brand" aria-hidden />} title={stud.title} text={stud.text} browseHref="/campus" browseLabel={stud.link} />
          </div>
        );
      case 'steps': {
        const id = i === blocks.findIndex((x) => x.type === 'steps') ? 'etapes' : `etapes-${i}`;
        return (
          <section aria-labelledby={id} className="mt-14">
            {b.title && <h2 id={id} className="text-2xl font-bold text-brand-ink">{b.title}</h2>}
            <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {b.items.map((s, n) => {
                const Icon = STEP_ICONS[n] ?? CheckCircle;
                return (
                  <li key={s.title} className="rounded-[var(--radius)] shadow-card bg-card p-5">
                    <Icon size={26} className="text-brand" aria-hidden />
                    <p className="mt-3 text-xs font-semibold text-subtle-2">{t('commun.etape', 'Étape {n}', { n: n + 1 })}</p>
                    <p className="font-semibold text-ink">{s.title}</p>
                    {s.text && <p className="mt-1 text-sm text-subtle">{s.text}</p>}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      }
      case 'notice':
        return (
          <p className="mt-10 flex items-start gap-2 text-sm text-subtle">
            <ShieldCheck size={18} className="mt-px shrink-0 text-ok" aria-hidden />
            {b.label ? `${b.label} ${b.text}` : b.text}
          </p>
        );
      case 'cta':
        return (
          <p className="mt-6 text-sm text-subtle">
            {b.title}{' '}
            <Link href={b.ctaHref} className="font-semibold text-brand-ink hover:underline">
              {b.ctaLabel}
            </Link>
            .
          </p>
        );
      default:
        return undefined;
    }
  };
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <Blocks blocks={blocks} rubrics={rubrics} layout="rubric" media={media} render={render} />
    </div>
  );
}
