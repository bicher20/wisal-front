'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, Description, Input, TextArea, TextField, toast } from '@heroui/react';
import { enregistre, Form, GroupeGarde } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError, clientFetch } from '@/lib/api';
import { TagPicker } from '@/components/tags/tag-picker';
import type { TagChip } from '@/lib/tags/types';
import { errorMessage, fieldErrors } from '@/lib/auth';
import type { CareerMeta, JobDetail, JobDetails } from '@/lib/career/types';
import { PublishAs } from '@/components/publish/publish-as';
import { defaultPublishAs, isValidChoice, publishAsBody, publishingOrgs } from '@/lib/publish/publish-as';
import { useMe } from '@/lib/session';
import { RattacherProjet } from '@/components/cabinet/rattacher-projet';
import { useRattachement } from '@/lib/cabinet/rattachement';
import { ChipChoice, FormSelect, Toggle } from './form-bits';
import { useCities } from '@/lib/content/use-dictionary';
import { villeConnue } from '@/lib/projet/prefill';

type Draft = {
  title: string;
  transaction: string;
  category: string;
  city: string;
  district: string;
  description: string;
  price: string;
  details: Required<Pick<JobDetails, 'experienceLevel' | 'schedule' | 'salaryPeriod' | 'salaryVisible' | 'specialties' | 'languages' | 'benefits' | 'positions' | 'urgent'>> & {
    salaryMax: string;
    startDate: string;
    endDate: string;
    daysPerWeek: string;
  };
};

function fromJob(j?: JobDetail): Draft {
  const d = j?.details;
  return {
    title: j?.title ?? '',
    transaction: j?.transaction ?? '',
    category: j?.category ?? '',
    city: j?.city ?? '',
    district: j?.district ?? '',
    description: j?.description ?? '',
    price: j?.price != null ? String(j.price) : '',
    details: {
      experienceLevel: d?.experienceLevel ?? '',
      schedule: d?.schedule ?? 'full_time',
      salaryPeriod: d?.salaryPeriod ?? 'month',
      salaryVisible: d?.salaryVisible ?? true,
      specialties: d?.specialties ?? [],
      languages: d?.languages ?? [],
      benefits: d?.benefits ?? [],
      positions: d?.positions ?? 1,
      urgent: d?.urgent ?? false,
      salaryMax: d?.salaryMax != null ? String(d.salaryMax) : '',
      startDate: d?.startDate ?? '',
      endDate: d?.endDate ?? '',
      daysPerWeek: d?.daysPerWeek != null ? String(d.daysPerWeek) : '',
    },
  };
}

const num = (s: string) => (s.trim() === '' ? undefined : Number(s.replace(/[^\d]/g, '')));

