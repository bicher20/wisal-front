'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { EmptyState } from '@/components/account/account-shell';
import { StaleNotice } from '@/components/stale-notice';
import { Unavailable } from '@/components/unavailable';
import { ApiError, clientFetch } from '@/lib/api';
import { UUID, useParametre } from '@/lib/cabinet/adresse';
import { useProjet, useVisite } from '@/lib/cabinet/api';
import { etapeDe } from '@/lib/cabinet/textes';
import { modifiable, type ProjectDetail, type Step } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { readInOrder } from '@/lib/reading-order';
import { BudgetProjet } from './budget-projet';
import { DepuisVisite } from './depuis-visite';
import { EnteteProjet } from './entete-projet';
import { EtapeProjet } from './etape-projet';
import { Avancement } from './frise';
import { PartageProjet } from './partage-projet';
import { AttenteProjet, ProchaineAction } from './prochaine-action';
import { RattacherDemarche } from './rattacher-demarche';
import { Dates, Documents, Historique, Partenaires } from './volets-projet';

const absent = (e: unknown) => e instanceof ApiError && [400, 403, 404].includes(e.status);

export function PageProjet() {
  const { id } = useParams<{ id: string }>();
  const valide = UUID.test(id);
  const q = useProjet(valide ? id : null);
  if (q.data)
    return (
      <>
        <StaleNotice query={q} />
        <Projet key={q.data.id} project={q.data} />
      </>
    );
  if (!valide) return <Introuvable />;
  if (q.isPending) return <Squelette />;
  if (absent(q.error)) return <AncienneAdresse id={id} />;
  return <Unavailable onRetry={() => void q.refetch()} />;
}

/** Jusqu'au 27/12/2026, cette adresse montrait une demande d'aménagement ou de travaux : les e-mails déjà envoyés y mènent encore. */
function AncienneAdresse({ id }: { id: string }) {
  const router = useRouter();
  const demande = useQuery({ queryKey: ['my-project', id], structuralSharing: false, queryFn: () => readInOrder(() => clientFetch<{ id: string }>(`/api/projects/mine/${id}`)) });
  const trouvee = !!demande.data;
  useEffect(() => {
    if (trouvee) router.replace(`/espace/projets/demandes/${id}${window.location.search}${window.location.hash}`);
  }, [trouvee, id, router]);
  if (demande.isPending || trouvee) return <Squelette />;
  if (!absent(demande.error)) return <Unavailable onRetry={() => void demande.refetch()} />;
  return <Introuvable />;
}

function Introuvable() {
  const { t: tf } = useDictionary();
  return <EmptyState title={tf('projet.introuvable.titre', 'Projet introuvable')} text={tf('projet.introuvable.texte', 'Il a été supprimé, ou il n’est plus partagé avec vous.')} action={<Link href="/espace/projets" className="inline-flex h-11 items-center rounded-full bg-brand px-5 text-sm font-semibold text-white">{tf('projet.retour', 'Mes projets')}</Link>} />;
}

export function Squelette() {
  return (
    <div aria-busy className="flex animate-pulse flex-col gap-6">
      <div className="mt-12 h-10 w-2/3 rounded-xl bg-page" />
      <div className="h-20 rounded-2xl bg-page" />
      <div className="h-40 rounded-[var(--radius)] bg-page" />
      <div className="h-96 rounded-[var(--radius)] bg-page" />
    </div>
  );
}

/** Étape ouverte à l'arrivée : celle de l'adresse, sinon la prochaine à faire, sinon la première qui bouge. Les autres tiennent sur une ligne. */
function premiere(p: ProjectDetail, suivante: Step | undefined): Step | undefined {
  const ancre = window.location.hash.replace('#etape-', '');
  return (p.steps.find((s) => s.key === ancre && !s.hidden) ?? p.steps.find((s) => s.key === suivante) ?? p.steps.find((s) => ['answered', 'blocked', 'waiting', 'active'].includes(s.state) && s.key !== 'preparation'))?.key;
}

