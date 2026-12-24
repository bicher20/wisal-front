'use client';

import { useEffect, useRef } from 'react';
import { GroupeGarde } from '@/components/forms/form';
import { useDictionary } from '@/lib/content/use-dictionary';
import { useOrgNames } from '@/lib/org-names';
import { IN_MY_NAME, type publishingOrgs } from '@/lib/publish/publish-as';
import { Segmented } from './fields';

/**
 * « Au nom de qui publiez-vous ? » : en son nom ou pour une structure, avec la conséquence d'un départ. Rien sans structure.
 * `attempt` : nombre d'envois sans réponse ; chacun amène la question à l'écran et lui donne le focus.
 */
export function PublishAs({ orgs, value, onChange, error, attempt = 0, question }: { orgs: ReturnType<typeof publishingOrgs>; value: string; onChange: (v: string) => void; error?: string | undefined; attempt?: number; /** Autre question que « Au nom de qui publiez-vous ? ». */ question?: string }) {
  const { t: tf } = useDictionary();
  const ref = useRef<HTMLDivElement>(null);
  const nameOf = useOrgNames(orgs);
  useEffect(() => {
    if (!attempt) return;
    ref.current?.scrollIntoView({ block: 'center' });
    ref.current?.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')?.focus({ preventScroll: true });
  }, [attempt]);
  if (!orgs.length) return null;
  const structure = nameOf(value);
  const label = question ?? tf('form.publication.au_nom_de_qui', 'Au nom de qui publiez-vous ?');
  return (
    <div ref={ref} className="flex flex-col gap-2">
      {/* Après une session expirée : la même structure, par son identifiant. Quittée depuis, la question est reposée (V1) */}
      <GroupeGarde nom={label} value={value} onChange={onChange} choix>
      <Segmented label={label} value={value} onChange={onChange} options={[[IN_MY_NAME, tf('form.publication.en_mon_nom', 'En mon nom')], ...orgs.map((o) => [o.id, nameOf(o.id)] as [string, string])]} error={error} />
      </GroupeGarde>
      <p className="text-sm text-subtle" aria-live="polite">
        {structure
          ? tf('form.publication.consequence_structure', 'Annonce de {structure} : si vous quittez {structure}, l’annonce y reste.', { structure })
          : value === IN_MY_NAME
            ? tf('form.publication.consequence_moi', 'Annonce à votre nom : elle reste à vous si vous quittez une structure.')
            : tf('form.publication.consequence_generale', 'Si vous quittez une structure, une annonce publiée en son nom y reste.')}
      </p>
    </div>
  );
}
