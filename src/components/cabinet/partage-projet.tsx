'use client';

import { Button } from '@heroui/react';
import { UsersThree } from '@phosphor-icons/react/dist/ssr';
import { useState } from 'react';
import { useGeste } from '@/lib/cabinet/api';
import { modifiable, type ProjectDetail } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { useMe } from '@/lib/session';
import { ListeFacultative } from './champs-reperes';
import { Volet } from './volets-projet';

/** Partage en lecture avec une de mes structures : ce que l'équipe verra, et ne verra jamais, est écrit avant le bouton. */
export function PartageProjet({ project: p }: { project: ProjectDetail }) {
  const { t: tf } = useDictionary();
  const { data: me } = useMe();
  const geste = useGeste(p.id);
  const structures = me?.organizations ?? [];
  const [choix, setChoix] = useState('');
  if (!structures.length && !p.sharedWith) return null;
  const structure = choix || (structures.length === 1 ? structures[0]!.id : '');
  const partager = (organizationId: string | null) => geste.mutate({ path: '/share', method: 'PUT', body: { organizationId } });
  const verra = (
    <>
      <p>{tf('projet.partage.voit', 'Votre équipe voit, en lecture seule : le nom, le type et la ville du projet, ses étapes, les annonces immobilières, le matériel et les professionnels gardés, ainsi que la référence et le statut de vos demandes d’aménagement, de travaux et d’équipement.')}</p>
      <p className="mt-2">{tf('projet.partage.ne_voit_pas', 'Elle ne voit jamais : une cession, votre financement, votre budget, vos notes, vos documents, le montant des devis, vos partenaires et vos bons de laboratoire.')}</p>
    </>
  );
  return (
    <Volet id="projet-partage" titre={tf('projet.partage.titre', 'Partage')}>
      <div className="text-sm text-subtle">
        {p.sharedWith ? (
          <>
            <p className="mb-2 flex items-center gap-2 font-semibold text-ink"><UsersThree size={18} aria-hidden className="shrink-0 text-brand" /> {tf('projet.partage.avec', 'Partagé avec {nom}', { nom: p.sharedWith.name })}</p>
            {verra}
            <Button variant="outline" isPending={geste.isPending} onPress={() => partager(null)} className="mt-3 h-11">{tf('projet.partage.arreter', 'Arrêter le partage')}</Button>
          </>
        ) : (
          <>
            <p className="mb-2 text-ink">{tf('projet.partage.prive', 'Ce projet est privé : vous seul le voyez.')}</p>
            {verra}
            <div className="mt-3 flex flex-col items-start gap-3">
              {structures.length > 1 && <ListeFacultative facultatif={false} name="organizationId" label={tf('projet.partage.structure', 'Structure')} value={structure} onChange={setChoix} options={structures.map((o) => [o.id, o.name])} vide={tf('projet.partage.choisir', 'Choisir une structure')} />}
              <Button variant="outline" isDisabled={!structure || !modifiable(p)} isPending={geste.isPending} onPress={() => partager(structure)} className="h-auto min-h-11 whitespace-normal py-2">
                {structures.length === 1 ? tf('projet.partage.partager_avec', 'Partager avec {nom}', { nom: structures[0]!.name }) : tf('projet.partage.partager', 'Partager le projet')}
              </Button>
            </div>
          </>
        )}
      </div>
    </Volet>
  );
}
