'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, Description, Input, ListBox, NumberField, Select, TextArea, TextField, toast } from '@heroui/react';
import { Form } from '@/components/forms/form';
import { AccordsFormulaire } from '@/components/consents/accords-formulaire';
import { Label } from '@/components/ui/field-label';
import { useAccords } from '@/lib/consents';
import { RattacherProjet } from '@/components/cabinet/rattacher-projet';
import { useChampRepris, useRattachement } from '@/lib/cabinet/rattachement';
import { FieldError } from '@/components/forms/field-error';
import { Unavailable } from '@/components/unavailable';
import { CheckCircle, FilePlus, FileText, ShieldCheck, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useRef, useState } from 'react';
import { clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { formatDuration, formatMad, toMonths } from '@/lib/finance/calc';
import { formatDeadline } from '@/lib/format';
import type { FinanceMeta } from '@/lib/finance/types';
import { ACCEPTED_TYPES, checkFile, uploadFinanceDocument } from '@/lib/finance/upload';
import { useMe } from '@/lib/session';
import { RegisterFlow } from '@/components/auth/register-flow';

type Situation = 'installed' | 'installing' | 'student';
type Created = { id: string; reference: string; callbackBy?: string | null; situation: Situation };

function num(v: string | null, min: number, max: number): number | undefined {
  const n = Number(v);
  return v && Number.isFinite(n) && n >= min && n <= max ? Math.round(n) : undefined;
}

function SimpleSelect({ label, name, value, onChange, options, isRequired }: { label: string; name: string; value: string | null; onChange: (v: string) => void; options: [string, string][]; isRequired?: boolean }) {
  const { t: tf } = useDictionary();
  return (
    <Select value={value} onChange={(v) => v && onChange(String(v))} name={name} isRequired={isRequired} placeholder={tf('site.financement.choisir', 'Choisir')} className="w-full">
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
  const { t: tf } = useDictionary();
  const sp = useSearchParams();
  const pathname = usePathname();
  const { data: me, isPending, refetch, unreadable } = useMe();
  const [created, setCreated] = useState<Created | null>(null);
  const [finished, setFinished] = useState(false);

  if (isPending) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />;

  if (unreadable) return <Unavailable onRetry={() => void refetch()} />;
  if (!me) {
    const here = `${pathname}${sp.toString() ? `?${sp.toString()}` : ''}`;
    const amount = num(sp.get('montant'), 10_000, 100_000_000);
    const months = num(sp.get('duree'), 6, 300);
    return (
      <div className="rounded-[var(--radius)] shadow-card bg-card p-6">
        <h2 className="text-xl font-bold text-brand-ink">{tf('site.financement.creez_votre_compte_pour_deposer_votre', 'Créez votre compte pour déposer votre dossier')}</h2>
        <p className="mt-2 text-base text-subtle">
          {tf('site.financement.un_compte_protege_vos_pieces', 'Un compte protège vos pièces justificatives (diplôme, relevés, bilans) : elles ne sont visibles que par vous et par le conseiller Wisal qui suit votre dossier. Deux minutes suffisent.')}</p>
        {amount && (
          <p className="mt-4 rounded-xl bg-brand-soft p-3 text-base text-brand-ink">
            {tf('site.financement.votre_simulation_est_conservee', 'Votre simulation est conservée :') + ' '}{formatMad(amount)}
            {months ? ` sur ${formatDuration(months)}` : ''}.
          </p>
        )}
        {/* parcours-17 : compte obligatoire (décision de Marouane), mais créé sur place — code e-mail saisi ici, puis le
            formulaire de demande s'affiche avec la simulation conservée (benchmark : paiement invité puis compte de
            Booking/Airbnb, création de compte dans le tunnel chez Pretto et Younited) */}
        <div className="mt-5" data-testid="finance-inline-register">
          <RegisterFlow suite={here} />
        </div>
      </div>
    );
  }

  if (finished && created)
    return (
      <div className="flex flex-col items-start gap-3 rounded-[var(--radius)] shadow-card bg-card p-6" role="status">
        <CheckCircle size={40} weight="fill" className="text-ok" aria-hidden />
        <h2 className="text-xl font-bold text-brand-ink">{tf('site.financement.dossier_transmis', 'Dossier bien reçu')}</h2>
        <p className="text-base text-subtle">
          {tf('site.financement.reference', 'Référence') + ' '}<strong className="text-ink">{created.reference}</strong>{tf('site.financement.un_conseiller_wisal_vous_rappelle_sous_2', '. Un conseiller Wisal vous rappelle {rappel} pour faire le point et vous indiquer les pièces éventuellement manquantes.')}</p>
        {created.callbackBy && <p className="font-semibold text-ink">{tf('suivi.rappel_avant', 'Un conseiller vous rappelle avant le {date}.', { date: formatDeadline(created.callbackBy) })}</p>}
        <p className="text-base text-subtle">{tf('site.financement.ensuite', 'Rien n’est envoyé à une banque sans votre accord, donné partenaire par partenaire.')}</p>
        <div className="flex flex-wrap gap-2">
          <Link href="/espace/demandes" className="inline-flex h-11 items-center rounded-full bg-brand px-5 font-semibold text-white">{tf('site.financement.suivre_ma_demande', 'Suivre ma demande')}</Link>
          <Link href="/finance" className="inline-flex h-11 items-center rounded-xl border border-line px-5 font-semibold text-ink">{tf('site.financement.retour_au_simulateur', 'Retour au simulateur')}</Link>
        </div>
      </div>
    );

  return (
    <div className="flex flex-col gap-5">
      <ol className="flex gap-2 text-sm" aria-label={tf('site.financement.etapes', 'Étapes')}>
        {[tf('site.financement.etape_projet', 'Votre projet'), tf('site.financement.etape_pieces', 'Vos pièces')].map((s, i) => {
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
  const { t: tf } = useDictionary();
  const sp = useSearchParams();
  const qc = useQueryClient();
  const initialType = sp.get('type');
  const [object, setObject] = useState<string | null>(sp.get('objet') && meta.objects[sp.get('objet')!] ? sp.get('objet') : null);
  const [type, setType] = useState<string>(initialType === 'credit' || initialType === 'leasing' ? initialType : 'unknown');
  const [situation, setSituation] = useState<Situation | null>(null);
  const lien = useRattachement();
  // Valeurs réglées dans le simulateur (l'adresse ne porte que celles-là). Sinon le budget du projet rattaché, sinon rien : jamais une valeur par défaut
  const [simulation] = useState(() => ({ montant: num(sp.get('montant'), 10_000, 100_000_000), duree: num(sp.get('duree'), 6, 300), apport: num(sp.get('apport'), 0, 100_000_000) }));
  const montant = useChampRepris<number>(simulation.montant, num(String(lien.projet?.budgetMad ?? ''), 10_000, 100_000_000), NaN);
  const amount = montant.value;
  const ville = useChampRepris<string>(undefined, lien.projet?.city, '');
  const [months, setMonths] = useState<number | undefined>(simulation.duree);
  const [contribution, setContribution] = useState<number | undefined>(simulation.apport);
  const accords = useAccords('finance');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const create = useMutation({
    mutationFn: (b: Record<string, unknown>) => clientFetch<{ id: string; reference: string; callbackBy?: string | null }>('/api/finance/requests', { body: b }),
    onSuccess: (r) => {
      lien.envoye();
      void qc.invalidateQueries({ queryKey: ['my-requests'] });
      onCreated({ ...r, situation: situation! });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    onError: (e) => {
      lien.refuse(e);
      if (accords.refused(e)) return;
      setErrors(fieldErrors(e));
      toast.danger(errorMessage(e));
    },
  });

  const repris = [
    simulation.montant !== undefined && amount === simulation.montant && !montant.repris && tf('site.financement.repris_montant', 'montant'),
    simulation.duree !== undefined && months === simulation.duree && tf('site.financement.repris_duree', 'durée'),
    !!simulation.apport && contribution === simulation.apport && tf('site.financement.repris_apport', 'apport'),
  ].filter(Boolean).join(', ');

  if (lien.attente) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-page" aria-busy />;

  return (
    <Form
      protege={!create.isPending && !create.isSuccess}
      data-stats-form="financement"
      saisie={{ nom: 'financement', pour: null }}
      validationErrors={errors}
      className="grid gap-5 rounded-[var(--radius)] shadow-card bg-card p-5 sm:grid-cols-2 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        if (!object || !situation) return;
        // Le navigateur arrête déjà un champ vide ; rien ne part sans un montant donné par la personne
        if (!Number.isFinite(amount)) return setErrors({ amount: tf('site.financement.montant_manquant', 'Indiquez le montant à financer.') });
        setErrors({});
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
          ...accords.body(),
          ...lien.corps(),
          source: Object.fromEntries(Object.entries({ utmSource: p.get('utm_source'), utmMedium: p.get('utm_medium'), utmCampaign: p.get('utm_campaign'), landingPage: '/finance/demande' }).filter((x): x is [string, string] => !!x[1])),
        });
      }}
    >
      <RattacherProjet className="sm:col-span-2" lien={lien} repris={[montant.repris && tf('projet.repris.montant', 'montant, d’après votre budget'), ville.repris && tf('projet.repris.ville', 'ville')]} />
      {repris && <p role="status" data-testid="simulation-reprise" className="rounded-xl bg-brand-soft px-4 py-3 text-base text-brand-ink sm:col-span-2">{tf('site.financement.repris_simulation', 'Repris de votre simulation, à vérifier : {champs}.', { champs: repris })}</p>}
      <div className="sm:col-span-2">
        <SimpleSelect label={tf('site.financement.que_voulez_vous_financer', 'Que voulez-vous financer ?')} name="object" value={object} onChange={setObject} options={Object.entries(meta.objects)} isRequired />
      </div>
      <fieldset className="sm:col-span-2">
        <legend className="mb-2 text-base font-medium text-ink">{tf('site.financement.type_de_financement', 'Type de financement')}</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {([['credit', tf('site.financement.type_credit', 'Crédit bancaire')], ['leasing', tf('site.financement.type_leasing', 'Leasing')], ['unknown', tf('site.financement.type_inconnu', 'Je ne sais pas encore')]] as const).map(([v, l]) => (
            <button key={v} type="button" aria-pressed={type === v} onClick={() => setType(v)} className={`h-12 rounded-xl border px-3 text-base font-medium transition-colors ${type === v ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line text-subtle hover:border-line-strong'}`}>
              {l}
            </button>
          ))}
        </div>
      </fieldset>
      <NumberField value={amount} onChange={montant.set} minValue={10_000} maxValue={100_000_000} step={10_000} isRequired name="amount" formatOptions={{ maximumFractionDigits: 0 }}>
        <Label>{tf('site.financement.montant_a_financer_mad', 'Montant à financer (MAD)')}</Label>
        <NumberField.Group className="h-12">
          <NumberField.Input placeholder={tf('site.financement.montant_exemple', 'Ex. : 300 000')} />
        </NumberField.Group>
        <FieldError />
      </NumberField>
      <NumberField value={contribution ?? NaN} onChange={(v) => setContribution(Number.isFinite(v) ? v : undefined)} minValue={0} maxValue={100_000_000} step={5_000} name="personalContribution" formatOptions={{ maximumFractionDigits: 0 }}>
        <Label>{tf('site.financement.apport_personnel_mad_facultatif', 'Apport personnel (MAD, facultatif)')}</Label>
        <NumberField.Group className="h-12">
          <NumberField.Input />
        </NumberField.Group>
        <FieldError />
      </NumberField>
      <NumberField value={months === undefined ? NaN : months / 12} onChange={(v) => setMonths(Number.isFinite(v) ? toMonths(v) : undefined)} minValue={0.5} maxValue={25} step={0.5} name="durationMonths" formatOptions={{ maximumFractionDigits: 2 }}>
        <Label>{tf('site.financement.duree_souhaitee_annees_facultatif', 'Durée souhaitée (années, facultatif)')}</Label>
        <NumberField.Group className="h-12">
          <NumberField.Input />
        </NumberField.Group>
        <Description className="text-sm">{months ? tf('site.financement.soit_mois', 'soit {n} mois', { n: months }) : tf('site.financement.le_conseiller_vous_proposera_la_duree', 'Le conseiller vous proposera la durée adaptée.')}</Description>
        <FieldError />
      </NumberField>
      <SimpleSelect label={tf('site.financement.votre_situation', 'Votre situation')} name="situation" value={situation} onChange={(v) => setSituation(v as Situation)} options={Object.entries(meta.situations)} isRequired />
      <TextField name="city" value={ville.value} onChange={ville.set} maxLength={80} autoComplete="address-level2">
        <Label>{tf('site.financement.ville_du_projet_facultatif', 'Ville du projet (facultatif)')}</Label>
        <Input placeholder={tf('site.financement.casablanca', 'Casablanca')} />
        <FieldError />
      </TextField>
      <TextField name="message" maxLength={3000} className="sm:col-span-2">
        <Label>{tf('site.financement.precisions_facultatif', 'Précisions (facultatif)')}</Label>
        <TextArea rows={3} placeholder={tf('site.financement.ex_reprise_d_un_cabinet_de_deux', 'Ex. : reprise d’un cabinet de deux fauteuils, ouverture prévue en septembre.')} />
        <FieldError />
      </TextField>
      <AccordsFormulaire accords={accords} className="sm:col-span-2" />
      <p className="flex items-start gap-3 text-base text-subtle sm:col-span-2">
        <ShieldCheck size={22} className="mt-0.5 shrink-0 text-ok" aria-hidden />
        {tf('site.financement.ensuite', 'Rien n’est envoyé à une banque sans votre accord, donné partenaire par partenaire.')}
      </p>
      <div className="sm:col-span-2">
        <Button type="submit" isPending={create.isPending} className="h-12 w-full bg-brand font-semibold text-white sm:w-auto sm:px-8">
          {tf('site.financement.continuer_vers_les_pieces', 'Continuer vers les pièces')}</Button>
      </div>
    </Form>
  );
}

type UploadItem = { key: string; name: string; progress: number; status: 'uploading' | 'done' | 'error'; error?: string };

function DocumentsStep({ request, onDone }: { request: Created; onDone: () => void }) {
  const { t: tf } = useDictionary();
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
      <section className="rounded-[var(--radius)] shadow-card bg-card p-5 sm:p-6">
        <h2 className="text-lg font-bold text-brand-ink">{tf('site.financement.ajoutez_vos_pieces_justificatives', 'Ajoutez vos pièces justificatives')}</h2>
        <p className="mt-1 text-base text-subtle">{tf('site.financement.demande', 'Demande') + ' '}{request.reference}{' ' + tf('site.financement.creee_les_pieces_accelerent_l_etude_si', 'créée. Les pièces accélèrent l’étude ; si vous ne les avez pas toutes, le conseiller vous dira lesquelles manquent.')}</p>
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
            <span className="hidden sm:inline">{tf('site.financement.glissez_vos_fichiers_ici', 'Glissez vos fichiers ici')}</span>
            <span className="sm:hidden">{tf('site.financement.ajoutez_vos_pieces_depuis_votre', 'Ajoutez vos pièces depuis votre téléphone')}</span>
          </p>
          <p className="text-sm text-subtle">{tf('site.financement.pdf_image_jpg_png_webp_word_ou_excel_25', 'PDF, image (JPG, PNG, WebP), Word ou Excel — 25 Mo maximum par fichier. Chaque fichier est analysé par un antivirus.')}</p>
          <Button variant="outline" onPress={() => input.current?.click()} className="mt-2">
            {tf('site.financement.choisir_des_fichiers', 'Choisir des fichiers')}</Button>
          <input
            ref={input}
            type="file"
            multiple
            accept={ACCEPTED_TYPES}
            className="sr-only"
            aria-label={tf('site.financement.choisir_des_pieces_justificatives', 'Choisir des pièces justificatives')}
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
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-page" role="progressbar" aria-valuenow={i.progress} aria-valuemin={0} aria-valuemax={100} aria-label={tf('site.financement.envoi_de_name', 'Envoi de {name}', { name: i.name })}>
                      <span className="block h-full bg-brand transition-[width]" style={{ width: `${i.progress}%` }} />
                    </span>
                  )}
                  {i.status === 'error' && <span className="block text-sm text-danger">{i.error}</span>}
                </span>
                <span className="shrink-0 text-sm text-subtle">{i.status === 'done' ? tf('site.financement.envoye', 'Envoyé') : i.status === 'uploading' ? `${i.progress} %` : ''}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button isDisabled={uploading} onPress={onDone} className="h-12 bg-brand px-6 font-semibold text-white">
            {done ? tf('site.financement.envoyer_mon_dossier', 'Envoyer mon dossier') : tf('site.financement.terminer_sans_pieces_pour_l_instant', 'Terminer sans pièces pour l’instant')}
          </Button>
          {uploading && <span className="text-sm text-subtle">{tf('site.financement.envoi_en_cours', 'Envoi en cours…')}</span>}
        </div>
      </section>
      <aside className="rounded-[var(--radius)] shadow-card bg-card p-5 lg:self-start">
        <h3 className="font-semibold text-brand-ink">{tf('site.financement.pieces_a_preparer', 'Pièces à préparer')}</h3>
        {checklist.isPending ? (
          <div className="mt-3 h-32 animate-pulse rounded-xl bg-page" />
        ) : (
          <ul className="mt-3 grid gap-2 text-base text-subtle">
            {(checklist.data?.documents ?? []).map((d) => (
              <li key={d} className="flex gap-2">
                <FileText size={16} className="mt-0.5 shrink-0 text-brand" aria-hidden />
                {d}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 flex gap-2 text-sm text-subtle">
          <ShieldCheck size={16} className="shrink-0 text-ok" aria-hidden />
          {tf('site.financement.vos_pieces_ne_sont_visibles_que_par_vous', 'Vos pièces ne sont visibles que par vous et par le conseiller qui suit votre dossier ; chaque consultation est enregistrée.')}</p>
      </aside>
    </div>
  );
}
