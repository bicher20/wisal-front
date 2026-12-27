'use client';

import { Button, Modal } from '@heroui/react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useDictionary } from '@/lib/content/use-dictionary';
import { loginHref, logout, onLogoutIssue, type LogoutIssue } from '@/lib/session';

/**
 * Déconnexion qui demande une réponse : un brouillon d'annonce n'existe que sur cet appareil et sera effacé, l'API n'a pas
 * confirmé la déconnexion (rien n'est effacé, le compte peut être encore ouvert : la personne doit le savoir avant de partir),
 * ou cet appareil est déconnecté sans que les autres aient pu être fermés.
 */
export function LogoutQuestion() {
  const { t: tf } = useDictionary();
  const [issue, setIssue] = useState<LogoutIssue | null>(null);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => onLogoutIssue(setIssue), []);
  if (!issue) return null;
  const failed = issue.reason === 'failed';
  const confirm = async () => {
    setLeaving(true);
    const reason = await logout(issue.all, issue.to);
    setLeaving(false);
    setIssue(reason === 'done' ? null : { ...issue, reason });
  };
  if (issue.reason === 'others')
    return (
      <Modal>
        <Modal.Backdrop isOpen onOpenChange={(o) => !o && setIssue(null)}>
          <Modal.Container>
            <Modal.Dialog className="sm:max-w-[440px]">
              <Modal.Header>
                <Modal.Heading>{tf('site.commun.deconnexion_autres_titre', 'Cet appareil est déconnecté')}</Modal.Heading>
              </Modal.Header>
              <Modal.Body>
                <p role="alert" className="text-sm text-subtle">{tf('site.commun.deconnexion_autres_texte', 'Votre session était déjà finie : les autres n’ont pas pu être fermées et sont peut-être encore ouvertes. Reconnectez-vous, puis choisissez de nouveau « Se déconnecter de tous les appareils ».')}</p>
              </Modal.Body>
              <Modal.Footer>
                <Button variant="secondary" onPress={() => setIssue(null)}>{tf('site.commun.fermer', 'Fermer')}</Button>
                <Link href={loginHref('/espace/profil')} onClick={() => setIssue(null)} className="inline-flex h-10 items-center rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover">{tf('site.commun.se_reconnecter', 'Se reconnecter')}</Link>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    );
  return (
    <Modal>
      <Modal.Backdrop isOpen onOpenChange={(o) => !o && setIssue(null)}>
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-[440px]">
            <Modal.Header>
              <Modal.Heading>{failed ? tf('site.commun.deconnexion_echec_titre', 'La déconnexion n’a pas abouti') : tf('site.commun.deconnexion_brouillon_question', 'Se déconnecter et effacer votre brouillon ?')}</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <p role={failed ? 'alert' : undefined} className="text-sm text-subtle">
                {failed
                  ? tf('site.commun.deconnexion_echec_texte', 'Votre compte est peut-être encore ouvert sur cet appareil. Réessayez avant de le quitter.')
                  : tf('site.commun.deconnexion_brouillon_texte', 'Votre brouillon d’annonce n’est pas enregistré chez Wisal : la déconnexion l’efface de cet appareil.')}
              </p>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" isDisabled={leaving} onPress={() => setIssue(null)}>{tf('site.commun.rester_connecte', 'Rester connecté')}</Button>
              <Button isPending={leaving} onPress={() => void confirm()} className={`${failed ? 'bg-brand' : 'bg-danger'} text-white`}>{failed ? tf('site.commun.reessayer', 'Réessayer') : tf('site.commun.se_deconnecter', 'Se déconnecter')}</Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
