'use client';

import { Button, Checkbox, CheckboxGroup, Input, TextArea, TextField, toast } from '@heroui/react';
import { enregistre, Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
import { Eye, ImageSquare, Trash, Tray } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import { FieldSelect } from '@/components/academy/field-select';
import { PageTitle } from '@/components/account/account-shell';
import { LoadFailure } from '@/components/load-failure';
import { EtiquetteImage } from '@/components/ui/etiquette-image';
import { clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import type { DesignBuildMeta, MyProfile, Rubric } from '@/lib/designbuild/types';
import { PROFILE_STATUS as PROFILE_STATUS_DEFAULT, useDesignBuildMeta } from './shared';
import { useDictionary } from '@/lib/content/use-dictionary';
import { useCities } from '@/lib/content/use-dictionary';

/** Espace professionnel : profil d'annuaire (création, modification, réalisations, envoi en vérification). */
export function ProSpace() {
  const { t: tf } = useDictionary();
  const qc = useQueryClient();
  const meta = useDesignBuildMeta();
  const q = useQuery({ queryKey: ['my-pro-profiles'], queryFn: () => clientFetch<{ items: MyProfile[] }>('/api/pros/me/profiles') });
  const refresh = () => void qc.invalidateQueries({ queryKey: ['my-pro-profiles'] });
  // `key` : le squelette est retiré, pas transformé en page ; sinon le navigateur compte tout le bloc comme déplacé (CLS)
  if (q.isPending || meta.isPending) return <div key="attente" className="h-96 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />;
  if (!q.data) return <LoadFailure error={q.error} onRetry={() => void q.refetch()}>{tf('espace.projets.chargement_impossible_reessayez_dans_un', 'Chargement impossible. Réessayez dans un instant.')}</LoadFailure>;
  if (!meta.data) return <LoadFailure error={meta.error} onRetry={() => void meta.refetch()}>{tf('espace.projets.chargement_impossible_reessayez_dans_un', 'Chargement impossible. Réessayez dans un instant.')}</LoadFailure>;
  const profile = q.data.items[0];
  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        title={tf('espace.projets.espace_professionnel', 'Espace professionnel')}
        subtitle={tf('espace.projets.architectes_designers_et_entreprises_de', 'Architectes, designers et entreprises de travaux : votre profil dans l’annuaire Aménagement et Travaux de Wisal.')}
        action={
          profile && (
            <Link href="/espace/pro/demandes" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand px-4 text-sm font-semibold text-white">
              <Tray size={18} aria-hidden />{' ' + tf('espace.projets.demandes_recues', 'Demandes reçues')}</Link>
          )
        }
      />
      {profile ? <ExistingProfile profile={profile} meta={meta.data} onChange={refresh} /> : <ProfileForm meta={meta.data} onSaved={refresh} />}
    </div>
  );
}

function ExistingProfile({ profile: p, meta, onChange }: { profile: MyProfile; meta: DesignBuildMeta; onChange: () => void }) {
  const { t: tf } = useDictionary();
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const PROFILE_STATUS = dictionary.labels('statut.profil_pro', PROFILE_STATUS_DEFAULT);
  const st = PROFILE_STATUS[p.status]!;
  const submit = useMutation({
    mutationFn: () => clientFetch(`/api/pros/me/profiles/${p.id}/submit`, { method: 'POST' }),
    onSuccess: () => {
      toast.success(tf('espace.projets.profil_envoye_a_l_equipe_wisal_pour', 'Profil envoyé à l’équipe Wisal pour vérification.'));
      onChange();
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const canSubmit = p.status === 'draft' || p.status === 'rejected';
  return (
    <>
      <section className="flex flex-col gap-3 rounded-[var(--radius)] shadow-card bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-brand-ink">{p.organizationName}</h2>
            <span className={`mt-1 inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${st.tone}`}>{st.label}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {p.status === 'published' && (
              <Link href={`/${p.rubrics[0]}/pro/${p.slug}`} target="_blank" className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line px-3 text-sm font-semibold text-ink hover:bg-page">
                <Eye size={16} aria-hidden />{' ' + tf('espace.projets.voir_ma_page', 'Voir ma page')}</Link>
            )}
            {canSubmit && (
              <Button isPending={submit.isPending} onPress={() => submit.mutate()} className="h-10 bg-brand font-semibold text-white">
                {tf('espace.projets.envoyer_en_verification', 'Envoyer en vérification')}</Button>
            )}
          </div>
        </div>
        {p.status === 'rejected' && p.rejectionReason && (
          <p className="rounded-xl border border-danger/30 bg-danger/5 p-3 text-sm text-ink"><strong>{tf('espace.projets.a_corriger', 'À corriger :')}</strong> {p.rejectionReason}</p>
        )}
        {p.status === 'pending' && <p className="rounded-xl bg-brand-soft p-3 text-sm text-brand-ink">{tf('espace.projets.l_equipe_wisal_verifie_votre_profil_vous', 'L’équipe Wisal vérifie votre profil. Vous êtes prévenu par email dès sa mise en ligne.')}</p>}
        {p.status === 'draft' && <p className="text-sm text-subtle">{tf('espace.projets.ajoutez_au_moins_une_photo_de', 'Ajoutez au moins une photo de réalisation, puis envoyez votre profil en vérification.')}</p>}
        {p.status === 'published' && <p className="text-sm text-subtle">{tf('espace.projets.toute_modification_repasse_en', 'Toute modification repasse en vérification avant d’être visible.')}</p>}
      </section>
      <Photos profile={p} onChange={onChange} />
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold text-brand-ink">{tf('espace.projets.informations_du_profil', 'Informations du profil')}</h2>
        <ProfileForm meta={meta} initial={p} onSaved={onChange} />
      </section>
    </>
  );
}

function Photos({ profile: p, onChange }: { profile: MyProfile; onChange: () => void }) {
  const { t: tf } = useDictionary();
  const ref = useRef<HTMLInputElement>(null);
  const add = useMutation({
    mutationFn: (files: File[]) => {
      const form = new FormData();
      for (const f of files) form.append('photos', f);
      // `status` : absent des versions précédentes de l'API (liste des photos seule)
      return clientFetch<{ status?: string }>(`/api/pros/me/profiles/${p.id}/photos`, { form });
    },
    onSuccess: onChange,
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const del = useMutation({
    mutationFn: (photoId: string) => clientFetch(`/api/pros/me/profiles/${p.id}/photos/${photoId}`, { method: 'DELETE' }),
    onSuccess: onChange,
    onError: (e) => toast.danger(errorMessage(e)),
  });
  return (
    <section className="flex flex-col gap-3 rounded-[var(--radius)] shadow-card bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-brand-ink">{tf('espace.projets.realisations', 'Réalisations (')}{p.photos.length}/20)</h2>
        <input
          ref={ref}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-label={tf('espace.projets.ajouter_des_photos_de_realisations', 'Ajouter des photos de réalisations')}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []).slice(0, 10);
            if (files.length) add.mutate(files);
            e.target.value = '';
          }}
        />
        <Button variant="outline" isPending={add.isPending} onPress={() => ref.current?.click()} className="h-10 bg-card">
          <ImageSquare size={18} aria-hidden />{' ' + tf('espace.projets.ajouter_des_photos', 'Ajouter des photos')}</Button>
      </div>
      <p className="text-xs text-subtle-2">{tf('espace.projets.uniquement_vos_propres_realisations_de', 'Uniquement vos propres réalisations de cabinets, sans patient ni donnée personnelle visible.')}</p>
      {add.data?.status === 'pending' && <p role="status" className="rounded-xl bg-brand-soft p-3 text-sm text-brand-ink">{tf('espace.projets.photo_fiche_en_verification', 'Photos ajoutées : votre fiche repart en vérification. Elle revient en ligne après le contrôle de l’équipe Wisal.')}</p>}
      {p.photos.length > 0 && (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {p.photos.map((ph) => (
            <li key={ph.id} className="relative aspect-[4/3] overflow-hidden rounded-xl bg-page">
              <Image src={ph.small} alt="" fill sizes="200px" className="object-cover" />
              <EtiquetteImage origine={ph.origine} />
              <button type="button" onClick={() => del.mutate(ph.id)} aria-label={tf('espace.projets.supprimer_la_photo', 'Supprimer la photo')} className="absolute right-1.5 top-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-danger">
                <Trash size={16} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const num = (v: FormDataEntryValue | undefined) => (v === undefined || String(v).trim() === '' ? null : Math.round(Number(v)));
const txt = (v: FormDataEntryValue | undefined) => (v === undefined || String(v).trim() === '' ? null : String(v).trim());

function ProfileForm({ meta, initial, onSaved }: { meta: DesignBuildMeta; initial?: MyProfile; onSaved: () => void }) {
  const { t: tf } = useDictionary();
  // Villes : liste unique modifiable dans l'admin (Libellés et listes > Villes proposées)
  const CITIES = useCities();
  const [rubrics, setRubrics] = useState<string[]>(initial?.rubrics ?? ['design']);
  const [services, setServices] = useState<string[]>(initial?.services ?? []);
  const [cities, setCities] = useState<string[]>(initial?.cities ?? []);
  const [unit, setUnit] = useState<string | null>(initial?.priceUnit ?? null);
  const save = useMutation({
    mutationFn: (b: Record<string, unknown>) => (initial ? clientFetch(`/api/pros/me/profiles/${initial.id}`, { method: 'PATCH', body: b }) : clientFetch('/api/pros/me/profiles', { body: b })),
    onSuccess: () => {
      toast.success(initial ? tf('espace.projets.profil_enregistre', 'Profil enregistré.') : tf('espace.projets.profil_cree_ajoutez_vos_realisations', 'Profil créé. Ajoutez vos réalisations puis envoyez-le en vérification.'));
      onSaved();
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const errors = useMemo(() => fieldErrors(save.error), [save.error]);
  const offered: [string, string][] = [
    ...(rubrics.includes('design') ? Object.entries(meta.designServices) : []),
    ...(rubrics.includes('build') ? Object.entries(meta.buildTrades) : []),
  ];
  return (
    <Form
      protege={!save.isPending}
      saisie={{ nom: 'fiche-pro', pour: initial?.id ?? 'nouvelle' }}
      enregistreA={enregistre(save)}
      validationErrors={errors}
      className="grid gap-4 rounded-[var(--radius)] shadow-card bg-card p-5 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget));
        const keep = new Set(offered.map(([k]) => k));
        const body: Record<string, unknown> = {
          rubrics: rubrics as Rubric[],
          headline: String(f.headline ?? '').trim(),
          description: String(f.description ?? '').trim(),
          services: services.filter((s) => keep.has(s)),
          cities,
          priceMinMad: num(f.priceMinMad),
          priceMaxMad: num(f.priceMaxMad),
          priceUnit: unit,
          yearsExperience: num(f.yearsExperience),
          dentalProjectsCount: num(f.dentalProjectsCount),
          website: txt(f.website),
        };
        if (!initial) {
          body.organizationName = String(f.organizationName ?? '').trim();
          for (const k of Object.keys(body)) if (body[k] === null) delete body[k];
        }
        save.mutate(body);
      }}
    >
      {!initial && (
        <TextField name="organizationName" isRequired minLength={2} maxLength={160} className="sm:col-span-2">
          <Label>{tf('espace.projets.nom_de_votre_cabinet_ou_entreprise', 'Nom de votre cabinet ou entreprise')}</Label>
          <Input />
          <FieldError />
        </TextField>
      )}
      <CheckboxGroup value={rubrics} onChange={setRubrics} isRequired className="sm:col-span-2">
        <Label>{tf('espace.projets.activite', 'Activité')}</Label>
        <div className="mt-1 flex flex-wrap gap-x-6 gap-y-2">
          {([['design', tf('espace.projets.activite_conception', 'Conception (architecte, designer)')], ['build', tf('espace.projets.activite_travaux', 'Travaux (entreprise, artisan)')]] as const).map(([v, l]) => (
            <Checkbox key={v} value={v}>
              <Checkbox.Content className="text-sm text-ink">
                <Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>
                {l}
              </Checkbox.Content>
            </Checkbox>
          ))}
        </div>
      </CheckboxGroup>
      <TextField name="headline" isRequired minLength={10} maxLength={160} defaultValue={initial?.headline} className="sm:col-span-2">
        <Label>{tf('espace.projets.accroche', 'Accroche')}</Label>
        <Input placeholder={tf('espace.projets.architecte_d_interieur_specialise', 'Architecte d’intérieur spécialisé cabinets dentaires depuis 2012')} />
        <FieldError />
      </TextField>
      <TextField name="description" maxLength={5000} defaultValue={initial?.description} className="sm:col-span-2">
        <Label optional>{tf('espace.projets.presentation', 'Présentation')}</Label>
        <TextArea rows={5} placeholder={tf('espace.projets.votre_approche_vos_references_de', 'Votre approche, vos références de cabinets, votre zone d’intervention…')} />
        <FieldError />
      </TextField>
      {offered.length > 0 && (
        <CheckboxGroup value={services} onChange={setServices} className="sm:col-span-2">
          <Label>{tf('espace.projets.prestations_et_corps_de_metier', 'Prestations et corps de métier')}</Label>
          <div className="mt-1 grid gap-2 sm:grid-cols-2">
            {offered.map(([v, l]) => (
              <Checkbox key={v} value={v}>
                <Checkbox.Content className="text-sm text-ink">
                  <Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>
                  {l}
                </Checkbox.Content>
              </Checkbox>
            ))}
          </div>
        </CheckboxGroup>
      )}
      <CheckboxGroup value={cities} onChange={setCities} isRequired className="sm:col-span-2">
        <Label>{tf('espace.projets.villes_desservies', 'Villes desservies')}</Label>
        <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CITIES.map((c) => (
            <Checkbox key={c} value={c}>
              <Checkbox.Content className="text-sm text-ink">
                <Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>
                {c}
              </Checkbox.Content>
            </Checkbox>
          ))}
        </div>
      </CheckboxGroup>
      <TextField name="priceMinMad" type="number" defaultValue={initial?.priceMinMad?.toString()}>
        <Label optional>{tf('espace.projets.tarif_indicatif_minimum_mad', 'Tarif indicatif minimum (MAD)')}</Label>
        <Input inputMode="numeric" min={0} />
        <FieldError />
      </TextField>
      <TextField name="priceMaxMad" type="number" defaultValue={initial?.priceMaxMad?.toString()}>
        <Label optional>{tf('espace.projets.tarif_indicatif_maximum_mad', 'Tarif indicatif maximum (MAD)')}</Label>
        <Input inputMode="numeric" min={0} />
        <FieldError />
      </TextField>
      <FieldSelect name="priceUnit" label={tf('espace.projets.unite_du_tarif', 'Unité du tarif')} value={unit} onChange={setUnit} options={Object.entries(meta.priceUnits)} isRequired={false} placeholder={tf('espace.projets.aucune', 'Aucune')} />
      <TextField name="yearsExperience" type="number" defaultValue={initial?.yearsExperience?.toString()}>
        <Label optional>{tf('espace.projets.annees_d_experience', 'Années d’expérience')}</Label>
        <Input inputMode="numeric" min={0} />
        <FieldError />
      </TextField>
      <TextField name="dentalProjectsCount" type="number" defaultValue={initial?.dentalProjectsCount?.toString()}>
        <Label optional>{tf('espace.projets.cabinets_dentaires_realises', 'Cabinets dentaires réalisés')}</Label>
        <Input inputMode="numeric" min={0} />
        <FieldError />
      </TextField>
      <TextField name="website" type="url" defaultValue={initial?.website ?? undefined}>
        <Label>{tf('espace.projets.site_web_facultatif', 'Site web (facultatif)')}</Label>
        <Input placeholder={tf('espace.projets.https', 'https://')} />
        <FieldError />
      </TextField>
      <div className="sm:col-span-2">
        <Button type="submit" isPending={save.isPending} className="h-11 bg-brand font-semibold text-white">{initial ? tf('espace.projets.enregistrer', 'Enregistrer') : tf('espace.projets.creer_mon_profil', 'Créer mon profil')}</Button>
      </div>
    </Form>
  );
}
