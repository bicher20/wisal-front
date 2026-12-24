'use client';

import { Button, Modal } from '@heroui/react';
import { useMutation } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { errorMessage } from '@/lib/auth';
import { useDictionary } from '@/lib/content/use-dictionary';

/** Action à confirmer dans une fenêtre. Refus ou panne : le message reste dans la fenêtre, avec un nouvel essai possible. */
export function ConfirmButton({ label, name, title, text, onConfirm }: { label: string; /** Nom complet pour un lecteur d'écran (« Retirer Salma Test »). */ name: string; title: string; text: ReactNode; onConfirm: () => Promise<unknown> }) {
  const { t: tf } = useDictionary();
  const run = useMutation({ mutationFn: onConfirm });
  return (
    <Modal>
      <Button size="sm" variant="ghost" aria-label={name} className="min-h-11 text-danger" onPress={() => run.reset()}>{label}</Button>
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-[440px]">
            {({ close }) => (
              <>
                <Modal.Header>
                  <Modal.Heading>{title}</Modal.Heading>
                </Modal.Header>
                <Modal.Body>
                  <p className="text-sm text-subtle">{text}</p>
                  {run.error && <p role="alert" className="mt-3 text-sm text-danger">{errorMessage(run.error)}</p>}
                </Modal.Body>
                <Modal.Footer>
                  <Button variant="secondary" slot="close">{tf('espace.annonces.annuler', 'Annuler')}</Button>
                  <Button isPending={run.isPending} onPress={() => run.mutate(undefined, { onSuccess: close })} className="bg-danger text-white">{label}</Button>
                </Modal.Footer>
              </>
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
