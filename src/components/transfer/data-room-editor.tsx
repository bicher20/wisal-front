'use client';

import { Button, Modal, toast } from '@heroui/react';
import { FileText, Trash, UploadSimple, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { useDictionary } from '@/lib/content/use-dictionary';
import { mb, useUploadLimits } from '@/lib/upload/limits';

/** Formats acceptés par l'API pour les documents (vérifiés de nouveau à la réception, sur le contenu). */
const ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,.docx,.xlsx,application/pdf,image/jpeg,image/png,image/webp';
const FORMATS = /\.(pdf|jpe?g|png|webp|docx|xlsx)$/i;

type Upload = { key: string; file: File; state: 'uploading' | 'error'; error?: string; retry?: boolean };

/** Dépôt des pièces du dossier par le cédant (A01-2) : un fichier par requête, état et erreur affichés par fichier. */
export function DocumentUpload({ listingId }: { listingId: string }) {
  const { t: tf } = useDictionary();
  const limits = useUploadLimits();
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const patch = (key: string, p: Partial<Upload>) => setUploads((l) => l.map((u) => (u.key === key ? { ...u, ...p } : u)));
  const drop = (key: string) => setUploads((l) => l.filter((u) => u.key !== key));

  async function send({ key, file }: Upload) {
    patch(key, { state: 'uploading' });
    try {
      const form = new FormData();
      form.append('file', file);
      await clientFetch(`/api/transfer/my-listings/${listingId}/documents`, { form });
    } catch (e) {
      return patch(key, { state: 'error', error: errorMessage(e), retry: true });
    }
    await qc.invalidateQueries({ queryKey: ['transfer-room', listingId] });
    drop(key);
  }

  async function add(files: File[]) {
    const items = files.map((file): Upload => {
      const error = !FORMATS.test(file.name)
        ? tf('site.cession.document_format_refuse', 'Format non accepté : PDF, image (JPG, PNG, WebP), Word (.docx) ou Excel (.xlsx).')
        : file.size > mb(limits.documentMb)
          ? tf('site.cession.document_trop_lourd', 'Fichier trop lourd ({max} Mo maximum).', { max: limits.documentMb })
          : undefined;
      return { key: crypto.randomUUID(), file, state: error ? 'error' : 'uploading', ...(error ? { error } : {}) };
    });
    setUploads((l) => [...l, ...items]);
    for (const it of items) if (it.state === 'uploading') await send(it);
  }

  return (
    <section aria-label={tf('site.cession.ajouter_des_documents', 'Ajouter des documents')} className="mt-6 flex flex-col gap-3">
      <div className="flex flex-col items-center gap-2 rounded-[var(--radius)] border-2 border-dashed border-line-strong bg-card p-6 text-center">
        <UploadSimple size={32} className="text-brand" aria-hidden />
        <p className="text-sm text-subtle">
          {tf('site.cession.documents_formats', 'PDF, image (JPG, PNG, WebP), Word (.docx) ou Excel (.xlsx), {max} Mo maximum par fichier. Ils sont ouverts aux repreneurs que vous avez approuvés.', { max: limits.documentMb })}
        </p>
        <Button onPress={() => input.current?.click()} className="h-11 bg-brand font-semibold text-white">{tf('site.cession.ajouter_des_documents', 'Ajouter des documents')}</Button>
        <input
          ref={input}
          type="file"
          multiple
          accept={ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-label={tf('site.cession.choisir_des_documents', 'Choisir des documents à ajouter au dossier')}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = '';
            if (files.length) void add(files);
          }}
        />
      </div>
      {uploads.length > 0 && (
        <ul className="divide-y divide-line rounded-xl border border-line bg-card" aria-live="polite">
          {uploads.map((u) => (
            <li key={u.key} className="flex flex-wrap items-center gap-3 px-3 py-2.5 text-sm">
              {u.state === 'error' ? <WarningCircle size={20} className="shrink-0 text-danger" aria-hidden /> : <FileText size={20} className="shrink-0 animate-pulse text-subtle" aria-hidden />}
              <span className="min-w-0 flex-1" role={u.state === 'error' ? 'alert' : undefined}>
                <span className="block truncate text-ink">{u.file.name}</span>
                <span className={`block text-xs ${u.state === 'error' ? 'text-danger' : 'text-subtle'}`}>{u.state === 'error' ? u.error : tf('site.cession.envoi_en_cours', 'Envoi…')}</span>
              </span>
              {u.state === 'error' && (
                <span className="flex gap-2">
                  {u.retry && (
                    <Button size="sm" variant="outline" aria-label={`${tf('site.commun.reessayer', 'Réessayer')} : ${u.file.name}`} onPress={() => void send(u)}>
                      {tf('site.commun.reessayer', 'Réessayer')}
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" aria-label={`${tf('site.cession.ignorer', 'Ignorer')} : ${u.file.name}`} onPress={() => drop(u.key)}>
                    {tf('site.cession.ignorer', 'Ignorer')}
                  </Button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Suppression d'une pièce, confirmée : le fichier est effacé et les repreneurs approuvés ne la voient plus. */
export function DeleteDocument({ listingId, doc }: { listingId: string; doc: { id: string; filename: string } }) {
  const { t: tf } = useDictionary();
  const qc = useQueryClient();
  const remove = useMutation({
    mutationFn: () => clientFetch(`/api/transfer/my-listings/${listingId}/documents/${doc.id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success(tf('site.cession.document_supprime', 'Document supprimé.'));
      void qc.invalidateQueries({ queryKey: ['transfer-room', listingId] });
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  return (
    <Modal>
      <Button size="sm" variant="ghost" isIconOnly aria-label={tf('site.cession.supprimer_nom', 'Supprimer {nom}', { nom: doc.filename })} className="text-danger">
        <Trash size={18} aria-hidden />
      </Button>
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-[440px]">
            {({ close }) => (
              <>
                <Modal.Header>
                  <Modal.Heading>{tf('site.cession.supprimer_ce_document', 'Supprimer ce document ?')}</Modal.Heading>
                </Modal.Header>
                <Modal.Body>
                  <p className="text-sm text-subtle">{tf('site.cession.supprimer_document_texte', '« {nom} » sera retiré du dossier et ne pourra plus être ouvert par les repreneurs. Cette action est définitive.', { nom: doc.filename })}</p>
                </Modal.Body>
                <Modal.Footer>
                  <Button variant="secondary" slot="close">{tf('espace.annonces.annuler', 'Annuler')}</Button>
                  <Button isPending={remove.isPending} onPress={() => remove.mutate(undefined, { onSuccess: close })} className="bg-danger text-white">{tf('espace.annonces.supprimer', 'Supprimer')}</Button>
                </Modal.Footer>
              </>
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
