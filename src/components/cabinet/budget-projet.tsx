'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { etapeDe } from '@/lib/cabinet/textes';
import type { Budget, BudgetEtape } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { formatMad } from '@/lib/finance/calc';
import { formatPrice } from '@/lib/format';

/**
 * Budget par étape. Quatre natures, chacune nommée : déclaré par vous, estimation indicative, devis reçu, montant confirmé. Aucun total
 * n'en mélange deux ; l'API ne donne que la somme du déclaré et celle du confirmé.
 */
export function BudgetProjet({ budget: b }: { budget: Budget }) {
  const { t: tf } = useDictionary();
  const nature = { declare: tf('projet.budget.declare', 'Déclaré par vous'), estime: tf('projet.budget.estime', 'Estimation indicative'), devis: tf('projet.budget.devis', 'Devis reçus'), confirme: tf('projet.budget.confirme', 'Montant confirmé') };
  const totaux: [string, string, number | null][] = [
    [nature.declare, tf('projet.budget.total_declare', 'Budget total du projet'), b.declaredMad],
    [nature.declare, tf('projet.budget.total_prevu', 'Somme des montants prévus par étape'), b.plannedMad],
    [nature.confirme, tf('projet.budget.total_confirme', 'Devis retenus et commandes passées'), b.confirmedMad],
  ];
  const connus = totaux.filter(([, , v]) => v !== null);
  const depasse = b.declaredMad !== null && b.plannedMad !== null ? b.plannedMad - b.declaredMad : 0;
  return (
    <section id="projet-budget" aria-labelledby="projet-budget-titre" className="scroll-mt-24 border-t border-line pt-6">
      <h2 id="projet-budget-titre" className="text-xl font-bold text-brand-ink">{tf('projet.budget.titre', 'Budget')}</h2>
      {!connus.length && !b.steps.length ? (
        <p className="mt-1.5 text-subtle">{tf('projet.budget.vide', 'Aucun montant. Ajoutez un montant prévu dans une étape : les devis et les commandes s’y ajouteront.')}</p>
      ) : (
        <>
          <p className="mt-1.5 text-subtle">{tf('projet.budget.aide', 'Une estimation, un devis et un montant confirmé ne s’additionnent pas : ils restent séparés.')}</p>
          {connus.length > 0 && (
            <dl className="mt-4 grid rounded-2xl bg-page sm:grid-cols-3 sm:gap-4 sm:bg-transparent">
              {connus.map(([n, nom, v]) => (
                <div key={nom} className="flex items-center justify-between gap-4 border-b border-line px-4 py-3 last:border-b-0 sm:block sm:rounded-2xl sm:border-b-0 sm:bg-page sm:p-4">
                  <dt className="text-sm text-subtle"><span className="block font-semibold text-brand-ink">{n}</span>{nom}</dt>
                  <dd className="shrink-0 font-display font-semibold text-ink sm:mt-1 sm:text-lg">{formatMad(v!)}</dd>
                </div>
              ))}
            </dl>
          )}
          {depasse > 0 && <p className="mt-3 text-ink">{tf('projet.budget.depasse', 'Vos montants prévus dépassent votre budget total de {montant}.', { montant: formatMad(depasse) })}</p>}
          {b.partial && <p className="mt-3 text-sm text-subtle">{tf('projet.budget.partiel', 'Un devis retenu n’indique pas de montant : il n’est pas compté.')}</p>}
          {b.steps.length > 0 && <ul className="mt-5 divide-y divide-line border-y border-line">{b.steps.map((s) => <LigneBudget key={s.step} s={s} nature={nature} />)}</ul>}
        </>
      )}
    </section>
  );
}

function LigneBudget({ s, nature }: { s: BudgetEtape; nature: Record<'declare' | 'estime' | 'devis' | 'confirme', string> }) {
  const { t: tf, tm } = useDictionary();
  const lien = (href: string | null, texte: string) => (href ? <Link href={href} className="text-brand-ink underline underline-offset-4">{texte}</Link> : texte);
  const estimations: ReactNode[] = s.estimates.map((e, i) => (
    <li key={i}>
      <span className="font-semibold text-ink">{formatPrice(e.amountMad, e.unit)}</span>{' '}
      {e.kind === 'simulation'
        ? e.monthlyMad ? tf('projet.budget.simulation_mois', 'simulés, environ {montant} par mois', { montant: formatMad(e.monthlyMad) }) : tf('projet.budget.simulation', 'simulés')
        : <>{tf('projet.budget.prix_affiche', 'prix affiché :')} {lien(e.href, e.title ?? '')}</>}
    </li>
  ));
  if (s.unpriced) estimations.push(<li key="sans" className="text-subtle">{tf('projet.budget.sans_prix', 'Éléments gardés sans prix affiché : {n}', { n: s.unpriced })}</li>);
  const groupes: [string, ReactNode[]][] = [
    [nature.declare, s.plannedMad === null ? [] : [<li key="prevu" className="font-semibold text-ink">{formatMad(s.plannedMad)}</li>]],
    [nature.estime, estimations],
    [
      nature.devis,
      s.quotes.map((q) => (
        <li key={q.reference}>
          <span className="font-semibold text-ink">{q.minMad === null ? tf('projet.budget.sans_montant', 'Montant non indiqué') : q.minMad === q.maxMad ? formatMad(q.minMad) : tf('projet.budget.fourchette', 'De {min} à {max}', { min: formatMad(q.minMad), max: formatMad(q.maxMad!) })}</span>{' '}
          {lien(q.href, tf('projet.budget.devis_demande', 'demande {reference}, devis : {n}', { reference: q.reference, n: q.total }))}
        </li>
      )),
    ],
    [
      nature.confirme,
      s.confirmed.map((c) => (
        <li key={`${c.source}-${c.reference}`}>
          <span className="font-semibold text-ink">{c.amountMad === null ? tf('projet.budget.sans_montant', 'Montant non indiqué') : formatMad(c.amountMad)}</span>{' '}
          {lien(c.href, c.source === 'order' ? tf('projet.budget.commande', 'commande {reference}', { reference: c.reference }) : tf('projet.budget.devis_retenu', 'devis retenu, demande {reference}', { reference: c.reference }))}
        </li>
      )),
    ],
  ];
  return (
    <li className="grid gap-x-6 gap-y-2 py-4 sm:grid-cols-[11rem_minmax(0,1fr)]">
      <h3 className="font-sans font-semibold tracking-normal text-brand-ink">{tm(etapeDe(s.step).nom)}</h3>
      <dl className="grid gap-x-6 gap-y-3 md:grid-cols-2">
        {groupes.filter(([, l]) => l.length).map(([nom, l]) => (
          <div key={nom}>
            <dt className="text-sm text-subtle">{nom}</dt>
            <dd className="[overflow-wrap:anywhere]"><ul className="flex flex-col gap-0.5">{l}</ul></dd>
          </div>
        ))}
      </dl>
    </li>
  );
}
