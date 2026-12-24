'use client';

import { Button, Modal, toast } from '@heroui/react';
import { Trash } from '@phosphor-icons/react/dist/ssr';
import { useMutation } from '@tanstack/react-query';
import { ApiError, clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { useDictionary } from '@/lib/content/use-dictionary';

/** Réponse définitive de l'API, par opposition à une panne ou à une limite passagère. */
const isFinal = (e: unknown): e is ApiError => e instanceof ApiError && [400, 403, 404, 409].includes(e.status);

/**
 * Retrait d'une pièce déposée (projet, PDF du devis, bon de laboratoire), avec confirmation. Un refus de l'API (pièce de
 * l'autre côté, dossier clôturé) ou une API qui ne connaît pas encore la route : l'explication remplace le bouton.
 * `onRemoved` retire la pièce de l'écran sans attendre la relecture, qui peut échouer. `onChange` relit le dossier : une pièce déjà retirée ailleurs (404 aussi) disparaît alors avec sa ligne.
 */
export function RemovePiece({ path, name, onRemoved, onChange }: { path: string; name: string; onRemoved: () => void; onChange: () => void }) {
  const { t: tf } = useDictionary();
  const remove = useMutation({
    mutationFn: () => clientFetch(path, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success(tf('espace.pieces.retiree', 'Pièce retirée.'));
      onRemoved();
      onChange();
    },
    onError: (e) => {
      if (isFinal(e)) onChange();
      else toast.danger(errorMessage(e));
    },
  });
  if (remove.isSuccess) return null;
  if (isFinal(remove.error))
    return (
      <span role="alert" className="text-xs text-subtle">
        {remove.error.status === 404 ? tf('espace.pieces.retrait_indisponible', 'Le retrait n’est pas encore possible ici. Écrivez à l’équipe Wisal pour retirer cette pièce.') : remove.error.message}
      </span>
    );
  return (
    <Modal>
      <Button size="sm" variant="ghost" isIconOnly aria-label={tf('espace.pieces.retirer_nom', 'Retirer {nom}', { nom: name })} className="text-danger">
        <Trash size={18} aria-hidden />
      </Button>
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-[440px]">
            {({ close }) => (
              <>
                <Modal.Header>
                  <Modal.Heading>{tf('espace.pieces.retirer_question', 'Retirer cette pièce ?')}</Modal.Heading>
                </Modal.Header>
                <Modal.Body>
                  <p className="text-sm text-subtle">{tf('espace.pieces.retirer_texte', '« {nom} » sera supprimé et ne pourra plus être ouvert. Cette action est définitive.', { nom: name })}</p>
                </Modal.Body>
                <Modal.Footer>
                  <Button variant="secondary" slot="close">{tf('espace.annonces.annuler', 'Annuler')}</Button>
                  <Button isPending={remove.isPending} onPress={() => remove.mutate(undefined, { onSettled: close })} className="bg-danger text-white">{tf('espace.pieces.retirer', 'Retirer')}</Button>
                </Modal.Footer>
              </>
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
