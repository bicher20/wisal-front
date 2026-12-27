import { dict } from '@/lib/content/dictionary';
import { ArrowRight, ArrowSquareOut, MapPin, ShieldCheck } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { getDesignBuildMeta, getPro, searchPros } from '@/lib/designbuild/data';
import { priceRange, RUBRIC_COPY } from '@/lib/designbuild/format';
import { PRESTATIONS } from '@/lib/designbuild/prestations';
import type { ProCard as Card, ProDetail, Rubric } from '@/lib/designbuild/types';
import { ExampleBadge } from '@/components/ui/example-badge';
import { AjouterAuProjet } from '@/components/cabinet/ajouter-au-projet';
import { StatutConfiance, STATUTS_CONFIANCE, type StatutConfianceType } from '@/components/ui/statut-confiance';
import { Breadcrumb } from '@/components/breadcrumb';
import { MediaGallery } from '@/components/media/media-gallery';
import { ProCard } from './pro-card';

function Section({ id, title, text, children }: { id: string; title: string; text?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-xl font-bold text-brand-ink sm:text-2xl">{title}</h2>
      {text && <p className="mt-1.5 text-subtle">{text}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Ce que l'équipe a contrôlé avant d'afficher le badge, et ce qu'il ne dit pas. Sans badge, rien. */
async function BadgeControle({ statut }: { statut: StatutConfianceType | false }) {
  if (!statut) return null;
  const { t: tf } = await dict();
  return (
    <section aria-labelledby="badge" className="flex gap-4 rounded-[var(--radius)] bg-page p-5 sm:p-6">
      <ShieldCheck size={28} weight="duotone" className="shrink-0 text-brand" aria-hidden />
      <div>
        <h2 id="badge" className="text-lg font-bold text-brand-ink">{tf('site.projets.badge_controle', 'Ce que le badge a contrôlé')}</h2>
        <p className="mt-1.5 text-[0.9375rem] text-ink">{STATUTS_CONFIANCE[statut].explication()}</p>
        <p className="mt-1.5 text-[0.9375rem] text-subtle">{tf('site.projets.badge_limite', 'Il ne porte ni sur les tarifs ni sur la qualité des chantiers : comparez les devis avant de choisir.')}</p>
        <Link href="/badges-de-confiance" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-brand hover:underline">{tf('site.projets.badge_lien', 'Voir ce que signifie chaque badge')}</Link>
      </div>
    </section>
  );
}

/** Professionnels de la même rubrique qui interviennent dans une des mêmes villes : trois au plus, la ville principale d'abord. */
async function neighbours(rubric: Rubric, pro: ProDetail): Promise<{ city: string; items: Card[] } | null> {
  for (const city of pro.cities.slice(0, 3)) {
    const items = (await searchPros(rubric, { city })).items.filter((p) => p.id !== pro.id).slice(0, 3);
    if (items.length) return { city, items };
  }
  return null;
}

/**
 * Fiche publique d'un professionnel : photos, présentation, prestations, villes, badge et déroulement d'une demande.
 * Une donnée absente fait disparaître sa section ; rien n'est complété à sa place.
 */
export async function ProProfile({ rubric, slug }: { rubric: Rubric; slug: string }) {
  const { t: tf, tm } = await dict();
  const [pro, meta] = await Promise.all([getPro(slug), getDesignBuildMeta()]);
  if (!pro) notFound();
  const shown = pro.rubrics.includes(rubric) ? rubric : pro.rubrics[0]!;
  const copy = RUBRIC_COPY[shown];
  const labels = { ...meta.designServices, ...meta.buildTrades };
  const price = priceRange(pro, meta.priceUnits);
  const near = await neighbours(shown, pro);
  const [cover, ...photos] = pro.photos.map((ph) => ({ key: ph.id, large: ph.large, small: ph.small, width: ph.width, height: ph.height, caption: ph.caption ?? undefined, alt: ph.caption ?? tf('site.projets.realisation_de_name', 'Réalisation de {name}', { name: pro.name }) }));
  const facts = [
    [tf('site.projets.tarif_indicatif', 'Tarif indicatif'), price ?? tf('site.projets.sur_devis', 'Sur devis')],
    [tf('site.projets.experience', 'Expérience'), pro.yearsExperience === null ? null : `${pro.yearsExperience} ${tf('site.projets.ans', 'ans')}`],
    [tf('site.projets.cabinets_realises_2', 'Cabinets réalisés'), pro.dentalProjectsCount === null ? null : String(pro.dentalProjectsCount)],
  ].filter((f): f is [string, string] => !!f[1]);
  const steps = [
    [tf('site.projets.deroulement_1', 'Vous décrivez votre projet'), tf('site.projets.deroulement_1_texte', 'Ville, surface, délai. Votre demande arrive à l’équipe Wisal, qui la lit.')],
    [tf('site.projets.deroulement_2', 'Wisal la transmet à {nom}', { nom: pro.name }), tf('site.projets.deroulement_2_texte', 'Sans vos coordonnées, tant que vous n’avez pas donné votre accord.')],
    [tf('site.projets.deroulement_3', 'Vous recevez sa réponse'), tf('site.projets.deroulement_3_texte', 'Montant, délai et devis arrivent au même endroit. Vous restez libre de choisir.')],
  ];
  return (
    <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ rubric, href: `/${rubric}` }, { label: pro.name }]} />
      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr]">
        <div className="flex min-w-0 flex-col gap-6">
          <header>
            <div className="flex flex-wrap items-center gap-2 empty:hidden">
              <StatutConfiance statut={pro.verified && 'professionnel'} />
              <ExampleBadge show={pro.isExample} />
            </div>
            <h1 className="mt-3 text-[2rem] font-bold leading-tight text-brand-ink sm:text-[2.5rem]">{pro.name}</h1>
            <p className="mt-2 text-lg leading-relaxed text-subtle">{pro.headline}</p>
            {pro.cities.length > 0 && <p className="mt-3 flex items-start gap-1.5 text-[0.9375rem] text-ink"><MapPin size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden /> {pro.cities.join(', ')}</p>}
          </header>
          {cover && <MediaGallery layout="grid" label={tf('site.projets.photo_principale', 'Photo principale')} photos={[cover]} />}
        </div>

        <aside className="lg:row-span-2">
          <div className="flex flex-col gap-5 rounded-[var(--radius)] bg-card p-6 shadow-card lg:sticky lg:top-24">
            <dl className="flex flex-col divide-y divide-line">
              {facts.map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <dt className="text-sm text-subtle">{k}</dt>
                  <dd className="text-right font-semibold text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <Link href={`${copy.requestPath}?pro=${pro.slug}`} className="flex h-13 items-center justify-center gap-2 rounded-full bg-brand font-semibold text-white shadow-cta hover:bg-brand-hover">{copy.request} <ArrowRight size={18} aria-hidden /></Link>
            <AjouterAuProjet kind="professional" refId={pro.id} />
            <p className="text-sm text-subtle">{tf('site.projets.votre_demande_passe_par_l_equipe_wisal', 'Votre demande passe par l’équipe Wisal, qui la transmet à') + ' '}{pro.name}{' ' + tf('site.projets.en_priorite_vos_coordonnees_ne_sont', 'en priorité. Vos coordonnées ne sont partagées qu’avec votre accord.')}</p>
            {price && <p className="text-xs text-subtle-2">{tf('site.projets.fourchettes_donnees_par_le_professionnel', 'Fourchettes données par le professionnel, à titre indicatif. Seul un devis engage.')}</p>}
            {pro.website && (
              <a href={pro.website} target="_blank" rel="noopener nofollow" className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-brand-ink hover:underline">
                {tf('site.projets.site_web', 'Site web') + ' '}<ArrowSquareOut size={16} aria-hidden />
              </a>
            )}
          </div>
        </aside>

        <div className="flex min-w-0 flex-col gap-10">
          {pro.description && (
            <Section id="presentation" title={tf('site.projets.presentation', 'Présentation')}>
              <p className="max-w-[68ch] whitespace-pre-line text-[1.0625rem] leading-relaxed text-ink">{pro.description}</p>
            </Section>
          )}
          {pro.services.length > 0 && (
            <Section id="prestations" title={tf('site.projets.prestations', 'Prestations')}>
              <ul className="grid gap-x-8 sm:grid-cols-2">
                {pro.services.map((s) => (
                  <li key={s} className="border-t border-line py-4">
                    <p className="font-semibold text-brand-ink">{labels[s] ?? s}</p>
                    {PRESTATIONS[s] && <p className="mt-1 text-[0.9375rem] text-subtle">{tm(PRESTATIONS[s])}</p>}
                  </li>
                ))}
              </ul>
            </Section>
          )}
          {photos.length > 0 && (
            <Section id="realisations" title={tf('site.projets.realisations', 'Réalisations')}>
              <MediaGallery layout="grid" label={tf('site.projets.realisations', 'Réalisations')} photos={photos} />
            </Section>
          )}
          {pro.cities.length > 0 && (
            <Section id="zones" title={tf('site.projets.zones', 'Villes d’intervention')}>
              <ul className="flex flex-wrap gap-2">
                {pro.cities.map((c) => (
                  <li key={c}>
                    <Link href={`/${shown}?city=${encodeURIComponent(c)}`} className="inline-flex min-h-11 items-center rounded-full bg-page px-4 text-[0.9375rem] font-medium text-ink hover:text-brand">{c}</Link>
                  </li>
                ))}
              </ul>
            </Section>
          )}
          <Section id="deroulement" title={tf('site.projets.deroulement', 'Comment se passe une demande')}>
            <ol className="grid gap-6 sm:grid-cols-3">
              {steps.map(([title, text], i) => (
                <li key={i} className="flex gap-4 sm:flex-col sm:gap-3">
                  <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft font-display font-bold text-brand">{i + 1}</span>
                  <div>
                    <p className="font-semibold text-brand-ink">{title}</p>
                    <p className="mt-1 text-[0.9375rem] text-subtle">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Section>
          <BadgeControle statut={pro.verified && 'professionnel'} />
        </div>
      </div>

      {near && (
        <section aria-labelledby="voisins" className="mt-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <h2 id="voisins" className="text-xl font-bold text-brand-ink sm:text-2xl">{tf('site.projets.voisins', 'Autres professionnels à {ville}', { ville: near.city })}</h2>
            <Link href={`/${shown}?city=${encodeURIComponent(near.city)}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-brand hover:underline">{tf('site.projets.voisins_tous', 'Voir toute la liste')}</Link>
          </div>
          <ul className={near.items.length > 1 ? 'bande lg:bande-fin lg:grid lg:grid-cols-3 lg:gap-4' : 'grid gap-4 lg:grid-cols-3'}>
            {near.items.map((p) => <li key={p.id} className={near.items.length > 1 ? 'w-[82%] shrink-0 sm:w-[46%] lg:w-auto' : ''}><ProCard pro={p} rubric={shown} meta={meta} /></li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
