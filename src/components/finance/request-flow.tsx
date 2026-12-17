'use client';

import { Button, Checkbox, Description, FieldError, Form, Input, Label, ListBox, NumberField, Select, TextArea, TextField, toast } from '@heroui/react';
import { CheckCircle, FilePlus, FileText, ShieldCheck, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useRef, useState } from 'react';
import { clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { formatDuration, formatMad } from '@/lib/finance/calc';
import type { FinanceMeta } from '@/lib/finance/types';
import { ACCEPTED_TYPES, checkFile, uploadFinanceDocument } from '@/lib/finance/upload';
import { loginHref, useMe } from '@/lib/session';

type Situation = 'installed' | 'installing' | 'student';
type Created = { id: string; reference: string; situation: Situation };

function num(v: string | null, min: number, max: number): number | undefined {
  const n = Number(v);
  return v && Number.isFinite(n) && n >= min && n <= max ? Math.round(n) : undefined;
}

function SimpleSelect({ label, name, value, onChange, options, isRequired }: { label: string; name: string; value: string | null; onChange: (v: string) => void; options: [string, string][]; isRequired?: boolean }) {
  return (
    <Select value={value} onChange={(v) => v && onChange(String(v))} name={name} isRequired={isRequired} placeholder="Choisir" className="w-full">
      <Label>{label}</Label>
      <Select.Trigger className="h-12">
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <FieldError />
      <Select.Popover>
        <ListBox>
          {options.map(([v, l]) => (
            <ListBox.Item key={v} id={v} textValue={l}>
              {l}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

/** Demande de financement en deux étapes : le projet, puis les pièces justificatives. */
export function FinanceRequestFlow({ meta }: { meta: FinanceMeta }) {
  const sp = useSearchParams();
  const pathname = usePathname();
  const { data: me, isPending } = useMe();
  const [created, setCreated] = useState<Created | null>(null);
  const [finished, setFinished] = useState(false);

  if (isPending) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />;

  if (!me) {
    const here = `${pathname}${sp.toString() ? `?${sp.toString()}` : ''}`;
    const amount = num(sp.get('montant'), 10_000, 100_000_000);
    const months = num(sp.get('duree'), 6, 300);
    return (
      <div className="rounded-[var(--radius)] border border-line bg-card p-6">
        <h2 className="text-xl font-bold text-ink">Créez votre compte pour déposer votre dossier</h2>
        <p className="mt-2 text-sm text-subtle">
          Un compte protège vos pièces justificatives (diplôme, relevés, bilans) : elles ne sont visibles que par vous et par le conseiller Wisal qui suit votre dossier. Deux minutes suffisent.
        </p>
        {amount && (
          <p className="mt-4 rounded-xl bg-brand-soft p-3 text-sm text-brand-ink">
            Votre simulation est conservée : {formatMad(amount)}
            {months ? ` sur ${formatDuration(months)}` : ''}.
          </p>
        )}
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Link href={`/inscription?suite=${encodeURIComponent(here)}`} className="flex h-12 items-center justify-center rounded-xl bg-brand sm:flex-1 font-semibold text-white hover:bg-brand-ink">
            Créer un compte gratuit
          </Link>
          <Link href={loginHref(here)} className="flex h-12 items-center justify-center rounded-xl border sm:flex-1 border-line font-semibold text-ink hover:bg-page">
            J’ai déjà un compte
          </Link>
        </div>
      </div>
    );
  }

  if (finished && created)
    return (
      <div className="flex flex-col items-start gap-3 rounded-[var(--radius)] border border-line bg-card p-6" role="status">
        <CheckCircle size={40} weight="fill" className="text-ok" aria-hidden />
        <h2 className="text-xl font-bold text-ink">Dossier transmis</h2>
        <p className="text-sm text-subtle">
          Référence <strong className="text-ink">{created.reference}</strong>. Un conseiller Wisal vous rappelle sous 2 heures ouvrées pour faire le point et vous indiquer les pièces éventuellement manquantes.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/espace/demandes" className="inline-flex h-11 items-center rounded-xl bg-brand px-5 font-semibold text-white">Suivre ma demande</Link>
          <Link href="/finance" className="inline-flex h-11 items-center rounded-xl border border-line px-5 font-semibold text-ink">Retour au simulateur</Link>
        </div>
      </div>
    );

  return (
    <div className="flex flex-col gap-5">
      <ol className="flex gap-2 text-sm" aria-label="Étapes">
        {['Votre projet', 'Vos pièces'].map((s, i) => {
          const active = (created ? 1 : 0) === i;
          const done = created && i === 0;
          return (
            <li key={s} aria-current={active ? 'step' : undefined} className={`flex flex-1 items-center gap-2 rounded-xl border px-3 py-2 ${active ? 'border-brand bg-brand-soft font-semibold text-brand-ink' : 'border-line bg-card text-subtle'}`}>
              <span className={`flex size-6 items-center justify-center rounded-full text-xs font-bold ${done ? 'bg-ok text-white' : active ? 'bg-brand text-white' : 'bg-page text-subtle'}`}>{done ? '✓' : i + 1}</span>
              {s}
            </li>
          );
        })}
      </ol>
      {created ? <DocumentsStep request={created} onDone={() => setFinished(true)} /> : <ProjectStep meta={meta} onCreated={setCreated} />}
    </div>
  );
}

function ProjectStep({ meta, onCreated }: { meta: FinanceMeta; onCreated: (c: Created) => void }) {
  const sp = useSearchParams();
  const qc = useQueryClient();
  const initialType = sp.get('type');
  const [object, setObject] = useState<string | null>(sp.get('objet') && meta.objects[sp.get('objet')!] ? sp.get('objet') : null);
  const [type, setType] = useState<string>(initialType === 'credit' || initialType === 'leasing' ? initialType : 'unknown');
  const [situation, setSituation] = useState<Situation | null>(null);
  const [amount, setAmount] = useState<number>(num(sp.get('montant'), 10_000, 100_000_000) ?? 500_000);
  const [months, setMonths] = useState<number | undefined>(num(sp.get('duree'), 6, 300));
  const [contribution, setContribution] = useState<number | undefined>(num(sp.get('apport'), 0, 100_000_000));
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const create = useMutation({
    mutationFn: (b: Record<string, unknown>) => clientFetch<{ id: string; reference: string }>('/api/finance/requests', { body: b }),
    onSuccess: (r) => {
      void qc.invalidateQueries({ queryKey: ['my-requests'] });
      onCreated({ ...r, situation: situation! });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    onError: (e) => {
      setErrors(fieldErrors(e));
      toast.danger(errorMessage(e));
    },
  });

  return (
    <Form
      validationErrors={errors}
      className="grid gap-5 rounded-[var(--radius)] border border-line bg-card p-5 sm:grid-cols-2 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        if (!object || !situation) return;
        const p = new URLSearchParams(window.location.search);
        create.mutate({
          object,
          type,
          amount: Math.round(amount),
          durationMonths: months || undefined,
          personalContribution: contribution || undefined,
          situation,
          city: f.city?.trim() || undefined,
          message: f.message?.trim() || undefined,
          partnerConsent: consent,
          source: Object.fromEntries(Object.entries({ utmSource: p.get('utm_source'), utmMedium: p.get('utm_medium'), utmCampaign: p.get('utm_campaign'), landingPage: '/finance/demande' }).filter((x): x is [string, string] => !!x[1])),
        });
      }}
    >
      <div className="sm:col-span-2">
        <SimpleSelect label="Que voulez-vous financer ?" name="object" value={object} onChange={setObject} options={Object.entries(meta.objects)} isRequired />
      </div>
      <fieldset className="sm:col-span-2">
        <legend className="mb-2 text-sm font-medium text-ink">Type de financement</legend>
        <div role="radiogroup" aria-label="Type de financement" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {([['credit', 'Crédit bancaire'], ['leasing', 'Leasing'], ['unknown', 'Je ne sais pas encore']] as const).map(([v, l]) => (
            <button key={v} type="button" role="radio" aria-checked={type === v} onClick={() => setType(v)} className={`h-12 rounded-xl border px-3 text-sm font-medium transition-colors ${type === v ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line text-subtle hover:border-line-strong'}`}>
              {l}
            </button>
          ))}
        </div>
      </fieldset>
      <NumberField value={amount} onChange={setAmount} minValue={10_000} maxValue={100_000_000} step={10_000} isRequired name="amount" formatOptions={{ maximumFractionDigits: 0 }}>
        <Label>Montant à financer (MAD)</Label>
        <NumberField.Group className="h-12">
          <NumberField.Input />
        </NumberField.Group>
        <FieldError />
      </NumberField>
      <NumberField value={contribution ?? NaN} onChange={(v) => setContribution(Number.isFinite(v) ? v : undefined)} minValue={0} maxValue={100_000_000} step={5_000} name="personalContribution" formatOptions={{ maximumFractionDigits: 0 }}>
        <Label>Apport personnel (MAD, facultatif)</Label>
        <NumberField.Group className="h-12">
          <NumberField.Input />
        </NumberField.Group>
        <FieldError />
      </NumberField>
      <NumberField value={months ?? NaN} onChange={(v) => setMonths(Number.isFinite(v) ? v : undefined)} minValue={6} maxValue={300} step={6} name="durationMonths">
        <Label>Durée souhaitée (mois, facultatif)</Label>
        <NumberField.Group className="h-12">
          <NumberField.Input />
        </NumberField.Group>
        <Description>{months ? formatDuration(months) : 'Le conseiller vous proposera la durée adaptée.'}</Description>
        <FieldError />
      </NumberField>
      <SimpleSelect label="Votre situation" name="situation" value={situation} onChange={(v) => setSituation(v as Situation)} options={Object.entries(meta.situations)} isRequired />
      <TextField name="city" maxLength={80} autoComplete="address-level2">
        <Label>Ville du projet (facultatif)</Label>
        <Input placeholder="Casablanca" />
        <FieldError />
      </TextField>
      <TextField name="message" maxLength={3000} className="sm:col-span-2">
        <Label>Précisions (facultatif)</Label>
        <TextArea rows={3} placeholder="Ex. : reprise d’un cabinet de deux fauteuils, ouverture prévue en septembre." />
        <FieldError />
      </TextField>
      <Checkbox isSelected={consent} onChange={setConsent} className="sm:col-span-2">
        <Checkbox.Content className="items-start text-sm text-subtle">
          <Checkbox.Control className="mt-0.5">
            <Checkbox.Indicator />
          </Checkbox.Control>
          J’accepte que mon dossier soit présenté aux banques et sociétés de leasing partenaires de Wisal.
        </Checkbox.Content>
      </Checkbox>
      <div className="sm:col-span-2">
        <Button type="submit" isPending={create.isPending} className="h-12 w-full bg-brand font-semibold text-white sm:w-auto sm:px-8">
          Continuer vers les pièces
        </Button>
      </div>
    </Form>
  );
}

type UploadItem = { key: string; name: string; progress: number; status: 'uploading' | 'done' | 'error'; error?: string };

function DocumentsStep({ request, onDone }: { request: Created; onDone: () => void }) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const checklist = useQuery({
    queryKey: ['finance-checklist', request.situation],
    queryFn: () => clientFetch<{ documents: string[] }>(`/api/finance/documents-checklist?situation=${request.situation}`),
  });
  const patch = (key: string, p: Partial<UploadItem>) => setItems((list) => list.map((i) => (i.key === key ? { ...i, ...p } : i)));

  const addFiles = useCallback(
    (files: FileList | File[]) => {
      for (const file of Array.from(files)) {
        const key = `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`;
        const err = checkFile(file);
        setItems((l) => [...l, { key, name: file.name, progress: 0, status: err ? 'error' : 'uploading', error: err ?? undefined }]);
        if (err) continue;
        uploadFinanceDocument(request.id, file, (p) => patch(key, { progress: p }))
          .then(() => patch(key, { status: 'done', progress: 100 }))
          .catch((e: unknown) => patch(key, { status: 'error', error: errorMessage(e) }));
      }
    },
    [request.id],
  );
  const uploading = items.some((i) => i.status === 'uploading');
  const done = items.filter((i) => i.status === 'done').length;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="rounded-[var(--radius)] border border-line bg-card p-5 sm:p-6">
        <h2 className="text-lg font-bold text-ink">Ajoutez vos pièces justificatives</h2>
        <p className="mt-1 text-sm text-subtle">Demande {request.reference} créée. Les pièces accélèrent l’étude ; si vous ne les avez pas toutes, le conseiller vous dira lesquelles manquent.</p>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
          }}
          className={`mt-5 flex flex-col items-center gap-2 rounded-[var(--radius)] border-2 border-dashed p-8 text-center transition-colors ${drag ? 'border-brand bg-brand-soft' : 'border-line-strong bg-page'}`}
        >
          <FilePlus size={36} className="text-brand" aria-hidden />
          <p className="font-semibold text-ink">
            <span className="hidden sm:inline">Glissez vos fichiers ici</span>
            <span className="sm:hidden">Ajoutez vos pièces depuis votre téléphone</span>
          </p>
          <p className="text-xs text-subtle">PDF, image (JPG, PNG, WebP), Word ou Excel — 25 Mo maximum par fichier. Chaque fichier est analysé par un antivirus.</p>
          <Button variant="outline" onPress={() => input.current?.click()} className="mt-2">
            Choisir des fichiers
          </Button>
          <input
            ref={input}
            type="file"
            multiple
            accept={ACCEPTED_TYPES}
            className="sr-only"
            aria-label="Choisir des pièces justificatives"
            onChange={(e) => {
              if (e.target.files?.length) addFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>
        {items.length > 0 && (
          <ul className="mt-4 divide-y divide-line rounded-xl border border-line" aria-live="polite">
            {items.map((i) => (
              <li key={i.key} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                {i.status === 'error' ? <WarningCircle size={20} className="shrink-0 text-danger" aria-hidden /> : i.status === 'done' ? <CheckCircle size={20} weight="fill" className="shrink-0 text-ok" aria-hidden /> : <FileText size={20} className="shrink-0 text-subtle" aria-hidden />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-ink">{i.name}</span>
                  {i.status === 'uploading' && (
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-page" role="progressbar" aria-valuenow={i.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`Envoi de ${i.name}`}>
                      <span className="block h-full bg-brand transition-[width]" style={{ width: `${i.progress}%` }} />
                    </span>
                  )}
                  {i.status === 'error' && <span className="block text-xs text-danger">{i.error}</span>}
                </span>
                <span className="shrink-0 text-xs text-subtle">{i.status === 'done' ? 'Envoyé' : i.status === 'uploading' ? `${i.progress} %` : ''}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button isDisabled={uploading} onPress={onDone} className="h-12 bg-brand px-6 font-semibold text-white">
            {done ? 'Envoyer mon dossier' : 'Terminer sans pièces pour l’instant'}
          </Button>
          {uploading && <span className="text-sm text-subtle">Envoi en cours…</span>}
        </div>
      </section>
      <aside className="rounded-[var(--radius)] border border-line bg-card p-5 lg:self-start">
        <h3 className="font-semibold text-ink">Pièces à préparer</h3>
        {checklist.isPending ? (
          <div className="mt-3 h-32 animate-pulse rounded-xl bg-page" />
        ) : (
          <ul className="mt-3 grid gap-2 text-sm text-subtle">
            {(checklist.data?.documents ?? []).map((d) => (
              <li key={d} className="flex gap-2">
                <FileText size={16} className="mt-0.5 shrink-0 text-brand" aria-hidden />
                {d}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 flex gap-2 text-xs text-subtle">
          <ShieldCheck size={16} className="shrink-0 text-ok" aria-hidden />
          Vos pièces ne sont visibles que par vous et par le conseiller qui suit votre dossier ; chaque consultation est enregistrée.
        </p>
      </aside>
    </div>
  );
}
