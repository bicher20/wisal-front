'use client';

import { FileText } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { DATE, DATE_AUTRE, etapeDe, HISTORIQUE, HISTORIQUE_AUTRE } from '@/lib/cabinet/textes';
import type { ProjectDetail } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { formatDate } from '@/lib/format';

export function Volet({ id, titre, children }: { id: string; titre: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-line pt-5 first:border-t-0 first:pt-0">
      <h2 id={id} className="text-lg font-bold text-brand-ink">{titre}</h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}
const Vide = ({ children }: { children: ReactNode }) => <p className="text-sm text-subtle">{children}</p>;

export function Documents({ project: p }: { project: ProjectDetail }) {
  const { t: tf, tm } = useDictionary();
  return (
    <Volet id="projet-documents" titre={tf('projet.documents.titre', 'Documents')}>
      {p.documents.length ? (
        <ul className="flex flex-col">
          {p.documents.map((d) => (
            <li key={d.id}>
              <Link href={d.href} className="flex min-h-11 items-start gap-2 py-2 text-sm">
                <FileText size={18} aria-hidden className="mt-0.5 shrink-0 text-subtle" />
                <span className="min-w-0"><span className="block font-semibold text-brand-ink [overflow-wrap:anywhere] hover:underline">{d.filename}</span><span className="text-subtle">{tm(etapeDe(d.step).nom)} · {formatDate(d.createdAt)}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Vide>{tf('projet.documents.vide', 'Aucun document. Les fichiers joints à vos demandes et les devis reçus se retrouvent ici.')}</Vide>
      )}
    </Volet>
  );
}

export function Partenaires({ project: p }: { project: ProjectDetail }) {
  const { t: tf, tm } = useDictionary();
  const lead = (id: string) => p.steps.flatMap((s) => s.leads).find((l) => l.id === id);
  return (
    <Volet id="projet-partenaires" titre={tf('projet.partenaires.titre', 'Partenaires autorisés')}>
      {p.partners.length ? (
        <>
          <ul className="flex flex-col gap-2">
            {p.partners.map((x) => {
              const l = lead(x.leadId);
              return (
                <li key={`${x.leadId}-${x.name}`} className="relative py-1 text-sm">
                  {l ? <Link href={l.href} className="font-semibold text-brand-ink after:absolute after:inset-0 after:content-[''] hover:underline">{x.name}</Link> : <span className="font-semibold text-ink">{x.name}</span>}
                  <span className="block text-subtle">{tf('projet.partenaires.depuis', '{etape} · accord du {date}', { etape: tm(etapeDe(x.step).nom), date: formatDate(x.consentAt) })}</span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-sm text-subtle">{tf('projet.partenaires.retrait', 'Chacun voit seulement la demande concernée. Un accord se retire depuis cette demande.')}</p>
        </>
      ) : (
        <Vide>{tf('projet.partenaires.vide', 'Aucun partenaire n’a vos coordonnées. Vous donnez votre accord un par un, dans chaque demande.')}</Vide>
      )}
    </Volet>
  );
}

export function Dates({ project: p }: { project: ProjectDetail }) {
  const { t: tf, tm } = useDictionary();
  return (
    <Volet id="projet-dates" titre={tf('projet.dates.titre', 'Dates')}>
      {p.dates.length ? (
        <ul className="flex flex-col gap-2">
          {p.dates.map((d, i) => (
            <li key={i} className="text-sm">
              <time dateTime={d.date} className="font-semibold text-ink">{formatDate(d.date)}</time>
              <span className="block text-subtle">{[tm(DATE[d.key] ?? DATE_AUTRE, d.vars), d.step && tm(etapeDe(d.step).nom)].filter(Boolean).join(' · ')}</span>
            </li>
          ))}
        </ul>
      ) : (
        <Vide>{tf('projet.dates.vide', 'Aucune date. Ajoutez-en une dans une étape, ou l’ouverture souhaitée dans vos repères.')}</Vide>
      )}
    </Volet>
  );
}

const VISIBLES = 5;
export function Historique({ project: p }: { project: ProjectDetail }) {
  const { t: tf, tm } = useDictionary();
  if (!p.timeline.length) return null;
  const ligne = (ev: ProjectDetail['timeline'][number], i: number) => {
    const texte = tm(HISTORIQUE[ev.key] ?? HISTORIQUE_AUTRE, ev.vars);
    return (
      <li key={i} className="flex flex-col py-2 text-sm sm:flex-row sm:gap-4">
        <time dateTime={ev.at} className="w-40 shrink-0 text-subtle">{formatDate(ev.at)}</time>
        <span className="text-ink">
          {ev.href ? <Link href={ev.href} className="font-medium text-brand-ink hover:underline">{texte}</Link> : texte}
          {ev.step && <span className="text-subtle"> · {tm(etapeDe(ev.step).nom)}</span>}
        </span>
      </li>
    );
  };
  return (
    <section aria-labelledby="projet-historique" className="border-t border-line pt-6">
      <h2 id="projet-historique" className="text-lg font-bold text-brand-ink">{tf('projet.historique_titre', 'Historique')}</h2>
      <ol className="mt-2">{p.timeline.slice(0, VISIBLES).map(ligne)}</ol>
      {p.timeline.length > VISIBLES && (
        <details>
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-brand-ink">{tf('projet.historique_suite', 'Voir les évènements plus anciens')}</summary>
          <ol start={VISIBLES + 1}>{p.timeline.slice(VISIBLES).map(ligne)}</ol>
        </details>
      )}
    </section>
  );
}
