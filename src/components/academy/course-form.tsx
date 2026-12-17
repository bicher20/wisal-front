'use client';

import { Button, Checkbox, CheckboxGroup, Description, FieldError, Form, Input, Label, TextArea, TextField } from '@heroui/react';
import { useState } from 'react';
import { fieldErrors } from '@/lib/auth';
import type { AcademyMeta, ManagedCourse } from '@/lib/academy/types';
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
  const orgOptions: [string, string][] = [...(organizations ?? []).map((o) => [o.id, o.name] as [string, string]), ...(canPublishAsWisal ? [['wisal', 'Wisal (formation proposée par Wisal)'] as [string, string]] : [])];
  const [org, setOrg] = useState<string | null>(initial ? (initial.organizationId ?? 'wisal') : (orgOptions[0]?.[0] ?? null));
  const [theme, setTheme] = useState<string | null>(initial?.theme ?? null);
  const [format, setFormat] = useState<string>(initial?.format ?? 'in_person');
  const [level, setLevel] = useState<string>(initial?.level ?? 'all');
  const [language, setLanguage] = useState<string>(initial?.language ?? 'fr');
  const [audiences, setAudiences] = useState<string[]>(initial?.audiences ?? ['dentist']);
  const errors = fieldErrors(error);

  return (
    <Form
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
      {!initial && orgOptions.length > 1 && <FieldSelect label="Organisme" value={org} onChange={setOrg} options={orgOptions} description="La formation sera publiée au nom de cet organisme." />}

      <TextField name="title" isRequired minLength={5} maxLength={140} defaultValue={initial?.title}>
        <Label>Titre de la formation</Label>
        <Input placeholder="Ex. : Chirurgie guidée en implantologie" />
        <FieldError />
      </TextField>
      <TextField name="summary" isRequired minLength={20} maxLength={300} defaultValue={initial?.summary}>
        <Label>Résumé</Label>
        <TextArea rows={2} placeholder="En une ou deux phrases : à qui s’adresse la formation et ce qu’on y apprend." />
        <Description>Affiché sur la carte de la formation et dans les résultats de recherche.</Description>
        <FieldError />
      </TextField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FieldSelect label="Thème" value={theme} onChange={setTheme} options={Object.entries(meta.themes)} />
        <FieldSelect label="Format" value={format} onChange={setFormat} options={Object.entries(meta.formats)} />
        <FieldSelect label="Niveau" value={level} onChange={setLevel} options={Object.entries(meta.levels)} />
        <FieldSelect label="Langue" value={language} onChange={setLanguage} options={Object.entries(meta.languages)} />
      </div>

      <CheckboxGroup value={audiences} onChange={setAudiences} isRequired name="audiences">
        <Label>Public</Label>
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
        {errors.audiences && <p className="text-sm text-danger">{errors.audiences}</p>}
      </CheckboxGroup>

      <TextField name="description" isRequired minLength={50} maxLength={8000} defaultValue={initial?.description}>
        <Label>Programme détaillé</Label>
        <TextArea rows={8} placeholder="Déroulé de la formation, méthodes (théorie, travaux pratiques, cas cliniques), prérequis, matériel à apporter…" />
        <Description>Texte simple ; séparez les paragraphes par une ligne vide.</Description>
        <FieldError />
      </TextField>
      <TextField name="objectives" defaultValue={initial?.objectives.join('\n')}>
        <Label>Objectifs pédagogiques (facultatif)</Label>
        <TextArea rows={4} placeholder={'Un objectif par ligne, par exemple :\nPlanifier un cas implantaire simple\nChoisir le guide chirurgical adapté'} />
        <FieldError />
      </TextField>

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="durationHours" type="number" defaultValue={initial?.durationHours?.toString() ?? ''}>
          <Label>Durée (heures)</Label>
          <Input inputMode="numeric" min={1} max={500} />
          <FieldError />
        </TextField>
        <TextField name="trainers" maxLength={300} defaultValue={initial?.trainers ?? ''}>
          <Label>Formateur(s)</Label>
          <Input placeholder="Dr Salma Idrissi, Dr Karim Alami" />
          <FieldError />
        </TextField>
      </div>
      <TextField name="accreditation" maxLength={200} defaultValue={initial?.accreditation ?? ''}>
        <Label>Accréditation (facultatif)</Label>
        <Input placeholder="Ex. : 7 heures de formation continue validées par…" />
        <Description>Affichée comme déclarée par votre organisme : Wisal ne la vérifie pas.</Description>
        <FieldError />
      </TextField>

      {format === 'elearning' ? (
        <div className="grid gap-4 rounded-xl border border-line bg-page p-4 sm:grid-cols-2">
          <TextField name="elearningPrice" type="number" isRequired defaultValue={initial?.elearningPrice?.toString() ?? ''}>
            <Label>Prix (MAD)</Label>
            <Input inputMode="numeric" min={0} placeholder="0 si gratuit" />
            <FieldError />
          </TextField>
          <TextField name="elearningUrl" type="url" defaultValue={initial?.elearningUrl ?? ''}>
            <Label>Lien d’accès</Label>
            <Input placeholder="https://…" />
            <Description>Donné aux seuls inscrits ; obligatoire avant l’envoi en modération.</Description>
            <FieldError />
          </TextField>
        </div>
      ) : (
        <p className="rounded-xl bg-page p-3 text-sm text-subtle">Les dates, lieux, places et tarifs se renseignent dans les sessions, après l’enregistrement de la formation.</p>
      )}

      <Button type="submit" isPending={pending} className="h-12 self-start bg-brand px-6 font-semibold text-white">
        {submitLabel}
      </Button>
    </Form>
  );
}
