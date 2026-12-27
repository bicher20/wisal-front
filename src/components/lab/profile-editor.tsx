'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, Description, Input, Switch, TextArea, TextField, toast } from '@heroui/react';
import { enregistre, ErreurChamp, Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
import { Trash, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { EmptyState } from '@/components/account/account-shell';
import { LoadFailure } from '@/components/load-failure';
import { EtiquetteImage } from '@/components/ui/etiquette-image';
import type { Origine } from '@/lib/media/origine';
import { ApiError, clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { useLabMeta, useMyLabs } from '@/lib/lab/hooks';
import type { LabMeta } from '@/lib/lab/types';

type Profile = {
  slug: string;
  description: string;
  workTypes: string[];
  materials: string[];
  citiesServed: string[];
  turnaroundDays: number | null;
  acceptsDigital: boolean;
  phone: string | null;
  website: string | null;
  published: boolean;
};
type ProfileResponse = {
  organization: { id: string; name: string; city: string | null; verificationStatus: 'pending' | 'approved' | 'rejected'; rejectionReason: string | null };
  profile: Profile | null;
  photos: { id: string; large: string; small: string; origine?: Origine }[];
};

export function ProfileEditorPage() {
  const { t: tf } = useDictionary();
  const labs = useMyLabs();
  const meta = useLabMeta();
  const [orgId, setOrgId] = useState<string | null>(null);
  if (labs.isPending || meta.isPending) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />;
  const failure = [labs, meta].find((x) => !x.data && x.error);
  if (failure) return <LoadFailure error={failure.error} onRetry={() => void failure.refetch()}>{errorMessage(failure.error)}</LoadFailure>;
  const items = labs.data?.items ?? [];
  if (items.length === 0 || !meta.data) {
    return (
      <EmptyState
        title={tf('espace.labo.aucun_laboratoire_rattache_a_votre', 'Aucun laboratoire rattaché à votre compte')}
        text={tf('espace.labo.la_fiche_laboratoire_est_creee_avec_un', 'La fiche laboratoire est créée avec un compte « Laboratoire de prothèse ». Inscrivez votre laboratoire gratuitement : l’équipe Wisal le vérifie, puis les praticiens peuvent vous envoyer leurs bons de travail.')}
        action={<Link href="/inscription" className="rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white">{tf('espace.labo.inscrire_mon_laboratoire', 'Inscrire mon laboratoire')}</Link>}
      />
    );
  }
  const current = orgId ?? items[0]!.id;
  return (
    <>
      {items.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {items.map((l) => (
            <button key={l.id} type="button" aria-pressed={l.id === current} onClick={() => setOrgId(l.id)} className={`h-10 rounded-full border px-4 text-sm font-medium ${l.id === current ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line bg-card text-subtle'}`}>
              {l.name}
            </button>
          ))}
        </div>
      )}
      <Editor key={current} orgId={current} meta={meta.data} />
    </>
  );
}

function Chips({ label, options, value, onChange, hint }: { label: string; options: [string, string][]; value: string[]; onChange: (v: string[]) => void; hint?: string }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-medium text-ink">{label}</legend>
      {hint && <p className="text-xs text-subtle">{hint}</p>}
      <div className="flex flex-wrap gap-1.5">
        {options.map(([k, l]) => {
          const on = value.includes(k);
          return (
            <button key={k} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== k) : [...value, k])} className={`min-h-9 rounded-full border px-3 py-1 text-sm transition-colors ${on ? 'border-brand bg-brand-soft font-semibold text-brand-ink' : 'border-line bg-card text-subtle hover:text-ink'}`}>
              {l}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function Editor({ orgId, meta }: { orgId: string; meta: LabMeta }) {
  const qc = useQueryClient();
  // Laboratoire tout juste créé : ses droits sont écrits par l'API en arrière-plan (quelques secondes) ; un refus 403
  // est donc retenté quelques fois avant d'afficher « Accès refusé » (constaté sur une machine chargée, e2e-lab).
  const q = useQuery({
    queryKey: ['lab-profile', orgId],
    queryFn: () => clientFetch<ProfileResponse>(`/api/lab/my-labs/${orgId}/profile`),
    retry: (n, e) => (e instanceof ApiError && e.status === 403 ? n < 5 : n < 1 && !(e instanceof ApiError && e.status < 500)),
    retryDelay: 1500,
  });
  if (q.isPending) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />;
  if (!q.data) return <LoadFailure error={q.error} onRetry={() => void q.refetch()}>{errorMessage(q.error)}</LoadFailure>;
  return <EditorForm orgId={orgId} meta={meta} data={q.data} onSaved={() => void qc.invalidateQueries({ queryKey: ['lab-profile', orgId] })} />;
}

function EditorForm({ orgId, meta, data, onSaved }: { orgId: string; meta: LabMeta; data: ProfileResponse; onSaved: () => void }) {
  const { t: tf } = useDictionary();
  const p = data.profile;
  const [workTypes, setWorkTypes] = useState<string[]>(p?.workTypes ?? []);
  const [materials, setMaterials] = useState<string[]>(p?.materials ?? []);
  const [cities, setCities] = useState<string[]>(p?.citiesServed ?? []);
  const [digital, setDigital] = useState(p?.acceptsDigital ?? true);
  const [published, setPublished] = useState(p?.published ?? false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const photoInput = useRef<HTMLInputElement>(null);
  const org = data.organization;

  const save = useMutation({
    mutationFn: (body: object) => clientFetch(`/api/lab/my-labs/${orgId}/profile`, { method: 'PUT', body }),
    onSuccess: () => {
      setErrors({});
      toast.success(tf('espace.labo.fiche_enregistree', 'Fiche enregistrée.'));
      onSaved();
    },
    onError: (e) => {
      setErrors(fieldErrors(e));
      toast.danger(errorMessage(e));
    },
  });
  const addPhoto = useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append('photo', file);
      return clientFetch(`/api/lab/my-labs/${orgId}/photos`, { form });
    },
    onSuccess: () => onSaved(),
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const delPhoto = useMutation({
    mutationFn: (id: string) => clientFetch(`/api/lab/my-labs/${orgId}/photos/${id}`, { method: 'DELETE' }),
    onSuccess: () => onSaved(),
    onError: (e) => toast.danger(errorMessage(e)),
  });

  return (
    <div className="flex flex-col gap-5">
      <div className={`rounded-xl p-3 text-sm ${org.verificationStatus === 'approved' ? 'bg-ok-soft text-ok' : org.verificationStatus === 'rejected' ? 'bg-page text-danger' : 'bg-brand-soft text-brand-ink'}`}>
        <strong>{org.name}</strong> ·{' '}
        {org.verificationStatus === 'approved'
          ? tf('espace.labo.laboratoire_verifie_les_praticiens', 'Laboratoire vérifié : les praticiens peuvent vous envoyer des bons de travail.')
          : org.verificationStatus === 'rejected'
            ? tf('espace.labo.verification_refuseev_ecrivez_a_l_equipe', 'Vérification refusée{motif}. Écrivez à l’équipe Wisal depuis vos messages.', { motif: org.rejectionReason ? ` : ${org.rejectionReason}` : '' })
            : tf('espace.labo.verification_en_cours_par_l_equipe_wisal', 'Vérification en cours par l’équipe Wisal. Votre fiche peut déjà être publiée ; les bons de travail seront possibles après validation.')}
        {p?.published && (
          <>
            {' '}
            <Link href={`/lab/${p.slug}`} className="font-semibold underline">{tf('espace.labo.voir_ma_fiche_publique', 'Voir ma fiche publique')}</Link>
          </>
        )}
      </div>
      <Form
        protege={!save.isPending}
      saisie={{ nom: 'fiche-labo', pour: orgId }}
        enregistreA={enregistre(save)}
        validationErrors={errors}
        className="flex flex-col gap-5 rounded-[var(--radius)] shadow-card bg-card p-5"
        onSubmit={(e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
          save.mutate({
            description: f.description ?? '',
            workTypes,
            materials,
            citiesServed: cities,
            turnaroundDays: f.turnaroundDays ? Number(f.turnaroundDays) : null,
            acceptsDigital: digital,
            phone: f.phone?.trim() || null,
            website: f.website?.trim() || null,
            published,
          });
        }}
      >
        <TextField name="description" defaultValue={p?.description ?? ''} maxLength={4000}>
          <Label>{tf('espace.labo.presentation', 'Présentation')}</Label>
          <TextArea rows={5} placeholder={tf('espace.labo.votre_laboratoire_votre_equipe_vos', 'Votre laboratoire, votre équipe, vos équipements (CFAO, imprimantes, usineuses), vos spécialités…')} />
          <Description>{tf('espace.labo.30_caracteres_minimum_pour_publier_la', '30 caractères minimum pour publier la fiche.')}</Description>
          <FieldError />
        </TextField>
        {Object.entries(meta.workCategories).map(([cat, label]) => (
          <Chips
            key={cat}
            label={label}
            options={Object.entries(meta.workTypes)
              .filter(([, w]) => w.category === cat)
              .map(([k, w]) => [k, w.label])}
            value={workTypes}
            onChange={setWorkTypes}
          />
        ))}
        <ErreurChamp>{errors.workTypes}</ErreurChamp>
        <Chips label={tf('espace.labo.materiaux_travailles', 'Matériaux travaillés')} options={Object.entries(meta.materials).filter(([k]) => k !== 'autre')} value={materials} onChange={setMaterials} />
        <Chips label={tf('espace.labo.villes_desservies', 'Villes desservies')} hint={tf('espace.labo.villes_ou_vous_recuperez_et_livrez_les', 'Villes où vous récupérez et livrez les travaux.')} options={meta.cities.map((c) => [c, c])} value={cities} onChange={setCities} />
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField name="turnaroundDays" type="number" defaultValue={p?.turnaroundDays ? String(p.turnaroundDays) : ''}>
            <Label>{tf('espace.labo.delai_habituel_jours', 'Délai habituel (jours)')}</Label>
            <Input min={1} max={60} />
            <FieldError />
          </TextField>
          <TextField name="phone" type="tel" defaultValue={p?.phone ?? ''}>
            <Label>{tf('espace.labo.telephone_du_laboratoire', 'Téléphone du laboratoire')}</Label>
            <Input />
            <Description>{tf('espace.labo.affiche_apres_verification', 'Affiché après vérification.')}</Description>
            <FieldError />
          </TextField>
          <TextField name="website" type="url" defaultValue={p?.website ?? ''}>
            <Label>{tf('espace.labo.site_web', 'Site web')}</Label>
            <Input placeholder={tf('espace.labo.https', 'https://')} />
            <FieldError />
          </TextField>
        </div>
        <Switch isSelected={digital} onChange={setDigital}>
          <Switch.Content className="text-sm text-ink">
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
            {tf('espace.labo.j_accepte_les_empreintes_numeriques_stl', 'J’accepte les empreintes numériques (STL, PLY)')}</Switch.Content>
        </Switch>
        <Switch isSelected={published} onChange={setPublished}>
          <Switch.Content className="text-sm text-ink">
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
            {tf('espace.labo.publier_ma_fiche_dans_l_annuaire_des', 'Publier ma fiche dans l’annuaire des laboratoires')}</Switch.Content>
        </Switch>
        <Button type="submit" isPending={save.isPending} className="self-start bg-brand font-semibold text-white">
          {tf('espace.labo.enregistrer_la_fiche', 'Enregistrer la fiche')}</Button>
      </Form>

      <section className="rounded-[var(--radius)] shadow-card bg-card p-5" aria-labelledby="photos">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="photos" className="text-lg font-bold text-brand-ink">{tf('espace.labo.photos', 'Photos')}</h2>
          <Button variant="outline" size="sm" isPending={addPhoto.isPending} onPress={() => photoInput.current?.click()} isDisabled={!p}>
            <UploadSimple size={16} aria-hidden />{' ' + tf('espace.labo.ajouter_une_photo', 'Ajouter une photo')}</Button>
          <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={tf('espace.labo.ajouter_une_photo', 'Ajouter une photo')} onChange={(e) => e.target.files?.[0] && addPhoto.mutate(e.target.files[0])} />
        </div>
        {!p && <p className="mt-2 text-sm text-subtle">{tf('espace.labo.enregistrez_d_abord_la_fiche', 'Enregistrez d’abord la fiche.')}</p>}
        <p className="mt-1 text-xs text-subtle">{tf('espace.labo.locaux_equipements_realisations_sans', 'Locaux, équipements, réalisations (sans patient reconnaissable). 8 photos maximum, 400 × 300 pixels minimum.')}</p>
        {data.photos.length > 0 && (
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {data.photos.map((ph) => (
              <li key={ph.id} className="relative aspect-[4/3] overflow-hidden rounded-xl bg-page">
                <Image src={ph.small} alt="" fill sizes="200px" className="object-cover" />
                <EtiquetteImage origine={ph.origine} />
                <button type="button" aria-label={tf('espace.labo.supprimer_la_photo', 'Supprimer la photo')} onClick={() => delPhoto.mutate(ph.id)} className="absolute right-1 top-1 flex size-9 items-center justify-center rounded-lg bg-card/90 text-ink hover:bg-card">
                  <Trash size={18} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
