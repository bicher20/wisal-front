'use client';

import { Button } from '@heroui/react';
import { useEffect, useRef, useState } from 'react';
import type { BrouillonGarde } from '@/lib/cabinet/brouillon';
import { TYPE } from '@/lib/cabinet/textes';
import { useDictionary } from '@/lib/content/use-dictionary';
import { formatNumber } from '@/lib/format';

const PLEIN = 'h-12 bg-brand px-7 font-semibold text-white';

/** Brouillons retrouvés dans cet onglet : ce qu'ils contiennent, puis « Continuer » ou « Recommencer » (confirmé avant d'effacer). */
export function RepriseBrouillons({ brouillons, suivre, onContinuer, onRecommencer, onAutre }: { brouillons: BrouillonGarde[]; suivre: boolean; onContinuer: (b: BrouillonGarde) => void; onRecommencer: (b: BrouillonGarde) => void; onAutre: () => void }) {
  const { t: tf } = useDictionary();
  const titre = useRef<HTMLHeadingElement>(null);
  // Affiché après un choix de type : le bouton touché a disparu, le focus suit ; à l'arrivée sur la page, il reste où il est
  useEffect(() => {
    if (suivre) titre.current?.focus({ preventScroll: true });
  }, [suivre]);
  return (
    <section aria-labelledby="reprise-projet">
      <h2 ref={titre} tabIndex={-1} id="reprise-projet" className="text-2xl font-bold text-brand-ink outline-none!">{brouillons.length > 1 ? tf('projet.brouillon.titre_n', 'Vos brouillons sont gardés') : tf('projet.brouillon.titre', 'Votre brouillon est gardé')}</h2>
      <p className="mt-1.5 text-subtle">{tf('projet.brouillon.texte', 'Continuez avec vos réponses, ou recommencez à zéro. Chaque type de projet a son propre brouillon.')}</p>
      <ul className="mt-5 flex flex-col gap-3">
        {brouillons.map((b) => <li key={b.kind}><Ligne b={b} onContinuer={() => onContinuer(b)} onRecommencer={() => onRecommencer(b)} /></li>)}
      </ul>
      <button type="button" onClick={onAutre} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-brand-ink underline-offset-4 hover:underline">{tf('projet.brouillon.autre', 'Choisir un autre type de projet')}</button>
    </section>
  );
}

function Ligne({ b, onContinuer, onRecommencer }: { b: BrouillonGarde; onContinuer: () => void; onRecommencer: () => void }) {
  const { t: tf, tm } = useDictionary();
  const [question, setQuestion] = useState(false);
  const { city, chairs, surfaceM2, budgetMad } = b.reperes;
  const nombre = (v: string) => formatNumber(Number(v));
  const type = tm(TYPE[b.kind].nom);
  const contenu = [
    city,
    chairs && tf('projet.brouillon.fauteuils', 'fauteuils : {n}', { n: chairs }),
    surfaceM2 && tf('projet.repere.surface_valeur', '{n} m²', { n: nombre(surfaceM2) }),
    budgetMad && tf('projet.repere.budget_valeur', '{n} MAD', { n: nombre(budgetMad) }),
  ].filter(Boolean).join(' · ');
  return (
    <div role="group" aria-label={type} className="rounded-2xl bg-page p-4 sm:p-5">
      <p className="font-semibold text-brand-ink">{type}</p>
      {contenu && <p className="text-subtle [overflow-wrap:anywhere]">{contenu}</p>}
      {question ? (
        <div role="alertdialog" aria-label={tf('projet.brouillon.question', 'Effacer ces réponses ?')} className="mt-3">
          <p className="font-semibold text-ink">{tf('projet.brouillon.question', 'Effacer ces réponses ?')}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button autoFocus variant="outline" onPress={() => setQuestion(false)} className="h-12 bg-card px-6">{tf('projet.brouillon.garder', 'Garder mes réponses')}</Button>
            <Button onPress={onRecommencer} className="h-12 bg-danger px-6 font-semibold text-white">{tf('projet.brouillon.effacer', 'Effacer et recommencer')}</Button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onPress={onContinuer} className={PLEIN}>{tf('projet.brouillon.continuer', 'Continuer')}</Button>
          <Button variant="outline" onPress={() => setQuestion(true)} className="h-12 bg-card px-6">{tf('projet.brouillon.recommencer', 'Recommencer')}</Button>
        </div>
      )}
    </div>
  );
}

/** Commencé sans compte dans cet onglet, peut-être par quelqu'un d'autre : seul le type est montré avant la réponse. */
export function RepriseSansCompte({ brouillons, onReprendre, onEffacer }: { brouillons: BrouillonGarde[]; onReprendre: () => void; onEffacer: () => void }) {
  const { t: tf, tm } = useDictionary();
  return (
    <section aria-labelledby="reprise-projet">
      <h2 id="reprise-projet" className="text-2xl font-bold text-brand-ink">{tf('projet.reprise.titre', 'Reprendre le projet commencé ?')}</h2>
      <p className="mt-1.5 text-subtle">{tf('projet.reprise.texte', 'Un projet a été commencé sans compte dans cet onglet : « {type} ». S’il n’est pas à vous, effacez-le.', { type: brouillons.map((b) => tm(TYPE[b.kind].nom)).join(' », « ') })}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button onPress={onReprendre} className={PLEIN}>{tf('projet.reprise.reprendre', 'Reprendre')}</Button>
        <Button variant="outline" onPress={onEffacer} className="h-12 px-6">{tf('projet.reprise.effacer', 'Effacer')}</Button>
      </div>
    </section>
  );
}
