'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, Checkbox, CheckboxGroup, Description, Input, TextArea, TextField } from '@heroui/react';
import { ErreurChamp, Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
import { useMemo, useState } from 'react';
import { fieldErrors } from '@/lib/auth';
import type { AcademyMeta, ManagedCourse } from '@/lib/academy/types';
import { useOrgNames } from '@/lib/org-names';
import { stripHtml } from '@/lib/text';
import { FieldSelect } from './field-select';

export type CoursePayload = {
  organizationId?: string | null;
  title: string;
  summary: string;
  description: string;
  objectives: string[];
  theme: string;
  audiences: string[];
  level: string;
  format: string;
  language: string;
  durationHours: number | null;
  trainers: string | null;
  accreditation: string | null;
  elearningPrice: number | null;
  elearningUrl: string | null;
};

const intOrNull = (v: FormDataEntryValue | null) => {
  const s = String(v ?? '').replace(/\s/g, '');
  return s === '' ? null : Number.parseInt(s, 10);
};
const textOrNull = (v: FormDataEntryValue | null) => {
  const s = String(v ?? '').trim();
  return s === '' ? null : s;
};

/**
 * Formulaire d'une formation (création et modification). Le format conditionne les champs :
 * e-learning → prix et lien d'accès ; présentiel / en ligne → les dates se gèrent dans les sessions.
 */
export function CourseForm({
  meta,
  initial,
  organizations,
  canPublishAsWisal,
  submitLabel,
  pending,
  error,
  onSubmit,
}: {
  meta: AcademyMeta;
  initial?: ManagedCourse;
  organizations?: { id: string; name: string }[];
  canPublishAsWisal?: boolean;
  submitLabel: string;
  pending: boolean;
  error: unknown;
  onSubmit: (p: CoursePayload) => void;
}) {
  const { t: tf } = useDictionary();
  const nameOf = useOrgNames(organizations ?? []);
  const orgOptions: [string, string][] = [...(organizations ?? []).map((o) => [o.id, nameOf(o.id)] as [string, string]), ...(canPublishAsWisal ? [['wisal', tf('form.formation.proposee_par_wisal', 'Wisal (formation proposée par Wisal)')] as [string, string]] : [])];
  const [org, setOrg] = useState<string | null>(initial ? (initial.organizationId ?? 'wisal') : (orgOptions[0]?.[0] ?? null));
  const [theme, setTheme] = useState<string | null>(initial?.theme ?? null);
  const [format, setFormat] = useState<string>(initial?.format ?? 'in_person');
  const [level, setLevel] = useState<string>(initial?.level ?? 'all');
  const [language, setLanguage] = useState<string>(initial?.language ?? 'fr');
  const [audiences, setAudiences] = useState<string[]>(initial?.audiences ?? ['dentist']);
  const errors = useMemo(() => fieldErrors(error), [error]);

  return (
    <Form
      protege={!pending && !initial}
      saisie={{ nom: 'formation', pour: initial?.id ?? 'nouvelle' }}
      validationErrors={errors}
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        onSubmit({
          ...(initial ? {} : { organizationId: org === 'wisal' ? null : org }),
          title: String(f.get('title') ?? '').trim(),
          summary: String(f.get('summary') ?? '').trim(),
          description: String(f.get('description') ?? '').trim(),
          objectives: String(f.get('objectives') ?? '')
            .split('\n')
            .map((s) => s.replace(/^[-•*]\s*/, '').trim())
            .filter(Boolean)
            .slice(0, 12),
          theme: theme ?? '',
          audiences,
          level,
          format,
          language,
          durationHours: intOrNull(f.get('durationHours')),
          trainers: textOrNull(f.get('trainers')),
          accreditation: textOrNull(f.get('accreditation')),
          elearningPrice: format === 'elearning' ? intOrNull(f.get('elearningPrice')) : null,
          elearningUrl: format === 'elearning' ? textOrNull(f.get('elearningUrl')) : null,
        });
      }}
    >
      {!initial && orgOptions.length > 1 && <FieldSelect name="organizationId" label={tf('form.formation.organisme', 'Organisme')} value={org} onChange={setOrg} options={orgOptions} description={tf('form.formation.la_formation_sera_publiee_au_nom_de_cet', 'La formation sera publiée au nom de cet organisme.')} />}

      <TextField name="title" isRequired minLength={5} maxLength={140} defaultValue={initial?.title}>
        <Label>{tf('form.formation.titre_de_la_formation', 'Titre de la formation')}</Label>
        <Input placeholder={tf('form.formation.ex_chirurgie_guidee_en_implantologie', 'Ex. : Chirurgie guidée en implantologie')} />
        <FieldError />
      </TextField>
      <TextField name="summary" isRequired minLength={20} maxLength={300} defaultValue={initial?.summary}>
        <Label>{tf('form.formation.resume', 'Résumé')}</Label>
        <TextArea rows={2} placeholder={tf('form.formation.en_une_ou_deux_phrases_a_qui_s_adresse', 'En une ou deux phrases : à qui s’adresse la formation et ce qu’on y apprend.')} />
        <Description>{tf('form.formation.affiche_sur_la_carte_de_la_formation_et', 'Affiché sur la carte de la formation et dans les résultats de recherche.')}</Description>
        <FieldError />
      </TextField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FieldSelect name="theme" label={tf('form.formation.theme', 'Thème')} value={theme} onChange={setTheme} options={Object.entries(meta.themes)} />
        <FieldSelect name="format" label={tf('form.formation.format', 'Format')} value={format} onChange={setFormat} options={Object.entries(meta.formats)} />
        <FieldSelect name="level" label={tf('form.formation.niveau', 'Niveau')} value={level} onChange={setLevel} options={Object.entries(meta.levels)} />
        <FieldSelect name="language" label={tf('form.formation.langue', 'Langue')} value={language} onChange={setLanguage} options={Object.entries(meta.languages)} />
      </div>

      <CheckboxGroup value={audiences} onChange={setAudiences} isRequired name="audiences">
        <Label>{tf('form.formation.public', 'Public')}</Label>
        <div className="mt-1 flex flex-wrap gap-x-5 gap-y-2">
          {Object.entries(meta.audiences).map(([v, l]) => (
            <Checkbox key={v} value={v}>
              <Checkbox.Content className="text-sm text-ink">
                <Checkbox.Control>
                  <Checkbox.Indicator />
                </Checkbox.Control>
                {l}
              </Checkbox.Content>
            </Checkbox>
          ))}
        </div>
        <ErreurChamp>{errors.audiences}</ErreurChamp>
      </CheckboxGroup>

      <TextField name="description" isRequired minLength={50} maxLength={8000} defaultValue={initial ? stripHtml(initial.description) : undefined}>
        <Label>{tf('form.formation.programme_detaille', 'Programme détaillé')}</Label>
        <TextArea rows={8} placeholder={tf('form.formation.deroule_de_la_formation_methodes_theorie', 'Déroulé de la formation, méthodes (théorie, travaux pratiques, cas cliniques), prérequis, matériel à apporter…')} />
        <Description>{tf('form.formation.texte_simple_separez_les_paragraphes_par', 'Texte simple ; séparez les paragraphes par une ligne vide.')}</Description>
        <FieldError />
      </TextField>
      <TextField name="objectives" defaultValue={initial?.objectives.join('\n')}>
        <Label>{tf('form.formation.objectifs_pedagogiques_facultatif', 'Objectifs pédagogiques (facultatif)')}</Label>
        <TextArea rows={4} placeholder={tf('form.formation.un_objectif_par_ligne_par_exemple', 'Un objectif par ligne, par exemple :\nPlanifier un cas implantaire simple\nChoisir le guide chirurgical adapté')} />
        <FieldError />
      </TextField>

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="durationHours" type="number" defaultValue={initial?.durationHours?.toString() ?? ''}>
          <Label optional>{tf('form.formation.duree_heures', 'Durée (heures)')}</Label>
          <Input inputMode="numeric" min={1} max={500} />
          <FieldError />
        </TextField>
        <TextField name="trainers" maxLength={300} defaultValue={initial?.trainers ?? ''}>
          <Label optional>{tf('form.formation.formateur_s', 'Formateur(s)')}</Label>
          <Input placeholder={tf('form.formation.dr_salma_idrissi_dr_karim_alami', 'Dr Salma Idrissi, Dr Karim Alami')} />
          <FieldError />
        </TextField>
      </div>
      <TextField name="accreditation" maxLength={200} defaultValue={initial?.accreditation ?? ''}>
        <Label>{tf('form.formation.accreditation_facultatif', 'Accréditation (facultatif)')}</Label>
        <Input placeholder={tf('form.formation.ex_7_heures_de_formation_continue', 'Ex. : 7 heures de formation continue validées par…')} />
        <Description>{tf('form.formation.affichee_comme_declaree_par_votre', 'Affichée comme déclarée par votre organisme : Wisal ne la vérifie pas.')}</Description>
        <FieldError />
      </TextField>

      {format === 'elearning' ? (
        <div className="grid gap-4 rounded-xl border border-line bg-page p-4 sm:grid-cols-2">
          <TextField name="elearningPrice" type="number" isRequired defaultValue={initial?.elearningPrice?.toString() ?? ''}>
            <Label>{tf('form.formation.prix_mad', 'Prix (MAD)')}</Label>
            <Input inputMode="numeric" min={0} placeholder={tf('form.formation.0_si_gratuit', '0 si gratuit')} />
            <FieldError />
          </TextField>
          <TextField name="elearningUrl" type="url" defaultValue={initial?.elearningUrl ?? ''}>
            <Label>{tf('form.formation.lien_d_acces', 'Lien d’accès')}</Label>
            <Input placeholder={tf('form.formation.https', 'https://…')} />
            <Description>{tf('form.formation.donne_aux_seuls_inscrits_obligatoire', 'Donné aux seuls inscrits ; obligatoire avant l’envoi en modération.')}</Description>
            <FieldError />
          </TextField>
        </div>
      ) : (
        <p className="rounded-xl bg-page p-3 text-sm text-subtle">{tf('form.formation.les_dates_lieux_places_et_tarifs_se', 'Les dates, lieux, places et tarifs se renseignent dans les sessions, après l’enregistrement de la formation.')}</p>
      )}

      <Button type="submit" isPending={pending} className="h-12 self-start bg-brand px-6 font-semibold text-white">
        {submitLabel}
      </Button>
    </Form>
  );
}
