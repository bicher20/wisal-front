import { Briefcase, CheckCircle, FileText, GraduationCap, MagnifyingGlass, ShieldCheck } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CandidateEntry } from '@/components/career/candidate-entry';
import { dict } from '@/lib/content/dictionary';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export const metadata: Metadata = {
  title: 'Espace candidats : emploi et stages dans le dentaire',
  description: 'Chirurgiens-dentistes, assistant(e)s, prothésistes, étudiants : créez votre profil, déposez votre CV, postulez et suivez vos candidatures sur Wisal.ma.',
  alternates: { canonical: '/candidats' },
};

/** Textes par défaut ; modifiables dans l'admin (Contenus > Libellés et listes > Textes des pages de rubrique). */
const STEPS = [
  { key: 'profil', icon: FileText, title: 'Créez votre profil', text: 'Métier, expérience, villes souhaitées et CV. Deux minutes suffisent.' },
  { key: 'offres', icon: MagnifyingGlass, title: 'Trouvez les offres', text: 'CDI, CDD, remplacements, vacations, stages : filtrez par ville et par métier.' },
  { key: 'postuler', icon: Briefcase, title: 'Postulez en un clic', text: 'Votre profil et votre CV partent directement au recruteur.' },
  { key: 'suivi', icon: CheckCircle, title: 'Suivez vos candidatures', text: 'Reçue, vue, entretien… vous voyez où en est chaque candidature.' },
];

const PROFILES = {
  candidate: { title: 'Je cherche un emploi', text: 'Chirurgien-dentiste, assistant(e), secrétaire médicale, prothésiste, hygiéniste : CDI, CDD, remplacements et vacations.', link: 'Voir les offres d’emploi' },
  student: { title: 'Je cherche un stage ou un premier emploi', text: 'Étudiants et jeunes diplômés : stages, premiers postes, événements et guides pour démarrer avec le Campus Wisal.', link: 'Découvrir le Campus' },
};

export default async function CandidatesPage() {
  const { t, label, description } = await dict();
  const p = (k: keyof typeof PROFILES) => ({ title: label('candidats.profils', k, PROFILES[k].title), text: description('candidats.profils', k, PROFILES[k].text), link: label('candidats.liens', k, PROFILES[k].link) });
  const [cand, stud] = [p('candidate'), p('student')];
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <p className="mb-3 inline-flex rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-ink">{t('candidats.etiquette', 'Espace candidats')}</p>
      <h1 className="max-w-3xl text-3xl font-bold leading-tight text-ink sm:text-5xl">{t('candidats.titre', 'Votre prochain poste dans le dentaire commence ici.')}</h1>
      <p className="mt-4 max-w-2xl text-lg text-subtle">{t('candidats.texte', 'Un espace dédié pour chercher un emploi ou un stage, envoyer votre CV et suivre vos candidatures, avec un profil visible seulement par les recruteurs que vous choisissez.')}</p>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <CandidateEntry
          profile="candidate"
          icon={<Briefcase size={28} className="text-brand" aria-hidden />}
          title={cand.title}
          text={cand.text}
          browseHref="/career"
          browseLabel={cand.link}
        />
        <CandidateEntry
          profile="student"
          icon={<GraduationCap size={28} className="text-brand" aria-hidden />}
          title={stud.title}
          text={stud.text}
          browseHref="/campus"
          browseLabel={stud.link}
        />
      </div>

      <section aria-labelledby="etapes" className="mt-14">
        <h2 id="etapes" className="text-2xl font-bold text-ink">{t('candidats.etapes_titre', 'Comment ça marche')}</h2>
        <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-[var(--radius)] border border-line bg-card p-5">
              <s.icon size={26} className="text-brand" aria-hidden />
              <p className="mt-3 text-xs font-semibold text-subtle-2">{t('candidats.etape', 'Étape {n}', { n: i + 1 })}</p>
              <p className="font-semibold text-ink">{label('candidats.etapes', s.key, s.title)}</p>
              <p className="mt-1 text-sm text-subtle">{description('candidats.etapes', s.key, s.text)}</p>
            </li>
          ))}
        </ol>
      </section>

      <p className="mt-10 flex items-start gap-2 text-sm text-subtle">
        <ShieldCheck size={18} className="mt-px shrink-0 text-ok" aria-hidden />
        {t('candidats.confidentialite', 'Par défaut, seuls les recruteurs auxquels vous postulez voient votre profil. Vous pouvez choisir d’apparaître de façon anonyme dans la CVthèque des cabinets.')}
      </p>
      <p className="mt-6 text-sm text-subtle">
        {t('candidats.recruteur', 'Vous recrutez ?')} <Link href="/career" className="font-semibold text-brand-ink hover:underline">{t('candidats.recruteur_lien', 'Publiez une offre et consultez la CVthèque')}</Link>.
      </p>
    </div>
  );
}
