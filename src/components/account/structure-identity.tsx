'use client';

import { Button, Input, TextField, toast } from '@heroui/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { FieldSelect } from '@/components/academy/field-select';
import { FieldError } from '@/components/forms/field-error';
import { enregistre, Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { useCities, useDictionary } from '@/lib/content/use-dictionary';
import { identityChange } from '@/lib/identity';
import type { Me } from '@/lib/session';
import { useChanges } from '@/lib/use-changes';
import { IdentityWarning } from './identity-warning';

type Org = NonNullable<Me['organizations']>[number];
type Change = { name?: string; city?: string };

/** Nom et ville de la structure, pour son propriétaire et ses administrateurs. Identité vérifiée : prévenus avant d'enregistrer. */
export function StructureIdentity({ org, me }: { org: Org; me: Me }) {
  const { t: tf } = useDictionary();
  const CITIES = useCities();
  const qc = useQueryClient();
  const fiche = useChanges({ name: org.name, city: org.city ?? '' });
  /** Changement qui attend l'accord de la personne. */
  const [pending, setPending] = useState<Change | null>(null);
  const save = useMutation({
    mutationFn: (change: Change) => clientFetch(`/api/account/organizations/${org.id}`, { method: 'PATCH', body: change }),
    onSuccess: (_r, sent) => {
      qc.setQueryData<Me | null>(['me'], (now) => now && { ...now, organizations: (now.organizations ?? []).map((o) => (o.id === org.id ? { ...o, ...sent } : o)) });
      fiche.saved(sent);
      toast.success(tf('espace.equipe.structure_enregistree', 'Structure enregistrée.'));
      void qc.invalidateQueries({ queryKey: ['me'] });
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const errors = useMemo(() => fieldErrors(save.error), [save.error]);
  const lost = pending && identityChange(org, pending);

  return (
    <section className="rounded-[var(--radius)] bg-card p-5 shadow-card" aria-labelledby="structure">
      <h2 id="structure" className="mb-3 text-lg font-bold text-brand-ink">{tf('espace.equipe.nom_et_ville', 'Nom et ville')}</h2>
      {org.verificationStatus === 'pending' && <p className="mb-3 text-sm text-subtle">{tf('espace.equipe.verification_en_cours', 'Votre structure est en cours de vérification par l’équipe Wisal.')}</p>}
      <Form
        saisie={{ nom: 'structure', pour: org.id }}
        enregistreA={enregistre(save)}
        validationErrors={errors}
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (save.isPending) return;
          const change: Change = fiche.changes();
          if (!Object.keys(change).length) return;
          const { structure, practice } = identityChange(org, change);
          // Pour un autre propriétaire, le site ne sait pas s'il est vérifié : dit seulement avec le reste
          if (structure || (practice && org.role === 'owner' && me.professionalVerification === 'approved')) setPending(change);
          else save.mutate(change);
        }}
      >
        <TextField name="name" value={fiche.values.name} onChange={(v) => fiche.set('name', v)} isRequired minLength={2} maxLength={160}>
          <Label>{tf('espace.equipe.nom_structure', 'Nom de la structure')}</Label>
          <Input />
          <FieldError />
        </TextField>
        <FieldSelect name="city" label={tf('espace.equipe.ville', 'Ville')} value={fiche.values.city || null} onChange={(v) => fiche.set('city', v ?? fiche.values.city)} isRequired={false} options={[...new Set([...(org.city ? [org.city] : []), ...CITIES])].map((c) => [c, c])} />
        <Button type="submit" isPending={save.isPending} className="h-11 justify-self-start bg-brand font-semibold text-white sm:col-span-2">{tf('espace.equipe.enregistrer', 'Enregistrer')}</Button>
      </Form>
      {pending && lost && (
        <IdentityWarning
          title={tf('espace.equipe.identite_question', 'Changer une identité vérifiée ?')}
          onCancel={() => setPending(null)}
          onConfirm={() => {
            save.mutate(pending);
            setPending(null);
          }}
        >
          {lost.structure && <p>{tf('espace.equipe.identite_texte', 'L’équipe Wisal a vérifié cette structure sous son identité actuelle. Si vous enregistrez, son badge est retiré jusqu’à la décision de l’équipe Wisal, et ses nouvelles annonces sont de nouveau relues avant d’être publiées. Ce qui est déjà en ligne y reste, sans badge.')}</p>}
          {lost.structure && org.type === 'lab' && <p>{tf('espace.equipe.identite_laboratoire', 'Pendant ce temps, votre laboratoire ne reçoit plus de nouveau bon de travail.')}</p>}
          {lost.practice && <p>{tf('espace.equipe.identite_praticien', 'La ville d’exercice compte aussi pour un praticien vérifié : la vérification personnelle du propriétaire du cabinet peut être à refaire.')}</p>}
        </IdentityWarning>
      )}
    </section>
  );
}
