'use client';

import { Button, Modal } from '@heroui/react';
import { useEffect, useState } from 'react';
import { useDictionary } from '@/lib/content/use-dictionary';
import { logout, onLogoutQuestion } from '@/lib/session';

/** Déconnexion alors qu'un brouillon d'annonce n'existe que sur cet appareil : il sera effacé, la personne confirme. */
export function LogoutQuestion() {
  const { t: tf } = useDictionary();
  const [asked, setAsked] = useState<{ all: boolean } | null>(null);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => onLogoutQuestion((all) => setAsked({ all })), []);
  if (!asked) return null;
  return (
    <Modal>
      <Modal.Backdrop isOpen onOpenChange={(o) => !o && setAsked(null)}>
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-[440px]">
            <Modal.Header>
              <Modal.Heading>{tf('site.commun.deconnexion_brouillon_question', 'Se déconnecter et effacer votre brouillon ?')}</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <p className="text-sm text-subtle">{tf('site.commun.deconnexion_brouillon_texte', 'Votre brouillon d’annonce n’est pas enregistré chez Wisal : la déconnexion l’efface de cet appareil.')}</p>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onPress={() => setAsked(null)}>{tf('site.commun.rester_connecte', 'Rester connecté')}</Button>
              <Button isPending={leaving} onPress={() => { setLeaving(true); void logout(asked.all); }} className="bg-danger text-white">{tf('site.commun.se_deconnecter', 'Se déconnecter')}</Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
