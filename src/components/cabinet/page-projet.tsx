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
import { useProjet } from '@/lib/cabinet/api';
import { modifiable, type ProjectDetail } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { readInOrder } from '@/lib/reading-order';
import { EnteteProjet } from './entete-projet';
import { EtapeProjet } from './etape-projet';
import { PartageProjet } from './partage-projet';
import { ProchaineAction } from './prochaine-action';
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

function Projet({ project: p }: { project: ProjectDetail }) {
  const { t: tf } = useDictionary();
  const proprietaire = p.role === 'owner';
  const demande = useParametre('modifier') === '1';
  const [choix, setChoix] = useState<boolean | null>(null);
  const edition = choix ?? (demande && modifiable(p));
  const modifier = useCallback(() => setChoix(true), []);
  // Lien vers une étape (#etape-…) : elle n'existe qu'une fois le projet lu
  useEffect(() => {
    const ancre = window.location.hash.slice(1);
    if (ancre.startsWith('etape-')) document.getElementById(ancre)?.scrollIntoView({ block: 'start' });
  }, []);
  const suivante = p.status === 'active' && proprietaire ? p.nextAction ?? p.nextActions[0] ?? null : null;
  return (
    <div className="flex flex-col gap-7">
      <EnteteProjet project={p} edition={edition} setEdition={setChoix} />
      {suivante && !(edition && suivante.key === 'completer_projet') && <ProchaineAction projet={p.id} action={suivante} steps={p.steps} onCompleter={modifier} />}
      <div className={`grid gap-8 ${proprietaire ? 'xl:grid-cols-[minmax(0,1fr)_272px]' : ''}`}>
        <section aria-labelledby="projet-etapes">
          <h2 id="projet-etapes" className="mb-5 text-xl font-bold text-brand-ink">{proprietaire ? tf('projet.etapes_titre', 'Vos étapes') : tf('projet.etapes_titre_membre', 'Étapes du projet')}</h2>
          <ol>
            {p.steps.map((s, i) => <EtapeProjet key={s.key} project={p} step={s} suivante={suivante?.step === s.key} derniere={i === p.steps.length - 1} onCompleter={modifier} />)}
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
      <Historique project={p} />
    </div>
  );
}
