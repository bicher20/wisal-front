'use client';

import { CaretRight, ChartLineUp, Package, Briefcase, Buildings, Tooth, UserCircle, X } from '@phosphor-icons/react/dist/ssr';
import type { Icon } from '@phosphor-icons/react';
import Image from 'next/image';
import Link from 'next/link';
import { leadRubricLabel } from '@/lib/account';
import type { Geste } from '@/lib/cabinet/api';
import { avecProjet } from '@/lib/cabinet/etapes';
import { DEMANDE_SANS_TITRE } from '@/lib/cabinet/textes';
import type { ProjectItem, ProjectLead } from '@/lib/cabinet/types';
import { msg } from '@/lib/content/shared';
import { useDictionary } from '@/lib/content/use-dictionary';
import { JOB_STATUS } from '@/lib/career/format';
import { formatDuration, formatMad } from '@/lib/finance/calc';
import { formatDate } from '@/lib/format';

type Retirer = ((g: Geste) => void) | null;
const GENRE: Record<ProjectItem['kind'], { nom: ReturnType<typeof msg>; parti: ReturnType<typeof msg>; icone: Icon }> = {
  listing: { nom: msg('projet.element.listing', 'Annonce gardée'), parti: msg('projet.element_parti.listing', 'Annonce qui n’est plus en ligne'), icone: Buildings },
  product: { nom: msg('projet.element.product', 'Matériel gardé'), parti: msg('projet.element_parti.product', 'Matériel retiré du catalogue'), icone: Tooth },
  professional: { nom: msg('projet.element.professional', 'Professionnel gardé'), parti: msg('projet.element_parti.professional', 'Professionnel qui n’est plus présenté'), icone: UserCircle },
  order: { nom: msg('projet.element.order', 'Commande'), parti: msg('projet.element_parti.order', 'Commande introuvable'), icone: Package },
  job_offer: { nom: msg('projet.element.job_offer', 'Offre d’emploi'), parti: msg('projet.element_parti.job_offer', 'Offre qui n’est plus en ligne'), icone: Briefcase },
  simulation: { nom: msg('projet.element.simulation', 'Simulation gardée'), parti: msg('projet.element_parti.simulation', 'Simulation'), icone: ChartLineUp },
};

const CROIX = 'relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full text-subtle hover:bg-page hover:text-ink disabled:opacity-50';
// rien-en-dur: classes CSS, lien étendu à toute la ligne
const VOILE = "after:absolute after:inset-0 after:content-['']";

/** Demandes envoyées pour cette étape : référence, statut réel, devis reçus. `lecture` : membre, la page d'une demande est réservée à son auteur. */
export function DemandesEtape({ leads, lecture, onRetirer, occupe }: { lecture: boolean; leads: ProjectLead[]; onRetirer: Retirer; occupe: boolean }) {
  const { t: tf, tm } = useDictionary();
  return (
    <ul className="divide-y divide-line border-y border-line">
      {leads.map((l) => {
        const titre = l.title || tm(DEMANDE_SANS_TITRE, { reference: l.reference });
        const devis = l.quotes?.total ?? 0;
        return (
          <li key={l.id} className="relative flex items-center gap-2 py-3 hover:bg-page/60">
            <div className="min-w-0 grow">
              {lecture ? <p className="font-semibold text-ink">{titre}</p> : <Link href={l.href} className={`font-semibold text-ink ${VOILE}`}>{titre}</Link>}
              <p className="text-sm text-subtle">{l.title ? `${l.reference} · ` : ''}{leadRubricLabel(l)} · {formatDate(l.createdAt)}</p>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${l.closed ? 'bg-page text-subtle' : 'bg-brand-soft text-brand-ink'}`}>{l.statusLabel}</span>
                {devis > 0 && <span className="font-semibold text-brand-ink">{l.quotes!.chosen ? tf('projet.devis.choisi', 'Devis choisi') : devis > 1 ? tf('projet.devis.recus_n', '{n} devis reçus', { n: devis }) : tf('projet.devis.recus_1', '1 devis reçu')}</span>}
              </p>
            </div>
            {onRetirer ? (
              <button type="button" disabled={occupe} aria-label={tf('projet.demande.detacher_nom', 'Détacher du projet : {nom}', { nom: titre })} title={tf('projet.demande.detacher', 'Détacher du projet')} onClick={() => onRetirer({ path: `/leads/${l.id}`, method: 'DELETE' })} className={CROIX}><X size={18} aria-hidden /></button>
            ) : !lecture && (
              <CaretRight size={18} aria-hidden className="shrink-0 text-subtle" />
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Éléments gardés : ce qui a disparu du site reste dit, sans lien mort. */
export function ElementsEtape({ items, projet, onRetirer, occupe }: { items: ProjectItem[]; projet: string; onRetirer: Retirer; occupe: boolean }) {
  const { t: tf, tm, labels } = useDictionary();
  const offres = labels('statut.offre_emploi', JOB_STATUS);
  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map((i) => {
        const g = GENRE[i.kind];
        // Offre à soi en brouillon ou en vérification : pas en ligne, mais toujours là et à soi
        const offre = i.kind === 'job_offer' && i.href ? offres[i.data?.status ?? ''] : undefined;
        const la = i.available || !!offre;
        const s = i.kind === 'simulation' ? i.data : undefined;
        const calcul = s?.amountMad && s.months ? s : null;
        const titre = calcul
          ? tf('projet.simulation.titre', '{type} de {montant} sur {duree}', { type: calcul.mode === 'leasing' ? tf('projet.simulation.leasing', 'Leasing') : tf('projet.simulation.credit', 'Crédit'), montant: formatMad(calcul.amountMad!), duree: formatDuration(calcul.months!) })
          : (i.title ?? tm(la ? g.nom : g.parti));
        const detail = calcul ? (calcul.monthlyMad ? tf('projet.simulation.mensualite', 'Environ {montant} par mois, à titre indicatif', { montant: formatMad(calcul.monthlyMad) }) : null) : [i.subtitle, offre?.label].filter(Boolean).join(' · ') || null;
        return (
          <li key={i.id} className="relative flex items-center gap-3 py-3 hover:bg-page/60">
            {i.imageUrl && la ? (
              <Image src={i.imageUrl} alt="" width={96} height={96} className="size-12 shrink-0 rounded-xl object-cover" />
            ) : (
              <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-page text-subtle"><g.icone size={22} /></span>
            )}
            <div className="min-w-0 grow">
              {i.href && la ? <Link href={avecProjet(i.href, projet)} className={`font-semibold text-ink ${VOILE}`}>{titre}</Link> : <p className={la ? 'font-semibold text-ink' : 'text-subtle'}>{titre}</p>}
              <p className="text-sm text-subtle">{!la && i.title ? tm(g.parti) : (detail ?? tm(g.nom))}</p>
            </div>
            {onRetirer && <button type="button" disabled={occupe} aria-label={tf('projet.element.retirer_nom', 'Retirer du projet : {nom}', { nom: titre })} title={tf('projet.element.retirer', 'Retirer du projet')} onClick={() => onRetirer({ path: `/items/${i.id}`, method: 'DELETE' })} className={CROIX}><X size={18} aria-hidden /></button>}
          </li>
        );
      })}
    </ul>
  );
}