/** Formulaire d'offre (création et modification), sur une page, sections comme Welcome to the Jungle. */
export function JobForm({ meta, job, prefill }: { meta: CareerMeta; job?: JobDetail; prefill?: { ville?: string } }) {
  const { t: tf } = useDictionary();
  // Villes : liste unique modifiable dans l'admin (Libellés et listes > Villes proposées)
  const CITIES = useCities();
  const router = useRouter();
  const qc = useQueryClient();
  // Nouvelle offre depuis une fiche d'annonce (bloc « Étapes suivantes ») : ville reprise si elle est dans la liste, modifiable
  const [d, setD] = useState<Draft>(() => (job ? fromJob(job) : { ...fromJob(), city: villeConnue(prefill?.ville, CITIES) ?? '' }));
  // Nouvelle offre rattachée au projet de cabinet : sa ville est proposée tant qu'aucune n'est choisie
  const lien = useRattachement();
  const villeProjet = job ? null : villeConnue(lien.projet?.city ?? undefined, CITIES);
  const ville = d.city || villeProjet || '';
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Au nom de qui publier : à la création seulement
  const { data: me, refetch: rereadMe } = useMe();
  const orgs = job ? [] : publishingOrgs(me);
  const [chosen, setChosen] = useState('');
  // Structure refusée par l'API : plus aucun choix fait d'avance, la personne répond de nouveau
  const [askAgain, setAskAgain] = useState(false);
  const publishAs = isValidChoice(orgs, chosen) ? chosen : chosen || askAgain ? '' : defaultPublishAs(orgs);
  const [asError, setAsError] = useState(0);
  const send = (submit: boolean) => {
    if (!job && !me) {
      // Compte pas encore lu : on ne sait pas au nom de qui publier, rien n'est créé
      toast.danger(tf('site.commun.erreur_generique', 'Une erreur est survenue. Réessayez.'));
      return void rereadMe();
    }
    if (orgs.length && !publishAs) return setAsError((n) => n + 1);
    save.mutate(submit);
  };
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  // Compétences demandées : vocabulaire commun (rapprochement avec les profils candidats)
  const [skills, setSkills] = useState<TagChip[]>(() => (job?.tags ?? []).filter((t) => t.facet === 'skill'));
  const setDet = <K extends keyof Draft['details']>(k: K, v: Draft['details'][K]) => setD((x) => ({ ...x, details: { ...x.details, [k]: v } }));
  const dentistJob = ['dentist', 'orthodontist', 'oral_surgeon', 'pediatric_dentist'].includes(d.category);
  const datesUseful = ['replacement', 'cdd', 'internship'].includes(d.transaction);

  const payload = () => ({
    title: d.title.trim(),
    transaction: d.transaction,
    category: d.category,
    city: ville,
    ...(d.district.trim() ? { district: d.district.trim() } : {}),
    description: d.description.trim(),
    ...(num(d.price) !== undefined ? { price: num(d.price) } : {}),
    tags: skills.map((t) => t.slug),
    details: {
      experienceLevel: d.details.experienceLevel,
      schedule: d.details.schedule,
      salaryPeriod: d.details.salaryPeriod,
      salaryVisible: d.details.salaryVisible,
      specialties: dentistJob ? d.details.specialties : [],
      languages: d.details.languages,
      benefits: d.details.benefits,
      positions: d.details.positions,
      urgent: d.details.urgent,
      ...(num(d.details.salaryMax) !== undefined ? { salaryMax: num(d.details.salaryMax) } : {}),
      ...(datesUseful && d.details.startDate ? { startDate: d.details.startDate } : {}),
      ...(datesUseful && d.details.endDate ? { endDate: d.details.endDate } : {}),
      ...(num(d.details.daysPerWeek) !== undefined ? { daysPerWeek: num(d.details.daysPerWeek) } : {}),
    },
  });

  const save = useMutation({
    mutationFn: async (submit: boolean) => {
      let id = job?.id;
      if (id) await clientFetch(`/api/career/my-jobs/${id}`, { method: 'PATCH', body: payload() });
      else id = (await clientFetch<{ id: string }>('/api/career/my-jobs', { body: { ...payload(), ...publishAsBody(orgs, publishAs) } })).id;
      // L'offre existe déjà : un rattachement refusé n'empêche rien, il se refait depuis le projet
      if (!job && lien.id) await clientFetch(`/api/cabinet-projects/${lien.id}/items`, { body: { kind: 'job_offer', refId: id } }).then(lien.envoye, () => toast.warning(tf('projet.offre.non_rattachee', 'L’offre est enregistrée, mais n’a pas pu être rattachée à votre projet.')));
      if (submit) return { id, ...(await clientFetch<{ status: string }>(`/api/career/my-jobs/${id}/submit`, { method: 'POST' })) };
      return { id, status: 'draft' };
    },
    onSuccess: (r) => {
      setErrors({});
      void qc.invalidateQueries({ queryKey: ['career-my-jobs'] });
      toast.success(r.status === 'published' ? tf('espace.emploi.offre_publiee', 'Offre publiée') : r.status === 'pending_review' ? tf('espace.emploi.offre_envoyee_en_verification', 'Offre envoyée en vérification : publication sous 24 h ouvrées') : tf('espace.emploi.brouillon_enregistre', 'Brouillon enregistré'));
      router.push(`/espace/career/offres/${r.id}`);
    },
    onError: (e) => {
      if (!job && e instanceof ApiError && e.status === 403) {
        setChosen('');
        setAskAgain(true);
        void rereadMe();
      }
      // Erreur sur un champ précis de « details » (salaryMax…) : sous ce champ ; « details » seul : sous le niveau d'expérience
      const fe = fieldErrors(e);
      const precise = Object.keys(fe).some((k) => k.startsWith('details.'));
      setErrors(Object.fromEntries(Object.entries(fe).filter(([k]) => !(precise && k === 'details')).map(([k, v]) => [k === 'details' ? 'experienceLevel' : k, v])));
      toast.danger(errorMessage(e));
    },
  });
  const canSubmitForReview = !job || ['draft', 'rejected'].includes(job.status ?? 'draft');

  return (
    <Form
      protege={!save.isPending}
      saisie={{ nom: 'offre', pour: job?.id ?? 'nouvelle' }}
      enregistreA={enregistre(save)}
      validationErrors={errors}
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        send(canSubmitForReview);
      }}
    >
      <section className="rounded-[var(--radius)] shadow-card bg-card p-5">
        <h2 className="mb-4 text-lg font-bold text-brand-ink">{tf('espace.emploi.le_poste', 'Le poste')}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="empty:hidden sm:col-span-2">
            <PublishAs orgs={orgs} value={publishAs} attempt={asError} onChange={(v) => { setChosen(v); setAsError(0); }} error={asError ? tf('form.publication.choisissez_au_nom_de_qui', 'Choisissez au nom de qui publier.') : undefined} />
          </div>
          {!job && <RattacherProjet className="sm:col-span-2" lien={lien} repris={[!d.city && !!villeProjet && tf('projet.repris.ville', 'ville')]} />}
          <TextField value={d.title} onChange={(v) => set('title', v)} name="title" isRequired minLength={10} maxLength={120} className="sm:col-span-2">
            <Label>{tf('espace.emploi.intitule', 'Intitulé')}</Label>
            <Input placeholder={tf('espace.emploi.ex_assistante_dentaire_confirmee_maarif', 'Ex. : Assistante dentaire confirmée — Maârif')} />
            <FieldError />
          </TextField>
          <FormSelect name="category" label={tf('espace.emploi.metier', 'Métier')} value={d.category || null} onChange={(v) => set('category', v)} options={Object.entries(meta.professions)} isRequired />
          <FormSelect name="transaction" label={tf('espace.emploi.type_de_contrat', 'Type de contrat')} value={d.transaction || null} onChange={(v) => set('transaction', v)} options={Object.entries(meta.contractTypes)} isRequired />
          <FormSelect name="experienceLevel" label={tf('espace.emploi.experience_demandee', 'Expérience demandée')} value={d.details.experienceLevel || null} onChange={(v) => setDet('experienceLevel', v)} options={Object.entries(meta.experienceLevels)} isRequired />
          <FormSelect name="schedule" label={tf('espace.emploi.temps_de_travail', 'Temps de travail')} value={d.details.schedule} onChange={(v) => setDet('schedule', v)} options={Object.entries(meta.schedules)} isRequired />
          <FormSelect name="city" label={tf('espace.emploi.ville', 'Ville')} value={ville || null} onChange={(v) => set('city', v)} options={CITIES.map((c) => [c, c])} isRequired />
          <TextField value={d.district} onChange={(v) => set('district', v)} name="district" maxLength={80}>
            <Label>{tf('espace.emploi.quartier_facultatif', 'Quartier (facultatif)')}</Label>
            <Input placeholder={tf('espace.emploi.ex_maarif', 'Ex. : Maârif')} />
            <FieldError />
          </TextField>
          {datesUseful && (
            <>
              <TextField name="startDate" value={d.details.startDate} onChange={(v) => setDet('startDate', v)} type="date">
                <Label>{tf('espace.emploi.debut', 'Début')}</Label>
                <Input />
                <FieldError />
              </TextField>
              <TextField name="endDate" value={d.details.endDate} onChange={(v) => setDet('endDate', v)} type="date">
                <Label>{tf('espace.emploi.fin', 'Fin')}</Label>
                <Input />
                <FieldError />
              </TextField>
            </>
          )}
          <TextField value={d.description} onChange={(v) => set('description', v)} name="description" isRequired minLength={80} maxLength={8000} className="sm:col-span-2">
            <Label>{tf('espace.emploi.description', 'Description')}</Label>
            <TextArea rows={8} placeholder={tf('espace.emploi.missions_profil_recherche_presentation', 'Missions, profil recherché, présentation du cabinet, horaires…')} />
            <Description>{tf('espace.emploi.80_caracteres_minimum_les_offres_claires', '80 caractères minimum. Les offres claires reçoivent plus de candidatures.')}</Description>
            <FieldError />
          </TextField>
        </div>
      </section>

      <section className="rounded-[var(--radius)] shadow-card bg-card p-5">
        <h2 className="mb-4 text-lg font-bold text-brand-ink">{tf('espace.emploi.remuneration', 'Rémunération')}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormSelect name="salaryPeriod" label={tf('espace.emploi.unite', 'Unité')} value={d.details.salaryPeriod} onChange={(v) => setDet('salaryPeriod', v)} options={Object.entries(meta.salaryPeriods)} />
          <TextField value={d.price} onChange={(v) => set('price', v)} name="price" inputMode="numeric">
            <Label optional>{d.details.salaryPeriod === 'percent' ? tf('espace.emploi.pourcentage', 'Pourcentage') : tf('espace.emploi.minimum_mad', 'Minimum (MAD)')}</Label>
            <Input />
            <FieldError />
          </TextField>
          {d.details.salaryPeriod !== 'percent' && (
            <TextField value={d.details.salaryMax} onChange={(v) => setDet('salaryMax', v)} name="salaryMax" inputMode="numeric">
              <Label>{tf('espace.emploi.maximum_mad_facultatif', 'Maximum (MAD, facultatif)')}</Label>
              <Input />
              <FieldError />
            </TextField>
          )}
        </div>
        <div className="mt-4">
          <Toggle isSelected={d.details.salaryVisible} onChange={(v) => setDet('salaryVisible', v)}>{tf('espace.emploi.afficher_la_remuneration_sur_l_offre', 'Afficher la rémunération sur l’offre (recommandé : plus de candidatures)')}</Toggle>
        </div>
      </section>

      <section className="rounded-[var(--radius)] shadow-card bg-card p-5">
        <h2 className="mb-4 text-lg font-bold text-brand-ink">{tf('espace.emploi.precisions', 'Précisions')}</h2>
        <div className="grid gap-5">
          {dentistJob && <ChipChoice label={tf('espace.emploi.activites_du_cabinet', 'Activités du cabinet')} options={Object.entries(meta.specialties)} value={d.details.specialties} onChange={(v) => setDet('specialties', v)} />}
          <GroupeGarde nom={tf('espace.emploi.competences_recherchees', 'Compétences recherchées')} value={skills} onChange={setSkills}>
            <TagPicker label={tf('espace.emploi.competences_recherchees', 'Compétences recherchées')} description={tf('espace.emploi.choisies_dans_la_liste_commune_votre', 'Choisies dans la liste commune : votre offre est proposée en priorité aux candidats qui les ont.')} facets={['skill']} value={skills} onChange={setSkills} />
          </GroupeGarde>
          <ChipChoice label={tf('espace.emploi.langues_utiles', 'Langues utiles')} options={Object.entries(meta.languages)} value={d.details.languages} onChange={(v) => setDet('languages', v)} />
          <ChipChoice label={tf('espace.emploi.avantages', 'Avantages')} options={Object.entries(meta.benefits)} value={d.details.benefits} onChange={(v) => setDet('benefits', v)} />
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField value={String(d.details.positions)} onChange={(v) => setDet('positions', Math.max(1, Math.min(50, Number(v.replace(/\D/g, '')) || 1)))} name="positions" inputMode="numeric">
              <Label optional>{tf('espace.emploi.nombre_de_postes', 'Nombre de postes')}</Label>
              <Input />
              <FieldError />
            </TextField>
            <TextField value={d.details.daysPerWeek} onChange={(v) => setDet('daysPerWeek', v.replace(/\D/g, '').slice(0, 1))} name="daysPerWeek" inputMode="numeric">
              <Label>{tf('espace.emploi.jours_par_semaine_facultatif', 'Jours par semaine (facultatif)')}</Label>
              <Input />
              <FieldError />
            </TextField>
          </div>
          <Toggle isSelected={d.details.urgent} onChange={(v) => setDet('urgent', v)}>{tf('espace.emploi.recrutement_urgent', 'Recrutement urgent')}</Toggle>
        </div>
      </section>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" isPending={save.isPending && save.variables === canSubmitForReview} className="h-12 bg-brand px-6 font-semibold text-white">
          {canSubmitForReview ? tf('espace.emploi.publier_l_offre', 'Publier l’offre') : tf('espace.emploi.enregistrer_les_modifications', 'Enregistrer les modifications')}
        </Button>
        {canSubmitForReview && (
          <Button variant="outline" className="h-12 px-6" isPending={save.isPending && save.variables === false} onPress={() => send(false)}>
            {tf('espace.emploi.enregistrer_en_brouillon', 'Enregistrer en brouillon')}</Button>
        )}
      </div>
      <p className="text-xs text-subtle-2">{tf('espace.emploi.chaque_offre_est_verifiee_par_l_equipe', 'Chaque offre est vérifiée par l’équipe Wisal avant publication (immédiate pour les structures vérifiées). Elle reste en ligne 60 jours, prolongeable.')}</p>
    </Form>
  );
}
