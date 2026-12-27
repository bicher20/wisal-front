'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import type { Rattachement } from '@/lib/cabinet/rattachement';
import { ListeFacultative } from './champs-reperes';

/** Sélecteur discret des formulaires de demande. Rien pour un visiteur ou un compte sans projet. `repris` : champs remplis par le projet. */
export function RattacherProjet({ lien, repris = [], className = '' }: { lien: Rattachement; repris?: (string | false)[]; className?: string }) {
  const { t: tf } = useDictionary();
  if (!lien.projets.length) return null;
  const champs = repris.filter(Boolean).join(', ');
  return (
    <div className={`empty:hidden ${className}`} data-testid="rattacher-projet">
      <ListeFacultative name="cabinetProjectId" label={tf('projet.formulaire.rattacher', 'Rattacher à mon projet')} value={lien.id} onChange={lien.choisir} options={lien.projets.map((p) => [p.id, p.name])} vide={tf('projet.formulaire.aucun', 'Ne pas rattacher')} />
      {champs && <p role="status" className="mt-1.5 text-sm text-subtle">{tf('projet.formulaire.repris', 'Repris de ce projet, à vérifier : {champs}.', { champs })}</p>}
    </div>
  );
}
