'use client';

import { Check, FolderPlus } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useState } from 'react';
import { concerne, projetsOuverts, useAjout, useProjets } from '@/lib/cabinet/api';
import { useProjetAdresse } from '@/lib/cabinet/adresse';
import type { Simulation } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { loginHref, useMe } from '@/lib/session';
import { ListeFacultative } from './champs-reperes';

const OBJET = { creation: 'premises', takeover: 'transfer', extension: 'works', equipment: 'equipment' } as const;
const STYLE = 'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-line-strong bg-card px-4 py-2 text-center text-sm font-semibold text-brand-ink hover:bg-page disabled:opacity-60';

/** Garde le calcul affiché dans un projet. `retour` : adresse du simulateur avec les mêmes réglages, pour un visiteur qui se connecte. */
export function GarderSimulation({ simulation, objet, retour }: { simulation: Omit<Simulation, 'purpose'>; objet: string | undefined; retour: string }) {
  const { t: tf } = useDictionary();
  const { data: me } = useMe();
  const q = useProjets();
  const adresse = useProjetAdresse();
  const projets = projetsOuverts(q.data?.items);
  const [choix, setChoix] = useState('');
  const [garde, setGarde] = useState<{ projet: string; calcul: string } | null>(null);
  const calcul = JSON.stringify(simulation);
  const ajout = useAjout();
  const texte = <><FolderPlus size={18} aria-hidden className="shrink-0" /> {tf('projet.simulation.garder', 'Garder cette simulation dans mon projet')}</>;
  if (me === undefined || (me && q.isPending)) return <span aria-hidden className={`${STYLE} invisible`}>{texte}</span>;
  if (!me) return <Link href={loginHref(retour)} className={STYLE}>{texte}</Link>;
  if (!projets.length) return q.data && concerne(me.accountType) ? <Link href="/mon-projet" className={STYLE}>{tf('projet.simulation.creer', 'Créer un projet pour garder mes simulations')}</Link> : null;
  const id = projets.find((p) => p.id === choix)?.id ?? projets.find((p) => p.id === adresse)?.id ?? (projets.length === 1 ? projets[0]!.id : '');
  const projet = projets.find((p) => p.id === id);
  // Réglages changés depuis : ce n'est plus la simulation gardée
  if (garde?.calcul === calcul)
    return <Link href={`/espace/projets/${garde.projet}#etape-finance`} className={STYLE}><Check size={18} weight="bold" aria-hidden className="shrink-0 text-ok" /> <span role="status">{tf('projet.simulation.gardee', 'Simulation gardée : voir mon projet')}</span></Link>;
  return (
    <div className="flex flex-col gap-3">
      {projets.length > 1 && <ListeFacultative facultatif={false} name="projet" label={tf('projet.simulation.projet', 'Projet')} value={id} onChange={setChoix} options={projets.map((p) => [p.id, p.name])} vide={tf('projet.simulation.choisir', 'Choisir un projet')} />}
      <button
        type="button"
        disabled={!projet || ajout.isPending}
        onClick={() => ajout.mutate({ projet: id, item: { kind: 'simulation', data: { ...simulation, purpose: objet ?? OBJET[projet!.kind] } } }, { onSuccess: () => setGarde({ projet: id, calcul }) })}
        className={STYLE}
      >
        {texte}
      </button>
    </div>
  );
}
