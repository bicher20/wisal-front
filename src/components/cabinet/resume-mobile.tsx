'use client';

import { ArrowDown } from '@phosphor-icons/react/dist/ssr';
import { useEffect, useRef, useState } from 'react';
import { etapeDe, TYPE } from '@/lib/cabinet/textes';
import type { BrouillonGarde } from '@/lib/cabinet/brouillon';
import { useDictionary } from '@/lib/content/use-dictionary';
import { useApercuParcours } from './parcours-propose';

/** Silence avant d'annoncer : une seule phrase après plusieurs réponses rapprochées. */
const SILENCE = 1200;

/**
 * Téléphone : le parcours est sous les questions ; ce bandeau reste en haut et dit ce que les réponses changent. Un lecteur d'écran n'entend
 * que l'effet d'une réponse sur les étapes, jamais la frappe dans un champ, et rien à l'arrivée sur la page.
 */
export function ResumeMobile({ brouillon: b, cible, className }: { brouillon: BrouillonGarde; cible: string; className: string }) {
  const { t: tf, tm } = useDictionary();
  const { prochaine, terminees } = useApercuParcours(b.kind, b.marques);
  const suite = prochaine ? tf('projet.resume_mobile.suite', 'Ensuite : {etape}', { etape: tm(etapeDe(prochaine).nom) }) : tf('projet.resume_mobile.fin', 'Aucune étape à commencer');
  const compte = terminees > 1 ? tf('projet.resume_mobile.terminees_n', '{n} étapes terminées', { n: terminees }) : terminees === 1 ? tf('projet.resume_mobile.terminee_1', '1 étape terminée') : null;
  const effet = [compte, suite].filter(Boolean).join('. ');
  const [annonce, setAnnonce] = useState('');
  const dit = useRef(effet);
  useEffect(() => {
    if (dit.current === effet) return;
    const t = setTimeout(() => {
      dit.current = effet;
      setAnnonce(effet);
    }, SILENCE);
    return () => clearTimeout(t);
  }, [effet]);
  const reponses = [tm(TYPE[b.kind].court), b.reperes.city, b.reperes.surfaceM2 && tf('projet.repere.surface_valeur', '{n} m²', { n: b.reperes.surfaceM2 }), compte].filter(Boolean).join(' · ');
  return (
    <div className={`sticky top-[4.5rem] z-20 mb-4 flex items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 py-2 shadow-raised ${className}`}>
      <div className="min-w-0">
        <p className="truncate text-sm text-subtle">{reponses}</p>
        <p className="font-semibold leading-tight text-brand-ink">{suite}</p>
      </div>
      <a href={`#${cible}`} className="inline-flex min-h-11 shrink-0 items-center gap-1 text-sm font-semibold text-brand underline-offset-4 hover:underline">{tf('projet.resume_mobile.voir', 'Parcours')} <ArrowDown size={16} weight="bold" aria-hidden /></a>
      <p role="status" className="sr-only">{annonce}</p>
    </div>
  );
}
