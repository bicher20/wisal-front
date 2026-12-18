'use client';

import { Button, Description, FieldError, Form, Input, Label, TextArea, TextField, toast } from '@heroui/react';
import { CheckCircle, FileArrowUp, MagnifyingGlass, Trash, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { FilterSelect } from '@/components/ui/filter-select';
import { clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { useLabMeta } from '@/lib/lab/hooks';
import { formatBytes } from '@/lib/lab/teeth';
import type { Directory, OrderListItem } from '@/lib/lab/types';
import { checkLabFile, LAB_ACCEPT, uploadLabFile } from '@/lib/lab/upload';
import { useMe } from '@/lib/session';
import { ToothChart } from './tooth-chart';

type PendingFile = { file: File; progress: number; error: string | null; done: boolean };

const today = () => new Date().toISOString().slice(0, 10);

/** Création d'un bon de travail : laboratoire, patient (référence), travail, dents, teinte, date, fichiers. */
export function OrderForm() {
  const router = useRouter();
  const qc = useQueryClient();
  const sp = useSearchParams();
  const { data: me } = useMe();
  const meta = useLabMeta();
  const [labQuery, setLabQuery] = useState('');
  const [search, setSearch] = useState('');
  const labs = useQuery({
    queryKey: ['lab-picker', search],
    queryFn: () => clientFetch<Directory>(`/api/lab/labs?verified=true${search ? `&q=${encodeURIComponent(search)}` : ''}`),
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

  if (me && me.accountType !== 'practitioner') {
    return (
      <div className="rounded-[var(--radius)] border border-line bg-card p-6">
        <p className="font-semibold text-ink">Les bons de travail sont envoyés par les comptes praticiens.</p>
        <p className="mt-1 text-sm text-subtle">Votre compte n’est pas un compte praticien. Pour toute question, écrivez à l’équipe Wisal depuis vos messages.</p>
      </div>
    );
  }
  if (meta.isPending) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />;
  if (!meta.data) return <p role="alert" className="text-sm text-danger">Impossible de charger le formulaire. Réessayez.</p>;
  const m = meta.data;
  const wt = workType ? m.workTypes[workType] : null;
  const labOptions: [string, string][] = (labs.data?.items ?? []).map((l) => [l.id, `${l.name}${l.city ? ` (${l.city})` : ''}${l.id === lastLab?.id ? ' · votre dernier laboratoire' : ''}`]);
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
      validationErrors={errors}
      className="flex flex-col gap-6"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        setError(null);
        setErrors({});
        if (!labId) return setError('Choisissez un laboratoire.');
        if (!workType) return setErrors({ workType: 'Choisissez le type de travail.' });
        setPending(true);
        try {
          const created = await clientFetch<{ id: string; reference: string }>('/api/lab/orders', {
            body: {
              labOrganizationId: labId,
              patientRef: f.patientRef,
              workType,
              teeth,
              material,
              shadeSystem: shade ? shadeSystem : null,
              shade,
              dueDate: f.dueDate || null,
              notes: f.notes ?? '',
            },
          });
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
          toast.success(failed ? `Bon ${created.reference} envoyé ; ${failed} fichier(s) à renvoyer depuis le détail.` : `Bon ${created.reference} envoyé au laboratoire.`);
          router.push(`/espace/lab/commandes/${created.id}`);
        } catch (err) {
          const fe = fieldErrors(err);
          setErrors(fe);
          setError(errorMessage(err));
          setPending(false);
        }
      }}
    >
      <section className="flex flex-col gap-4 rounded-[var(--radius)] border border-line bg-card p-5">
        <h2 className="text-lg font-bold text-ink">1. Laboratoire et patient</h2>
        <div role="search">
          <TextField value={labQuery} onChange={setLabQuery}>
            <Label>Rechercher un laboratoire vérifié</Label>
            <div className="relative">
              <MagnifyingGlass size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle-2" aria-hidden />
              <Input
                placeholder="Nom, spécialité…"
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
          label="Laboratoire destinataire"
          value={labId}
          onChange={setLabId}
          options={preselected ? [[labId!, lastLab?.id === labId ? `${lastLab.name} (votre dernier laboratoire)` : 'Laboratoire choisi depuis l’annuaire'], ...labOptions] : labOptions}
          allLabel={labs.isPending ? 'Chargement…' : 'Choisir un laboratoire'}
        />
        <p className="text-xs text-subtle">
          Seuls les laboratoires vérifiés par l’équipe Wisal reçoivent des bons de travail. <Link href="/lab" className="font-semibold text-brand-ink hover:underline">Parcourir l’annuaire</Link>
        </p>
        <TextField name="patientRef" isRequired minLength={2} maxLength={40} autoComplete="off">
          <Label>Référence patient</Label>
          <Input placeholder="Ex. AB-0142" className="sm:max-w-xs" />
          <Description>Votre référence interne (initiales et numéro de dossier). N’indiquez jamais le nom du patient : il ne doit pas circuler (loi 09-08).</Description>
          <FieldError />
        </TextField>
      </section>

      <section className="flex flex-col gap-4 rounded-[var(--radius)] border border-line bg-card p-5">
        <h2 className="text-lg font-bold text-ink">2. Travail demandé</h2>
        <div>
          <FilterSelect
            label="Type de travail"
            value={workType}
            onChange={(v) => {
              setWorkType(v);
              if (v && m.workTypes[v]?.teeth === 'none') setTeeth([]);
            }}
            options={Object.entries(m.workTypes).map(([k, w]) => [k, `${m.workCategories[w.category] ?? ''} · ${w.label}`])}
            allLabel="Choisir"
          />
          {errors.workType && <p role="alert" className="mt-1 text-sm text-danger">{errors.workType}</p>}
        </div>
        {wt?.teeth !== 'none' && (
          <ToothChart value={teeth} onChange={setTeeth} label={wt?.teeth === 'required' ? 'Dents concernées (obligatoire)' : 'Dents concernées (facultatif)'} error={errors.teeth ?? null} />
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          <FilterSelect label="Matériau" value={material} onChange={setMaterial} options={Object.entries(m.materials)} allLabel="Au choix du laboratoire" />
          <FilterSelect
            label="Teintier"
            value={shadeSystem}
            onChange={(v) => {
              setShadeSystem(v);
              setShade(null);
            }}
            options={Object.entries(m.shadeSystems).map(([k, s]) => [k, s.label])}
            allLabel="Pas de teinte"
          />
          {shadeSystem && (
            <div>
              <FilterSelect label="Teinte" value={shade} onChange={setShade} options={(m.shadeSystems[shadeSystem]?.values ?? []).map((v) => [v, v])} allLabel="Choisir" />
              {errors.shade && <p role="alert" className="mt-1 text-sm text-danger">{errors.shade}</p>}
            </div>
          )}
        </div>
        <label className="flex flex-col gap-1 text-sm font-medium text-ink sm:max-w-xs">
          Date souhaitée (facultatif)
          <input type="date" name="dueDate" min={today()} className="h-11 rounded-[var(--field-radius)] border border-line bg-card px-3 text-ink" />
          {errors.dueDate && <span role="alert" className="text-sm font-normal text-danger">{errors.dueDate}</span>}
        </label>
        <TextField name="notes" maxLength={3000}>
          <Label>Instructions pour le laboratoire</Label>
          <TextArea rows={4} placeholder="Limite cervicale, contacts, occlusion, caractérisation, implant (système, diamètre)…" />
          <FieldError />
        </TextField>
      </section>

      <section className="flex flex-col gap-3 rounded-[var(--radius)] border border-line bg-card p-5">
        <h2 className="text-lg font-bold text-ink">3. Empreintes et documents</h2>
        <p className="text-sm text-subtle">Empreintes optiques STL ou PLY, photos de teinte, ordonnance PDF. 50 Mo par fichier, {m.files.maxPerOrder} fichiers maximum. Empreintes physiques : imprimez le bon de travail et joignez-le au colis.</p>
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
          <p className="text-sm text-ink">Glissez vos fichiers ici</p>
          <Button type="button" variant="outline" onPress={() => input.current?.click()}>
            Choisir des fichiers
          </Button>
          <input ref={input} type="file" multiple accept={LAB_ACCEPT} className="sr-only" aria-label="Choisir des fichiers" onChange={(e) => e.target.files && addFiles(e.target.files)} />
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
                  <button type="button" aria-label={`Retirer ${f.file.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))} className="flex size-9 items-center justify-center rounded-lg text-subtle hover:bg-page hover:text-ink">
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
        <p className="text-xs text-subtle">Le règlement des travaux se fait directement avec le laboratoire, hors de Wisal.</p>
        <Button type="submit" isPending={pending} className="h-12 bg-brand px-6 font-semibold text-white">
          Envoyer le bon de travail
        </Button>
      </div>
    </Form>
  );
}
