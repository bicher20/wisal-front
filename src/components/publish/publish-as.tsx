'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { IN_MY_NAME, type publishingOrgs } from '@/lib/publish/publish-as';
import { Segmented } from './fields';

/** « Au nom de qui publiez-vous ? » : en son nom ou pour une structure, avec la conséquence d'un départ. Rien sans structure. */
export function PublishAs({ orgs, value, onChange, error }: { orgs: ReturnType<typeof publishingOrgs>; value: string; onChange: (v: string) => void; error?: string | undefined }) {
  const { t: tf } = useDictionary();
  if (!orgs.length) return null;
  const org = orgs.find((o) => o.id === value);
  return (
    <div className="flex flex-col gap-2">
      <Segmented label={tf('form.publication.au_nom_de_qui', 'Au nom de qui publiez-vous ?')} value={value} onChange={onChange} options={[[IN_MY_NAME, tf('form.publication.en_mon_nom', 'En mon nom')], ...orgs.map((o) => [o.id, o.name] as [string, string])]} error={error} />
      <p className="text-sm text-subtle" aria-live="polite">
        {org
          ? tf('form.publication.consequence_structure', 'Annonce de {structure} : si vous quittez {structure}, l’annonce y reste.', { structure: org.name })
          : value === IN_MY_NAME
            ? tf('form.publication.consequence_moi', 'Annonce à votre nom : elle reste à vous si vous quittez une structure.')
            : tf('form.publication.consequence_generale', 'Si vous quittez une structure, une annonce publiée en son nom y reste.')}
      </p>
    </div>
  );
}
