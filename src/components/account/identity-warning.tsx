'use client';

import { Button, Modal } from '@heroui/react';
import type { ReactNode } from 'react';
import { useDictionary } from '@/lib/content/use-dictionary';

/** Avant de changer une identité vérifiée : ce que la personne va perdre, puis son choix. Rien n'est enregistré avant. */
export function IdentityWarning({ title, children, onCancel, onConfirm }: { title: string; children: ReactNode; onCancel: () => void; onConfirm: () => void }) {
  const { t: tf } = useDictionary();
  return (
    <Modal>
      <Modal.Backdrop isOpen onOpenChange={(o) => !o && onCancel()}>
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-[440px]">
            <Modal.Header>
              <Modal.Heading>{title}</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-2 text-sm text-subtle">{children}</Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onPress={onCancel}>{tf('espace.profil.annuler', 'Annuler')}</Button>
              <Button onPress={onConfirm} className="bg-brand text-white">{tf('espace.profil.identite_verifiee_confirmer', 'Enregistrer et repasser en vérification')}</Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
