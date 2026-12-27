'use client';

import { Button, Input, TextArea, TextField } from '@heroui/react';
import { CalendarBlank, NotePencil } from '@phosphor-icons/react/dist/ssr';
import { useRef, useState, type ReactNode } from 'react';
import { FieldError } from '@/components/forms/field-error';
import { Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { useGeste } from '@/lib/cabinet/api';
import type { StepDetail } from '@/lib/cabinet/types';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { useDictionary } from '@/lib/content/use-dictionary';
import { formatDate } from '@/lib/format';

/** Date et note personnelles d'une étape : lues, puis modifiées sur place. `children` : gestes de l'étape, sur la même ligne que le bouton. */
export function NoteEtape({ projet, step, children }: { projet: string; step: StepDetail; children?: ReactNode }) {
  const { t: tf } = useDictionary();
  const [edition, setEdition] = useState(false);
  const ouvrir = useRef<HTMLButtonElement>(null);
  const vide = !step.dueDate && !step.note;
  if (edition) return <>{children}<Edition projet={projet} step={step} onFini={() => { setEdition(false); requestAnimationFrame(() => ouvrir.current?.focus()); }} /></>;
  return (
    <div className="flex flex-col gap-3">
      {step.dueDate && <p className="flex items-center gap-2 text-sm text-ink"><CalendarBlank size={18} aria-hidden className="shrink-0 text-subtle" /> {tf('projet.note.prevue', 'Prévu pour le {date}', { date: formatDate(step.dueDate) })}</p>}
      {step.note && <p className="whitespace-pre-line rounded-xl bg-page p-3 text-sm text-ink [overflow-wrap:anywhere]">{step.note}</p>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {children}
      <button ref={ouvrir} type="button" onClick={() => setEdition(true)} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-ink hover:underline">
        <NotePencil size={18} aria-hidden /> {vide ? tf('projet.note.ajouter', 'Ajouter une date ou une note') : tf('projet.note.modifier', 'Modifier la date ou la note')}
      </button>
      </div>
    </div>
  );
}

function Edition({ projet, step, onFini }: { projet: string; step: StepDetail; onFini: () => void }) {
  const { t: tf } = useDictionary();
  const [date, setDate] = useState(step.dueDate ?? '');
  const [note, setNote] = useState(step.note ?? '');
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const geste = useGeste(projet, { silencieux: true });
  return (
    <Form
      saisie={{ nom: 'projet-note', pour: `${projet}/${step.key}` }}
      validationErrors={erreurs}
      className="flex flex-col gap-4 rounded-2xl bg-page p-4"
      onSubmit={(e) => {
        e.preventDefault();
        geste.mutate({ path: `/steps/${step.key}`, method: 'PUT', body: { dueDate: date || null, note: note.trim() || null } }, { onSuccess: onFini, onError: (err) => setErreurs(fieldErrors(err)) });
      }}
    >
      <TextField name="dueDate" type="date" value={date} onChange={setDate} className="sm:max-w-60" autoFocus>
        <Label optional>{tf('projet.note.date', 'Date prévue')}</Label>
        <Input />
        <FieldError />
      </TextField>
      <TextField name="note" value={note} onChange={setNote} maxLength={2000}>
        <Label optional>{tf('projet.note.note', 'Note, pour vous seul')}</Label>
        <TextArea rows={3} />
        <FieldError />
      </TextField>
      {geste.error && <p role="alert" className="text-sm text-danger">{errorMessage(geste.error)}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" isPending={geste.isPending} className="h-11 bg-brand px-5 font-semibold text-white">{tf('projet.repere.enregistrer', 'Enregistrer')}</Button>
        <Button variant="ghost" className="h-11" isDisabled={geste.isPending} onPress={onFini}>{tf('projet.annuler', 'Annuler')}</Button>
      </div>
    </Form>
  );
}