function Projet({ project: p }: { project: ProjectDetail }) {
  const { t: tf, tm } = useDictionary();
  const proprietaire = p.role === 'owner';
  const demande = useParametre('modifier') === '1';
  const [choix, setChoix] = useState<boolean | null>(null);
  const edition = choix ?? (demande && modifiable(p));
  const modifier = useCallback(() => setChoix(true), []);
  useVisite(p.id, proprietaire);
  const suivante = p.status === 'active' && proprietaire ? p.nextAction ?? p.nextActions[0] ?? null : null;
  const [ouvertes, setOuvertes] = useState<Step[]>(() => [premiere(p, suivante?.step)].filter((s) => s !== undefined));
  const ouvrir = useCallback((s: Step) => {
    setOuvertes((l) => (l.includes(s) ? l : [...l, s]));
    requestAnimationFrame(() => {
      const etape = document.getElementById(`etape-${s}`);
      etape?.scrollIntoView({ block: 'start' });
      etape?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
    });
  }, []);
  // Lien vers une étape (#etape-…) : elle n'existe qu'une fois le projet lu, et l'adresse peut changer ensuite sans quitter la page
  useEffect(() => {
    const suivre = () => {
      const s = window.location.hash.replace('#etape-', '');
      if (p.steps.some((x) => x.key === s && !x.hidden)) ouvrir(s as Step);
    };
    suivre();
    window.addEventListener('hashchange', suivre);
    return () => window.removeEventListener('hashchange', suivre);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- à l'arrivée et à chaque changement d'adresse, pas à chaque relecture du projet
  }, [ouvrir]);
  return (
    <div className="flex flex-col gap-7">
      <EnteteProjet project={p} edition={edition} setEdition={setChoix} />
      {suivante && !(edition && suivante.key === 'completer_projet') && <ProchaineAction projet={p.id} action={suivante} ensuite={p.nextActions.slice(1)} onCompleter={modifier} onEtape={ouvrir} />}
      {!suivante && p.waiting && <AttenteProjet attente={p.waiting} />}
      {proprietaire && <DepuisVisite project={p} />}
      <div className={`grid gap-8 ${proprietaire ? 'xl:grid-cols-[minmax(0,1fr)_272px]' : ''}`}>
        <section aria-labelledby="projet-etapes">
          <h2 id="projet-etapes" className="mb-3 text-xl font-bold text-brand-ink">{proprietaire ? tf('projet.etapes_titre', 'Vos étapes') : tf('projet.etapes_titre_membre', 'Étapes du projet')}</h2>
          <div className="mb-5">
            <Avancement project={p} />
            {suivante && <p className="text-sm text-ink sm:hidden">{tf('projet.etape_actuelle', 'Étape actuelle : {etape}', { etape: tm(etapeDe(suivante.step).nom) })}</p>}
          </div>
          <ol>
            {p.steps.map((s, i) => (
              <EtapeProjet key={s.key} project={p} step={s} ouverte={ouvertes.includes(s.key)} onBasculer={() => setOuvertes((l) => (l.includes(s.key) ? l.filter((x) => x !== s.key) : [...l, s.key]))} derniere={i === p.steps.length - 1} onCompleter={modifier} />
            ))}
          </ol>
          {modifiable(p) && <div className="mt-6"><RattacherDemarche projet={p.id} /></div>}
        </section>
        {proprietaire && (
          <aside aria-label={tf('projet.volets', 'Documents, partenaires, dates et partage')} className="flex flex-col gap-6 xl:self-start">
            <Documents project={p} />
            <Partenaires project={p} />
            <Dates project={p} />
            <PartageProjet project={p} />
          </aside>
        )}
      </div>
      {p.budget && <BudgetProjet budget={p.budget} />}
      <Historique project={p} />
    </div>
  );
}
