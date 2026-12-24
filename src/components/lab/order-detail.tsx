'use client';
import { dictRecord } from '@/lib/content/current';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, TextArea, TextField, toast } from '@heroui/react';
import { Label } from '@/components/ui/field-label';
import { Unavailable } from '@/components/unavailable';
import { ArrowLeft, Check, DownloadSimple, FilePdf, FileArrowUp, PaperPlaneRight } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Form } from '@/components/forms/form';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { LoadFailure } from '@/components/load-failure';
import { RemovePiece } from '@/components/remove-piece';
import { clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { env } from '@/lib/env';
import { formatDate, formatPhone } from '@/lib/format';
import { formatBytes, formatTeeth } from '@/lib/lab/teeth';
import type { LabMessage, OrderDetail, OrderStatus } from '@/lib/lab/types';
import { isRefusal, pollUnlessRefused } from '@/lib/query-client';
import { checkLabFile, LAB_ACCEPT, uploadLabFile } from '@/lib/lab/upload';
import { StatusBadge, STEPS } from './status-badge';
import { ToothChart } from './tooth-chart';

const time = (d: string) => new Intl.DateTimeFormat('fr-MA', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Africa/Casablanca' }).format(new Date(d));

// @dictionnaire option.actions_bon_labo
const ACTION_LABEL: Partial<Record<OrderStatus, string>> = dictRecord('option.actions_bon_labo', {
  received: 'Accuser réception',
  in_production: 'Passer en fabrication',
  try_in: 'Envoyer en essayage',
  shipped: 'Marquer comme expédié',
  delivered: 'Marquer comme livré',
});

export function OrderDetailView() {
  const { t: tf } = useDictionary();
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['lab-order', id], refetchInterval: pollUnlessRefused(30_000), queryFn: () => clientFetch<OrderDetail>(`/api/lab/orders/${id}`) });
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['lab-order', id] });
    void qc.invalidateQueries({ queryKey: ['lab-orders'] });
  };
  const [note, setNote] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [upload, setUpload] = useState<{ name: string; pct: number } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const status = useMutation({
    mutationFn: (s: OrderStatus) => clientFetch(`/api/lab/orders/${id}/status`, { body: { status: s, note: note.trim() || undefined } }),
    onSuccess: () => {
      setNote('');
      toast.success(tf('espace.labo.etape_mise_a_jour_le_praticien_est', 'Étape mise à jour : le praticien est prévenu.'));
      refresh();
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const cancel = useMutation({
    mutationFn: () =>
      q.data?.role.isLab
        ? clientFetch(`/api/lab/orders/${id}/status`, { body: { status: 'cancelled', note: reason.trim() } })
        : clientFetch(`/api/lab/orders/${id}/cancel`, { body: { reason: reason.trim() } }),
    onSuccess: () => {
      setCancelling(false);
      toast.success(tf('espace.labo.bon_de_travail_annule', 'Bon de travail annulé.'));
      refresh();
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const download = async (docId: string) => {
    try {
      const { url } = await clientFetch<{ url: string }>(`/api/lab/files/${docId}/link`);
      window.location.assign(`${env.NEXT_PUBLIC_API_URL}${url}`);
    } catch (e) {
      toast.danger(errorMessage(e));
    }
  };
  const addFiles = async (list: FileList) => {
    for (const f of Array.from(list)) {
      const problem = checkLabFile(f);
      if (problem) {
        toast.danger(problem);
        continue;
      }
      try {
        setUpload({ name: f.name, pct: 0 });
        await uploadLabFile(id, f, (pct) => setUpload({ name: f.name, pct }));
      } catch (e) {
        toast.danger(errorMessage(e));
      }
    }
    setUpload(null);
    refresh();
  };

  if (q.isPending) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />;
  if (!q.data) return <LoadFailure error={q.error} onRetry={() => void q.refetch()}>{tf('espace.labo.bon_de_travail_introuvable', 'Bon de travail introuvable.')}</LoadFailure>;
  const { order: o, role, lab, dentist, events, allowedTransitions, canCancel, files } = q.data;
  const closed = o.status === 'cancelled' || o.status === 'delivered';
  const reached = new Set(events.map((e) => e.status));
  const next = allowedTransitions.filter((s) => s !== 'cancelled');

  return (
    <div className="flex flex-col gap-5">
      <Link href="/espace/lab" className="inline-flex items-center gap-1 self-start text-sm font-semibold text-subtle hover:text-ink">
        <ArrowLeft size={16} aria-hidden />{' ' + tf('espace.labo.bons_de_travail', 'Bons de travail')}</Link>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink sm:text-3xl">{o.workTypeLabel}</h1>
          <p className="mt-1 text-sm text-subtle">
            {o.reference}{' ' + tf('espace.labo.envoye_le', '· envoyé le') + ' '}{formatDate(o.createdAt)} · {role.isLab ? dentist?.name : lab?.name}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={o.status} label={o.statusLabel} />
          <a href={`${env.NEXT_PUBLIC_API_URL}/api/lab/orders/${o.id}/pdf`} className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-card px-3 text-sm font-semibold text-ink hover:bg-page">
            <FilePdf size={18} aria-hidden />{' ' + tf('espace.labo.pdf', 'PDF')}</a>
        </div>
      </header>

      {o.status !== 'cancelled' && (
        <ol aria-label={tf('espace.labo.avancement', 'Avancement')} className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {STEPS.map((s, i) => {
            const curIdx = STEPS.indexOf(o.status);
            const current = o.status === s;
            const skipped = s === 'try_in' && i < curIdx && !reached.has('try_in');
            const done = i < curIdx && !skipped;
            return (
              <li key={s} aria-current={current ? 'step' : undefined} className={`flex flex-col gap-1 rounded-xl border px-3 py-2 text-xs ${current ? 'border-brand bg-brand-soft text-brand-ink' : done ? 'border-line bg-card text-ink' : 'border-dashed border-line bg-page text-subtle-2'}`}>
                <span className="flex items-center gap-1 font-semibold">
                  {done && <Check size={12} weight="bold" className="text-ok" aria-hidden />}
                  {i + 1}. {labelOf(s)}
                </span>
                {skipped && <span className="text-[11px]">{tf('espace.labo.non_necessaire', 'non nécessaire')}</span>}
              </li>
            );
          })}
        </ol>
      )}
      {o.status === 'cancelled' && (
        <p className="rounded-xl bg-page p-3 text-sm text-ink">
          {tf('espace.labo.bon_annule', 'Bon annulé')}{o.cancelReason ? ` : ${o.cancelReason}` : '.'}
        </p>
      )}

      {role.isLab && !closed && next.length > 0 && (
        <section aria-label={tf('espace.labo.faire_avancer_le_bon', 'Faire avancer le bon')} className="flex flex-col gap-3 rounded-[var(--radius)] border border-brand/40 bg-card p-4">
          <Form saisie={{ nom: 'etape-bon', pour: id }} onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-3">
          <TextField value={note} onChange={setNote} maxLength={1000}>
            <Label>{tf('espace.labo.message_joint_au_changement_d_etape', 'Message joint au changement d’étape (facultatif)')}</Label>
            <TextArea rows={2} placeholder={tf('espace.labo.ex_livraison_prevue_jeudi_par_coursier', 'Ex. livraison prévue jeudi par coursier')} />
          </TextField>
          </Form>
          <div className="flex flex-wrap gap-2">
            {next.map((s) => (
              <Button key={s} isPending={status.isPending && status.variables === s} onPress={() => status.mutate(s)} className={s === next[0] ? 'bg-brand font-semibold text-white' : ''} variant={s === next[0] ? 'primary' : 'outline'}>
                {ACTION_LABEL[s] ?? labelOf(s)}
              </Button>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-5">
          <section className="rounded-[var(--radius)] shadow-card bg-card p-5" aria-labelledby="prescription">
            <h2 id="prescription" className="text-lg font-bold text-brand-ink">{tf('espace.labo.prescription', 'Prescription')}</h2>
            <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              <Item k={tf('espace.labo.reference_patient', 'Référence patient')} v={o.patientRef} />
              <Item k={tf('espace.labo.dents_fdi', 'Dents (FDI)')} v={o.teeth.length ? formatTeeth(o.teeth) : tf('espace.labo.arcade_entiere_non_precise', 'Arcade entière / non précisé')} />
              <Item k={tf('espace.labo.materiau', 'Matériau')} v={o.materialLabel ?? tf('espace.labo.au_choix_du_laboratoire', 'Au choix du laboratoire')} />
              <Item k={tf('espace.labo.teinte', 'Teinte')} v={o.shade ? `${o.shade}` : tf('espace.labo.non_precisee', 'Non précisée')} />
              <Item k={tf('espace.labo.date_souhaitee', 'Date souhaitée')} v={o.dueDate ? formatDate(o.dueDate) : tf('espace.labo.non_precisee', 'Non précisée')} />
              {role.isLab && dentist && <Item k={tf('espace.labo.praticien', 'Praticien')} v={`${dentist.name}${dentist.phone ? ` · ${formatPhone(dentist.phone)}` : ''}`} />}
              {!role.isLab && lab && <Item k={tf('espace.labo.laboratoire', 'Laboratoire')} v={`${lab.name}${lab.phone ? ` · ${formatPhone(lab.phone)}` : ''}`} />}
            </dl>
            {o.notes && (
              <>
                <h3 className="mt-4 text-sm font-semibold text-subtle">{tf('espace.labo.instructions', 'Instructions')}</h3>
                <p className="mt-1 whitespace-pre-line text-sm text-ink">{o.notes}</p>
              </>
            )}
            {o.teeth.length > 0 && (
              <div className="mt-4 max-w-sm">
                <ToothChart value={o.teeth} onChange={() => undefined} readOnly label={tf('espace.labo.schema_dentaire', 'Schéma dentaire')} />
              </div>
            )}
          </section>

          <section className="rounded-[var(--radius)] shadow-card bg-card p-5" aria-labelledby="fichiers">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="fichiers" className="text-lg font-bold text-brand-ink">{tf('espace.labo.fichiers', 'Fichiers')}</h2>
              {(role.isDentist || role.isLab) && !closed && (
                <>
                  <Button variant="outline" size="sm" isPending={!!upload} onPress={() => fileInput.current?.click()}>
                    <FileArrowUp size={16} aria-hidden />{' ' + tf('espace.labo.ajouter', 'Ajouter')}</Button>
                  <input ref={fileInput} type="file" multiple accept={LAB_ACCEPT} className="sr-only" aria-label={tf('espace.labo.ajouter_des_fichiers', 'Ajouter des fichiers')} onChange={(e) => e.target.files && void addFiles(e.target.files)} />
                </>
              )}
            </div>
            {upload && <p className="mt-2 text-sm text-subtle" aria-live="polite">{tf('espace.labo.envoi_de', 'Envoi de') + ' '}{upload.name} : {upload.pct} %</p>}
            {files.length === 0 ? (
              <p className="mt-2 text-sm text-subtle">{tf('espace.labo.aucun_fichier_empreintes_physiques', 'Aucun fichier. Empreintes physiques : joignez le PDF du bon au colis.')}</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {files.map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span className="min-w-0 truncate text-ink">{f.filename}</span>
                    <span className="flex shrink-0 items-center gap-3 text-xs text-subtle">
                      {formatBytes(f.sizeBytes)}
                      <button type="button" onClick={() => void download(f.id)} aria-label={tf('espace.labo.telecharger_filename', 'Télécharger {filename}', { filename: f.filename })} className="flex size-9 items-center justify-center rounded-lg text-ink hover:bg-page">
                        <DownloadSimple size={18} />
                      </button>
                      {(f.removable ?? ((role.isDentist || role.isLab) && !closed)) && <RemovePiece path={`/api/lab/orders/${id}/files/${f.id}`} name={f.filename} onRemoved={() => qc.setQueryData<OrderDetail>(['lab-order', id], (x) => x && { ...x, files: x.files.filter((y) => y.id !== f.id) })} onChange={refresh} />}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-[var(--radius)] shadow-card bg-card p-5" aria-labelledby="historique">
            <h2 id="historique" className="text-lg font-bold text-brand-ink">{tf('espace.labo.historique', 'Historique')}</h2>
            <ol className="mt-3 flex flex-col gap-3 border-l-2 border-line pl-4">
              {events.map((e, i) => (
                <li key={i} className="text-sm">
                  <span className="font-semibold text-ink">{labelOf(e.status)}</span> <span className="text-xs text-subtle">· {time(e.createdAt)}</span>
                  {e.note && <p className="text-subtle">{e.note}</p>}
                </li>
              ))}
            </ol>
          </section>

          {canCancel && !closed && (
            <section className="rounded-[var(--radius)] shadow-card bg-card p-5">
              {cancelling ? (
                <div className="flex flex-col gap-3">
                  <Form saisie={{ nom: 'annulation-bon', pour: id }} onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-3">
                  <TextField value={reason} onChange={setReason} isRequired minLength={3} maxLength={500}>
                    <Label>{tf('espace.labo.raison_de_l_annulation', 'Raison de l’annulation')}</Label>
                    <TextArea rows={2} />
                  </TextField>
                  </Form>
                  <div className="flex gap-2">
                    <Button variant="secondary" onPress={() => setCancelling(false)}>{tf('espace.labo.retour', 'Retour')}</Button>
                    <Button variant="danger" isDisabled={reason.trim().length < 3} isPending={cancel.isPending} onPress={() => cancel.mutate()}>
                      {tf('espace.labo.annuler_le_bon', 'Annuler le bon')}</Button>
                  </div>
                </div>
              ) : (
                <Button variant="ghost" onPress={() => setCancelling(true)} className="text-danger">
                  {tf('espace.labo.annuler_ce_bon_de_travail', 'Annuler ce bon de travail')}</Button>
              )}
            </section>
          )}
        </div>
        <LabMessages orderId={o.id} canWrite={role.isDentist || role.isLab} closed={o.status === 'cancelled'} otherName={role.isLab ? (dentist?.name ?? tf('espace.labo.le_praticien', 'Le praticien')) : (lab?.name ?? tf('espace.labo.le_laboratoire', 'Le laboratoire'))} />
      </div>
      <p className="text-xs text-subtle-2">{tf('espace.labo.le_reglement_des_travaux_se_fait', 'Le règlement des travaux se fait directement entre le cabinet et le laboratoire, hors de Wisal.')}</p>
    </div>
  );
}

// @dictionnaire statut.bon_labo_court
const SHORT_STATUS: Record<OrderStatus, string> = dictRecord('statut.bon_labo_court', { sent: 'Envoyé', received: 'Reçu', in_production: 'En fabrication', try_in: 'Essayage', shipped: 'Expédié', delivered: 'Livré', cancelled: 'Annulé' });

function labelOf(s: OrderStatus): string {
  return SHORT_STATUS[s];
}

function Item({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex flex-col">
      <dt className="text-xs text-subtle">{k}</dt>
      <dd className="font-medium text-ink">{v}</dd>
    </div>
  );
}

export function LabMessages({ orderId, canWrite, closed, otherName }: { orderId: string; canWrite: boolean; closed: boolean; otherName: string }) {
  const { t: tf } = useDictionary();
  const qc = useQueryClient();
  const [body, setBody] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const q = useQuery({ queryKey: ['lab-messages', orderId], refetchInterval: pollUnlessRefused(15_000), queryFn: () => clientFetch<{ items: LabMessage[] }>(`/api/lab/orders/${orderId}/messages`) });
  const send = useMutation({
    mutationFn: () => clientFetch(`/api/lab/orders/${orderId}/messages`, { body: { body } }),
    onSuccess: () => {
      setBody('');
      void qc.invalidateQueries({ queryKey: ['lab-messages', orderId] });
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const n = q.data?.items.length ?? 0;
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
    if (n) void qc.invalidateQueries({ queryKey: ['lab-orders'] });
  }, [n, qc]);
  return (
    <section aria-labelledby="messages" className="flex flex-col rounded-[var(--radius)] shadow-card bg-card lg:sticky lg:top-24 lg:self-start">
      <h2 id="messages" className="border-b border-line px-4 py-3 text-lg font-bold text-brand-ink">
        {tf('espace.labo.messages', 'Messages')}</h2>
      <div className="flex max-h-[50dvh] min-h-48 flex-col gap-3 overflow-y-auto p-4" aria-live="polite">
        {q.isPending ? (
          <div className="h-24 animate-pulse rounded-xl bg-page" />
        ) : !q.data ? (
          isRefusal(q.error) ? <p role="alert" className="text-sm text-danger">{tf('espace.labo.bon_de_travail_introuvable', 'Bon de travail introuvable.')}</p> : <Unavailable onRetry={() => void q.refetch()} />
        ) : n === 0 ? (
          <p className="text-sm text-subtle">{tf('espace.labo.echangez_ici_avec', 'Échangez ici avec') + ' '}{otherName}{' ' + tf('espace.labo.au_sujet_de_ce_bon_uniquement', 'au sujet de ce bon uniquement.')}</p>
        ) : (
          q.data.items.map((m) => (
            <div key={m.id} className={`max-w-[88%] rounded-full px-4 py-2.5 text-sm ${m.mine ? 'self-end bg-brand text-white' : 'self-start bg-page text-ink'}`}>
              <p className="mb-0.5 text-[11px] font-semibold opacity-75">
                {m.mine ? tf('espace.labo.vous', 'Vous') : m.fromLab ? tf('espace.labo.laboratoire', 'Laboratoire') : tf('espace.labo.praticien', 'Praticien')} · {time(m.createdAt)}
              </p>
              <p className="whitespace-pre-line">{m.body}</p>
            </div>
          ))
        )}
        <div ref={end} />
      </div>
      {canWrite && !closed && (
        <Form
          saisie={{ nom: 'message-labo', pour: orderId }}
          className="flex flex-wrap items-end gap-2 border-t border-line p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (body.trim()) send.mutate();
          }}
        >
          <TextArea
            aria-label={tf('espace.labo.votre_message', 'Votre message')}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (body.trim()) send.mutate();
              }
            }}
            rows={2}
            maxLength={4000}
            placeholder={tf('espace.labo.ecrire_un_message', 'Écrire un message…')}
            className="flex-1"
          />
          <Button type="submit" isIconOnly aria-label={tf('espace.labo.envoyer', 'Envoyer')} isPending={send.isPending} isDisabled={!body.trim()} className="size-11 bg-brand text-white">
            <PaperPlaneRight size={20} />
          </Button>
        </Form>
      )}
    </section>
  );
}
