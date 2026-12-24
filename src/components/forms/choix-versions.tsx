'use client';

import { Button } from '@heroui/react';
import { useDictionary } from '@/lib/content/use-dictionary';

/** `mine` : ce que la personne avait écrit ; null si cela ne se lit pas en une phrase (dents, liste d'expériences). */
export type DeuxVersions = { key: string; label: string; mine: string | null };

/** Champs changés à la fois par la personne et côté Wisal pendant une session expirée : la version enregistrée reste, elle choisit (V3). */
export function ChoixVersions({ id, items, onChoose }: { id?: string; items: DeuxVersions[]; onChoose: (key: string, mine: boolean) => void }) {
  const { t: tf } = useDictionary();
  if (!items.length) return null;
  return (
    <div id={id} tabIndex={-1} role="alert" className="col-span-full flex w-full flex-col gap-4 rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-ink">
      <p>{tf('site.commun.deux_versions', 'Pendant votre absence, une autre version a été enregistrée. Elle est gardée ; choisissez si vous voulez reprendre la vôtre.')}</p>
      {items.map((i) => (
        <div key={i.key} className="flex flex-col gap-2">
          <p className="font-semibold">{i.label}</p>
          {i.mine !== null && <p className="max-h-40 overflow-y-auto whitespace-pre-line break-words">{tf('site.commun.deux_versions_la_votre', 'Votre version : {texte}', { texte: i.mine || tf('site.commun.deux_versions_vide', 'champ vidé') })}</p>}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" aria-label={tf('site.commun.deux_versions_garder_nom', 'Garder la version enregistrée : {champ}', { champ: i.label })} onPress={() => onChoose(i.key, false)}>{tf('site.commun.deux_versions_garder', 'Garder la version enregistrée')}</Button>
            <Button variant="outline" className="min-h-11" aria-label={tf('site.commun.deux_versions_reprendre_nom', 'Reprendre ma version : {champ}', { champ: i.label })} onPress={() => onChoose(i.key, true)}>{tf('site.commun.deux_versions_reprendre', 'Reprendre ma version')}</Button>
          </div>
        </div>
      ))}
    </div>
  );
}
