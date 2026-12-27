'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, Description, Input, TextArea, TextField, toast } from '@heroui/react';
import { ErreurChamp, Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
import { CheckCircle, FileArrowUp, MagnifyingGlass, Trash, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { FilterSelect } from '@/components/ui/filter-select';
import { ApiError, clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { useLabMeta } from '@/lib/lab/hooks';
import { formatBytes } from '@/lib/lab/teeth';
import type { Directory, OrderListItem } from '@/lib/lab/types';
import { checkLabFile, LAB_ACCEPT, uploadLabFile } from '@/lib/lab/upload';
import { useSendKey } from '@/lib/send-key';
import { useMe } from '@/lib/session';
import { ToothChart } from './tooth-chart';

type PendingFile = { file: File; progress: number; error: string | null; done: boolean };

const today = () => new Date().toISOString().slice(0, 10);

/** Création d'un bon de travail : laboratoire, patient (référence), travail, dents, teinte, date, fichiers. */
export function OrderForm() {
  const { t: tf } = useDictionary();
  const router = useRouter();
  const qc = useQueryClient();
  const sp = useSearchParams();
  const { data: me } = useMe();
  const meta = useLabMeta();
  const [labQuery, setLabQuery] = useState('');
  const [search, setSearch] = useState('');
  const labs = useQuery({
    queryKey: ['lab-picker', search],
    queryFn: () => clientFetch<Directory>(`/api/lab/labs?acceptsOrders=true${search ? `&q=${encodeURIComponent(search)}` : ''}`),
  });
  const [labId, setLabId] = useState<string | null>(sp.get('lab'));
  // Recherche au fil de la frappe (plus de bouton « Rechercher »)
  useEffect(() => {
    const t = setTimeout(() => setSearch(labQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [labQuery]);
  // Laboratoire habituel : celui du dernier bon envoyé est présélectionné (modifiable), comme « Racheter » chez Amazon
  const last = useQuery({
    queryKey: ['lab-orders', 'dentist', 'last'],
    enabled: !sp.get('lab'),
    queryFn: () => clientFetch<{ items: OrderListItem[] }>('/api/lab/orders?as=dentist'),
  });
  const lastLab = last.data?.items[0] ? { id: last.data.items[0].labOrganizationId, name: last.data.items[0].labName } : null;
  useEffect(() => {
    if (lastLab && !labId) setLabId(lastLab.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- présélection unique au chargement
  }, [lastLab?.id]);
  const [workType, setWorkType] = useState<string | null>(null);
  const [teeth, setTeeth] = useState<number[]>([]);
  const [material, setMaterial] = useState<string | null>(null);
  const [shadeSystem, setShadeSystem] = useState<string | null>(null);
  const [shade, setShade] = useState<string | null>(null);
  const [files, setFiles] = useState<PendingFile[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const sendKey = useSendKey();

  if (me && me.accountType !== 'practitioner') {
    return (
      <div className="rounded-[var(--radius)] shadow-card bg-card p-6">
        <p className="font-semibold text-ink">{tf('form.lab.les_bons_de_travail_sont_envoyes_par_les', 'Les bons de travail sont envoyés par les comptes praticiens.')}</p>
        <p className="mt-1 text-sm text-subtle">{tf('form.lab.votre_compte_n_est_pas_un_compte', 'Votre compte n’est pas un compte praticien. Pour toute question, écrivez à l’équipe Wisal depuis vos messages.')}</p>
      </div>
    );
  }
  if (meta.isPending) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />;
  if (!meta.data) return <p role="alert" className="text-sm text-danger">{tf('form.lab.impossible_de_charger_le_formulaire', 'Impossible de charger le formulaire. Réessayez.')}</p>;
  const m = meta.data;
  const wt = workType ? m.workTypes[workType] : null;
  const labOptions: [string, string][] = (labs.data?.items ?? []).map((l) => [l.id, `${l.name}${l.city ? ` (${l.city})` : ''}${l.isExample ? ` · ${tf('site.commun.exemple', 'Exemple')}` : ''}${l.id === lastLab?.id ? tf('form.lab.votre_dernier_laboratoire_suffixe', ' · votre dernier laboratoire') : ''}`]);
  const preselected = labId && !labOptions.some(([id]) => id === labId);

  const addFiles = (list: FileList | File[]) => {
    const next = [...files];
    for (const f of Array.from(list)) {
      if (next.length >= m.files.maxPerOrder) {
        toast.danger(`${m.files.maxPerOrder} fichiers maximum.`);
        break;
      }
      const problem = checkLabFile(f);
      if (problem) toast.danger(problem);
      else next.push({ file: f, progress: 0, error: null, done: false });
    }
    setFiles(next);
  };

  return (
    <Form
      protege={!pending}
      saisie={{ nom: 'bon-de-travail', pour: sp.get('lab') ?? 'libre' }}
      validationErrors={errors}
      className="flex flex-col gap-6"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        setError(null);
        setErrors({});
        if (!labId) return setErrors({ labOrganizationId: tf('form.lab.choisissez_un_laboratoire', 'Choisissez un laboratoire.') });
        if (!workType) return setErrors({ workType: tf('form.lab.choisissez_le_type_de_travail', 'Choisissez le type de travail.') });
        setPending(true);
        try {
          const body = {
            labOrganizationId: labId,
            patientRef: f.patientRef,
            workType,
            teeth,
            material,
            shadeSystem: shade ? shadeSystem : null,
            shade,
            dueDate: f.dueDate || null,
            notes: f.notes ?? '',
          };
          // Réponse perdue puis même bon renvoyé : le même bon, ses fichiers y sont joints
          const created = await clientFetch<{ id: string; reference: string }>('/api/lab/orders', { body, key: sendKey.keyFor(body) });
          sendKey.forget();
          // Envoi des fichiers un par un, avec progression ; un échec n'annule pas le bon (fichier renvoyable depuis le détail)
          let failed = 0;
          for (let i = 0; i < files.length; i++) {
            try {
              await uploadLabFile(created.id, files[i]!.file, (p) => setFiles((cur) => cur.map((x, j) => (j === i ? { ...x, progress: p } : x))));
              setFiles((cur) => cur.map((x, j) => (j === i ? { ...x, done: true, progress: 100 } : x)));
            } catch (err) {
              failed++;
              setFiles((cur) => cur.map((x, j) => (j === i ? { ...x, error: errorMessage(err) } : x)));
            }
          }
          void qc.invalidateQueries({ queryKey: ['lab-orders'] });
          toast.success(failed ? tf('form.lab.bon_envoye_fichiers', 'Bon {reference} envoyé ; {nombre} fichier(s) à renvoyer depuis le détail.', { reference: created.reference, nombre: failed }) : tf('form.lab.bon_envoye', 'Bon {reference} envoyé au laboratoire.', { reference: created.reference }));
          router.push(`/espace/lab/commandes/${created.id}`);
        } catch (err) {
          const fe = fieldErrors(err);
          setErrors(fe);
          setError(errorMessage(err));
          // Laboratoire sans compte actif : il ne pourra pas recevoir ce bon, un autre est à choisir ; le reste est gardé
          if (err instanceof ApiError && err.code === 'LAB_UNAVAILABLE') {
            setLabId(null);
            void qc.invalidateQueries({ queryKey: ['lab-picker'] });
          }
          setPending(false);
        }
      }}
    >
      <section className="flex flex-col gap-4 rounded-[var(--radius)] shadow-card bg-card p-5">
        <h2 className="text-lg font-bold text-brand-ink">{tf('form.lab.1_laboratoire_et_patient', '1. Laboratoire et patient')}</h2>
        <div role="search">
          <TextField value={labQuery} onChange={setLabQuery}>
            <Label>{tf('form.lab.rechercher_un_laboratoire_verifie', 'Rechercher un laboratoire vérifié')}</Label>
            <div className="relative">
              <MagnifyingGlass size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle-2" aria-hidden />
              <Input
                placeholder={tf('form.lab.nom_specialite', 'Nom, spécialité…')}
                className="h-11 w-full pl-9"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    setSearch(labQuery.trim());
                  }
                }}
              />
            </div>
          </TextField>
        </div>
        <FilterSelect
          label={tf('form.lab.laboratoire_destinataire', 'Laboratoire destinataire')}
          required
          value={labId}
          onChange={setLabId}
          options={preselected ? [[labId!, lastLab?.id === labId ? tf('form.lab.nom_dernier_laboratoire', '{nom} (votre dernier laboratoire)', { nom: lastLab.name }) : tf('form.lab.laboratoire_choisi_annuaire', 'Laboratoire choisi depuis l’annuaire')], ...labOptions] : labOptions}
          allLabel={labs.isPending ? tf('form.lab.chargement', 'Chargement…') : tf('form.lab.choisir_un_laboratoire', 'Choisir un laboratoire')}
        />
        <ErreurChamp>{errors.labOrganizationId}</ErreurChamp>
        <p className="text-xs text-subtle">
          {tf('form.lab.seuls_les_laboratoires_verifies_par_l', 'Seuls les laboratoires vérifiés par l’équipe Wisal reçoivent des bons de travail.')}{' '}<Link href="/lab" className="font-semibold text-brand-ink hover:underline">{tf('form.lab.parcourir_l_annuaire', 'Parcourir l’annuaire')}</Link>
        </p>
        <TextField name="patientRef" isRequired minLength={2} maxLength={40} autoComplete="off">
          <Label>{tf('form.lab.reference_patient', 'Référence patient')}</Label>
          <Input placeholder={tf('form.lab.ex_ab_0142', 'Ex. AB-0142')} className="sm:max-w-xs" />
          <Description>{tf('form.lab.votre_reference_interne_initiales_et', 'Votre référence interne (initiales et numéro de dossier). N’indiquez jamais le nom du patient : il ne doit pas circuler (loi 09-08).')}</Description>
          <FieldError />
        </TextField>
      </section>

      <section className="flex flex-col gap-4 rounded-[var(--radius)] shadow-card bg-card p-5">
        <h2 className="text-lg font-bold text-brand-ink">{tf('form.lab.2_travail_demande', '2. Travail demandé')}</h2>
        <div>
          <FilterSelect
            label={tf('form.lab.type_de_travail', 'Type de travail')}
            required
            value={workType}
            onChange={(v) => {
              setWorkType(v);
              if (v && m.workTypes[v]?.teeth === 'none') setTeeth([]);
            }}
            options={Object.entries(m.workTypes).map(([k, w]) => [k, `${m.workCategories[w.category] ?? ''} · ${w.label}`])}
            allLabel={tf('form.lab.choisir', 'Choisir')}
          />
          <ErreurChamp>{errors.workType}</ErreurChamp>
        </div>
        {wt?.teeth !== 'none' && (
          <ToothChart value={teeth} onChange={setTeeth} label={wt?.teeth === 'required' ? tf('form.lab.dents_concernees_obligatoire', 'Dents concernées (obligatoire)') : tf('form.lab.dents_concernees_facultatif', 'Dents concernées (facultatif)')} error={errors.teeth ?? null} />
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          <FilterSelect optional label={tf('form.lab.materiau', 'Matériau')} value={material} onChange={setMaterial} options={Object.entries(m.materials)} allLabel={tf('form.lab.au_choix_du_laboratoire', 'Au choix du laboratoire')} />
          <FilterSelect
            label={tf('form.lab.teintier', 'Teintier')}
            optional
            value={shadeSystem}
            onChange={(v) => {
              setShadeSystem(v);
              setShade(null);
            }}
            options={Object.entries(m.shadeSystems).map(([k, s]) => [k, s.label])}
            allLabel={tf('form.lab.pas_de_teinte', 'Pas de teinte')}
          />
          {shadeSystem && (
            <div>
              <FilterSelect label={tf('form.lab.teinte', 'Teinte')} value={shade} onChange={setShade} options={(m.shadeSystems[shadeSystem]?.values ?? []).map((v) => [v, v])} allLabel={tf('form.lab.choisir', 'Choisir')} />
              <ErreurChamp>{errors.shade}</ErreurChamp>
            </div>
          )}
        </div>
        <label className="flex flex-col gap-1 text-sm font-medium text-ink sm:max-w-xs">
          {tf('form.lab.date_souhaitee_facultatif', 'Date souhaitée (facultatif)')}<input type="date" name="dueDate" min={today()} className="h-11 rounded-[var(--field-radius)] border border-line bg-card px-3 text-ink" />
          {errors.dueDate && <span data-erreur role="alert" className="text-sm font-normal text-danger">{errors.dueDate}</span>}
        </label>
        <TextField name="notes" maxLength={3000}>
          <Label optional>{tf('form.lab.instructions_pour_le_laboratoire', 'Instructions pour le laboratoire')}</Label>
          <TextArea rows={4} placeholder={tf('form.lab.limite_cervicale_contacts_occlusion', 'Limite cervicale, contacts, occlusion, caractérisation, implant (système, diamètre)…')} />
          <FieldError />
        </TextField>
      </section>

      <section className="flex flex-col gap-3 rounded-[var(--radius)] shadow-card bg-card p-5">
        <h2 className="text-lg font-bold text-brand-ink">{tf('form.lab.3_empreintes_et_documents', '3. Empreintes et documents')}</h2>
        <p className="text-sm text-subtle">{tf('form.lab.empreintes_optiques_stl_ou_ply_photos_de', 'Empreintes optiques STL ou PLY, photos de teinte, ordonnance PDF. 50 Mo par fichier,')}{' '}{m.files.maxPerOrder} {' '}{tf('form.lab.fichiers_maximum_empreintes_physiques', 'fichiers maximum. Empreintes physiques : imprimez le bon de travail et joignez-le au colis.')}</p>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            addFiles(e.dataTransfer.files);
          }}
          className={`flex flex-col items-center gap-2 rounded-[var(--radius)] border-2 border-dashed p-6 text-center transition-colors ${dragging ? 'border-brand bg-brand-soft' : 'border-line-strong bg-page'}`}
        >
          <FileArrowUp size={32} className="text-brand" aria-hidden />
          <p className="text-sm text-ink">{tf('form.lab.glissez_vos_fichiers_ici', 'Glissez vos fichiers ici')}</p>
          <Button type="button" variant="outline" onPress={() => input.current?.click()}>
            {tf('form.lab.choisir_des_fichiers', 'Choisir des fichiers')}</Button>
          <input ref={input} type="file" multiple accept={LAB_ACCEPT} className="sr-only" aria-label={tf('form.lab.choisir_des_fichiers', 'Choisir des fichiers')} onChange={(e) => e.target.files && addFiles(e.target.files)} />
        </div>
        {files.length > 0 && (
          <ul className="divide-y divide-line rounded-xl border border-line">
            {files.map((f, i) => (
              <li key={`${f.file.name}-${i}`} className="flex items-center gap-3 px-3 py-2 text-sm">
                {f.done ? <CheckCircle size={18} className="text-ok" aria-hidden /> : f.error ? <WarningCircle size={18} className="text-danger" aria-hidden /> : null}
                <span className="min-w-0 flex-1 truncate text-ink">{f.file.name}</span>
                <span className="text-xs text-subtle">{formatBytes(f.file.size)}</span>
                {pending && !f.done && !f.error && <span className="w-12 text-right text-xs text-subtle">{f.progress} %</span>}
                {f.error && <span className="text-xs text-danger">{f.error}</span>}
                {!pending && (
                  <button type="button" aria-label={tf('form.lab.retirer_fichier', 'Retirer {fichier}', { fichier: f.file.name })} onClick={() => setFiles(files.filter((_, j) => j !== i))} className="flex size-9 items-center justify-center rounded-lg text-subtle hover:bg-page hover:text-ink">
                    <Trash size={18} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {error && (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-subtle">{tf('form.lab.le_reglement_des_travaux_se_fait', 'Le règlement des travaux se fait directement avec le laboratoire, hors de Wisal.')}</p>
        <Button type="submit" isPending={pending} className="h-12 bg-brand px-6 font-semibold text-white">
          {tf('form.lab.envoyer_le_bon_de_travail', 'Envoyer le bon de travail')}</Button>
      </div>
    </Form>
  );
}
