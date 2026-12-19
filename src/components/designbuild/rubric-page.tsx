import { ArrowRight, ChatsCircle, ClipboardText, ShieldCheck } from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { dict } from '@/lib/content/dictionary';
import { getRubrics } from '@/lib/content/rubrics';
import { getDesignBuildMeta, listInspirations, searchPros, type ProFilters as Filters } from '@/lib/designbuild/data';
import { RUBRIC_COPY } from '@/lib/designbuild/format';
import type { Rubric } from '@/lib/designbuild/types';
import { ProCard } from './pro-card';
import { ProFilters } from './pro-filters';
import { ExampleBadge } from '@/components/ui/example-badge';

type SP = Promise<Record<string, string | string[] | undefined>>;
const KEYS = ['city', 'service', 'verified', 'page'] as const;

function pick(sp: Record<string, string | string[] | undefined>): Filters {
  const out: Filters = {};
  for (const k of KEYS) {
    const v = sp[k];
    if (typeof v === 'string' && v) out[k] = v.slice(0, 100);
  }
  return out;
}

const HERO: Record<Rubric, { title: string; text: string; steps: [string, string][] }> = {
  design: {
    title: 'Concevez votre cabinet dentaire avec des architectes qui connaissent le métier',
    text: 'Décrivez votre projet en deux minutes. L’équipe Wisal le lit, choisit les architectes ou designers vérifiés les plus adaptés et vous transmet leurs propositions.',
    steps: [
      ['Décrivez votre projet', 'Surface, fauteuils, budget, ville et délai. Sans compte si vous le souhaitez.'],
      ['Wisal sélectionne', 'Un conseiller vérifie la demande et la transmet aux professionnels adaptés, avec votre accord pour vos coordonnées.'],
      ['Comparez les propositions', 'Devis et délais arrivent dans votre espace, au même endroit.'],
    ],
  },
  build: {
    title: 'Vos travaux de cabinet dentaire, par des entreprises habituées aux contraintes du dentaire',
    text: 'Plomberie dentaire, électricité, radioprotection, climatisation, menuiserie : une seule demande, et l’équipe Wisal la transmet aux entreprises vérifiées de votre ville.',
    steps: [
      ['Demandez vos devis', 'Corps de métier, surface, délai. Avec un compte, joignez plans et photos.'],
      ['Wisal transmet', 'Un conseiller choisit les entreprises adaptées. Vos coordonnées ne partent qu’avec votre accord.'],
      ['Recevez des devis PDF', 'Chaque entreprise répond dans votre espace ; vous comparez et décidez.'],
    ],
  },
};

