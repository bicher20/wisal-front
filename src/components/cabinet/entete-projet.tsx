'use client';

import { Button } from '@heroui/react';
import { ArrowLeft, PencilSimple } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Form } from '@/components/forms/form';
import { useGeste } from '@/lib/cabinet/api';
import { reperesApi } from '@/lib/cabinet/etapes';
import { TYPE } from '@/lib/cabinet/textes';
import { modifiable, type ProjectDetail, type Reperes } from '@/lib/cabinet/types';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { useDictionary } from '@/lib/content/use-dictionary';
import { formatDate, formatNumber } from '@/lib/format';
import { StatutProjet } from './carte-projet';
import { ChampsReperes } from './champs-reperes';
import { MenuProjet } from './menu-projet';

const texte = (v: string | number | null) => (v === null ? '' : String(v));

/** Nom, ville et repères ; le propriétaire les modifie sur place. */
export function EnteteProjet({ project: p, edition, setEdition }: { project: ProjectDetail; edition: boolean; setEdition: (v: boolean) => void }) {
  const { t: tf, tm } = useDictionary();
  const proprietaire = p.role === 'owner';
  const ecrit = modifiable(p);
  const modifier = useRef<HTMLButtonElement>(null);
  const fermer = () => {
    setEdition(false);
    // Le formulaire disparaît : le focus revient au bouton qui l'a ouvert, une fois celui-ci affiché
    requestAnimationFrame(() => modifier.current?.focus());
  };
  const faits: [string, string | null][] = [
    [tf('projet.repere.fauteuils', 'Fauteuils'), p.chairs === null ? null : String(p.chairs)],
    [tf('projet.repere.surface', 'Surface'), p.surfaceM2 === null ? null : tf('projet.repere.surface_valeur', '{n} m²', { n: formatNumber(p.surfaceM2) })],
    [tf('projet.repere.budget', 'Budget'), p.budgetMad === null ? null : tf('projet.repere.budget_valeur', '{n} MAD', { n: formatNumber(p.budgetMad) })],
    [tf('projet.repere.ouverture', 'Ouverture'), p.openingDate === null ? null : formatDate(p.openingDate)],
  ];
  // Un membre ne voit que ce qui lui est donné : une absence ne dit pas si la donnée manque ou n'est pas partagée
  const montres = proprietaire ? faits : faits.filter(([, v]) => v !== null);
  return (
    <header>
      <Link href="/espace/projets" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-subtle hover:text-ink">
        <ArrowLeft size={16} aria-hidden /> {tf('projet.retour', 'Mes projets')}
      </Link>
      <div className="mt-1 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[1.75rem] font-bold leading-tight text-brand-ink [overflow-wrap:anywhere] sm:text-[2.125rem]">{p.name}</h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-subtle">{[tm(TYPE[p.kind].court), p.city].filter(Boolean).join(' · ')} <StatutProjet status={p.status} /></p>
        </div>
        {proprietaire && <MenuProjet project={p} />}
      </div>
      {!proprietaire && <p className="mt-3 rounded-xl bg-page p-3 text-sm text-subtle">{tf('projet.partage.lecture', 'Ce projet est partagé avec votre structure. Vous le consultez en lecture seule ; la cession, le financement, le budget, les notes et les documents ne sont pas partagés.')}</p>}
      {proprietaire && !ecrit && <p className="mt-3 rounded-xl bg-page p-3 text-sm text-subtle">{tf('projet.archive', 'Ce projet est archivé. Choisissez « Reprendre le projet » dans ses options pour le modifier.')}</p>}
      {edition && ecrit ? (
        <Edition project={p} onFini={fermer} />
      ) : (proprietaire || montres.length > 0) && (
        <div className="mt-4 flex items-center justify-between gap-x-6 gap-y-3 border-y border-line py-2 sm:mt-5 sm:flex-wrap sm:items-end sm:py-4">
          {montres.length > 0 && (
            <dl className="hidden grow gap-x-6 gap-y-3 sm:grid sm:grid-cols-4">
              {montres.map(([nom, v]) => (
                <div key={nom}>
                  <dt className="text-sm text-subtle">{nom}</dt>
                  <dd className={v ? 'font-semibold text-ink' : 'text-subtle-2'}>{v ?? tf('projet.repere.a_preciser', 'À préciser')}</dd>
                </div>
              ))}
            </dl>
          )}
          {/* Téléphone : les repères connus en une ligne, pour que la prochaine étape arrive plus tôt */}
          <p className="min-w-0 text-sm text-ink sm:hidden">{montres.flatMap(([nom, v]) => (v ? [`${nom} ${v}`] : [])).join(' · ') || tf('projet.repere.aucun', 'Aucun repère pour l’instant')}</p>
          {ecrit && (
            <button ref={modifier} type="button" onClick={() => setEdition(true)} aria-label={tf('projet.repere.modifier_les_reperes', 'Modifier les repères')} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
              <PencilSimple size={18} aria-hidden /> {tf('projet.repere.modifier', 'Modifier')}
            </button>
          )}
        </div>
      )}
    </header>
  );
}

function Edition({ project: p, onFini }: { project: ProjectDetail; onFini: () => void }) {
  const { t: tf } = useDictionary();
  const [depart] = useState<Reperes>(() => ({ name: p.name, city: texte(p.city), chairs: texte(p.chairs), surfaceM2: texte(p.surfaceM2), budgetMad: texte(p.budgetMad), openingDate: texte(p.openingDate) }));
  const [r, setR] = useState(depart);
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const geste = useGeste(p.id, { silencieux: true });
  const zone = useRef<HTMLDivElement>(null);
  useEffect(() => {
    zone.current?.scrollIntoView({ block: 'nearest' });
    zone.current?.querySelector<HTMLElement>('button, input')?.focus({ preventScroll: true });
  }, []);
  return (
    <div ref={zone} className="mt-5 scroll-mt-24 rounded-[var(--radius)] bg-card p-5 shadow-card">
      <Form
        saisie={{ nom: 'projet-reperes', pour: p.id }}
        validationErrors={erreurs}
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          // Seulement ce qui a changé : une modification faite ailleurs entre-temps n'est pas écrasée
          const [avant, apres] = [reperesApi(depart), reperesApi(r)] as Record<string, unknown>[];
          const body = Object.fromEntries(Object.entries(apres!).filter(([k, v]) => v !== avant![k]));
          if (!Object.keys(body).length) return onFini();
          geste.mutate({ path: '', method: 'PATCH', body }, { onSuccess: onFini, onError: (err) => setErreurs(fieldErrors(err)) });
        }}
      >
        <ChampsReperes value={r} onChange={setR} nomRequis />
        {geste.error && <p role="alert" className="text-sm text-danger">{errorMessage(geste.error)}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" isPending={geste.isPending} className="h-12 bg-brand px-6 font-semibold text-white">{tf('projet.repere.enregistrer', 'Enregistrer')}</Button>
          <Button variant="ghost" className="h-12" isDisabled={geste.isPending} onPress={onFini}>{tf('projet.annuler', 'Annuler')}</Button>
        </div>
      </Form>
    </div>
  );
}