/** Page d'accueil d'une rubrique (Design ou Build) : promesse, fonctionnement, annuaire filtrable et inspirations. */
export async function RubricPage({ rubric, searchParams }: { rubric: Rubric; searchParams: SP }) {
  // Textes modifiables dans l'admin (Libellés et listes > Textes des pages de rubrique) ; HERO/RUBRIC_COPY = valeurs par défaut
  const [{ t, label, description }, rubrics] = await Promise.all([dict(), getRubrics()]);
  const base = RUBRIC_COPY[rubric];
  const copy = { ...base, name: rubrics.find((r) => r.key === rubric)?.label ?? base.name, request: t(`${rubric}.bouton`, base.request), pros: t(`${rubric}.pros`, base.pros) };
  const STEP_KEYS = ['demande', 'selection', 'propositions'];
  const hero = {
    title: t(`${rubric}.titre`, HERO[rubric].title),
    text: t(`${rubric}.texte`, HERO[rubric].text),
    steps: HERO[rubric].steps.map(([st, sd], i) => [label(`${rubric}.etapes`, STEP_KEYS[i]!, st), description(`${rubric}.etapes`, STEP_KEYS[i]!, sd)] as [string, string]),
  };
  const proDefault = rubric === 'design' ? 'architecte ou designer' : 'une entreprise de travaux';
  const garanties = [
    { icon: ShieldCheck, cls: 'shrink-0 text-ok', key: 'verifies', text: 'Professionnels vérifiés par l’équipe Wisal' },
    { icon: ChatsCircle, cls: 'shrink-0 text-brand', key: 'conseiller', text: 'Un conseiller suit votre demande' },
    { icon: ClipboardText, cls: 'shrink-0 text-brand', key: 'gratuit', text: 'Gratuit et sans engagement pour les dentistes' },
  ];
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-10 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <nav aria-label="Fil d’Ariane" className="text-sm text-subtle-2">
        <Link href="/" className="hover:text-ink">{t('menu.breadcrumb_home', 'Accueil')}</Link> <span aria-hidden>/</span> <span className="text-subtle">{copy.name}</span>
      </nav>
      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-end">
        <div className="flex flex-col gap-4">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-ink">{copy.name}</p>
          <h1 className="max-w-3xl text-3xl font-bold text-ink sm:text-4xl">{hero.title}</h1>
          <p className="max-w-2xl text-base text-subtle">{hero.text}</p>
          <div className="flex flex-wrap gap-3">
            <Link href={copy.requestPath} className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand px-5 font-semibold text-white">
              {copy.request} <ArrowRight size={18} aria-hidden />
            </Link>
            <a href="#annuaire" className="inline-flex h-12 items-center rounded-xl border border-line bg-card px-5 font-semibold text-ink hover:bg-page">{t('designbuild.voir_pros', 'Voir les professionnels')}</a>
          </div>
        </div>
        <ul className="flex flex-col gap-2 rounded-[var(--radius)] border border-line bg-card p-4 text-sm text-subtle shadow-card">
          {garanties.map((g) => (
            <li key={g.key} className="flex gap-2"><g.icon size={20} className={g.cls} aria-hidden /> {label('designbuild.garanties', g.key, g.text)}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="comment" className="flex flex-col gap-4">
        <h2 id="comment" className="text-2xl font-bold text-ink">{t('designbuild.etapes_titre', 'Comment ça marche')}</h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          {hero.steps.map(([t, d], i) => (
            <li key={t} className="flex flex-col gap-1 rounded-[var(--radius)] border border-line bg-card p-4">
              <span className="font-display text-2xl font-bold text-brand">{i + 1}</span>
              <span className="font-semibold text-ink">{t}</span>
              <span className="text-sm text-subtle">{d}</span>
            </li>
          ))}
        </ol>
      </section>

      <section id="annuaire" aria-labelledby="annuaire-titre" className="flex scroll-mt-24 flex-col gap-4">
        <h2 id="annuaire-titre" className="text-2xl font-bold text-ink">{t('designbuild.annuaire_titre', 'Les {pros}', { pros: copy.pros })}</h2>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
          <Directory rubric={rubric} searchParams={searchParams} />
        </Suspense>
      </section>

      <Suspense fallback={null}>
        <Inspirations rubric={rubric} />
      </Suspense>

      <section className="flex flex-col items-start gap-3 rounded-[var(--radius)] bg-brand-soft p-6">
        <h2 className="text-xl font-bold text-brand-ink">{t(`${rubric}.pro_titre`, `Vous êtes ${proDefault} ?`)}</h2>
        <p className="max-w-2xl text-sm text-ink">{t('designbuild.pro_texte', 'Créez votre profil gratuitement, montrez vos réalisations de cabinets dentaires et recevez des demandes qualifiées, transmises par l’équipe Wisal.')}</p>
        <Link href="/espace/pro" className="inline-flex h-11 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-white">{t('designbuild.pro_bouton', 'Créer mon profil professionnel')}</Link>
      </section>
    </div>
  );
}

async function Directory({ rubric, searchParams }: { rubric: Rubric; searchParams: SP }) {
  const filters = pick(await searchParams);
  const [meta, result] = await Promise.all([getDesignBuildMeta(), searchPros(rubric, filters)]);
  const services = rubric === 'design' ? meta.designServices : meta.buildTrades;
  const page = Number(filters.page ?? 1);
  const qs = (p: number) => {
    const u = new URLSearchParams(Object.entries({ ...filters, page: String(p) }).filter(([, v]) => v) as [string, string][]);
    return `?${u.toString()}#annuaire`;
  };
  return (
    <>
      <ProFilters services={services} serviceLabel={rubric === 'design' ? 'Prestation' : 'Corps de métier'} />
      <p className="text-sm text-subtle" aria-live="polite">{result.total ? `${result.total} professionnel${result.total > 1 ? 's' : ''}` : ''}</p>
      {result.items.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {result.items.map((p, i) => (
            <li key={p.id} className="flex">
              <ProCard pro={p} rubric={rubric} meta={meta} priority={i < 3} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-start gap-3 rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-6">
          <p className="font-semibold text-ink">Aucun professionnel ne correspond encore à ces critères.</p>
          <p className="text-sm text-subtle">Envoyez quand même votre demande : l’équipe Wisal cherche pour vous parmi son réseau.</p>
          <Link href={RUBRIC_COPY[rubric].requestPath} className="text-sm font-semibold text-brand-ink hover:underline">{RUBRIC_COPY[rubric].request}</Link>
        </div>
      )}
      {result.pages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-center gap-3 text-sm">
          {page > 1 && <Link href={qs(page - 1)} className="rounded-xl border border-line bg-card px-4 py-2 font-semibold text-ink">Précédent</Link>}
          <span className="text-subtle">Page {page} sur {result.pages}</span>
          {page < result.pages && <Link href={qs(page + 1)} className="rounded-xl border border-line bg-card px-4 py-2 font-semibold text-ink">Suivant</Link>}
        </nav>
      )}
    </>
  );
}

async function Inspirations({ rubric }: { rubric: Rubric }) {
  const items = (await listInspirations(rubric)).filter((i) => i.image);
  if (!items.length) return null;
  return (
    <section aria-labelledby="inspi" className="flex flex-col gap-4">
      <h2 id="inspi" className="text-2xl font-bold text-ink">Inspirations</h2>
      <ul className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
        {items.slice(0, 6).map((i) => (
          <li key={i.id} className="w-72 shrink-0 snap-start sm:w-auto">
            <figure className="overflow-hidden rounded-[var(--radius)] border border-line bg-card">
              <div className="relative aspect-[4/3] bg-page">
                <Image src={i.image!.large} alt={i.title} fill sizes="(min-width: 640px) 380px, 288px" className="object-cover" />
              </div>
              <figcaption className="flex flex-col gap-1 p-3">
                <ExampleBadge show={i.isExample} className="self-start" />
                <span className="font-semibold text-ink">{i.title}</span>
                {i.description && <span className="line-clamp-2 text-sm text-subtle">{i.description}</span>}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
